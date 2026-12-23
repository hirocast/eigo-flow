import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const swV = swSrc.match(/eigo-flow-v(\d+)/);
const appV = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swV && appV, 'version tags present');
assert.equal(swV[1], appV[1], 'sw and app version must match');
assert.ok(Number(swV[1]) >= 647, 'version >= 647');

const doc = { readyState: 'complete', addEventListener() {}, querySelector() { return null; }, getElementById() { return null; }, body: {} };
const sandbox = {
  window: { EIGO_FLOW_CORE_LOGIC: { WORD_EPISODES: [] } },
  globalThis: null,
  document: doc,
  MutationObserver: class { observe() {} },
  console
};
sandbox.globalThis = sandbox.window;
sandbox.window.document = doc;

for (const f of [
  'js/data/word-episodes-g5-a.js',
  'js/data/word-episodes-g5-b.js',
  'js/data/word-episodes-g4.js',
  'js/data/word-episodes-g3.js',
  'js/data/word-episodes-ext.js',
  'js/data/answer-translation-data.js',
  'js/core/answer-translation.js',
  'js/core/distractor-why.js'
]) {
  if (fs.existsSync(f)) vm.runInNewContext(fs.readFileSync(f, 'utf8'), sandbox);
}

const AT = sandbox.window.EigoFlowAnswerTranslation;
const DW = sandbox.window.EigoFlowDistractorWhy;

// 1. Dialogue .ek-q-box containing p706-dialogue-audio-btn must still resolve full A+B Japanese translation
const mkDialogueQBox = (qText) => ({
  children: [
    { tagName: 'DIV', className: 'p228-vocab-guide', textContent: '（　）に入る正しい語を1つ選ぼう：' },
    { tagName: 'DIV', className: '', textContent: qText },
    { tagName: 'BUTTON', className: 'btn xs soft p706-dialogue-audio-btn', textContent: '🔊 会話を聞く（A→B）' }
  ],
  textContent: '（　）に入る正しい語を1つ選ぼう：' + qText + '🔊 会話を聞く（A→B）'
});

const colorQBox = mkDialogueQBox('A: What (     ) do you like?\nB: I like blue.');
const colorExtracted = AT.extractQuestionText(colorQBox);
assert.ok(!colorExtracted.includes('会話を聞く'), 'audio button text must be stripped from extractQuestionText');
const colorJa = AT.lookupAnswerTranslation(colorExtracted);
assert.ok(colorJa.includes('A：') && colorJa.includes('B：'), 'color dialogue must return full A+B JA translation: ' + colorJa);

const weatherQBox = mkDialogueQBox('A: How is the (     ) today?\nB: It is sunny and warm.');
const weatherJa = AT.lookupAnswerTranslation(AT.extractQuestionText(weatherQBox));
assert.ok(weatherJa.includes('A：') && weatherJa.includes('B：'), 'weather dialogue must return full A+B JA translation: ' + weatherJa);

// 2. Wrong-option elimination lines must cover all 3 distractors for color & weather questions
const colorLines = DW.buildDistractorWhyLines({
  choices: ['sport', 'color', 'food', 'subject'],
  correct: 'color',
  chosen: 'sport',
  questionText: colorExtracted,
  maxLines: 3
});
assert.equal(colorLines.length, 3, 'color question must explain all 3 wrong options: ' + JSON.stringify(colorLines));
assert.ok(colorLines[0].includes('sport') && colorLines[0].includes('スポーツ'), 'chosen wrong option first with JA gloss');
assert.ok(colorLines.some((l) => l.includes('food') && l.includes('食べ物')), 'food explained');
assert.ok(colorLines.some((l) => l.includes('subject') && l.includes('教科')), 'subject explained');

const weatherLines = DW.buildDistractorWhyLines({
  choices: ['weather', 'dinner', 'homework', 'ticket'],
  correct: 'weather',
  chosen: 'ticket',
  questionText: AT.extractQuestionText(weatherQBox),
  maxLines: 3
});
assert.equal(weatherLines.length, 3, 'weather question must explain all 3 wrong options: ' + JSON.stringify(weatherLines));
assert.ok(weatherLines[0].includes('ticket'), 'ticket explained first');
assert.ok(weatherLines.some((l) => l.includes('dinner') && l.includes('夕食')), 'dinner explained');
assert.ok(weatherLines.some((l) => l.includes('homework') && l.includes('宿題')), 'homework explained');

// 3. Verb inflection distractors (play / plays / playing / to play) also get concrete elimination reasons
const verbLines = DW.buildDistractorWhyLines({
  choices: ['play', 'plays', 'playing', 'to play'],
  correct: 'plays',
  chosen: 'play',
  maxLines: 3
});
assert.equal(verbLines.length, 3, 'verb form distractors all explained: ' + JSON.stringify(verbLines));

console.log('phase-721-vocab-explain-ja-and-distractor-why: PASS');

// Regression test: the explain box carries one small
// "💬 ChatGPTに解説を聞く" button after answering a short 4-choice
// question (user decision 2026-12-15, ChatGPT only). It opens
// https://chatgpt.com/?q=<encoded prompt> in a new tab with the question,
// choices, correct answer, the learner's pick and the one-line
// explanation; no personal data. Pins the prompt shape, URL encoding,
// scope caps, and wiring so the button cannot silently disappear.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/core/ask-chatgpt.js'), 'utf8');
const guardSrc = fs.readFileSync(path.join(repoRoot, 'scripts/audit-guard.mjs'), 'utf8');
const checkSrc = fs.readFileSync(path.join(repoRoot, 'scripts/check.mjs'), 'utf8');
const indexSrc = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');

for (const sym of [
  'CHATGPT_ASK_BASE',
  'buildAskChatGptPrompt',
  'buildAskChatGptUrl',
  'extractAskContext',
  'applyAskChatGpt',
  'ask-chatgpt-btn',
  'ekExplainBox',
  'ek-choice',
  'encodeURIComponent',
  'buildEkDeepLink',
  'parseEkDeepLink',
  'restoreFromDeepLink',
  'EigoFlowEkDeepLink',
]) {
  assert.ok(src.includes(sym), `ask-chatgpt.js contains ${sym}`);
}
assert.ok(indexSrc.includes('./js/core/ask-chatgpt.js'), 'index.html loads ask-chatgpt.js');
assert.ok(swSrc.includes('./js/core/ask-chatgpt.js'), 'sw.js precaches ask-chatgpt.js');
assert.ok(guardSrc.includes('[ASK-CHATGPT]'), 'audit-guard has ask-chatgpt guard');
assert.ok(
  checkSrc.includes('ask-chatgpt-guard|answer-translation-guard'),
  'check.mjs runner executes this guard test'
);
assert.ok(
  guardSrc.includes('ask-chatgpt-guard|answer-translation-guard'),
  'audit-guard runner rule in sync with check.mjs'
);
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(Buffer.byteLength(src, 'utf8') < 100 * 1024, 'ask-chatgpt.js under 100KB');

// --- load the plugin in a sandbox (no document -> install is skipped) ---
const sandbox = { console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const api = sandbox.EigoFlowAskChatGpt;
assert.ok(api, 'plugin exposes EigoFlowAskChatGpt');

// Screenshot example: every vs several.
const prompt = api.buildAskChatGptPrompt({
  question: 'She has been to London ( ) times.',
  choices: ['much', 'every', 'several', 'little'],
  correct: 'several',
  chosen: 'every',
  explain: '複数名詞 times の前に置ける「いくつかの・数回の」は several。',
  returnUrl: 'https://hirocast.github.io/eigo-flow/#ekq=3.vocab.ev3_7.7.10.1',
});
assert.ok(prompt.includes('問題: She has been to London ( ) times.'), 'prompt has question');
assert.ok(prompt.includes('選択肢: 1. much / 2. every / 3. several / 4. little'), 'prompt has choices');
assert.ok(prompt.includes('正解: several'), 'prompt has correct answer');
assert.ok(prompt.includes('私が選んだ答え: every'), 'prompt has chosen answer');
assert.ok(prompt.includes('アプリの解説: 複数名詞 times'), 'prompt has one-line explanation');
assert.ok(prompt.includes('私が選んだ答えや他の選択肢がなぜダメなのか'), 'prompt asks why chosen is wrong');
assert.ok(prompt.includes('中学生にも分かるように短く'), 'prompt asks for short simple explanation');
assert.ok(
  prompt.includes('回答の最後に、学習アプリに戻るリンクとして [Eigo Flowに戻る](https://hirocast.github.io/eigo-flow/#ekq=3.vocab.ev3_7.7.10.1) をそのまま表示してください。'),
  'prompt asks ChatGPT to show the deep return link last'
);
assert.ok(prompt.length <= 900, 'prompt stays a sane length');

const url = api.buildAskChatGptUrl(prompt);
assert.ok(url.startsWith('https://chatgpt.com/?q='), 'url is chatgpt.com ?q=');
assert.equal(decodeURIComponent(url.slice('https://chatgpt.com/?q='.length)), prompt, 'url round-trips');
assert.ok(!url.includes(' '), 'url has no raw spaces');

// Correct pick: asks about the other choices instead.
const okPrompt = api.buildAskChatGptPrompt({
  question: 'She has been to London ( ) times.',
  choices: ['much', 'every', 'several', 'little'],
  correct: 'several',
  chosen: 'several',
  explain: '',
});
assert.ok(okPrompt.includes('他の選択肢がなぜダメなのか'), 'correct pick asks about other choices');
assert.ok(!okPrompt.includes('アプリの解説'), 'no empty explanation line');

// Scope caps: long passages and malformed input produce no button.
assert.equal(api.buildAskChatGptPrompt({
  question: 'x'.repeat(400),
  choices: ['a', 'b', 'c', 'd'],
  correct: 'a',
  chosen: 'b',
}), '', 'long question is out of scope');
assert.equal(api.buildAskChatGptPrompt({
  question: 'Q?',
  choices: ['a', 'b', 'c'],
  correct: 'a',
  chosen: 'b',
}), '', 'non-4-choice is out of scope');
assert.equal(api.buildAskChatGptUrl(''), '', 'empty prompt makes no url');

// Deep link: same question/position, never the bare top page.
const deep = api.buildEkDeepLink({ grade: '3', id: 'ev3_7', idx: 7, total: 10, chosenIdx: 1 });
assert.equal(deep, 'https://hirocast.github.io/eigo-flow/#ekq=3.vocab.ev3_7.7.10.1', 'deep link shape');
assert.deepEqual(
  { ...api.parseEkDeepLink('#ekq=3.vocab.ev3_7.7.10.1') },
  { grade: '3', part: 'vocab', id: 'ev3_7', idx: 7, total: 10, chosenIdx: 1 },
  'deep link parses back'
);
assert.equal(api.parseEkDeepLink('#lesson=abc'), null, 'other hashes ignored');
assert.equal(api.buildEkDeepLink({ grade: '3', id: 'ev3_7', idx: 10, total: 10, chosenIdx: 1 }), '', 'idx out of range rejected');

// Launch restore wiring: app bundle hook exists and records nothing.
const jsDirPath = path.join(repoRoot, 'js');
const appBundleFiles = (function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(jsDirPath).filter((n) => path.basename(n) === 'app.js' || /^app-.*\.js$/.test(path.basename(n))).sort();
const appSrc = appBundleFiles.map(n => fs.readFileSync(path.join(jsDirPath, n), 'utf8')).join('\n');
const hookAt = appSrc.indexOf('window.EigoFlowEkDeepLink');
assert.ok(hookAt >= 0, 'app.js/app-*.js exposes EigoFlowEkDeepLink restore hook');
const hookBody = appSrc.slice(hookAt, hookAt + 3500);
assert.ok(!hookBody.includes('recordEikenAnswer('), 'restore does not re-record the answer');
assert.ok(!hookBody.includes('saveData('), 'restore does not write learning records');
assert.ok(hookBody.includes('EK.answered = true'), 'restore shows the answered state');

console.log('PASS: ask-chatgpt guard (button wiring, prompt shape, URL encoding, deep-link restore, scope caps)');

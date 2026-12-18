import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

function makeEl(tag, attrs, ...children) { attrs = attrs || {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    style: { cssText: attrs.style || '', display: '' },
    attrs: { ...attrs },
    children: [],
    disabled: Boolean(attrs.disabled),
    textContent: '',
    listeners: {},
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    addEventListener(type, fn) {
      this.listeners[type] = fn;
    },
    querySelectorAll() {
      return [];
    },
    click() {
      if (typeof attrs.onclick === 'function') attrs.onclick();
    }
  };
  for (const ch of children.flat()) {
    if (ch == null || ch === false) continue;
    if (typeof ch === 'string' || typeof ch === 'number') {
      node.textContent += String(ch);
      node.children.push(String(ch));
    } else {
      node.children.push(ch);
      if (ch.textContent) node.textContent += ch.textContent;
    }
  }
  return node;
}

function collectByTagOrClass(root, predicate, out = []) {
  if (!root || typeof root !== 'object') return out;
  if (predicate(root)) out.push(root);
  if (Array.isArray(root.children)) {
    for (const ch of root.children) collectByTagOrClass(ch, predicate, out);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 1. #733: Short slash sentence splitting, EN<->JA alignment, gloss & check persistence
// ---------------------------------------------------------------------------
{
  let saveCalls = 0;
  const kmStateObj = { readingSlashChecks: {}, readingSlashDone: {}, bridgeWordsDone: {}, bridgeGrammarDone: {} };
  const sandbox = {
    console,
    Math,
    Object,
    Array,
    String,
    Number,
    RegExp,
    JSON,
    __EIGO_FLOW_READONLY__: true,
    el: makeEl,
    data: { kumon: kmStateObj },
    saveData() { saveCalls += 1; },
    soundAllowed() { return false; },
    speak() {},
    document: { getElementById() { return null; } },
    window: null,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  vm.runInContext(read('js/data/core-banks.js'), sandbox);
  vm.runInContext(read('js/data/reading-passage-ja.js'), sandbox);
  vm.runInContext(read('js/vocab/reading-slash-flow.js'), sandbox);

  const flow = sandbox.EigoFlowReadingSlashFlow;
  assert.ok(flow && typeof flow.splitPassageSentences === 'function', 'splitPassageSentences exported');
  assert.ok(typeof flow.alignPassageJaMap === 'function', 'alignPassageJaMap exported');

  const er51 = sandbox.READING_BANK?.find((p) => p.id === 'er5_1') || sandbox.EIGO_READING_BANK?.find((p) => p.id === 'er5_1');
  const passage = er51?.passage || [
    'Welcome to Midori Library!',
    'Open: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.',
    'Closed: Mondays',
    'Notice: We have a new English book corner on the second floor. Students can borrow five books for two weeks. Please do not eat or drink in the library.'
  ].join('\n');
  const passageJa = (sandbox.EIGO_FLOW_READING_PASSAGE_JA && sandbox.EIGO_FLOW_READING_PASSAGE_JA.er5_1) || [
    'みどり図書館へようこそ！',
    '開館：火曜〜日曜 午前9時〜午後6時',
    '休館：月曜',
    'お知らせ：2階に新しい英語の本コーナーができました。生徒は5冊まで2週間借りられます。図書館内での飲食はご遠慮ください。'
  ].join('\n');

  const sents = flow.splitPassageSentences(passage);
  assert.ok(sents.some((s) => s.includes('9:00 a.m. to 6:00 p.m.')), 'a.m./p.m. must not split the hours line');
  assert.equal(sents.length, 6, 'Midori Library must split into 6 sentences');

  const jaMap = flow.alignPassageJaMap(passage, passageJa);
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  assert.equal(jaMap[norm('Welcome to Midori Library!')], 'みどり図書館へようこそ！');
  assert.equal(jaMap[norm('Open: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.')], '開館：火曜〜日曜 午前9時〜午後6時');
  assert.equal(jaMap[norm('Closed: Mondays')], '休館：月曜', 'Closed: Mondays must align without off-by-one shift');

  const shortSents = flow.buildShortSlashSentences(passage, [], null, 'er5_1');
  assert.equal(shortSents.length, 5, 'buildShortSlashSentences returns 5 sentences');
  const closedSent = shortSents.find((s) => /Closed:\s*Mondays/i.test(s.en));
  assert.ok(closedSent, 'Closed: Mondays included in short slash list');
  assert.ok(closedSent.chunkJa.includes('休館：月曜'), 'Closed: Mondays chunkJa must include 休館：月曜');
  assert.ok(!closedSent.chunkJa.includes('Closed: Mondays'), 'chunkJa must not fall back to raw English-only chunk');

  const panels1 = flow.buildReadingFlowPanels(
    { passageId: 'er5_1', passage, passageJa, bridgeWords: [] },
    makeEl('div'),
    { el: makeEl, kmState: () => kmStateObj, saveData: () => { saveCalls += 1; }, soundAllowed: () => false, grade: '5' }
  );
  const checkBtns1 = collectByTagOrClass(panels1.flowBar, (n) => n.tagName === 'BUTTON' && String(n.textContent).includes('前から訳せた'));
  assert.ok(checkBtns1.length >= 1, 'slash check buttons rendered');
  checkBtns1[0].click();
  assert.equal(kmStateObj.readingSlashChecks.er5_1[0], true, 'check persisted in readingSlashChecks');
  assert.equal(saveCalls, 0, 'saveData must not be called in readonly mode');

  const panels2 = flow.buildReadingFlowPanels(
    { passageId: 'er5_1', passage, passageJa, bridgeWords: [] },
    makeEl('div'),
    { el: makeEl, kmState: () => kmStateObj, saveData: () => { saveCalls += 1; }, soundAllowed: () => false, grade: '5' }
  );
  const checkBtns2 = collectByTagOrClass(panels2.flowBar, (n) => n.tagName === 'BUTTON' && String(n.textContent).includes('前から訳せた'));
  assert.equal(checkBtns2[0].disabled, true, 'first check button stays disabled on re-render');
  assert.ok(String(checkBtns2[0].textContent).includes('✅'), 'first check button keeps checked state');
}

// ---------------------------------------------------------------------------
// 2. #734: Pronunciation clinic initial playback/comparison & no-mic guidance
// ---------------------------------------------------------------------------
{
  const src = read('js/kumon/app-diag-clinic.js');
  assert.ok(src.includes('p734PronPlaybackGuide'), 'Pron clinic renders #p734PronPlaybackGuide');
  assert.ok(src.includes('録音した自分の声を再生して、お手本と聞き比べられます'), 'Guide explains playback and comparison');
  assert.ok(src.includes('マイクなしでも'), 'Guide explains no-mic ear-training path');
}

// ---------------------------------------------------------------------------
// 3. #735: Home screen folds secondary resume/queue cards under details toggle
// ---------------------------------------------------------------------------
{
  const src = read('js/home/app-focus-home-cards.js');
  assert.ok(src.includes('p735HomeMoreDetails'), 'Home mounts collapsible #p735HomeMoreDetails');
  assert.ok(src.includes('くわしい数字・続きから再開を見る'), 'Toggle label is learner-friendly');
  assert.ok(src.includes('p261-home-resume-card'), 'Folds secondary resume card inside toggle');
  assert.ok(src.includes('p597UpcomingQueue') || src.includes('qEl'), 'Folds upcoming queue inside toggle');
  const freezeHome = read('js/home/app-focus-home.js');
  assert.ok(freezeHome.length > 0 && !freezeHome.includes('p735HomeMoreDetails'), 'FREEZE js/home/app-focus-home.js remains untouched');
}

console.log('PASS phase-411-reopen-slash-pron-home-issue733-734-735');

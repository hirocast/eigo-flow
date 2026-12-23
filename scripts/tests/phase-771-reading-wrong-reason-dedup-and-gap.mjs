import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const fbSrc = fs.readFileSync('js/core/answer-feedback.js', 'utf8');
const cssSrc = fs.readFileSync('css/ux-polish.css', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 697, `version must be >= 697, got v${swV}`);

assert.ok(cssSrc.includes('#ekStageWrap[data-part="reading"][data-answered="1"] #ekExplainBox > :last-child'), 'ux-polish.css must trim trailing margin inside reading #ekExplainBox');

function makeEl(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: (attrs && attrs.id) || '',
    className: (attrs && attrs.class) || '',
    hidden: false,
    disabled: false,
    textContent: '',
    style: {},
    dataset: {},
    children: children.flat().filter(Boolean),
    classList: {
      add(c) { const s = new Set(String(node.className || '').split(/\s+/).filter(Boolean)); s.add(c); node.className = [...s].join(' '); }
    },
    addEventListener() {},
    append(...cs) { cs.flat().filter(Boolean).forEach((c) => this.children.push(c)); },
    appendChild(c) { if (c) this.children.push(c); return c; },
    insertBefore(n, r) { const i = this.children.indexOf(r); if (i >= 0) this.children.splice(i, 0, n); else this.children.push(n); return n; },
    replaceChildren(...cs) { this.children = cs.flat().filter(Boolean); },
    querySelector() { return null; }
  };
  const flat = children.flat().filter((c) => c != null);
  if (flat.length === 1 && typeof flat[0] === 'string') node.textContent = flat[0];
  return node;
}

function collectText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.children && node.children.length) return node.children.map(collectText).join('\n');
  return node.textContent || '';
}

const byId = {};
const getEl = (id) => (byId[id] || (byId[id] = makeEl('div', { id })));
const exBox = getEl('ekExplainBox');
const sb = {
  window: {},
  document: { getElementById: (id) => byId[id] || null },
  setTimeout: () => 0,
  clearTimeout: () => {},
  console
};
sb.window = sb;
sb.globalThis = sb;
sb.__EIGO_FLOW_READONLY__ = true;
vm.runInNewContext(fbSrc, sb);
sb.EigoFlowDistractorWhy = {
  buildChosenReadingWrongReason: () => '選んだ「Because they forgot the tent.」が×の理由：本文には put up a big blue tent とあり、テントは実際に立てているので逆の内容。'
};
vm.runInNewContext(recSrc, sb);

const appMock = {
  EK: { kind: 'part', partKey: 'reading', grade: '4', idx: 0, ok: 0, queue: [{}], answered: false, missed: [], wrongItems: [], wrongIds: [], okCount: 0, streak: 0, startTime: Date.now() },
  DATA: { settings: { sound: false, silentMode: true }, eiken: { history: [], weak: {} } },
  $: getEl,
  el: makeEl,
  sfx: { ok() {}, ng() {}, tap() {}, nudge() {} },
  saveData() {},
  applySettingsUI() {},
  renderHome() {},
  KUMON_UNITS: [],
  soundAllowed: () => false,
  speakNow() {},
  kmState: () => ({}),
  kmRecordSrs() {},
  kmRecordMistakeLog() {},
  recordStudyActivity() {},
  p104RecordFsrs() {},
  p106BuildLeechRescueBox: () => null,
  p108BuildHiddenCoreBox: () => null,
  stopEikenTimer() {},
  ekWeakMap: () => ({}),
  updateEikenHomeBadge() {},
  p98GetStdTimeMs: () => 45000,
  k13RecordReadingAction: () => null,
  k13EvaluateReadingClear: () => ({}),
  k13BuildStepBadgeRow: () => makeEl('div'),
  getLocalDateStr: () => '2026-12-23'
};
const depsMock = {
  buildEikenMistakeLogEntry: () => ({}),
  countGradeEikenWeak: () => 0,
  buildPostAnswerSpeakLines: (it) => [it.opts[it.ans]],
  ekFindRelatedUnit: () => null,
  p67LaunchConfetti() {},
  p67RecordConquered: () => 0,
  p315BuildListeningQuestionBanner: () => null
};
const recorder = sb.EigoFlowEikenAnswerRecorder.create(appMock, depsMock);

// Real er4_10a shuffled order where 「。4.」「。1.」 have NO space after Japanese period
const item = {
  id: 'er4_10a',
  _part: 'reading',
  q: 'Why was it difficult to put up the tent at first?',
  opts: ['Because they forgot the tent.', 'Because it was raining heavily.', 'Because the wind was strong.', 'Because Max ran away.'],
  ans: 2,
  exp: '【正解の理由】At first, it was a little difficult because the wind was strong とあるので正解。【バツの理由】0 Because it was raining heavily.：「天気が悪かった」という点で wind と取り違えさせるが、本文に雨は出てこない。2 Because Max ran away.：本文に出てくる犬の名前 Max を使ったひっかけ。Max は一緒に来ただけで、逃げたとは書かれていない。3 Because they forgot the tent.：本文には put up a big blue tent とあり、テントは実際に立てているので逆の内容。'
};

recorder.recordEikenAnswerBase(item, false, item.exp, 'Because they forgot the tent.');
const text = collectText(exBox);
const tentHits = (text.match(/テントは実際に立てているので逆の内容/g) || []).length;
assert.equal(tentHits, 1, `Chosen wrong reason must appear exactly once even with no space after 。, got ${tentHits}`);
assert.ok(text.includes('Because it was raining heavily.'), 'Other wrong option 1 must remain');
assert.ok(text.includes('Because Max ran away.'), 'Other wrong option 2 must remain');

console.log('PASS phase-771-reading-wrong-reason-dedup-and-gap');

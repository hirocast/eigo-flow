// Phase 755 behavior regression test:
// 1. Reading explanation card (#ekExplainBox) must NOT have a 148px empty blue band inside it;
//    sticky Next bar clearance lives on parent #ekStageWrap[data-part="reading"][data-answered="1"].
// 2. When a wrong reading option is chosen, its reason appears in the top point box and is
//    stripped from the lower 【バツの理由】 list while keeping the other wrong options' reasons.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const cssSrc = fs.readFileSync('css/ux-polish.css', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 682, 'expected version >= 682, got v' + swVer);

assert.ok(cssSrc.includes('#ekStageWrap[data-part="reading"][data-answered="1"]'), 'ux-polish.css must target #ekStageWrap for reading clearance');
assert.ok(cssSrc.includes('padding-bottom: 16px !important;'), 'ux-polish.css must reset #ekExplainBox padding-bottom to 16px');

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
const stageWrap = getEl('ekStageWrap');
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
sb.EigoFlowDistractorWhy = {
  buildChosenReadingWrongReason: () => '選んだ「Because it was raining heavily.」は『大雨だったから』。「天気が悪かった」という点で wind と取り違えさせるが、本文に雨は出てこない。'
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

const item = {
  id: 'er4_10a',
  _part: 'reading',
  q: 'Why was it difficult to put up the tent at first?',
  opts: ['Because it was raining heavily.', 'Because the wind was strong.', 'Because Max ran away.', 'Because they forgot the tent.'],
  ans: 1,
  exp: '【正解の理由】the wind was strong とあるので正解。【バツの理由】1. Because it was raining heavily.：「天気が悪かった」という点で wind と取り違えさせるが、本文に雨は出てこない。 3. Because Max ran away.：本文に出てくる犬の名前 Max を使ったひっかけ。 4. Because they forgot the tent.：逆の内容。'
};

recorder.recordEikenAnswerBase(item, false, item.exp, 'Because it was raining heavily.');

assert.equal(exBox.style.paddingBottom, '16px', '#ekExplainBox must have 16px paddingBottom (no empty blue band)');
assert.equal(stageWrap.style.paddingBottom, '148px', '#ekStageWrap must have 148px paddingBottom');

const fullText = collectText(exBox);
const rainReasonCount = (fullText.match(/本文に雨は出てこない/g) || []).length;
assert.equal(rainReasonCount, 1, `Chosen wrong reason must appear exactly once, got ${rainReasonCount}: ${fullText}`);
assert.ok(fullText.includes('Because Max ran away.'), 'Other wrong options must remain in 【バツの理由】');

console.log('PASS: phase-755-reading-explain-gap-and-dedup verified');

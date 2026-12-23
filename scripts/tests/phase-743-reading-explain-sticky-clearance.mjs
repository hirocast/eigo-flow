import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const recSrc = fs.readFileSync(path.join(root, 'js/eiken/eiken-answer-recorder.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(root, 'css/ux-polish.css'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version parity >= v668
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 668, 'expected version >= 668, got v' + swVer);

// 2. CSS clearance guard for reading explanation sticky Next bar (on parent wrap to avoid empty blue band inside #ekExplainBox)
assert.ok(
  cssSrc.includes('#ekStageWrap[data-part="reading"][data-answered="1"] {') &&
  cssSrc.includes('padding-bottom: calc(148px + env(safe-area-inset-bottom, 0px))'),
  'ux-polish.css must provide >=148px bottom clearance on reading #ekStageWrap'
);

// 3. Behavioral VM test: reading wrong answer sets 148px paddingBottom and places p676-reading-detail before audio/lockin controls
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
      add(c) {
        const set = new Set(String(node.className || '').split(/\s+/).filter(Boolean));
        set.add(c);
        node.className = Array.from(set).join(' ');
      }
    },
    addEventListener() {},
    append(...cs) { cs.flat().filter(Boolean).forEach((c) => this.children.push(c)); },
    appendChild(c) { if (c) this.children.push(c); return c; },
    insertBefore(newNode, refNode) {
      const i = this.children.indexOf(refNode);
      if (i >= 0) this.children.splice(i, 0, newNode);
      else this.children.push(newNode);
      return newNode;
    },
    replaceChildren(...cs) { this.children = cs.flat().filter(Boolean); },
    querySelector(sel) {
      const classes = sel.split(',').map((s) => s.trim().replace(/^\./, ''));
      for (const c of this.children) {
        if (c && typeof c === 'object') {
          const list = String(c.className || '').split(/\s+/);
          if (classes.some((cl) => list.includes(cl))) return c;
        }
      }
      return null;
    }
  };
  return node;
}

const exBox = makeEl('div', { id: 'ekExplainBox' });
const stageWrap = makeEl('div', { id: 'ekStageWrap' });
const btnNext = makeEl('button', { id: 'btnEkNext' });
const stickyBar = makeEl('div', { id: 'ekNextStickyBar' });
const playBody = makeEl('div', { id: 'ekPlayBody' });
const byId = { ekExplainBox: exBox, ekStageWrap: stageWrap, btnEkNext: btnNext, ekNextStickyBar: stickyBar, ekPlayBody: playBody };
const getEl = (id) => (byId[id] || (byId[id] = makeEl('div', { id })));

const sb = {
  window: {},
  document: { getElementById: (id) => byId[id] || null },
  setTimeout: () => 0,
  clearTimeout: () => {},
  console
};
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(recSrc, sb);

const appMock = {
  EK: { grade: '4', idx: 0, ok: 0, queue: [{}], answered: false, missed: [], wrongItems: [], wrongIds: [], okCount: 0, streak: 0, startTime: Date.now() },
  DATA: { settings: {}, eiken: { history: [], weak: {} } },
  $: getEl,
  el: makeEl,
  sfx: { ok() {}, ng() {}, tap() {}, nudge() {} },
  saveData() {},
  applySettingsUI() {},
  renderHome() {},
  KUMON_UNITS: [],
  soundAllowed: () => true,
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

const readItem = {
  id: 'er4_hannah_1',
  _part: 'reading',
  q: 'What did Hannah do yesterday?',
  opts: ['She went to the park.', 'She studied math.', 'She visited Kyoto.', 'She cooked dinner.'],
  ans: 0,
  exp: '本文に I went to the park with my sister yesterday. とあります。',
  evidence: 'I went to the park with my sister yesterday.'
};

recorder.recordEikenAnswerBase(readItem, false, readItem.exp, 'She studied math.');

assert.equal(exBox.style.paddingBottom, '16px', 'Reading #ekExplainBox must keep compact 16px paddingBottom (no blue empty band)');
assert.equal(stageWrap.style.paddingBottom, '148px', 'Reading #ekStageWrap must set 148px paddingBottom for sticky Next bar clearance');
const idxDetail = exBox.children.findIndex((c) => String((c && c.className) || '').includes('p676-reading-detail'));
const idxAudio = exBox.children.findIndex((c) => String((c && c.className) || '').includes('ek-explain-audio-btn'));
const idxLock = exBox.children.findIndex((c) => String((c && c.className) || '').includes('ek-lockin-box'));
assert.ok(idxDetail >= 0, 'p676-reading-detail must be rendered');
assert.ok(idxAudio > idxDetail, 'Audio replay button must appear AFTER reading distractor detail (not mid-explanation)');
assert.ok(idxLock > idxDetail, 'Optional typing lockin box must appear AFTER reading distractor detail');

console.log('PASS: phase-743-reading-explain-sticky-clearance verified');

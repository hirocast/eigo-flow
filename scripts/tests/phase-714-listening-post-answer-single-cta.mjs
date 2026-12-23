import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swVer = Number((fs.readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((fs.readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.equal(swVer, appVer, 'sw/app version mismatch');
assert.ok(swVer >= 641, `expected >= v641, got v${swVer}`);

const css = fs.readFileSync('css/ux-polish.css', 'utf8');
assert.ok(css.includes('#ekStageWrap[data-part="listening"] #ekExplainBox') && css.includes('scroll-margin-top: 240px'), 'listening explain box must reserve 240px top clearance so question remains visible');

function mkEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    open: Boolean(attrs.open),
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    style: {},
    dataset: {},
    textContent: '',
    children: [],
    appendChild(c) { if (c != null && c !== false) this.children.push(c); return c; },
    append(...cs) { cs.forEach((c) => { if (c != null && c !== false) this.children.push(c); }); },
    replaceChildren(...cs) { this.children = cs.filter((c) => c != null && c !== false); },
    addEventListener() {},
    scrollIntoView() {},
    focus() {},
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of (n.children || [])) {
          const ok = sel.startsWith('.') ? (' ' + (c.className || '') + ' ').includes(' ' + sel.slice(1) + ' ') : c.tagName === sel.toUpperCase();
          if (ok) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  };
  const flat = [];
  const push = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(push); else flat.push(c); };
  children.forEach(push);
  if (flat.length && flat.every((x) => typeof x === 'string' || typeof x === 'number')) node.textContent = flat.join('');
  else flat.forEach((x) => node.children.push(typeof x === 'string' || typeof x === 'number' ? mkEl('#text', {}, String(x)) : x));
  return node;
}

const dom = {
  ekExplainBox: mkEl('div', { id: 'ekExplainBox' }),
  btnEkNext: mkEl('button', { id: 'btnEkNext' }),
  ekNextStickyBar: mkEl('div', { id: 'ekNextStickyBar' }),
  ekStageWrap: mkEl('div', { id: 'ekStageWrap' }),
  ekPlayBody: mkEl('div', { id: 'ekPlayBody' }),
};
const sandbox = {
  window: null,
  globalThis: null,
  document: { getElementById: (id) => dom[id] || null },
  setTimeout: () => 0,
  clearTimeout() {},
  Date,
  Math,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'), sandbox);

const app = {
  EK: { grade: '5', part: 'listening', idx: 1, queue: [{}, {}], ok: 1, ng: 0, missed: [], answered: false, qStartAt: Date.now() - 3000 },
  DATA: { stats: { todayCount: 1, totalSolved: 1 }, settings: {} },
  $: (id) => dom[id] || (dom[id] = mkEl("div", { id })),
  el: (tag, attrs, ...cs) => mkEl(tag, attrs || {}, ...cs),
  saveData() {},
  sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
  soundAllowed: () => true,
  speakNow() {},
  stopSpeech() {},
  kmState: () => ({ dailyHistory: {} }),
  getLocalDateStr: () => '2026-12-23',
  ekWeakMap: () => ({}),
  p111OpenSentenceDictationModal() {},
  ekFindRelatedUnit: () => null,
  KUMON_UNITS: [],
  p104RecordFsrs: () => null,
  p98GetStdTimeMs: () => 10000,
  stopEikenTimer() {},
  kmRecordMistakeLog() {},
  recordStudyActivity() {},
  updateEikenHomeBadge() {},
  p106BuildLeechRescueBox: () => null,
  p108BuildHiddenCoreBox: () => null,
  kmRecordSrs() {},
  applySettingsUI() {},
  renderHome() {},
};
const rec = sandbox.EigoFlowEikenAnswerRecorder.create(app, {
  buildEikenMistakeLogEntry: () => ({}),
  countGradeEikenWeak: () => 0,
  buildPostAnswerSpeakLines: (it) => Array.isArray(it.audio) ? it.audio : [],
  ekFindRelatedUnit: () => null,
  p67LaunchConfetti() {},
  p67RecordConquered: () => 0,
  p315BuildListeningQuestionBanner: () => null,
});
const item = {
  id: 'el5_1',
  _part: 'listening',
  script: 'A: What time do you eat dinner, Ken?\nB: I usually eat dinner at seven.\nQ: What time does Ken eat dinner?',
  audio: ['What time do you eat dinner, Ken?', 'I usually eat dinner at seven.'],
  opts: ['At six', 'At seven', 'At eight', 'At nine'],
  ans: 1,
  exp: 'at seven（7時）と言っています。',
};

rec.recordEikenAnswerBase(item, false, item.exp, 'At six');

const ex = dom.ekExplainBox;
const directDict = ex.children.some((c) => (' ' + (c.className || '') + ' ').includes(' p714-lis-dict-btn '));
const directLock = ex.children.some((c) => (' ' + (c.className || '') + ' ').includes(' ek-lockin-box '));
assert.equal(directDict, false, 'dictation button must NOT be a direct top-level child of #ekExplainBox');
assert.equal(directLock, false, 'lock-in typing box must NOT be a direct top-level child of #ekExplainBox on listening');

const extraDetails = ex.querySelector('.p714-lis-extra-details');
assert.ok(extraDetails && extraDetails.tagName === 'DETAILS', 'optional listening practices must be grouped in a <details> element');
assert.equal(extraDetails.open, false, 'optional listening practices <details> must be collapsed by default');
assert.ok(extraDetails.querySelector('.p714-lis-dict-btn'), 'dictation button must exist inside collapsed details');
assert.ok(extraDetails.querySelector('.ek-lockin-box'), 'lock-in typing box must exist inside collapsed details');
assert.ok(ex.querySelector('.ek-explain-audio-row'), 'replay dialogue audio button must remain visible as part of explanation');
assert.equal(dom.btnEkNext.hidden, false, 'single primary Next button must be visible');

console.log('PASS: phase-714-listening-post-answer-single-cta');

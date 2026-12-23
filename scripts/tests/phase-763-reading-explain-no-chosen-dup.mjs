#!/usr/bin/env node
/**
 * Phase 763: Reading explanation must not duplicate the chosen wrong option's reason
 * between the initial point box (.p256-reading-point-box) and the expanded detail (.p676-reading-detail).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const dwSrc = fs.readFileSync('js/core/distractor-why.js', 'utf8');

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
        const s = new Set(String(node.className || '').split(/\s+/).filter(Boolean));
        s.add(c);
        node.className = [...s].join(' ');
      }
    },
    addEventListener() {},
    append(...cs) { cs.flat().filter(Boolean).forEach((c) => this.children.push(c)); },
    appendChild(c) { if (c) this.children.push(c); return c; },
    insertBefore(n, r) {
      const i = this.children.indexOf(r);
      if (i >= 0) this.children.splice(i, 0, n);
      else this.children.push(n);
      return n;
    },
    replaceChildren(...cs) { this.children = cs.flat().filter(Boolean); },
    querySelector(sel) {
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      for (const c of this.children) {
        if (typeof c === 'object' && c) {
          if (cls && String(c.className || '').split(/\s+/).includes(cls)) return c;
          if (c.querySelector) {
            const f = c.querySelector(sel);
            if (f) return f;
          }
        }
      }
      return null;
    }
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
  document: { getElementById: (id) => byId[id] || null, readyState: 'loading', addEventListener() {} },
  setTimeout: () => 0,
  clearTimeout: () => {},
  console
};
sb.window = sb;
sb.globalThis = sb;
sb.__EIGO_FLOW_READONLY__ = true;
vm.runInNewContext(dwSrc, sb);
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
  k13ShowReadingRevengeNotice() {},
  k13RenderStepBar() {},
  k13BuildStepBadgeRow: () => makeEl('div'),
  getLocalDateStr: () => '2026-12-23',
  p148BuildFactBasedGrowthLine: () => '',
  p586RecordMasteredPoint() {}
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
  id: 'er4_hannah_q1',
  _part: 'reading',
  passage: 'Dear Yuta, I am sorry I could not visit you today. Strong wind stopped my train at the station.',
  q: 'Why did Hannah write this letter to Yuta?',
  opts: [
    'Because it was raining heavily.',
    'Because she missed the bus.',
    'Because strong wind stopped her train.',
    'Because she was sick.'
  ],
  ans: 2,
  exp: '【正解の理由】Strong wind stopped my train とある。【バツの理由】1. Because it was raining heavily.：「天気が悪かった」という点で wind と取り違えさせるが、本文に雨は出てこない。 2. Because she missed the bus.：バスではなく電車。 4. Because she was sick.：病気の記述はない。'
};

// 1. Wrong answer: chosen option appears in initial point box, NOT in .p676-reading-detail
recorder.recordEikenAnswerBase(item, false, item.exp, 'Because it was raining heavily.');
const pointBox = exBox.querySelector('.p256-reading-point-box');
const detailBox = exBox.querySelector('.p676-reading-detail');
assert.ok(pointBox, 'initial point box must exist');
assert.ok(collectText(pointBox).includes('Because it was raining heavily.'), 'initial point box must explain the chosen wrong option');
assert.ok(detailBox, 'expanded reading detail box must exist for the remaining distractors');
const detailText = collectText(detailBox);
assert.ok(!detailText.includes('Because it was raining heavily.'), 'chosen wrong option must be excluded from .p676-reading-detail');
assert.ok(detailText.includes('Because she missed the bus.'), 'unchosen wrong option 2 must remain in .p676-reading-detail');
assert.ok(detailText.includes('Because she was sick.'), 'unchosen wrong option 4 must remain in .p676-reading-detail');

// 2. Correct answer: all 3 wrong options remain in .p676-reading-detail
exBox.replaceChildren();
recorder.recordEikenAnswerBase(item, true, item.exp, 'Because strong wind stopped her train.');
const detailOk = exBox.querySelector('.p676-reading-detail');
assert.ok(detailOk, 'reading detail box must exist on correct answer');
const detailOkText = collectText(detailOk);
assert.ok(detailOkText.includes('Because it was raining heavily.'), 'correct answer must still list all wrong options');
assert.ok(detailOkText.includes('Because she missed the bus.'), 'correct answer must still list option 2');
assert.ok(detailOkText.includes('Because she was sick.'), 'correct answer must still list option 4');

console.log('PASS phase-763-reading-explain-no-chosen-dup');

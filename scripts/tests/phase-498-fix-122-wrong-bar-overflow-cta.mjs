import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const recSrc = fs.readFileSync(path.join(root, 'js/eiken/eiken-answer-recorder.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

function makeNode(tag, attrs = {}) {
  const n = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: '',
    hidden: !!attrs.hidden,
    disabled: false,
    open: !!attrs.open,
    style: { cssText: attrs.style || '' },
    dataset: {},
    attrs: {},
    children: [],
    parentNode: null,
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener() {},
    appendChild(ch) {
      if (ch && typeof ch === 'object') { ch.parentNode = this; this.children.push(ch); }
      return ch;
    },
    append(...list) { list.forEach(c => this.appendChild(c)); },
    replaceChildren(...list) { this.children = []; this.append(...list); },
    classList: { add() {}, remove() {}, toggle() {} },
    remove() {
      if (this.parentNode) {
        const i = this.parentNode.children.indexOf(this);
        if (i >= 0) this.parentNode.children.splice(i, 1);
        this.parentNode = null;
      }
    },
    querySelector(sel) {
      const walk = (node) => {
        for (const ch of (node.children || [])) {
          if (sel.startsWith('.') && String(ch.className || '').split(/\s+/).includes(sel.slice(1))) return ch;
          if (sel.startsWith('#') && ch.id === sel.slice(1)) return ch;
          const hit = walk(ch);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this);
    }
  };
  return n;
}

const el = (tag, attrs, ...children) => {
  const n = makeNode(tag, attrs || {});
  children.flat().forEach(c => {
    if (c && typeof c === 'object') n.appendChild(c);
    else if (c != null) n.textContent += String(c);
  });
  return n;
};

const ekNextStickyBar = makeNode('div', { id: 'ekNextStickyBar', hidden: true });
const btnEkNext = makeNode('button', { id: 'btnEkNext', hidden: true });
ekNextStickyBar.appendChild(btnEkNext);
const ekExplainBox = makeNode('div', { id: 'ekExplainBox', hidden: true });
const ekStageWrap = makeNode('div', { id: 'ekStageWrap' });
const ekOkCnt = makeNode('span', { id: 'ekOkCnt' });
const ekNgCnt = makeNode('span', { id: 'ekNgCnt' });
const nodes = { ekNextStickyBar, btnEkNext, ekExplainBox, ekStageWrap, ekOkCnt, ekNgCnt };

const doc = {
  getElementById(id) {
    if (nodes[id]) return nodes[id];
    return ekNextStickyBar.querySelector('#' + id) || ekExplainBox.querySelector('#' + id);
  },
  createElement(tag) { return makeNode(tag); },
  querySelector() { return null; }
};

const sandbox = { window: null, document: doc, console, setTimeout: () => 0, clearTimeout: () => {} };
sandbox.window = sandbox;
vm.runInNewContext(recSrc, sandbox);

const weakMap = {};
const ksObj = { targetGrade: '5', eikenWeak: weakMap, eikenSolved: {}, mistakeLog: [], srsMap: {}, fsrsMap: {} };
const app = {
  getLocalDateStr: () => '2026-12-19',
  KUMON_UNITS: [],
  $: id => doc.getElementById(id),
  el,
  sfx: { ok() {}, ng() {}, tap() {}, nudge() {} },
  soundAllowed: () => false,
  speakNow() {},
  saveData() {},
  applySettingsUI() {},
  renderHome() {},
  kmState: () => ksObj,
  kmRecordMistakeLog() {},
  recordStudyActivity() {},
  p104RecordFsrs() {},
  p106BuildLeechRescueBox: () => null,
  kmRecordSrs() {},
  p108BuildHiddenCoreBox: () => null,
  stopEikenTimer() {},
  ekWeakMap: () => weakMap,
  updateEikenHomeBadge() {},
  p98GetStdTimeMs: () => 15000,
  EK: {
    grade: '5', kind: 'part', partKey: 'listening', idx: 0, ok: 0, ng: 0, missed: [],
    qStartAt: Date.now() - 4000,
    queue: [{ id: 'el5_test', _part: 'listening', opts: ['At noon.', 'In the park.'], ans: 0, script: 'A: When is lunch?\nB: At noon.', exp: '昼食は正午です。' }]
  }
};

const deps = {
  buildEikenMistakeLogEntry: () => ({}),
  countGradeEikenWeak: () => 0,
  buildPostAnswerSpeakLines: () => ['At noon.'],
  ekFindRelatedUnit: () => null,
  p67LaunchConfetti: () => {},
  p67RecordConquered: () => {},
  p315BuildListeningQuestionBanner: () => null
};
const { recordEikenAnswerBase } = sandbox.EigoFlowEikenAnswerRecorder.create(app, deps);
recordEikenAnswerBase(app.EK.queue[0], false, '昼食は正午です。', 'In the park.');

const skipBtn = doc.getElementById('btnEkSkipFix');
const backBtn = doc.getElementById('ekFixPromptBanner');
assert.ok(skipBtn && skipBtn.className.includes('btn primary'), '#122: skip/next button must remain the single primary CTA');
assert.ok(backBtn, '#122: secondary back-to-choices button must exist');
assert.ok(/width:\s*auto/.test(backBtn.style.cssText) && /max-width:\s*100%/.test(backBtn.style.cssText), '#122: #ekFixPromptBanner must stay within card width');
assert.ok(/background:\s*transparent/.test(backBtn.style.cssText) && /box-shadow:\s*none/.test(backBtn.style.cssText), '#122: #ekFixPromptBanner must use quiet secondary styling');

const lockDetails = ekExplainBox.querySelector('.p122-lockin-details');
assert.ok(lockDetails && lockDetails.tagName === 'DETAILS' && !lockDetails.open, '#122: optional typing lock-in box must be collapsed by default');
assert.ok(ekExplainBox.querySelector('.ek-lockin-input'), '#122: typing input remains available inside collapsed details');

// CSS guards against horizontal overflow
assert.match(cssSrc, /#ekStageWrap:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar\s*\{[^}]*max-width:\s*100%;[^}]*overflow:\s*hidden;/s,
  '#122: #ekNextStickyBar must constrain width and prevent horizontal overflow');
assert.match(cssSrc, /#ekStageWrap:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar\s+#ekFixPromptBanner\s*\{[^}]*width:\s*auto\s*!important;[^}]*box-shadow:\s*none\s*!important;/s,
  '#122: #ekFixPromptBanner CSS must override .ek-next-sticky-bar .btn width:100%');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v?(\d+)['"]/) || [])[1] || 0);
assert.ok(swVer >= 441 && swVer === appVer, `Version parity check failed (sw=v${swVer}, app=v${appVer})`);

console.log(`PASS #122: post-wrong sticky bar stays inside card with single primary CTA & collapsed optional typing (v${swVer})`);

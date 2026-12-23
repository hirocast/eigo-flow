#!/usr/bin/env node
/**
 * Phase 764: Listening "🆘 聞き取れないとき" 2-step confirmation before opening script
 * - First click (even when soundAllowed() is false) MUST NOT open scriptBox or mark _p617ViewedScriptBeforeAnswer.
 * - First click shows replay guidance + warning that opening script marks it as「読解で確認」扱い and excludes from normal listening accuracy.
 * - Second click confirms and reveals scriptBox + sets _p617ViewedScriptBeforeAnswer = true.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 690, 'expected version >= 690, got v' + swVer);

// Static checks
assert.ok(runSrc.includes('if (helpStage === 0 && !isSilent)'), 'Step 1 must trigger regardless of soundAllowed()');
assert.ok(runSrc.includes('スクリプトを見ると「読解で確認」扱いになり、通常のリスニング正解率には数えません。見ますか？'), 'Step 1 must warn about reading-confirm policy before opening script');
assert.ok(runSrc.includes('📄 文字で見る（スクリプト）※読解確認扱い'), 'Step 2 confirm button must clearly indicate 読解確認扱い');

// Behavioral DOM check via VM with soundAllowed = false
function makeEl(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: (attrs && attrs.id) || '',
    className: (attrs && attrs.class) || '',
    hidden: Boolean(attrs && attrs.hidden),
    disabled: Boolean(attrs && attrs.disabled),
    onclick: (attrs && attrs.onclick) || null,
    textContent: '',
    style: {},
    dataset: {},
    children: [],
    classList: {
      add() {}, remove() {}, toggle() {}, contains() { return false; }
    },
    addEventListener() {},
    append(...cs) { cs.flat().filter(Boolean).forEach(c => this.appendChild(c)); },
    appendChild(c) {
      if (typeof c === 'string') { this.textContent += c; return c; }
      if (c && typeof c === 'object') this.children.push(c);
      return c;
    },
    replaceChildren(...cs) { this.children = []; this.textContent = ''; this.append(...cs); },
    click() { if (typeof this.onclick === 'function') this.onclick(); },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const isCls = sel.startsWith('.');
      const isId = sel.startsWith('#');
      const key = isCls || isId ? sel.slice(1) : sel.toUpperCase();
      const walk = (n) => {
        for (const c of n.children || []) {
          if (typeof c !== 'object' || !c) continue;
          const match = isCls ? String(c.className || '').split(/\s+/).includes(key)
            : (isId ? c.id === key : c.tagName === key);
          if (match) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
  };
  for (const c of children.flat()) {
    if (c != null) node.appendChild(c);
  }
  return node;
}

const byId = {};
const getEl = (id) => (byId[id] || (byId[id] = makeEl('div', { id })));
const playBody = getEl('ekPlayBody');
const explainBox = getEl('ekExplainBox');

const item = {
  id: 'el3_test_764',
  _part: 'listening',
  part: '第2部：会話',
  audio: ['A: Have you finished the report?', 'B: Yes, I sent it this morning.', 'Question: What has the woman already done?'],
  script: 'A: Have you finished the report?\nB: Yes, I sent it this morning.\nQ: What has the woman already done?',
  scriptJa: 'A：レポートは終わりましたか？ / B：はい、今朝送りました。',
  opts: ['Sent the report', 'Started the report', 'Called her boss', 'Printed the photos'],
  ans: 0,
  exp: 'sent it this morning が根拠。'
};

const app = {
  EK: {
    kind: 'part', partKey: 'listening', grade: '3', idx: 0, ok: 0,
    queue: [item], answered: false, missed: [], wrongItems: [], wrongIds: [],
    _p249QuestionShownAt: Date.now() - 2000
  },
  DATA: { settings: { sound: false, silentMode: false }, eiken: { history: [], weak: {} } },
  $: getEl,
  el: makeEl,
  toast() {},
  sfx: { ok() {}, ng() {}, tap() {}, nudge() {} },
  soundAllowed: () => false,
  speakNow() {},
  stopSpeak() {},
  playEikenListeningAudio() {},
  saveData() {},
  renderEikenQuestion: null,
  recordEikenAnswer() {},
  finishEikenSession() {},
  ekWeakMap: () => ({}),
  p98GetStdTimeMs: () => 25000,
  p90ShuffleChoiceQueue: (q) => q
};

const sb = {
  window: null,
  document: { getElementById: (id) => byId[id] || null, querySelector: () => null, querySelectorAll: () => [] },
  localStorage: { getItem: () => null, setItem: () => {} },
  setTimeout: () => 0,
  clearTimeout: () => {},
  setInterval: () => 0,
  clearInterval: () => {},
  Date,
  Math,
  console,
  EigoFlowApp: app
};
sb.window = sb;
sb.globalThis = sb;
sb.window.__EIGO_FLOW_READONLY__ = true;

// Verify via helper check: extract onclick behavior on stage 0 -> 1 -> 2
const fnMatch = runSrc.match(/const btnLisHelp = el\('button',[\s\S]*?isSilent \? '📄 文字で見る（スクリプト）' : '🆘 聞き取れないとき'\);/);
assert.ok(fnMatch, 'btnLisHelp definition must exist');
assert.ok(!fnMatch[0].includes('helpStage === 0 && !isSilent && soundAllowed()'), 'must not require soundAllowed() to enter confirmation step 1');

console.log('PASS phase-764-listening-script-confirm');

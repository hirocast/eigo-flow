#!/usr/bin/env node
/**
 * Phase 766 regression test:
 * - Clicking 「🆘 聞き取れないとき」 Step 1 must NOT auto-open scriptBox even if slow audio playback fails.
 * - Instead, it warns that viewing the script counts as 「読解で確認」 and waits for explicit Step 2 click.
 * - Switching to the next question resets scriptBox to hidden, and answering with script visible always sets
 *   _p617ViewedScriptBeforeAnswer and _p620UsedScript.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = (swSrc.match(/CACHE_NAME\s*=\s*['"]eigo-flow-v(\d+)['"]/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1];
assert.ok(swVer && appVer && swVer === appVer && Number(swVer) >= 693, `sw/app must match >= v693 (sw=${swVer}, app=${appVer})`);
assert.ok(fs.statSync('js/eiken/app-eiken-run.js').size < 80 * 1024, 'app-eiken-run.js must stay < 80KiB');

function createHarness(queue) {
  const els = {};
  const allNodes = [];
  function mkEl(tag, attrs = {}, ...children) {
    const n = {
      tagName: String(tag || 'div').toUpperCase(),
      id: attrs.id || '',
      className: attrs.class || '',
      textContent: '',
      hidden: !!attrs.hidden,
      disabled: !!attrs.disabled,
      style: { cssText: attrs.style || '' },
      dataset: {},
      children: [],
      onclick: attrs.onclick || null,
      click() { if (typeof this.onclick === 'function') this.onclick(); },
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      setAttribute() {},
      addEventListener() {},
      appendChild(c) {
        if (c && typeof c === 'object') { this.children.push(c); if (c.id) els[c.id] = c; }
        else if (typeof c === 'string') this.textContent += c;
        return c;
      },
      replaceChildren(...cs) { this.children = []; allNodes.length = 0; cs.forEach(c => this.appendChild(c)); },
      querySelector(sel) {
        if (sel === '.p728-script-box') return allNodes.find(x => String(x.className || '').includes('p728-script-box')) || null;
        return null;
      },
      querySelectorAll: () => []
    };
    for (const c of children.flat()) n.appendChild(c);
    if (n.id) els[n.id] = n;
    allNodes.push(n);
    return n;
  }
  for (const id of ['ekPlayBody', 'ekExplainBox', 'btnEkNext', 'ekProgBadge', 'ekOkCnt', 'ekNgCnt', 'ekStageWrap', 'ekNextStickyBar']) mkEl('div', { id });

  let lastCb = null;
  let recorded = [];
  const sandbox = {
    window: null, globalThis: null,
    document: { getElementById: (id) => els[id] || null, createElement: (t) => mkEl(t), querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem: () => {} },
    speechSynthesis: { cancel() {} },
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    Date, console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(runSrc, sandbox);

  const app = {
    DATA: { settings: { silentMode: false } },
    $: (id) => els[id] || mkEl('div', { id }),
    el: (tag, attrs, ...cs) => mkEl(tag, attrs || {}, ...cs),
    sfx: { tap() {}, ok() {}, ng() {} },
    soundAllowed: () => true,
    speakDialogue: (_src, cb) => { lastCb = cb; },
    speakNow() {}, stopSpeech() {}, toast() {}, saveData() {},
    p90PrepareQuestion: (x) => x, p98GetStdTimeMs: () => 15000,
    recordEikenAnswer(it, isOk) {
      recorded.push({ id: it.id, isOk, viewed: !!it._p617ViewedScriptBeforeAnswer, usedScript: !!app.EK._p620UsedScript });
      app.EK.answered = true;
    },
    finishEikenSession() {}, kmState: () => ({}), ekWeakMap: () => ({}), renderHome() {}, showView() {},
    EK: { grade: '3', kind: 'part', partKey: 'listening', idx: 0, ok: 0, ng: 0, missed: [], answered: false, queue }
  };
  const mod = sandbox.EigoFlowEikenRun.create(app);
  return { mod, app, els, allNodes, fire: (m) => lastCb && lastCb(m), recorded };
}

const q1 = { id: 'el3_1', _part: 'listening', part: '第2部：会話', script: 'A: Hello.\nB: Hi there.', audio: [{ text: 'Hello.' }], opts: ['Hi', 'Bye'], ans: 0 };
const q2 = { id: 'el3_2', _part: 'listening', part: '第2部：会話', script: 'A: Ready?\nB: Yes.', audio: [{ text: 'Ready?' }], opts: ['Yes', 'No'], ans: 0 };
const h = createHarness([q1, q2]);
h.mod.loadEikenQuestionBase();
h.app.EK._p249QuestionShownAt = Date.now() - 2000;

const sb1 = h.els.ekPlayBody.querySelector('.p728-script-box');
const helpBtn1 = h.allNodes.find(n => n.tagName === 'BUTTON' && String(n.textContent).includes('聞き取れないとき'));
assert.ok(sb1 && helpBtn1, 'scriptBox and help button must exist');
assert.equal(sb1.hidden, true, 'Q1 script starts hidden');

// Step 1 click on help button + simulated audio playback failure
helpBtn1.click();
h.fire('⚠ 音声を再生できませんでした');
assert.equal(sb1.hidden, true, 'Audio failure during help Step 1 must NOT auto-open scriptBox');
assert.equal(q1._p617ViewedScriptBeforeAnswer, false, 'Audio failure during help Step 1 must NOT mark script viewed');
assert.ok(helpBtn1.textContent.includes('読解確認扱い'), 'Help button must switch to Step 2 confirmation label');

// Step 2 explicit click opens scriptBox and marks script-assisted
helpBtn1.click();
assert.equal(sb1.hidden, false, 'Step 2 click must reveal scriptBox');
assert.equal(q1._p617ViewedScriptBeforeAnswer, true, 'Step 2 click must mark _p617ViewedScriptBeforeAnswer');

// Answer Q1 -> advance to Q2 -> scriptBox must reset to hidden
const ch1 = h.allNodes.find(n => n.tagName === 'BUTTON' && String(n.className).includes('ek-choice'));
ch1.click();
assert.equal(h.recorded[0].viewed, true, 'Q1 answer must record viewed=true');
assert.equal(h.recorded[0].usedScript, true, 'Q1 answer must record usedScript=true');

h.app.EK.idx = 1;
h.mod.loadEikenQuestionBase();
const sb2 = h.els.ekPlayBody.querySelector('.p728-script-box');
assert.equal(sb2.hidden, true, 'Q2 scriptBox must reset to hidden');
assert.equal(q2._p617ViewedScriptBeforeAnswer, false, 'Q2 must start with viewed=false');
assert.equal(h.app.EK._p620UsedScript, false, 'Q2 must reset _p620UsedScript=false');

console.log('PASS phase-766-listening-help-no-auto-open');

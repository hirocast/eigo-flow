import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const feedbackJs = fs.readFileSync('js/core/answer-feedback.js', 'utf8');
const vocabJs = fs.readFileSync('js/vocab/study-vocab.js', 'utf8');
const hubsJs = fs.readFileSync('js/home/entry-hubs.js', 'utf8');
const autoNavJs = fs.readFileSync('js/home/auto-nav-plugins.js', 'utf8');
const stylesCss = fs.readFileSync('css/styles.css', 'utf8');

function makeEl(tag, rawAttrs, ...children) {
  const attrs = rawAttrs || {};
  const listeners = {};
  const clsSet = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    dataset: {},
    style: {},
    hidden: !!attrs.hidden,
    disabled: !!attrs.disabled,
    children: [],
    parentNode: null,
    get className() { return [...clsSet].join(' '); },
    set className(v) { clsSet.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach(c => clsSet.add(c)); },
    classList: {
      add: (...cs) => cs.forEach(c => clsSet.add(c)),
      remove: (...cs) => cs.forEach(c => clsSet.delete(c)),
      toggle: (c, f) => (f === undefined ? (clsSet.has(c) ? clsSet.delete(c) : clsSet.add(c)) : (f ? clsSet.add(c) : clsSet.delete(c))),
      contains: (c) => clsSet.has(c)
    },
    get textContent() {
      if (this._text !== undefined) return this._text;
      return this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; },
    setAttribute(k, v) { if (k === 'id') this.id = v; if (k === 'class') this.className = v; if (k.startsWith('data-')) this.dataset[k.slice(5)] = v; this['_' + k] = v; },
    getAttribute(k) { return this['_' + k] ?? null; },
    addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
    click() { (listeners.click || []).forEach(fn => fn({ currentTarget: this, target: this })); },
    appendChild(c) { if (c != null && c !== false) { if (typeof c === 'object') c.parentNode = this; this.children.push(c); } return c; },
    append(...xs) { xs.flat().forEach(x => this.appendChild(x)); },
    replaceChildren(...xs) { this._text = undefined; this.children = []; xs.flat().forEach(x => this.appendChild(x)); },
    querySelectorAll(sel) {
      const out = [];
      const parts = sel.split(',').map(s => s.trim()).filter(Boolean);
      const match = (n) => parts.some(p => {
        if (p.startsWith('.')) return n.classList && n.classList.contains(p.slice(1));
        if (p.startsWith('[')) return n.getAttribute && n.getAttribute(p.slice(1, -1)) !== null;
        return n.tagName === p.toUpperCase();
      });
      const walk = (n) => {
        for (const ch of (n.children || [])) {
          if (ch && typeof ch === 'object') {
            if (match(ch)) out.push(ch);
            walk(ch);
          }
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k.startsWith('data-')) node.setAttribute(k, v);
  }
  children.flat().forEach(c => node.appendChild(c));
  return node;
}

// 1. #728: Listening script hidden & empty pre-answer, folded secondary controls, untruncated reveal
{
  const dom = {
    ekStageWrap: makeEl('div', { id: 'ekStageWrap' }),
    ekPlayBody: makeEl('div', { id: 'ekPlayBody' }),
    ekExplainBox: makeEl('div', { id: 'ekExplainBox', hidden: true }),
    btnEkNext: makeEl('button', { id: 'btnEkNext', hidden: true }),
    ekNextStickyBar: makeEl('div', { id: 'ekNextStickyBar', hidden: true }),
    ekProgBadge: makeEl('span', { id: 'ekProgBadge' }),
    ekOkCnt: makeEl('span', { id: 'ekOkCnt' }),
    ekNgCnt: makeEl('span', { id: 'ekNgCnt' }),
    ekPrintNumBadge: makeEl('span', { id: 'ekPrintNumBadge' })
  };
  const sandbox = { window: {}, document: { getElementById: id => dom[id] || null }, Date, Math, Set, Array, Object, String, Number, RegExp, localStorage: { getItem: () => null, setItem: () => {} }, setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {} };
  sandbox.window = sandbox;
  vm.runInNewContext(runJs, sandbox);

  const fullScript = 'A: Can you play tennis tomorrow, Yumi?\nB: Sorry, I have to help my mother at home.\nQ: What will Yumi do tomorrow?';
  const app = {
    DATA: { settings: { silentMode: false } },
    EK: {
      kind: 'global_weak', grade: '5', partKey: 'mixed', idx: 0, ok: 0, ng: 0, missed: [], answered: false,
      queue: [{ id: 'el5_5', _part: 'listening', part: '第2部：会話', script: fullScript, scriptJa: 'A：ユミ、明日テニスできる？', audio: ['Can you play tennis tomorrow, Yumi?'], opts: ['Play tennis', 'Go to school', 'Help her mother', 'Visit her uncle'], ans: 2, exp: 'help my mother' }]
    },
    $: id => dom[id] || null,
    el: makeEl,
    saveData: () => {},
    sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
    soundAllowed: () => true,
    speakNow: () => {},
    speakDialogue: () => {},
    toast: () => {},
    nsSpeakSlow: () => {},
    kmState: () => ({}),
    recordEikenAnswer: () => {}
  };
  const mod = sandbox.window.EigoFlowEikenRun.create(app);
  mod.loadEikenQuestionBase();

  assert.equal(dom.ekStageWrap.dataset.part, 'listening', '#728: ekStageWrap data-part set on load');
  const scriptBox = dom.ekPlayBody.querySelector('.p728-script-box');
  const scriptBody = dom.ekPlayBody.querySelector('.p728-script-body');
  assert.ok(scriptBox && scriptBox.hidden === true, '#728: scriptBox must be hidden before answering');
  assert.equal(scriptBody.textContent, '', '#728: scriptBody must be empty before disclosure so no truncated snippet leaks');

  const optsDetails = dom.ekPlayBody.querySelector('.ek-lis-opts');
  assert.ok(optsDetails, '#728: secondary controls must be folded inside .ek-lis-opts');
  const helpBtn = dom.ekPlayBody.querySelectorAll('button').find(b => b.textContent.includes('聞き取れないとき'));
  assert.ok(helpBtn, '#78: help button must be directly visible in listening stage');

  // Bypass 650ms accidental-tap guard and trigger 2-step disclosure
  app.EK._p249QuestionShownAt = Date.now() - 2000;
  helpBtn.click();
  assert.equal(scriptBox.hidden, true, '#728: stage 1 (slow replay) must still keep script hidden');
  helpBtn.click();
  assert.equal(scriptBox.hidden, false, '#728: stage 2 disclosure reveals scriptBox');
  assert.equal(scriptBody.textContent, fullScript, '#728: revealed script must show complete untruncated text');
  assert.match(stylesCss, /#ekStageWrap\[data-part="listening"\]\s+\.ek-passage\s*\{[^}]*overflow:\s*visible;[^}]*text-overflow:\s*clip;/s, '#728: CSS prevents clipping listening script');
}

// 2. #729: Word order sticky Next on expanded details, muted locked chips, single diagram entry
{
  assert.match(stylesCss, /\.ek-order-slots\.ek-order-locked\s+button\.ek-chip-ok\s*\{[^}]*border:\s*1\.5px\s+dashed[^}]*cursor:\s*not-allowed\s*!important;[^}]*pointer-events:\s*none;/s, '#729: locked order chips must look disabled');
  assert.match(stylesCss, /#ekStageWrap\[data-part="order"\]:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar,[\s\S]*?#ekStageWrap:has\(#ekExplainBox\s+\.p141-explain-more\[open\]\)\s*>\s*#ekNextStickyBar\s*\{[^}]*position:\s*sticky;[^}]*bottom:\s*0;/s, '#729: Next bar must stay sticky on word order and when detailed explanation is expanded');

  const fbBox = makeEl('div', { id: 'ekExplainBox' },
    makeEl('button', { class: 'ek-explain-diagram-btn', 'data-ek-diagram-btn': '1' }, '図解 →'),
    makeEl('details', {}, makeEl('summary', {}, '図解：文のしくみ'))
  );
  const fbSandbox = { window: {}, globalThis: {}, document: { getElementById: () => null }, Date, RegExp, Array, String };
  fbSandbox.window = fbSandbox;
  fbSandbox.globalThis = fbSandbox;
  vm.runInNewContext(feedbackJs, fbSandbox);
  const hiddenCnt = fbSandbox.EigoFlowAnswerFeedback.dedupeDiagramEntries(fbBox);
  assert.equal(hiddenCnt, 1, '#729: duplicate diagram entry must be hidden');
  assert.equal(fbBox.children[0].hidden, false, '#729: primary diagram button remains visible');
  assert.equal(fbBox.children[1].hidden, true, '#729: duplicate diagram details entry is hidden');
}

// 3. #730: Falling 4-choice copy alignment & format-switch notice
{
  assert.ok(!vocabJs.includes('1語1秒フラッシュ'), '#730: study-vocab start screen must not advertise misleading 1語1秒フラッシュ');
  assert.ok(vocabJs.includes('p730ModeSwitchNotice') && vocabJs.includes('🔄 形式チェンジ：'), '#730: study-vocab must display format-switch notice when level/format changes');
  assert.ok(!hubsJs.includes('1語1秒フラッシュで直感チェック') && !hubsJs.includes('落下4択＝1秒フラッシュ'), '#730: entry-hubs must align falling 4-choice description with real 8.5s + staged flow');
  assert.ok(!autoNavJs.includes('1語1秒・高速多回転フラッシュ'), '#730: auto-nav-plugins must not advertise 1語1秒');
}

console.log('PASS: phase-410-reopen-listening-order-fall-issue728-729-730');

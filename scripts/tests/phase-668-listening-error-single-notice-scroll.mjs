import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const cssSrc = fs.readFileSync('css/ux-polish.css', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// Version sync >= v600
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/['"]v(\d{3,})['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 600, `version must be >= 600, got ${swVer}`);

// CSS constrains listening script box height with internal scroll & heading style
assert.match(
  cssSrc,
  /#ekStageWrap\[data-part="listening"\]\s+\.p728-script-box\s*\{[^}]*max-height:\s*112px;[^}]*overflow-y:\s*auto;/s,
  'listening script box must have bounded max-height and internal vertical scroll'
);
assert.match(
  cssSrc,
  /#ekStageWrap\[data-part="listening"\]\s+\.p668-script-head\s*\{/s,
  'listening script heading class must be styled'
);

// Behavioral VM test: audio error shows single notice (#ekSpkLive only, helpTipEl hidden) and scriptBox has matching heading
function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: attrs.class || '',
    id: attrs.id || '',
    hidden: !!attrs.hidden,
    style: attrs.style || '',
    dataset: {},
    children: [],
    textContent: '',
    appendChild(c) { if (c && typeof c === 'object') this.children.push(c); return c; },
    append(...cs) { cs.forEach(c => this.appendChild(c)); },
    replaceChildren(...cs) { this.children = []; this.append(...cs); },
    addEventListener() {},
    setAttribute(k, v) { this[k] = v; },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        const cls = String(n.className || '').split(/\s+/);
        if (sel.startsWith('.') && cls.includes(sel.slice(1))) out.push(n);
        else if (sel.startsWith('#') && n.id === sel.slice(1)) out.push(n);
        else if (n.tagName && n.tagName.toLowerCase() === sel.toLowerCase()) out.push(n);
        (n.children || []).forEach(walk);
      };
      walk(this);
      return out;
    }
  };
  if (typeof attrs.onclick === 'function') node.onclick = attrs.onclick;
  for (const ch of children.flat()) {
    if (typeof ch === 'string') node.textContent += ch;
    else if (ch && typeof ch === 'object') node.children.push(ch);
  }
  return node;
}

const dom = {
  ekStageWrap: makeEl('div', { id: 'ekStageWrap' }),
  ekPlayBody: makeEl('div', { id: 'ekPlayBody' }),
  ekProgress: makeEl('div', { id: 'ekProgress' }),
  ekExplainBox: makeEl('div', { id: 'ekExplainBox' }),
  ekNextBtn: makeEl('button', { id: 'ekNextBtn' }),
  ekTitle: makeEl('div', { id: 'ekTitle' })
};
let lastCb = null;
const sandbox = {
  window: { EigoFlowEikenRun: null },
  document: { getElementById: (id) => dom[id] || dom.ekPlayBody.querySelector('#' + id) || null, querySelector: () => null },
  localStorage: { getItem: () => null, setItem: () => {} },
  speechSynthesis: { cancel: () => {} },
  setTimeout: () => 1,
  clearTimeout: () => {},
  Date, Math, Array, Object, String, Number, Boolean, RegExp, JSON,
  $: (id) => dom[id] || dom.ekPlayBody.querySelector('#' + id) || (dom[id] = makeEl('div', { id })),
  el: (tag, attrs, ...ch) => makeEl(tag, attrs || {}, ...ch),
  soundAllowed: () => true,
  speakDialogue: (_src, cb) => { lastCb = cb; },
  toast: () => {}
};
sandbox.window = sandbox;
vm.runInNewContext(runSrc, sandbox);

const it = {
  id: 'el4_242', _part: 'listening', part: '第2部：会話',
  script: 'A: Excuse me. How much is this jacket?\nB: It is 200 dollars.',
  audio: [{ text: 'How much is this jacket?' }],
  opts: ['$150', '$200', '$250', '$300'],
  ans: 1
};
const app = {
  DATA: { settings: {} },
  EK: { grade: '4', part: 'listening', queue: [it], idx: 0, answered: false },
  $: sandbox.$,
  el: sandbox.el,
  soundAllowed: sandbox.soundAllowed,
  speakDialogue: sandbox.speakDialogue,
  toast: () => {},
  nsSpeakSlow: () => {},
  kmState: () => ({}),
  recordEikenAnswer: () => {}
};
const mod = sandbox.EigoFlowEikenRun.create(app);
mod.loadEikenQuestionBase();

const playBtn = dom.ekPlayBody.querySelectorAll('button').find(b => b.textContent.includes('音声を聞く'));
assert.ok(playBtn, 'play button must exist');
playBtn.onclick();
lastCb('⚠ 音声を再生できませんでした');

const scriptBox = dom.ekPlayBody.querySelector('.p728-script-box');
const scriptHead = dom.ekPlayBody.querySelector('.p668-script-head');
const spkLive = dom.ekPlayBody.querySelector('#ekSpkLive');
assert.equal(scriptBox.hidden, false, 'script box must open on manual audio failure');
assert.ok(!String(scriptBox.style || '').includes('max-height:none'), 'inline max-height:none must be removed so CSS max-height takes effect');
assert.ok(scriptHead && scriptHead.textContent.includes('📄 文字で見る（スクリプト）'), 'script box must show heading matching the notice');
assert.ok(spkLive && spkLive.textContent.includes('音声を再生できませんでした'), '#ekSpkLive must show single error notice');

// Ensure no second visible error notice (.sub with 音声エラー) appears
const visibleSubNotices = dom.ekPlayBody.querySelectorAll('.sub').filter(n => !n.hidden && /音声エラー|スクリプトを表示/.test(n.textContent || ''));
assert.equal(visibleSubNotices.length, 0, 'duplicate audio error helpTipEl must remain hidden');

console.log('PASS phase-668-listening-error-single-notice-scroll');

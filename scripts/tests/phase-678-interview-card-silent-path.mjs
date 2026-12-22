import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const outSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-output.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version sync >= v609
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 609, `sw/app version must match >= 609 (got sw=${swM?.[1]}, app=${appM?.[1]})`);

// 2. Mini DOM harness
function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const listeners = {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    attrs: { ...attrs },
    value: attrs.value || '',
    hidden: !!attrs.hidden,
    focused: false,
    children: [],
    parentNode: null,
    _text: '',
    onclick: attrs.onclick || null,
    setAttribute(k, v) { this.attrs[k] = String(v); },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    focus() { this.focused = true; },
    remove() {
      if (this.parentNode) {
        const i = this.parentNode.children.indexOf(this);
        if (i >= 0) this.parentNode.children.splice(i, 1);
        this.parentNode = null;
      }
    },
    get textContent() {
      return this._text + this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    set textContent(v) {
      this._text = String(v == null ? '' : v);
      this.children = [];
    },
    appendChild(c) {
      if (!c) return c;
      if (typeof c === 'string') { this._text += c; return c; }
      c.parentNode = this;
      this.children.push(c);
      return c;
    },
    prepend(c) {
      if (!c) return c;
      if (typeof c === 'string') { this._text = c + this._text; return c; }
      c.parentNode = this;
      this.children.unshift(c);
      return c;
    },
    replaceChildren(...arr) {
      this.children = [];
      this._text = '';
      arr.flat().forEach((c) => { if (c) this.appendChild(c); });
    },
    querySelectorAll(sel) {
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const out = [];
      const walk = (n) => {
        for (const c of n.children) {
          if (typeof c !== 'object') continue;
          if (cls && String(c.className || '').split(/\s+/).includes(cls)) out.push(c);
          else if (!cls && c.tagName === sel.toUpperCase()) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  };
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

const sampleCards = [
  {
    shortTitle: 'School Garden',
    passage: 'Today, many schools in Japan have small gardens.',
    svg: '<svg viewBox="0 0 360 155"><rect width="360" height="155"/><text x="180" y="148">School Garden Scene（イラストを見てNo.2・No.3に答えよう）</text></svg>',
    questions: [
      { q: 'No.1: Why do students work in the garden?', model: 'Because it is good exercise.', tip: '本文から探そう' },
      { q: 'No.2: What is the boy doing?', model: 'He is watering tomatoes.', tip: '現在進行形' }
    ]
  },
  {
    shortTitle: 'Library',
    passage: 'Many people visit the city library on weekends.',
    svg: '<svg viewBox="0 0 360 155"><rect width="360" height="155"/><text x="180" y="148">Library（イラストを見て答えよう）</text></svg>',
    questions: [
      { q: 'No.1: When do many people visit the library?', model: 'On weekends.', tip: '本文の最後' }
    ]
  }
];

const els = {
  ekPlayCard: makeEl('div', { id: 'ekPlayCard' }),
  ekStageWrap: makeEl('div', { id: 'ekStageWrap' }),
  ekResultWrap: makeEl('div', { id: 'ekResultWrap' }),
  ekExplainBox: makeEl('div', { id: 'ekExplainBox' }),
  ekNextStickyBar: makeEl('div', { id: 'ekNextStickyBar' }),
  ekPlayBody: makeEl('div', { id: 'ekPlayBody' }),
  ekProgBadge: makeEl('span', { id: 'ekProgBadge' }),
  ekPartBadge: makeEl('span', { id: 'ekPartBadge' }),
  ekTimerBadge: makeEl('span', { id: 'ekTimerBadge' }),
  ekOkCnt: makeEl('span', { id: 'ekOkCnt' }),
  btnEkNext: makeEl('button', { id: 'btnEkNext' }),
  ekStageTitle: makeEl('div', { id: 'ekStageTitle' })
};

let lastMicOnError = null;
const sb = {
  window: null,
  document: { getElementById: (id) => els[id] || null },
  setInterval: () => 1,
  clearInterval: () => {},
  setTimeout: () => 1,
  clearTimeout: () => {},
  console
};
sb.window = sb;
sb._p12IvIdx = 0;
vm.createContext(sb);
vm.runInContext(outSrc, sb);

const app = {
  EIKEN_EXAM_DATA: { '3': { interview: sampleCards[0], interviewCards: sampleCards } },
  DATA: { settings: { sound: false, silentMode: true } },
  EK: {},
  $: (id) => els[id] || (els[id] = makeEl('div', { id })),
  el: makeEl,
  sfx: { tap: () => {}, ok: () => {} },
  soundAllowed: () => false,
  speakNow: () => {},
  startMicCapture: (_btn, _onTr, onErr) => { lastMicOnError = onErr; },
  evaluatePronunciation: (_model, text) => ({ pct: text ? 85 : 0, hit: 3, total: 4, details: [] }),
  kmState: () => ({ ivBestScore: 0, ivMastered: {} }),
  p12GetInterviewCards: () => sampleCards,
  showView: () => {},
  stopEikenTimer: () => {},
  nsSpeakSlow: () => {},
  ekGradeLabel: (g) => g + '級',
  ekBuildSvgScene: () => '<svg viewBox="0 0 360 155"></svg>'
};

const api = sb.EigoFlowEikenOutput.create(app);
api.startEikenWritingInterviewBase('3', 'interview');

// Switch from start screen to card practice screen
const cardBtn = els.ekPlayBody.querySelectorAll('button').find((b) => b.textContent.includes('カードを選んで個別練習'));
assert.ok(cardBtn, 'Start screen must have card selection button');
cardBtn.onclick();

for (let ci = 0; ci < sampleCards.length; ci++) {
  if (ci > 0) {
    const swBtn = els.ekPlayBody.querySelectorAll('button').find((b) => b.textContent.includes(`カード${ci + 1}`));
    assert.ok(swBtn, `Card switch button ${ci + 1} must exist`);
    swBtn.onclick();
  }

  // Verify SVG caption moved outside image (no clipped <text> in SVG)
  const img = els.ekPlayBody.querySelector('.ek-iv-illust-img');
  assert.ok(img && img.attrs.src, `Card ${ci + 1}: illustration img must exist`);
  const decodedSvg = decodeURIComponent(img.attrs.src.replace(/^data:image\/svg\+xml;charset=utf-8,/, ''));
  assert.ok(!/イラストを見て/.test(decodedSvg), `Card ${ci + 1}: clipped SVG bottom caption must be stripped from image`);
  const cap = els.ekPlayBody.querySelector('.p678-iv-caption');
  assert.ok(cap && cap.textContent.includes(sampleCards[ci].shortTitle), `Card ${ci + 1}: external figcaption must include card title`);

  // Verify Step 1 silent button
  const passSilentBtn = els.ekPlayBody.querySelector('.p678-iv-pass-silent-btn');
  assert.ok(passSilentBtn, `Card ${ci + 1}: Step 1 silent complete button must exist`);
  passSilentBtn.onclick();
  assert.ok(passSilentBtn.textContent.includes('黙読完了'), `Card ${ci + 1}: Step 1 silent button updates to completed`);

  // Verify every Q&A card has keyboard input + silent done button + mic error focus
  const inputs = els.ekPlayBody.querySelectorAll('.p678-iv-text-input');
  const doneBtns = els.ekPlayBody.querySelectorAll('.p678-iv-silent-done-btn');
  assert.equal(inputs.length, sampleCards[ci].questions.length, `Card ${ci + 1}: every question must have a text input`);
  assert.equal(doneBtns.length, sampleCards[ci].questions.length, `Card ${ci + 1}: every question must have a silent-done button`);

  // Test typed answer comparison on Q1
  inputs[0].value = 'Because it is good exercise.';
  doneBtns[0].onclick();
  assert.ok(doneBtns[0].textContent.includes('完了済み'), `Card ${ci + 1} Q1: silent done button marks completed`);
  const typedRes = els.ekPlayBody.querySelector('.p678-iv-typed-res');
  assert.ok(typedRes && typedRes.textContent.includes('あなたの入力') && typedRes.textContent.includes('85%'), `Card ${ci + 1} Q1: typed input must show comparison with model`);

  // Test mic failure -> focuses keyboard input
  const micBtns = els.ekPlayBody.querySelectorAll('.mic-btn');
  const qMicBtn = micBtns[1]; // micBtns[0] is passage mic
  assert.ok(qMicBtn, `Card ${ci + 1}: Q1 mic button must exist`);
  lastMicOnError = null;
  qMicBtn.onclick();
  assert.equal(typeof lastMicOnError, 'function', `Card ${ci + 1}: Q1 mic button must pass onError callback`);
  inputs[0].focused = false;
  lastMicOnError();
  assert.equal(inputs[0].focused, true, `Card ${ci + 1}: mic failure must focus keyboard input`);

  // Test empty silent-done on Q2 (if present)
  if (doneBtns[1]) {
    doneBtns[1].onclick();
    const silentRes = els.ekPlayBody.querySelector('.p678-iv-silent-done');
    assert.ok(silentRes && silentRes.textContent.includes('声なしで自己確認完了'), `Card ${ci + 1} Q2: empty silent done must confirm silent completion`);
  }
}

console.log('phase-678-interview-card-silent-path: PASS');

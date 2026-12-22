import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const guideSrc = fs.readFileSync('js/core/stage-reading-guide.js', 'utf8');
const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const cssSrc = fs.readFileSync('css/ux-polish.css', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((appSrc.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 634 && swV === appV, `sw/app mismatch: sw=${swV} app=${appV}`);
assert.ok(cssSrc.includes('.p706-dialogue-audio-btn') && cssSrc.includes('#ekStageWrap[data-part="vocab"] .ek-choice'), 'compact CSS rules must exist');

function makeEl(tag, attrs, ...children) {
  attrs = attrs || {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: '',
    hidden: false,
    disabled: !!attrs.disabled,
    style: { cssText: attrs.style || '' },
    children: [],
    dataset: {},
    onclick: attrs.onclick || null,
    classList: {
      add(c) { if (!node.className.split(/\s+/).includes(c)) node.className = (node.className ? node.className + ' ' : '') + c; },
      remove(c) { node.className = node.className.split(/\s+/).filter(x => x !== c).join(' '); },
      toggle(c, on) { if (on) this.add(c); else this.remove(c); },
      contains(c) { return node.className.split(/\s+/).includes(c); }
    },
    replaceChildren(...args) { node.children = []; node.textContent = ''; args.flat().forEach(c => node.appendChild(c)); },
    appendChild(c) { if (c != null) { if (typeof c === 'string') node.textContent += c; else node.children.push(c); } return c; },
    click() { if (typeof node.onclick === 'function') node.onclick(); },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (typeof c === 'string') continue;
          if (cls && String(c.className || '').split(/\s+/).includes(cls)) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    },
    addEventListener() {}
  };
  for (const ch of children.flat()) {
    if (ch == null) continue;
    if (typeof ch === 'string' || typeof ch === 'number') node.textContent += String(ch);
    else node.children.push(ch);
  }
  return node;
}

const byId = {};
const guideCalls = [];
const spoken = [];
let allowSound = true;

const box = {
  window: {},
  globalThis: {},
  console,
  setTimeout,
  clearTimeout,
  localStorage: { getItem: () => null, setItem() {} }
};
box.window = box;
box.globalThis = box;
vm.runInNewContext(guideSrc + '\n' + runSrc, box);

// Verify eiken_dialogue guide exists with step 0 and 会話 badge
const dlgGuide = box.EigoFlowStageReadingGuide.getStageGuide('eiken_dialogue');
assert.ok(dlgGuide && dlgGuide.step === 0 && dlgGuide.badge.includes('会話'), `eiken_dialogue guide must have step=0 and 会話 badge, got: ${JSON.stringify(dlgGuide)}`);

// Spy on renderForView
const origRender = box.EigoFlowStageReadingGuide.renderForView;
box.EigoFlowStageReadingGuide.renderForView = (viewId, opts) => {
  guideCalls.push({ viewId, opts });
  return origRender(viewId, opts);
};

const app = {
  $: (id) => (byId[id] || (byId[id] = makeEl('div', { id }))),
  el: makeEl,
  sfx: { tap() {}, ok() {}, ng() {} },
  toast() {},
  kmState: () => ({ eikenSolved: {} }),
  saveData() {},
  soundAllowed: () => allowSound,
  speakNow: (txt) => spoken.push(txt),
  speakDialogue() {},
  p65IsDraftAnswered: () => false,
  p65OpenMockReviewModal() {},
  finishEikenSession() {},
  DATA: { settings: { sound: true, silentMode: false } },
  EK: {
    kind: 'vocab',
    grade: '4',
    reviewMode: false,
    submitted: false,
    idx: 0,
    ok: 0,
    ng: 0,
    answered: false,
    flags: {},
    draftAnswers: {},
    queue: [
      { id: 'ev4_conv1', _part: 'vocab', q: 'A: I like music.\nB: (   ) do I.', opts: ['So', 'Me too', 'Yes', 'Very'], ans: 0 },
      { id: 'ev4_v1', _part: 'vocab', q: 'I (   ) a student.', opts: ['am', 'is', 'are', 'be'], ans: 0 }
    ]
  }
};

const runMod = box.EigoFlowEikenRun.create(app);

// 1. Dialogue item with sound ON
runMod.loadEikenQuestionBase();
assert.equal(byId.ekPartBadge.textContent, '💬 会話表現 ｜ 4級', 'dialogue item must label 会話表現 instead of ①単語');
assert.equal(guideCalls[guideCalls.length - 1].opts.subStage, 'eiken_dialogue', 'stage guide must switch to eiken_dialogue');
const audioBtns = byId.ekPlayBody.querySelectorAll('.p706-dialogue-audio-btn');
assert.equal(audioBtns.length, 1, 'pre-answer dialogue audio button must appear when sound is ON');
audioBtns[0].click();
assert.equal(spoken.length, 1, 'clicking dialogue audio button calls speakNow');
assert.ok(spoken[0].includes('I like music') && spoken[0].includes('do I') && !spoken[0].includes('So'), `pre-answer audio must speak prompt without spoiling answer, got: ${spoken[0]}`);

// 2. Dialogue item with sound OFF -> no audio button
allowSound = false;
runMod.loadEikenQuestionBase();
assert.equal(byId.ekPlayBody.querySelectorAll('.p706-dialogue-audio-btn').length, 0, 'no audio button in silent mode');

// 3. Regular vocab item -> eiken_vocab, no dialogue audio button
allowSound = true;
app.EK.idx = 1;
runMod.loadEikenQuestionBase();
assert.equal(guideCalls[guideCalls.length - 1].opts.subStage, 'eiken_vocab', 'regular vocab uses eiken_vocab');
assert.equal(byId.ekPlayBody.querySelectorAll('.p706-dialogue-audio-btn').length, 0, 'regular vocab does not render dialogue audio button');

console.log('PASS: phase-706-dialogue-badge-audio-fit');

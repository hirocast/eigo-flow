import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const sprintSrc = fs.readFileSync(path.join(root, 'js/vocab/vocab-sprint.js'), 'utf8');

function makeEl(tag, attrs = {}) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    style: { cssText: '' },
    hidden: false,
    open: false,
    disabled: false,
    children: [],
    attrs: { ...attrs },
    _text: '',
    appendChild(ch) { if (ch) { ch.parentNode = this; this.children.push(ch); } return ch; },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); if (k === 'class') this.className = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    click() { if (typeof this.onclick === 'function') this.onclick({ preventDefault() {} }); },
    showModal() { this.open = true; },
    close() { this.open = false; if (typeof this.onclose === 'function') this.onclose(); },
    set innerHTML(v) { this.children = []; this._text = String(v || ''); },
    get textContent() { return this._text + this.children.map(c => c.textContent || '').join(''); },
    set textContent(v) { this._text = String(v || ''); },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const all = this._all();
      if (sel.startsWith('#')) return all.filter(n => n.id === sel.slice(1));
      if (sel.startsWith('.')) return all.filter(n => String(n.className || '').split(/\s+/).includes(sel.slice(1)));
      if (sel.startsWith('[') && sel.endsWith(']')) {
        const k = sel.slice(1, -1);
        return all.filter(n => n.attrs && k in n.attrs);
      }
      return all.filter(n => n.tagName === sel.toUpperCase());
    },
    _all() {
      const out = [];
      for (const ch of this.children) {
        out.push(ch);
        if (typeof ch._all === 'function') out.push(...ch._all());
      }
      return out;
    }
  };
  return node;
}

const body = makeEl('body');
const document = {
  body,
  createElement: (tag) => makeEl(tag),
  createTextNode: (t) => ({ tagName: '#TEXT', textContent: String(t), children: [] }),
  getElementById: (id) => body.querySelector('#' + id)
};

function el(tag, attrs, ...children) {
  const n = makeEl(tag);
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = String(v);
      else if (k === 'onclick') n.onclick = v;
      else if (k === 'disabled') n.disabled = !!v;
      else if (k === 'id') n.id = String(v);
      else n.setAttribute(k, v);
    }
  }
  const flat = children.flat(Infinity);
  for (const ch of flat) {
    if (ch === null || ch === undefined || ch === false) continue;
    if (typeof ch === 'string' || typeof ch === 'number') n.appendChild(document.createTextNode(String(ch)));
    else n.appendChild(ch);
  }
  return n;
}

const pool = Array.from({ length: 6 }, (_, i) => ({
  en: `word${i}`,
  ja: `意味${i}`,
  grade: '5',
  ex: `This is word${i}.`,
  exJa: `これは意味${i}です。`
}));

const ks = { fsrsCards: {}, fsrsMap: {}, vocabSprintPace: 'relaxed' };
pool.forEach(w => { ks.fsrsMap['wf:' + w.en] = { reps: 1, dueAt: Date.now() - 1000 }; });

const sandbox = {
  window: null,
  document,
  EigoFlowStudySuite: {
    buildVocabPool: () => pool,
    buildMikan4ChoiceRound: (all, cur) => ({
      correctJa: cur.ja,
      options: [cur.ja, 'ダミー1', 'ダミー2', 'ダミー3']
    })
  },
  setTimeout: (fn) => { fn(); return 1; },
  clearTimeout() {},
  setInterval: () => 1,
  clearInterval() {},
  console, Math, Date, JSON, Array, Object, Number, String, Boolean
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(sprintSrc, sandbox, { filename: 'js/vocab/vocab-sprint.js' });

const ctx = {
  $: (id) => document.getElementById(id),
  el,
  sfx: { tap() {}, ok() {}, ng() {} },
  toast() {},
  soundAllowed: () => false,
  speakNow() {},
  kmState: () => ks,
  saveData() {},
  p104RecordFsrs() {}
};

sandbox.EigoFlowVocabSprint.openHighSpeedVocabSprint(ctx, '5', { batchSize: 30 });
const dlg = document.getElementById('p360VocabSprintDlg');
assert.ok(dlg && dlg.open, 'Sprint dialog must open');

// 1. Pre-start intro screen must expose word-count & pace selectors BEFORE starting
assert.ok(dlg.querySelector('#p540SprintIntro'), 'Sprint must open on pre-start intro screen (#p540SprintIntro)');
const countBtns = dlg.querySelectorAll('[data-sprint-count]');
const paceBtns = dlg.querySelectorAll('[data-sprint-pace]');
assert.equal(countBtns.length, 3, 'Intro screen must show 3 word-count buttons (30/50/20)');
assert.equal(paceBtns.length, 3, 'Intro screen must show 3 pace buttons (relaxed/normal/fast)');

// Change count to 20 and pace to normal on intro screen
countBtns.find(b => b.getAttribute('data-sprint-count') === '20').click();
dlg.querySelectorAll('[data-sprint-pace]').find(b => b.getAttribute('data-sprint-pace') === 'normal').click();
const startBtn = dlg.querySelector('#btnP540SprintStart');
assert.ok(startBtn && startBtn.textContent.includes('20語') && startBtn.textContent.includes('ゆるめ5秒'), `Start button must reflect selected count & pace, got: ${startBtn && startBtn.textContent}`);

// 2. Start playing -> word-count & pace selectors MUST be hidden during active questioning
startBtn.click();
assert.ok(!dlg.querySelector('#p540SprintIntro'), 'Intro must hide once session starts');
assert.equal(dlg.querySelectorAll('[data-sprint-count]').length, 0, 'Word-count buttons must NOT appear during active questioning');
assert.equal(dlg.querySelectorAll('.p595-pace-bar').length, 0, 'Pace selector bar must NOT appear during active questioning');
assert.ok(dlg.querySelector('.p17-sprint-idk-btn'), 'Persistent 分からない button must remain visible during active questioning');

// 3. Complete session with 1 miss -> result screen must have STRICTLY 1 primary CTA (retry missed), secondary actions smaller below
let safety = 0;
while (!dlg.querySelector('#p540SprintResult') && safety < 30) {
  safety++;
  const nextBtn = dlg.querySelector('.p17-sprint-next-btn');
  if (nextBtn) { nextBtn.click(); continue; }
  const idkBtn = dlg.querySelector('.p17-sprint-idk-btn');
  if (safety === 1 && idkBtn) { idkBtn.click(); continue; }
  const choiceBtns = dlg.querySelectorAll('button').filter(b => b.textContent && b.textContent.startsWith('意味'));
  if (choiceBtns.length) choiceBtns[0].click();
}
const res = dlg.querySelector('#p540SprintResult');
assert.ok(res, 'Result screen must render after finishing all words');
const primaryBtns = res.querySelectorAll('.primary');
assert.equal(primaryBtns.length, 1, `Result screen must have strictly 1 primary button, got ${primaryBtns.length}`);
assert.ok(primaryBtns[0].textContent.includes('リトライ'), `When missed > 0, single primary CTA must be retry missed, got: ${primaryBtns[0].textContent}`);
assert.ok(res.querySelector('.p540-result-secondary'), 'Secondary actions must be grouped compactly below primary CTA');

console.log('PASS phase-540-fix-66-rapid-settings-prestart-result-cta');

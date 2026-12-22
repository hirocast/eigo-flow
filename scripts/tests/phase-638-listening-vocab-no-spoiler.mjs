import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

function makeEl(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: '',
    id: '',
    hidden: false,
    disabled: false,
    textContent: '',
    innerHTML: '',
    style: {},
    dataset: {},
    children: [],
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, f) { if (f === undefined) { if (this._set.has(c)) this._set.delete(c); else this._set.add(c); } else if (f) this._set.add(c); else this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    appendChild(c) { if (c != null && c !== '') this.children.push(c); return c; },
    append(...cs) { cs.forEach(c => this.appendChild(c)); },
    replaceChildren(...cs) { this.children = []; cs.forEach(c => this.appendChild(c)); },
    querySelector(sel) {
      const find = (n) => {
        if (!n || typeof n !== 'object') return null;
        if (sel.startsWith('.') && String(n.className || '').split(/\s+/).includes(sel.slice(1))) return n;
        if (sel.startsWith('#') && n.id === sel.slice(1)) return n;
        for (const ch of (n.children || [])) { const r = find(ch); if (r) return r; }
        return null;
      };
      return find(this);
    },
    querySelectorAll(sel) {
      const res = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (sel.startsWith('.') && String(n.className || '').split(/\s+/).includes(sel.slice(1))) res.push(n);
        for (const ch of (n.children || [])) walk(ch);
      };
      walk(this);
      return res;
    }
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else node[k] = v;
    }
  }
  const addCh = (c) => {
    if (Array.isArray(c)) c.forEach(addCh);
    else if (typeof c === 'string' || typeof c === 'number') node.textContent += String(c);
    else if (c && typeof c === 'object') node.children.push(c);
  };
  children.forEach(addCh);
  return node;
}

// 1. Listening: initial auto-play failing AFTER onItemStart must NOT reveal scriptBox before answering
const runCode = fs.readFileSync(new URL('../../js/eiken/app-eiken-run.js', import.meta.url), 'utf8');
const domById = {};
const body = makeEl('div', { id: 'ekPlayBody' });
const ekProgress = makeEl('div', { id: 'ekProgress' });
const ekExplainBox = makeEl('div', { id: 'ekExplainBox' });
const ekNextBtn = makeEl('button', { id: 'ekNextBtn' });
const ekTitle = makeEl('div', { id: 'ekTitle' });
const ekSpkLive = makeEl('span', { id: 'ekSpkLive' });
Object.assign(domById, { ekPlayBody: body, ekProgress, ekExplainBox, ekNextBtn, ekTitle, ekSpkLive });

const sandbox = {
  window: {},
  document: { activeElement: null },
  localStorage: { getItem: () => null, setItem: () => {} },
  speechSynthesis: { cancel: () => {} },
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  Date
};
sandbox.window = sandbox;
vm.runInNewContext(runCode, sandbox);

const lisItem = {
  id: 'el5_test_638',
  _part: 'listening',
  part: '第2部：会話',
  audio: ['Do you have a dog?', 'Yes, I have a small dog.', 'Question: What does the boy have?'],
  script: 'A: Do you have a dog?\nB: Yes, I have a small dog.\nQ: What does the boy have?',
  scriptJa: 'A：犬を飼ってる？ / B：うん、小さな犬を飼ってるよ。',
  opts: ['A small dog', 'A big cat', 'A bird', 'A fish'],
  ans: 0,
  exp: 'a small dog です。'
};

let speakCalls = [];
const app = {
  DATA: { settings: { silentMode: false } },
  EK: { kind: 'part', grade: '5', title: '忘れかけ復習', queue: [lisItem], idx: 0, ok: 0, ng: 0, missed: [], answered: false },
  $: (id) => domById[id] || body.querySelector('#' + id) || (domById[id] = makeEl('div', { id })),
  el: makeEl,
  sfx: { tap: () => {}, ok: () => {}, ng: () => {} },
  toast: () => {},
  soundAllowed: () => true,
  speakDialogue: (_src, cb) => {
    speakCalls.push(cb);
    // Simulate real runSpeakDialogue: onItemStart fires FIRST, then onComplete(allFailed=true) fires!
    cb('👩 話者A（女性役）発話中...');
    cb('⚠ 音声を再生できませんでした');
  },
  recordEikenAnswer: () => {},
  kmState: () => ({}),
  ekWeakMap: () => ({}),
  ekSolvedMap: () => ({})
};

const mod = sandbox.window.EigoFlowEikenRun.create(app);
mod.loadEikenQuestionBase();

const scriptBox = body.querySelector('.p728-script-box');
assert.ok(scriptBox, 'listening scriptBox should exist');
assert.equal(scriptBox.hidden, true, 'initial auto-play failure after onItemStart must NOT reveal scriptBox before answering');
assert.equal(speakCalls.length, 1, 'initial auto-play should have been called once');

// Manual click on replay button when TTS fails SHOULD still reveal scriptBox (#222 rescue preserved)
const replayBtn = body.querySelectorAll('.btn').find(b => /音声を聞く/.test(b.textContent || ''));
assert.ok(replayBtn, 'replay button should exist');
replayBtn.onclick();
assert.equal(scriptBox.hidden, false, 'manual playback error should still reveal scriptBox as fallback');

// 2. Static & logic check for Vocab 4-choice (JA->EN) pronunciation leak guard
const kfSrc = fs.readFileSync(new URL('../../js/vocab/app-kotoba-flow.js', import.meta.url), 'utf8');
assert.match(kfSrc, /hideAudioBeforeAns638\s*=\s*\(lv\s*===\s*2\)/, 'KotobaFlow must hide audio buttons before answer on Lv.2 (JA->EN)');
assert.match(kfSrc, /if\s*\(KF\.level\s*===\s*2\s*&&\s*!KF\.answered\)\s*return;/, 'KotobaFlow toggleKfSpeakBtn must block audio before answer on Lv.2');

const svSrc = fs.readFileSync(new URL('../../js/vocab/study-vocab.js', import.meta.url), 'utf8');
assert.match(svSrc, /hideSpeakBeforeAns638\s*=\s*\(lv\s*===\s*2\s*&&\s*!session\.feedback\s*&&\s*!cur\._p297NeedsPreview\)/, 'study-vocab must hide pronunciation button before answer on Lv.2 (JA->EN)');

console.log('PASS phase-638-listening-vocab-no-spoiler');

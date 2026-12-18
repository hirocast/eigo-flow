// Phase 501 (#118) behavior regression test:
// - When initial listening autoplay fails before user clicks play (isAutoPlay=true, playCount=0),
//   #ekSpkLive shows friendly first-play guidance ("🎧 下の「🔊 音声を聞く」を押して再生しよう")
//   instead of an alarming "⚠ 音声を再生できませんでした" / "もう一度" error.
// - When user explicitly clicks play and audio fails, the real error message is shown.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

function makeNode(tag, attrs = {}, ...kids) {
  const n = {
    tag,
    id: attrs.id || '',
    className: attrs.class || '',
    hidden: false,
    disabled: false,
    textContent: '',
    style: {},
    children: [],
    classList: { add() {}, remove() {}, toggle() {} },
    onclick: attrs.onclick || null,
    appendChild(c) { if (c && typeof c === 'object') n.children.push(c); return c; },
    replaceChildren(...items) {
      n.children = [];
      for (const it of items) {
        if (typeof it === 'string') n.textContent += it;
        else if (it && typeof it === 'object') n.children.push(it);
      }
    },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  for (const k of kids) {
    if (typeof k === 'string') n.textContent += k;
    else if (k && typeof k === 'object') n.appendChild(k);
  }
  return n;
}

function findById(node, id) {
  if (!node) return null;
  if (node.id === id) return node;
  for (const c of (node.children || [])) {
    const hit = findById(c, id);
    if (hit) return hit;
  }
  return null;
}

function findByText(node, substr) {
  if (!node) return null;
  if (node.tag === 'button' && String(node.textContent || '').includes(substr)) return node;
  for (const c of (node.children || [])) {
    const hit = findByText(c, substr);
    if (hit) return hit;
  }
  return null;
}

const body = makeNode('div', { id: 'ekPlayBody' });
const els = {
  ekPlayBody: body,
  ekProgText: makeNode('span', { id: 'ekProgText' }),
  ekProgressFill: makeNode('div', { id: 'ekProgressFill' }),
  ekFeedback: makeNode('div', { id: 'ekFeedback' }),
  btnEkNext: makeNode('button', { id: 'btnEkNext' }),
  ekBadge: makeNode('span', { id: 'ekBadge' })
};

let lastSpeakCb = null;
const app = {
  EK: {
    grade: '3',
    part: 'listening',
    mode: 'listening',
    idx: 0,
    answered: false,
    queue: [{
      id: 'el3_test_118',
      _part: 'listening',
      part: '第2部：会話',
      script: 'A: Hello.\nB: Hi there.\nQ: What did A say?',
      audio: ['Hello.', 'Hi there.', 'Question: What did A say?'],
      opts: ['Hello', 'Bye', 'Thanks', 'Sorry'],
      ans: 0,
      exp: 'A said Hello.'
    }]
  },
  $: (id) => els[id] || findById(body, id) || (els[id] = makeNode("div", { id })),
  el: (tag, attrs, ...kids) => makeNode(tag, attrs || {}, ...kids),
  DATA: { settings: { sound: true, silentMode: false } },
  soundAllowed: () => true,
  toast: () => {},
  sfx: { tap: () => {}, ok: () => {}, ng: () => {} },
  speakDialogue: (_src, cb) => { lastSpeakCb = cb; },
  recordEikenAnswer: () => {},
  kmState: () => ({}),
  p286SaveResumeSnapshot: () => {}
};

const sb = {
  window: {},
  document: { getElementById: (id) => app.$(id), activeElement: null },
  localStorage: { getItem: () => null, setItem: () => {} },
  speechSynthesis: { cancel: () => {} },
  console,
  Date,
  setTimeout: () => 1,
  clearTimeout: () => {},
  setInterval: () => 1,
  clearInterval: () => {}
};
sb.window = sb;
vm.runInNewContext(loadSrc('js/eiken/app-eiken-run.js'), sb);

const mod = sb.EigoFlowEikenRun.create(app);
mod.loadEikenQuestionBase();

const spkLive = findById(body, 'ekSpkLive');
assert.ok(spkLive, '#118: #ekSpkLive badge exists');
assert.equal(typeof lastSpeakCb, 'function', '#118: initial autoplay invoked speakDialogue');

// 1. Autoplay blocked/failed before user clicks play -> friendly first-play prompt, NO warning or "もう一度"
lastSpeakCb('⚠ 音声を再生できませんでした（端末の音声設定を確認するか、「台本を見る」で進めてください）');
assert.ok(spkLive.textContent.includes('🔊 音声を聞く'), `#118: shows first-play guidance, got: ${spkLive.textContent}`);
assert.ok(!spkLive.textContent.includes('再生できませんでした'), `#118: no premature failure warning, got: ${spkLive.textContent}`);
assert.ok(!spkLive.textContent.includes('もう一度'), `#118: no premature "もう一度", got: ${spkLive.textContent}`);

// 2. User explicitly clicks play button and it fails -> real error message is shown
const replayBtn = findByText(body, '音声を聞く');
assert.ok(replayBtn && typeof replayBtn.onclick === 'function', '#118: play button exists');
replayBtn.onclick();
lastSpeakCb('⚠ 音声を再生できませんでした（端末の音声設定を確認するか、「台本を見る」で進めてください）');
assert.ok(spkLive.textContent.includes('再生できませんでした'), `#118: explicit user play failure shows real error, got: ${spkLive.textContent}`);

// 3. Version parity >= v444
const swVer = Number((loadSrc('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((loadSrc('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 444, `#118: sw/app version parity >= 444 (sw=${swVer}, app=${appVer})`);

console.log('PASS #118: listening initial autoplay failure shows friendly first-play prompt (v' + swVer + ')');

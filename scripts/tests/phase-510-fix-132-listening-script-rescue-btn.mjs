// Phase 510 (#132): Listening playback failure warning references the real button name
// "📄 文字で見る（スクリプト）" and reveals a direct rescue button (#p132ScriptRescueBtn) outside collapsed settings.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const speechSrc = fs.readFileSync('js/core/app-audio-speech.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Speech error message must not say "台本を見る" and must say "📄 文字で見る（スクリプト）"
assert.ok(!speechSrc.includes('「台本を見る」'), 'app-audio-speech.js must not reference non-existent 台本を見る');
assert.ok(speechSrc.includes('「📄 文字で見る（スクリプト）」'), 'app-audio-speech.js must reference 📄 文字で見る（スクリプト）');

// 2. Behavioral test: reuse phase-501 harness pattern
const els = {};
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
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    addEventListener() {},
    appendChild(c) { if (c && typeof c === 'object') { this.children.push(c); if (c.id) els[c.id] = c; } else if (typeof c === 'string') this.textContent += c; return c; },
    replaceChildren(...cs) { this.children = []; cs.forEach(c => this.appendChild(c)); },
    querySelectorAll: () => []
  };
  for (const c of children.flat()) n.appendChild(c);
  if (n.id) els[n.id] = n;
  return n;
}
for (const id of ['ekPlayBody', 'ekExplainBox', 'btnEkNext', 'ekProg', 'ekScoreBadge', 'ekTimerBadge', 'ekPartBadge', 'ekProgBar', 'ekPlayWrap', 'ekResultWrap', 'ekMenuWrap']) mkEl('div', { id });

let lastCb = null;
const sandbox = {
  window: null,
  globalThis: null,
  document: { getElementById: (id) => els[id] || null, createElement: (t) => mkEl(t), querySelectorAll: () => [] },
  localStorage: { getItem: () => null, setItem: () => {} },
  speechSynthesis: { cancel() {} },
  setTimeout: () => 1,
  clearTimeout() {},
  setInterval: () => 1,
  clearInterval() {},
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(runSrc, sandbox);

const it = { id: 'el5_132', _part: 'listening', part: '第1部：応答', script: 'A: How are you?\nB: Fine, thanks.', audio: [{ text: 'How are you?' }], opts: ['Fine, thanks.', 'At school.', 'Yes, I do.'], ans: 0 };
const app = {
  $: (id) => els[id] || mkEl('div', { id }),
  el: (tag, attrs, ...cs) => mkEl(tag, attrs || {}, ...cs),
  sfx: { tap() {}, ok() {}, ng() {} },
  soundAllowed: () => true,
  speakDialogue: (_src, cb) => { lastCb = cb; },
  speakNow() {},
  stopSpeech() {},
  toast() {},
  saveData() {}, p90PrepareQuestion: (x) => x, p98GetStdTimeMs: () => 15000, recordEikenAnswerBase() {}, finishEiken() {},
  kmState: () => ({}),
  ekWeakMap: () => ({}),
  renderHome() {},
  showView() {},
  EK: { grade: '5', kind: 'part', partKey: 'listening', idx: 0, ok: 0, ng: 0, missed: [], answered: false, queue: [it] }
};
const mod = sandbox.EigoFlowEikenRun.create(app);
mod.loadEikenQuestionBase();

const rescueBtn = els['p132ScriptRescueBtn'];
const spkLive = els['ekSpkLive'];
assert.ok(rescueBtn, '#p132ScriptRescueBtn must exist in audio bar');
assert.equal(rescueBtn.hidden, true, 'rescue button must be hidden initially (anti-spoiler)');

// Initial autoplay failure -> friendly prompt, rescue button stays hidden
lastCb('⚠ 音声を再生できませんでした（端末の音声設定を確認するか、「台本を見る」で進めてください）');
assert.equal(rescueBtn.hidden, true, 'rescue button stays hidden on initial autoplay block before user clicks play');

// User clicks play -> playback fails -> warning mentions 📄 文字で見る（スクリプト） AND rescue button becomes visible
const playBtn = els['ekPlayBody'].children.flatMap(function flat(x){ return x && x.children ? [x, ...x.children.flatMap(flat)] : [x]; }).find(n => n && n.tagName === 'BUTTON' && String(n.textContent).includes('音声を聞く'));
assert.ok(playBtn && typeof playBtn.onclick === 'function', 'play button must exist');
playBtn.onclick();
lastCb('⚠ 音声を再生できませんでした（端末の音声設定を確認するか、「台本を見る」で進めてください）');
assert.ok(!spkLive.textContent.includes('台本を見る') && spkLive.textContent.includes('文字で見る（スクリプト）'), 'warning must use real button label');
assert.equal(rescueBtn.hidden, false, 'rescue button must appear on manual playback failure');

// Clicking rescue button reveals script immediately
rescueBtn.onclick();
assert.equal(app.EK._p620UsedScript, true, 'clicking rescue button must reveal script and mark script used');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 452 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-510-fix-132-listening-script-rescue-btn (v${swVer})`);

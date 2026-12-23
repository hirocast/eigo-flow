#!/usr/bin/env node
/**
 * Phase 768 regression test:
 * - In Story Reader, reaching Step 2 (内容チェック) in silent mode and then toggling sound ON
 *   MUST keep Step 3 (内容チェック) unlocked and visible instead of rolling back to locked Step 3.
 * - Toggling sound ON inside Story Reader must immediately refresh home voice display.
 * - Unanswered content check heading must NOT show a premature ✅ checkmark.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const storySrc = fs.readFileSync('js/step/app-story-roadmap.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = (swSrc.match(/CACHE_NAME\s*=\s*['"]eigo-flow-v(\d+)['"]/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1];
assert.ok(swVer && appVer && swVer === appVer && Number(swVer) >= 695, `sw/app must match >= v695 (sw=${swVer}, app=${appVer})`);
assert.ok(fs.statSync('js/step/app-story-roadmap.js').size < 80 * 1024, 'app-story-roadmap.js must stay < 80KiB');

function mkNode(tag, attrs = {}, ...children) {
  const n = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: '',
    innerHTML: '',
    hidden: !!attrs.hidden,
    disabled: !!attrs.disabled,
    style: { cssText: attrs.style || '' },
    dataset: {},
    children: [],
    onclick: attrs.onclick || null,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    addEventListener() {},
    scrollIntoView() {},
    append(...cs) { cs.forEach(c => this.appendChild(c)); },
    appendChild(c) {
      if (c && typeof c === 'object') this.children.push(c);
      else if (typeof c === 'string') this.textContent += c;
      return c;
    },
    replaceChildren(...cs) { this.children = []; this.textContent = ''; cs.forEach(c => this.appendChild(c)); }
  };
  for (const c of children.flat()) n.appendChild(c);
  return n;
}
function findAll(root, pred, out = []) {
  if (!root || typeof root !== 'object') return out;
  if (pred(root)) out.push(root);
  for (const c of (root.children || [])) findAll(c, pred, out);
  return out;
}

const modal = mkNode('div', { id: 'p57StoryModal' });
const bodyEl = mkNode('div');
bodyEl.appendChild(modal);
let renderHomeCalls = 0;
let applySettingsCalls = 0;

const storyItem = {
  id: 'sr3_umb',
  grade: '3',
  title: 'The Lost Umbrella',
  titleJa: 'なくした傘',
  sentences: [
    { en: 'Mio lost her blue umbrella at school.', ja: 'ミオは学校で青い傘をなくしました。' },
    { en: 'A teacher found it near the gym.', ja: '先生が体育館の近くで見つけました。' }
  ],
  quiz: { q: 'What did Mio lose at school?', opts: ['Her umbrella', 'Her bag', 'Her hat', 'Her book'], ans: 0, exp: '本文に blue umbrella とあります。' }
};

const ks = { storyReadDone: {} };
const settings = { sound: false, silentMode: true, audioConsent: false };

const sandbox = {
  window: null, globalThis: null,
  document: {
    body: bodyEl,
    getElementById: (id) => (id === 'p57StoryModal' ? modal : null),
    createElement: (t) => mkNode(t),
    querySelectorAll: () => []
  },
  speechSynthesis: { cancel() {} },
  setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  EIGO_FLOW_STORY_READERS: { STORIES: [storyItem], getStoriesByGrade: () => [storyItem], countWords: () => 20 },
  Date, Math, console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(storySrc, sandbox);

const app = {
  DATA: { settings },
  $: () => null,
  el: (t, a, ...cs) => mkNode(t, a || {}, ...cs),
  sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
  soundAllowed: () => !settings.silentMode && settings.sound,
  kmState: () => ks,
  kmGetCurrentGrade: () => '3',
  saveData() {},
  applySettingsUI() { applySettingsCalls++; },
  renderHome() { renderHomeCalls++; },
  toast() {},
  speakNow() {},
  p90ShuffleChoiceQueue: (arr) => arr,
  p101StopOverlap() {},
  p101PlayOverlapSequence() {},
  p101CalcReadLimitSec: () => ({ targetWpm: 90, limitSec: 60 }),
  p67LaunchConfetti() {},
  wrapFn() {}
};

const mod = sandbox.EigoFlowStoryRoadmap.create(app);
mod.p100OpenStoryLibraryModal('3', { autoOpenStoryId: 'sr3_umb' });
const activeModal = bodyEl.children[bodyEl.children.length - 1];

// In silent mode, advance to Step 2 (内容チェック)
const step2Btn = findAll(activeModal, n => n.tagName === 'BUTTON' && n.textContent.includes('② 内容チェック'))[0];
assert.ok(step2Btn, 'Silent mode must show ② 内容チェック step button');
step2Btn.onclick();

// Unanswered content check heading must NOT have premature ✅
const headingsBefore = findAll(activeModal, n => n.textContent.includes('1問内容チェック'));
assert.ok(headingsBefore.length > 0, 'Content check heading must be rendered');
assert.ok(headingsBefore.every(n => !n.textContent.startsWith('✅')), `Unanswered heading must not start with ✅: ${headingsBefore[0].textContent}`);

// Toggle sound ON via p264SoundOffNotice
const soundBtn = findAll(activeModal, n => n.id === 'p264SoundOffNotice')[0];
assert.ok(soundBtn && typeof soundBtn.onclick === 'function', 'Sound-off toggle button must exist');
soundBtn.onclick();

assert.equal(settings.silentMode, false, 'silentMode must become false');
assert.ok(applySettingsCalls >= 1 && renderHomeCalls >= 1, 'applySettingsUI and renderHome must be called immediately on toggle');

// Content check must STILL be unlocked & visible (no 🔒 locked banner)
const lockedEls = findAll(activeModal, n => String(n.className).includes('p596-quiz-locked'));
assert.equal(lockedEls.length, 0, 'Content check must stay unlocked after switching to sound ON');
const qAfter = findAll(activeModal, n => n.textContent.includes('What did Mio lose at school?'));
assert.ok(qAfter.length > 0, 'Quiz question must remain visible after switching to sound ON');

console.log('PASS phase-768-story-keep-quiz-on-sound-toggle');

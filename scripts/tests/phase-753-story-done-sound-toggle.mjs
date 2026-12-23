// Phase 753 behavior regression test:
// Clicking "タップで音ありにできます" on a completed story in silent mode must:
// 1. Actually turn sound ON (sound=true, silentMode=false)
// 2. Keep wizard on completed step 3 (not jump back to 2/3)
// 3. Keep doneBox visible with quiz praise + Next/List buttons (no dead-end on step 3)
// 4. Mark step ② as ✅ 読んで確認 and step ③ as ✅ 内容チェック

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('js/step/app-story-roadmap.js', 'utf8');
const storyDataSrc = fs.readFileSync('js/data/story-readers.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 680, `expected version >= 680, got v${swVer}`);
assert.ok(fs.statSync('js/step/app-story-roadmap.js').size < 80 * 1024, 'app-story-roadmap.js must stay < 80KiB');

function makeEl(tag, attrs = {}, ...kids) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: (attrs && attrs.id) || '',
    className: (attrs && attrs.class) || '',
    attrs: attrs || {},
    style: {},
    dataset: {},
    hidden: false,
    disabled: false,
    children: [],
    parentNode: null,
    onclick: (attrs && attrs.onclick) || null,
    textContent: '',
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute(k, v) { this.attrs[k] = v; },
    appendChild(c) {
      if (c == null || c === false) return c;
      if (typeof c === 'string' || typeof c === 'number') {
        const t = { textContent: String(c), children: [] };
        this.children.push(t);
        this.textContent += String(c);
        return t;
      }
      if (c.parentNode && c.parentNode.children) {
        c.parentNode.children = c.parentNode.children.filter((x) => x !== c);
      }
      c.parentNode = this;
      this.children.push(c);
      return c;
    },
    append(...cs) { for (const c of cs.flat(Infinity)) this.appendChild(c); },
    remove() {},
    scrollIntoView() {}
  };
  Object.defineProperty(node, 'innerHTML', {
    get() { return ''; },
    set(v) { if (v === '') { this.children = []; this.textContent = ''; } }
  });
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    node.appendChild(k);
  }
  return node;
}

function findAll(node, pred, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (pred(node)) out.push(node);
  for (const c of (node.children || [])) findAll(c, pred, out);
  return out;
}

function collectText(node) {
  if (!node) return '';
  return [node.textContent || '', ...(node.children || []).map(collectText)].join('\n');
}

const bodyKids = [];
const sb = {
  window: {},
  document: {
    getElementById: (id) => {
      for (const k of bodyKids) {
        const hit = findAll(k, (n) => n.id === id)[0];
        if (hit) return hit;
      }
      return null;
    },
    body: {
      appendChild(n) { bodyKids.push(n); return n; }
    }
  },
  setInterval: () => 1,
  clearInterval: () => {},
  setTimeout: () => 1,
  clearTimeout: () => {},
  console
};
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(storyDataSrc, sb);
vm.runInNewContext(src, sb);

const settings = { sound: true, silentMode: true, targetGrade: '5' };
const ks = { storyReadDone: {} };
let applySettingsCalls = 0;

const app = {
  DATA: { settings, eiken: {} },
  $: (id) => sb.document.getElementById(id),
  el: makeEl,
  saveData: () => {},
  applySettingsUI: () => { applySettingsCalls++; },
  sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
  soundAllowed: () => Boolean(settings.sound && !settings.silentMode),
  speakNow: () => {},
  kmState: () => ks,
  kmGetCurrentGrade: () => '5',
  p90ShuffleChoiceQueue: (arr) => arr,
  p101StopOverlap: () => {},
  p101PlayOverlapSequence: () => {},
  p101CalcReadLimitSec: () => ({ targetWpm: 90, limitSec: 60 }),
  p102OpenPronLabModal: () => {},
  p111OpenReadAndLookUpModal: () => {},
  p67LaunchConfetti: () => {},
  recordStudyActivity: () => {},
  renderHome: () => {},
  p116RecordDailyPrintDone: () => {}
};

const mod = sb.EigoFlowStoryRoadmap.create(app);
const st1 = sb.EIGO_FLOW_STORY_READERS.STORIES.find((s) => s.grade === '5');
assert.ok(st1, 'Grade 5 story must exist');
mod.p100OpenStoryLibraryModal('5', { autoOpenStoryId: st1.id });

// 1. In silent mode, advance from step 1 to step 2 and answer quiz correctly
const modal = bodyKids[0];
assert.ok(modal, 'Story modal must be rendered');
const primaryBtn1 = findAll(modal, (n) => n.id === 'p264StoryPrimaryBtn')[0];
assert.ok(primaryBtn1 && typeof primaryBtn1.onclick === 'function', 'Primary button must exist in silent mode');
primaryBtn1.onclick();

const correctOpt = st1.quiz.opts[st1.quiz.ans];
const quizBtns = findAll(modal, (n) => n.tagName === 'BUTTON' && collectText(n).includes(correctOpt));
assert.ok(quizBtns.length >= 1, `Correct quiz option button "${correctOpt}" must exist`);
quizBtns[0].onclick();
assert.equal(ks.storyReadDone[st1.id]?.done, true, 'Story must be marked done after correct quiz');

// 2. Click "タップで音ありにできます" on completed screen
const soundBtn = findAll(modal, (n) => n.id === 'p264SoundOffNotice')[0];
assert.ok(soundBtn && typeof soundBtn.onclick === 'function', 'p264SoundOffNotice must exist while silentMode is ON');
soundBtn.onclick();

// 3. Verify sound is actually ON (both sound=true and silentMode=false)
assert.equal(settings.sound, true, 'settings.sound must be true');
assert.equal(settings.silentMode, false, 'settings.silentMode must be cleared to false');
assert.ok(applySettingsCalls >= 1, 'applySettingsUI must be called');

// 4. Verify wizard stays on completed step 3 (NOT 2/3) and soundOffNotice is gone
const card = modal.children[0];
assert.equal(card.dataset.storyWizardStep, '3', `Wizard must stay on step 3 after sound toggle, got ${card.dataset.storyWizardStep}`);
assert.equal(findAll(modal, (n) => n.id === 'p264SoundOffNotice').length, 0, 'Sound-off notice must disappear once sound is ON');

// 5. Verify doneBox is visible with Next Story & List buttons (no dead-end)
const doneBox = findAll(modal, (n) => n.id === 'p282StoryDoneBox')[0];
assert.ok(doneBox, 'doneBox must exist');
assert.equal(doneBox.style.display, 'flex', 'doneBox must remain visible after toggling sound ON');
const doneText = collectText(doneBox);
assert.ok(doneText.includes('⭕ クイズ正解！'), `doneBox must show quiz praise: ${doneText}`);
assert.ok(findAll(doneBox, (n) => n.id === 'p282NextStoryBtn').length === 1, 'Next Story button must be visible in doneBox');
assert.ok(findAll(doneBox, (n) => n.id === 'p282BackToListBtn').length === 1, 'Back to List button must be visible in doneBox');

// 6. Verify step strip marks ② 読んで確認 and ③ 内容チェック as completed
const stepBtns = findAll(modal, (n) => n.className && n.className.includes('p573-story-steps'))[0].children;
assert.equal(stepBtns.length, 3, 'Voice mode step strip must have 3 steps');
assert.ok(collectText(stepBtns[1]).includes('✅ ② 読んで確認'), `Step 2 must preserve completed reading state: ${collectText(stepBtns[1])}`);
assert.ok(collectText(stepBtns[2]).includes('✅ ③ 内容チェック'), `Step 3 must preserve completed quiz state: ${collectText(stepBtns[2])}`);

console.log('PASS: phase-753-story-done-sound-toggle verified');

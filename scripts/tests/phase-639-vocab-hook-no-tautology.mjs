import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

function makeEl(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: '',
    dataset: {},
    style: {},
    children: [],
    textContent: '',
    appendChild(c) { if (c != null && c !== '') this.children.push(c); return c; },
    classList: { add() {}, remove() {} }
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

function collectText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  return (node.textContent || '') + ' ' + (node.children || []).map(collectText).join(' ');
}

// 1. Load core-logic + all word-episodes and verify formatWordMemoryCue
const ctx = { window: {} };
ctx.window = ctx;
ctx.globalThis = ctx;
for (const f of [
  '../../js/data/core-logic-data.js',
  '../../js/vocab/core-logic.js',
  '../../js/data/word-episodes-ext.js',
  '../../js/data/word-episodes-g5-a.js',
  '../../js/data/word-episodes-g5-b.js',
  '../../js/data/word-episodes-g4.js',
  '../../js/data/word-episodes-g3-a.js',
  '../../js/data/word-episodes-g3-b.js'
]) {
  vm.runInNewContext(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), ctx);
}

const CL = ctx.EIGO_FLOW_CORE_LOGIC;
assert.equal(typeof CL.formatWordMemoryCue, 'function', 'formatWordMemoryCue must be exported');

// Genuine entry: family must keep etymology & hook
const famEp = CL.findWordEpisode('family')[0];
assert.ok(famEp, 'family episode must exist');
const famCue = CL.formatWordMemoryCue(famEp);
assert.equal(famCue.hasCue, true, 'family must have a genuine memory cue');
assert.match(famCue.root, /famulus/, 'family root should keep etymology');
assert.match(famCue.hook, /familiar/, 'family hook should keep cognate clue');

// Tautological entry: "family＝家族" must be stripped completely
const tautCue = CL.formatWordMemoryCue({
  w: 'family',
  ja: '家族',
  root: 'family＝家族',
  memoryHook: '覚え方：family＝家族'
});
assert.equal(tautCue.root, '', 'tautological root must be filtered out');
assert.equal(tautCue.hook, '', 'tautological memoryHook must be filtered out');
assert.equal(tautCue.hasCue, false, 'hasCue must be false when both root and hook are tautological');

// 2. Verify p109BuildWordEpisodeBox omits 覚え方 heading when no genuine cue exists
const modalCtx = {
  window: {
    EIGO_FLOW_CORE_LOGIC: {
      findWordEpisode(word) {
        if (word === 'taut_only') {
          return [{ w: 'family', ja: '家族', root: 'family＝家族', memoryHook: 'family＝家族', collocations: [] }];
        }
        if (word === 'taut_with_coll') {
          return [{ w: 'family', ja: '家族', root: 'family＝家族', memoryHook: 'family＝家族', collocations: [{ en: 'my family', ja: '私の家族' }] }];
        }
        return [famEp];
      },
      formatWordMemoryCue: CL.formatWordMemoryCue
    }
  }
};
modalCtx.globalThis = modalCtx;
vm.runInNewContext(fs.readFileSync(new URL('../../js/home/app-core-modals.js', import.meta.url), 'utf8'), modalCtx);

const modals = modalCtx.window.EigoFlowCoreModals.create({
  el: makeEl,
  $: () => null,
  soundAllowed: () => true,
  sfx: { tap() {} },
  speakNow() {},
  toast() {},
  kmState: () => ({}),
  saveData() {},
  getLocalDateStr: () => '2026-12-22'
});

assert.equal(modals.p109BuildWordEpisodeBox('taut_only', true), null, 'tautology-only word with no collocations must omit episode box completely');

const collOnlyBox = modals.p109BuildWordEpisodeBox('taut_with_coll', true);
assert.ok(collOnlyBox, 'word with collocations should still render collocation box');
const collTxt = collectText(collOnlyBox);
assert.ok(!collTxt.includes('覚え方'), 'must NOT show 覚え方 heading when no genuine cue exists');
assert.ok(collTxt.includes('よく使う表現'), 'should label collocations-only box as よく使う表現');

const genuineBox = modals.p109BuildWordEpisodeBox('family', true);
const genTxt = collectText(genuineBox);
assert.ok(genTxt.includes('覚え方'), 'genuine word should show 覚え方 heading');
assert.ok(genTxt.includes('famulus') && genTxt.includes('familiar'), 'genuine word should show etymology and hook');

// 3. Check pair size cap for app-core-modals + core-logic-modal (< 81,920 B)
const m1 = fs.statSync(new URL('../../js/home/app-core-modals.js', import.meta.url)).size;
const m2 = fs.statSync(new URL('../../js/home/core-logic-modal.js', import.meta.url)).size;
assert.ok(m1 + m2 <= 81920, `app-core-modals + core-logic-modal must stay <= 81920 B (got ${m1 + m2})`);

console.log(`PASS phase-639-vocab-hook-no-tautology (modalPair=${m1 + m2}B)`);

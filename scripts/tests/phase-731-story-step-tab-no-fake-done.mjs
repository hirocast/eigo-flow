// Phase 731 regression test:
// Clicking story reading step tabs (① 聞く / ② 重ねて言う) must only switch the active step
// without marking uncompleted prior steps as done (✓/✅) and without auto-starting audio playback.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const storySrc = fs.readFileSync(path.join(repoRoot, 'js/step/app-story-roadmap.js'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 656, 'sw/app versions must match and be >= v656');
assert.ok(Buffer.byteLength(storySrc, 'utf8') < 81920, 'js/step/app-story-roadmap.js must stay < 80KiB');

function makeNode(tag, attrs = {}, ...kids) {
  const node = {
    tagName: String(tag).toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: '',
    hidden: !!attrs.hidden,
    open: !!attrs.open,
    dataset: {},
    style: { cssText: attrs.style || '' },
    children: [],
    parentNode: null,
    onclick: attrs.onclick || null,
    ontoggle: attrs.ontoggle || null,
    showModal() { this.open = true; },
    close() { this.open = false; },
    append(...items) {
      for (const it of items) {
        if (it == null || it === false) continue;
        if (typeof it === 'string' || typeof it === 'number') {
          this.textContent += String(it);
        } else {
          this.appendChild(it);
        }
      }
    },
    appendChild(child) {
      if (!child) return child;
      if (child.parentNode && child.parentNode.children) {
        const i = child.parentNode.children.indexOf(child);
        if (i >= 0) child.parentNode.children.splice(i, 1);
      }
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    remove() {
      if (this.parentNode && this.parentNode.children) {
        const i = this.parentNode.children.indexOf(this);
        if (i >= 0) this.parentNode.children.splice(i, 1);
      }
      this.parentNode = null;
    },
    set innerHTML(v) {
      this.children = [];
      this.textContent = String(v || '');
    },
    get innerHTML() {
      return this.textContent;
    },
    findById(id) {
      if (this.id === id) return this;
      for (const c of this.children) {
        const hit = c && c.findById && c.findById(id);
        if (hit) return hit;
      }
      return null;
    },
    findByClass(cls) {
      if (this.className && this.className.split(/\s+/).includes(cls)) return this;
      for (const c of this.children) {
        const hit = c && c.findByClass && c.findByClass(cls);
        if (hit) return hit;
      }
      return null;
    }
  };
  node.append(...kids);
  return node;
}

const body = makeNode('body');
const km = { storyReadDone: {}, storyReadCount: 0, vocabCleared: {}, eikenSolved: {}, eikenWeak: {} };
let overlapCalls = 0;
let overlapCb = null;
let speakCalls = 0;

const sb = {
  document: { body, getElementById: (id) => body.findById(id) },
  console,
  Date,
  Math,
  setInterval: () => 1,
  clearInterval: () => {},
  EIGO_FLOW_STORY_READERS: {
    STORIES: [{
      id: 'st5_rainy',
      grade: '5',
      title: 'A Rainy Day',
      titleJa: '雨の日',
      theme: '天気',
      sentences: [
        { en: 'It is rainy today.', ja: '今日は雨です。' },
        { en: 'I stay at home.', ja: '私は家にいます。' }
      ],
      quiz: { q: 'How is the weather?', opts: ['Rainy', 'Sunny'], ans: 0, exp: '雨です。' }
    }],
    countWords: () => 10,
    getStoriesByGrade: (g) => sb.EIGO_FLOW_STORY_READERS.STORIES.filter(s => s.grade === String(g))
  },
  EigoFlowStoryReadingFinish: null
};
sb.window = sb;
vm.runInNewContext(storySrc, sb);

const mod = sb.EigoFlowStoryRoadmap.create({
  $: (id) => body.findById(id),
  el: (tag, attrs, ...kids) => makeNode(tag, attrs || {}, ...kids),
  kmState: () => km,
  saveData: () => {},
  sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
  soundAllowed: () => true,
  speakNow: () => { speakCalls++; },
  p101PlayOverlapSequence: (_sents, cb) => { overlapCalls++; overlapCb = cb; },
  p101StopOverlap: () => {},
  p67LaunchConfetti: () => {},
  p101CalcReadLimitSec: () => ({ targetWpm: 60, limitSec: 30 }),
  renderFocusHome: () => {},
  EIKEN_EXAM_DATA: { '5': {} },
  app: { DATA: { settings: { sound: true } }, ekGrade: '5' }
});

mod.p100OpenStoryLibraryModal('5', { openList: false });

const stepStrip = body.findByClass('p573-story-steps');
const primaryBtn = body.findById('p264StoryPrimaryBtn');
assert.ok(stepStrip && stepStrip.children.length === 3, 'Must render 3 step tabs');

const getStep1Btn = () => stepStrip.children[0];
const getStep2Btn = () => stepStrip.children[1];
const getRuleLine = () => {
  const walk = (n) => {
    if (!n) return null;
    if (n.textContent && n.textContent.startsWith('読み方：')) return n;
    for (const c of (n.children || [])) { const hit = walk(c); if (hit) return hit; }
    return null;
  };
  return walk(body);
};

// 1. Clicking ② 重ねて言う on an unread story must NOT auto-play audio and must NOT mark ① as done
getStep2Btn().onclick();
assert.equal(overlapCalls, 0, 'Clicking ② tab must not auto-start overlap audio');
assert.equal(speakCalls, 0, 'Clicking ② tab must not auto-start speakNow');
assert.ok(!km.storyReadDone.st5_rainy || !km.storyReadDone.st5_rainy.heard, 'Clicking ② tab must not set heard=true');
assert.ok(!getStep1Btn().textContent.includes('✅') && !getStep1Btn().textContent.includes('✓'), '① 聞く tab must not show checkmark after only clicking ② tab');
assert.ok(primaryBtn.textContent.includes('重ねて言う'), 'Primary CTA should invite explicit start of ② 重ねて言う');
const rule2 = getRuleLine();
assert.ok(rule2 && !rule2.textContent.includes('①聞く完了'), 'Rule line must not falsely say ①聞く完了 when ① was not completed');

// 2. Clicking ① 聞く tab back must also NOT auto-play audio
getStep1Btn().onclick();
assert.equal(overlapCalls, 0, 'Clicking ① tab must not start overlap audio');
assert.equal(speakCalls, 0, 'Clicking ① tab must not auto-play speakNow');
assert.ok(primaryBtn.textContent.includes('まず聞く'), 'Returning to ① tab restores primary CTA to まず聞く');

// 3. Switching to ② and explicitly pressing primary CTA starts overlap; completing it marks ② done without faking ① done
getStep2Btn().onclick();
assert.equal(overlapCalls, 0, 'Still no auto-play on tab switch');
primaryBtn.onclick();
assert.equal(overlapCalls, 1, 'Explicit primary CTA click starts overlap playback');
overlapCb({ idx: 1, phase: 'done', total: 2 });
assert.equal(Boolean(km.storyReadDone.st5_rainy && km.storyReadDone.st5_rainy.overlapped), true, 'Completing overlap marks overlapped=true');
assert.equal(Boolean(km.storyReadDone.st5_rainy && km.storyReadDone.st5_rainy.heard), false, 'Completing only ② must not retroactively mark ① heard=true');
assert.ok(!getStep1Btn().textContent.includes('✅'), '① 聞く tab stays unchecked when only ② was performed');
assert.ok(getStep2Btn().textContent.includes('✅'), '② 重ねて言う tab gets ✅ after actual completion');

console.log('PASS: phase-731-story-step-tab-no-fake-done');

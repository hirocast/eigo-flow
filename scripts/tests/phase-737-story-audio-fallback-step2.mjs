// Phase 737 regression test:
// Clicking "音声なしで本文へ進む" after audio failure must open Step 2 with visible story text,
// then clicking the primary CTA ("✅ 本文を確認した（内容チェックへ）") advances to Step 3 quiz without re-triggering audio.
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
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 663, 'sw/app versions must match and be >= v663');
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
    scrollIntoView() {},
    showModal() { this.open = true; },
    close() { this.open = false; },
    append(...items) {
      for (const it of items) {
        if (it == null || it === false) continue;
        if (typeof it === 'string' || typeof it === 'number') this.textContent += String(it);
        else this.appendChild(it);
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
    set innerHTML(v) { this.children = []; this.textContent = String(v || ''); },
    get innerHTML() { return this.textContent; },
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
let lastUtterance = null;

const sb = {
  document: { body, getElementById: (id) => body.findById(id) },
  console,
  Date,
  Math,
  setInterval: () => 1,
  clearInterval: () => {},
  SpeechSynthesisUtterance: function(txt) { this.text = txt; this.lang = ''; this.onend = null; this.onerror = null; },
  speechSynthesis: {
    cancel() {},
    speak(u) { lastUtterance = u; }
  },
  EIGO_FLOW_STORY_READERS: {
    STORIES: [{
      id: 'st5_aqua',
      grade: '5',
      title: 'A Trip to the Aquarium',
      titleJa: '水族館への旅行',
      theme: 'お出かけ',
      sentences: [
        { en: 'Yuki is eleven years old.', ja: 'ユキは11歳です。' },
        { en: 'She went to the aquarium.', ja: '彼女は水族館へ行きました。' }
      ],
      quiz: { q: 'How old is Yuki?', opts: ['eleven', 'ten'], ans: 0, exp: '本文に eleven years old とあります。' }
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
  speakNow: () => {},
  p101PlayOverlapSequence: () => { overlapCalls++; },
  p101StopOverlap: () => {},
  p67LaunchConfetti: () => {},
  p101CalcReadLimitSec: () => ({ targetWpm: 60, limitSec: 30 }),
  renderFocusHome: () => {},
  EIKEN_EXAM_DATA: { '5': {} },
  app: { DATA: { settings: { sound: true } }, ekGrade: '5' }
});

mod.p100OpenStoryLibraryModal('5', { openList: false });

const primaryBtn = body.findById('p264StoryPrimaryBtn');
const fallbackBtn = body.findById('p649StoryAudioFallbackBtn');
const sentHost = body.findById('p561StorySentHost');
const quizSec = body.findById('p264StoryQuizBox');
const banner = body.findById('p561StoryWizardHeader');
const card = body.findByClass('p35-modal-card');

assert.ok(primaryBtn && fallbackBtn && sentHost && quizSec && banner && card, 'story reader DOM must mount');

// 1. Start audio and simulate playback failure
primaryBtn.onclick();
assert.ok(lastUtterance && typeof lastUtterance.onerror === 'function', 'audio playback should register onerror');
lastUtterance.onerror();
assert.equal(fallbackBtn.hidden, false, 'fallback button must appear after audio failure');

// 2. Click "音声なしで本文へ進む" -> must land on Step 2 with OPEN story text and hidden quiz
fallbackBtn.onclick();
assert.equal(card.dataset.storyWizardStep, '2', 'audio fallback must land on Step 2 (reading), not Step 3');
assert.equal(sentHost.hidden, false, 'story text host must be visible (not collapsed) on Step 2');
assert.equal(quizSec.hidden, true, 'quiz section must remain hidden until user confirms reading text');
assert.equal(primaryBtn.hidden, false, 'primary CTA must remain visible on Step 2');
assert.ok(primaryBtn.textContent.includes('本文を確認した'), `primary CTA should invite advancing to quiz, got: ${primaryBtn.textContent}`);
assert.ok(banner.textContent.includes('本文を読んで確認'), `banner should guide reading text, got: ${banner.textContent}`);

// 3. Click primary CTA ("✅ 本文を確認した（内容チェックへ）") -> advances to Step 3 quiz without triggering overlap audio
primaryBtn.onclick();
assert.equal(card.dataset.storyWizardStep, '3', 'primary CTA from Step 2 fallback must advance to Step 3 quiz');
assert.equal(quizSec.hidden, false, 'quiz section must be visible on Step 3');
assert.equal(overlapCalls, 0, 'audio fallback progression must NOT call p101StartOverlap');

console.log('PASS: phase-737-story-audio-fallback-step2');

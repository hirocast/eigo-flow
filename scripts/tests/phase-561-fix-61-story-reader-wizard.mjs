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

// 1. Version parity >= v502 & size cap
const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 502, 'sw/app versions must match and be >= v502');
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
      if (v === '') { this.children = []; this.textContent = ''; }
    },
    get innerHTML() { return this.textContent; },
    findById(id) {
      if (this.id === id) return this;
      for (const c of this.children) {
        const hit = c.findById(id);
        if (hit) return hit;
      }
      return null;
    },
    findByClass(cls) {
      if (String(this.className || '').split(/\s+/).includes(cls)) return this;
      for (const c of this.children) {
        const hit = c.findByClass(cls);
        if (hit) return hit;
      }
      return null;
    }
  };
  node.append(...kids);
  return node;
}

function runStoryModal({ soundOn }) {
  const body = makeNode('body');
  const km = { storyReads: {}, storyReadCount: 0, vocabCleared: {}, eikenSolved: {}, eikenWeak: {} };
  let overlapCb = null;
  const sb = {
    document: { body, getElementById: (id) => body.findById(id) },
    console,
    Date,
    Math,
    setInterval: () => 1,
    clearInterval: () => {},
    EIGO_FLOW_STORY_READERS: {
      STORIES: [{
        id: 'st5_1',
        grade: '5',
        title: 'A Sunny Day',
        titleJa: '晴れの日',
        theme: 'be動詞',
        sentences: [
          { en: 'It is a sunny day.', ja: '今日は晴れの日です。' },
          { en: 'Ken goes to the park.', ja: 'ケンは公園に行きます。' }
        ],
        quiz: { q: 'Where does Ken go?', opts: ['To the park', 'To school'], ans: 0, exp: '公園に行きます。' }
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
    soundAllowed: () => soundOn,
    speakNow: () => {},
    p101StopOverlap: () => {},
    p101PlayOverlapSequence: (_sents, cb) => { overlapCb = cb; },
    p101CalcReadLimitSec: () => 20,
    p90ShuffleChoiceQueue: (q) => q,
    p67LaunchConfetti: () => {},
    p102OpenPronLabModal: () => {},
    p111OpenReadAndLookUpModal: () => {},
    DATA: { settings: { sound: soundOn } },
    KUMON_UNITS: [],
    EIKEN_BANKS: {}
  });
  mod.p100OpenStoryLibraryModal('5', { openList: false });
  return { body, km, finishOverlap: () => overlapCb && overlapCb({ idx: 1, phase: 'done', total: 2 }) };
}

// 2. Voice mode: Step 1 -> Step 2 -> Step 3 wizard transitions
{
  const { body, finishOverlap } = runStoryModal({ soundOn: true });
  const header = body.findById('p561StoryWizardHeader');
  const primaryBtn = body.findById('p264StoryPrimaryBtn');
  const sentHost = body.findById('p561StorySentHost');
  const refFold = body.findById('p561StoryRefText');
  const tools = body.findById('p242StoryTools');
  const quiz = body.findByClass('p596-quiz-locked').parentNode;

  assert.ok(header && header.textContent.includes('ステップ 1/3'), 'Voice mode starts on Step 1/3');
  assert.equal(sentHost.hidden, false, 'Step 1 shows sentences for listening');
  assert.equal(quiz.hidden, true, 'Step 1 hides quiz section');
  assert.equal(tools.open, false, 'Step 1 keeps extra training tools collapsed');
  assert.equal(refFold.hidden, true, 'Step 1 hides reference fold');

  // Complete Step 1 (heard) via primary button (no SpeechSynthesisUtterance in sandbox -> fallback path)
  primaryBtn.onclick();
  assert.ok(header.textContent.includes('ステップ 2/3'), 'Completing Step 1 advances to Step 2/3');
  assert.ok(primaryBtn.textContent.includes('重ねて言う'), 'Step 2 primary button prompts shadowing');
  assert.equal(quiz.hidden, true, 'Step 2 still hides quiz section');
  assert.equal(tools.open, false, 'Step 2 keeps extra training tools collapsed');

  // Start & complete Step 2 (overlap)
  primaryBtn.onclick();
  finishOverlap();
  assert.ok(header.textContent.includes('ステップ 3/3'), 'Completing Step 2 advances to Step 3/3');
  assert.equal(quiz.hidden, false, 'Step 3 reveals quiz section');
  assert.equal(tools.open, false, 'Step 3 keeps extra training tools collapsed by default');
  assert.equal(sentHost.hidden, true, 'Step 3 hides inline sentence list');
  assert.equal(refFold.hidden, false, 'Step 3 provides collapsed reference text fold');
  assert.equal(refFold.open, false, 'Reference text fold starts collapsed on Step 3');
}

// 3. Silent mode: Step 1/2 -> Step 2/2 wizard transition
{
  const { body } = runStoryModal({ soundOn: false });
  const header = body.findById('p561StoryWizardHeader');
  const primaryBtn = body.findById('p264StoryPrimaryBtn');
  const sentHost = body.findById('p561StorySentHost');
  const refFold = body.findById('p561StoryRefText');
  const tools = body.findById('p242StoryTools');

  assert.ok(header && header.textContent.includes('ステップ 1/2'), 'Silent mode starts on Step 1/2');
  assert.equal(sentHost.hidden, false, 'Silent Step 1 shows sentences');
  assert.equal(tools.open, false, 'Silent Step 1 keeps extra training tools collapsed');

  primaryBtn.onclick();
  assert.ok(header.textContent.includes('ステップ 2/2'), 'Clicking primary button advances to Step 2/2');
  assert.equal(sentHost.hidden, true, 'Silent Step 2 folds sentences into reference details');
  assert.equal(refFold.hidden, false, 'Silent Step 2 shows reference details');
  assert.equal(tools.open, false, 'Silent Step 2 keeps extra training tools collapsed by default');
}

console.log('PASS: phase-561-fix-61-story-reader-wizard');

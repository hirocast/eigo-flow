// Phase 734 regression test:
// In readonly mode (?readonly=1), advancing/completing a story must NOT increment persisted
// storyReadDone or the story list read count, keeping Home and Story List counts identical.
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
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 659, 'sw/app versions must match and be >= v659');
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
      for (const c of this.children) { const hit = c && c.findById && c.findById(id); if (hit) return hit; }
      return null;
    },
    findAll(pred) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (pred(n)) out.push(n);
        for (const c of n.children || []) walk(c);
      };
      walk(this);
      return out;
    },
    getFullText() {
      return this.textContent + this.children.map(c => (c && c.getFullText ? c.getFullText() : '')).join(' ');
    }
  };
  node.append(...kids);
  return node;
}

function runScenario({ readonly }) {
  const body = makeNode('body');
  const km = {
    storyReadDone: { st5_1: { done: true, words: 10, at: 1000 } },
    vocabCleared: {}, eikenSolved: {}, eikenWeak: {}
  };
  const sb = {
    __EIGO_FLOW_READONLY__: readonly,
    location: { search: readonly ? '?readonly=1' : '' },
    document: { body, getElementById: (id) => body.findById(id) },
    console, Date, Math, Object, Array, String, Number, Boolean,
    setInterval: () => 1, clearInterval: () => {},
    EIGO_FLOW_STORY_READERS: {
      STORIES: [
        {
          id: 'st5_1', grade: '5', title: 'Done Story', titleJa: '既読', theme: 'be動詞',
          sentences: [{ en: 'I am Ken.', ja: '私はケンです。' }],
          quiz: { q: 'Who?', opts: ['Ken', 'Tom'], ans: 0, exp: 'Ken' }
        },
        {
          id: 'st5_2', grade: '5', title: 'The Library Card', titleJa: '図書館カード', theme: '一般動詞',
          sentences: [{ en: 'She reads a book.', ja: '彼女は本を読みます。' }],
          quiz: { q: 'What does she read?', opts: ['A book', 'A map'], ans: 0, exp: '本を読みます。' }
        }
      ],
      countWords: () => 10,
      getStoriesByGrade: (g) => sb.EIGO_FLOW_STORY_READERS.STORIES.filter(s => s.grade === String(g))
    },
    EigoFlowStoryReadingFinish: null
  };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(storySrc, sb);

  const mod = sb.EigoFlowStoryRoadmap.create({
    $: (id) => body.findById(id),
    el: (tag, attrs, ...kids) => makeNode(tag, attrs || {}, ...kids),
    kmState: () => km,
    saveData: () => {},
    sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
    soundAllowed: () => false, // silent mode for deterministic 2-step flow
    speakNow: () => {},
    p101PlayOverlapSequence: (_s, cb) => cb && cb({ idx: 0, phase: 'done', total: 1 }),
    p101StopOverlap: () => {},
    p67LaunchConfetti: () => {},
    p101CalcReadLimitSec: () => ({ targetWpm: 60, limitSec: 30 }),
    renderFocusHome: () => {},
    EIKEN_EXAM_DATA: { '5': {} },
    app: { DATA: { settings: { sound: false } }, ekGrade: '5' }
  });

  // Open unread story (st5_2), complete step 1, pass quiz, then return to list
  mod.p100OpenStoryLibraryModal('5', { openList: false });
  const priBtn = body.findById('p264StoryPrimaryBtn');
  priBtn.onclick();
  const ansBtn = body.findAll(n => n.tagName === 'BUTTON' && n.textContent.includes('A book'))[0];
  assert.ok(ansBtn, 'Quiz answer button must be available');
  ansBtn.onclick();

  const doneText = body.getFullText();
  const backBtn = body.findById('p282BackToListBtn');
  assert.ok(backBtn, 'Back to list button must exist');
  backBtn.onclick();

  const listText = body.getFullText();
  const persistedDoneCount = Object.keys(km.storyReadDone).filter(id => km.storyReadDone[id] && km.storyReadDone[id].done).length;
  return { persistedDoneCount, doneText, listText };
}

// 1. Readonly mode: persisted count stays 1, list still shows 読了 1/2編, done box shows non-increment notice
const ro = runScenario({ readonly: true });
assert.equal(ro.persistedDoneCount, 1, 'Readonly mode must NOT mutate km.storyReadDone');
assert.ok(ro.listText.includes('読了 1/2編'), `Readonly list must stay at 読了 1/2編, got: ${ro.listText}`);
assert.ok(ro.doneText.includes('確認モードのため読了数には加算されません'), 'Readonly done box must explain non-increment');

// 2. Normal mode: persisted count increments to 2, list shows 読了 2/2編
const norm = runScenario({ readonly: false });
assert.equal(norm.persistedDoneCount, 2, 'Normal mode must still record completed story');
assert.ok(norm.listText.includes('読了 2/2編'), `Normal list must show 読了 2/2編, got: ${norm.listText}`);

console.log('PASS: phase-734-story-readonly-no-count-increment');

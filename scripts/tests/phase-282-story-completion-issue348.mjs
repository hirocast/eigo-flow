// Phase 282 (v228) regression guard (#348):
// 1. Completion rule shown upfront at top of reader
// 2. In-place overlap button shown right after quiz pass (no scroll-back required)
// 3. Mid-stop during overlap does NOT mark story done and updates status to paused state
// 4. Full overlap completion marks story done and shows completion box + 1-tap Next Story CTA
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const storyJs = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

assert.ok(!/\b(?:confirm|alert)\s*\(/.test(storyJs), 'app-story-roadmap.js must not use confirm()/alert()');
assert.ok(Buffer.byteLength(storyJs, 'utf8') < 81920, 'app-story-roadmap.js must stay < 80KB');

function makeNode(tag, attrs = {}, children = []) {
  const node = {
    tagName: String(tag).toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    style: { cssText: attrs.style || '', display: '' },
    children: [],
    _text: '',
    append(...items) {
      for (const it of items.flat()) {
        if (it == null || it === false) continue;
        if (typeof it === 'string' || typeof it === 'number') this._text += String(it);
        else this.children.push(it);
      }
    },
    appendChild(it) { this.append(it); return it; },
    replaceChildren(...items) { this.children = []; this._text = ''; this.append(...items); },
    remove() {},
    scrollIntoView() { this._scrolled = true; },
    get textContent() { return this._text + this.children.map(c => c.textContent).join(' '); },
    set textContent(v) { this._text = String(v); this.children = []; },
    get innerHTML() { return this.textContent; },
    set innerHTML(v) { this._text = String(v); this.children = []; },
    findById(id) {
      if (this.id === id) return this;
      for (const c of this.children) { const f = c.findById(id); if (f) return f; }
      return null;
    },
    findAll(pred, out = []) {
      if (pred(this)) out.push(this);
      for (const c of this.children) c.findAll(pred, out);
      return out;
    }
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'id' || k === 'class' || k === 'style') continue;
    node[k] = v;
  }
  node.append(children);
  return node;
}

const el = (tag, attrs, ...children) => makeNode(tag, attrs || {}, children);
const stories = [
  {
    id: 'st_lib', grade: '3', title: 'The Community Library', titleJa: '地域の図書館', theme: '現在完了',
    sentences: Array.from({ length: 8 }, (_, i) => ({ en: `Sentence ${i + 1}.`, ja: `文${i + 1}。` })),
    quiz: { q: 'Where?', opts: ['Library', 'Park'], ans: 0, exp: '図書館です。' }
  },
  {
    id: 'st_river', grade: '3', title: 'The River Clean-Up', titleJa: '川の清掃', theme: '受動態',
    sentences: [{ en: 'We cleaned the river.', ja: '川を掃除しました。' }],
    quiz: { q: 'What?', opts: ['River', 'Hill'], ans: 0, exp: '川です。' }
  }
];
const state = { storyReadDone: {}, DATA: { settings: { sound: true, targetGrade: '3' } } };
const bodyNodes = [];
let activeOverlapCb = null;
let stoppedCount = 0;

const sandbox = {
  window: {
    EIGO_FLOW_STORY_READERS: {
      STORIES: stories,
      getStoriesByGrade: g => stories.filter(s => s.grade === String(g)),
      countWords: () => 96,
      getMilestoneProgress: ids => ({ readStories: ids.length, totalStories: 36, readWords: ids.length * 96, libraryTotalWords: 3600, nextMilestone: 1000, pct: 5 })
    }
  },
  document: { body: { appendChild(n) { bodyNodes.push(n); } } },
  Date, setInterval, clearInterval
};
vm.createContext(sandbox);
vm.runInContext(storyJs, sandbox);

const mod = sandbox.window.EigoFlowStoryRoadmap.create({
  DATA: state.DATA,
  $: id => bodyNodes.map(n => n.findById(id)).find(Boolean) || null,
  el,
  saveData: () => {},
  sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
  soundAllowed: () => !!state.DATA.settings.sound,
  speakNow: () => {},
  kmState: () => state,
  p111OpenReadAndLookUpModal: () => {},
  ekWeakMap: () => ({}),
  p90ShuffleChoiceQueue: q => q,
  p102OpenPronLabModal: () => {},
  p101CalcReadLimitSec: () => ({ targetWpm: 100, limitSec: 62 }),
  p101StopOverlap: () => { stoppedCount++; activeOverlapCb = null; },
  p101PlayOverlapSequence: (_sents, cb) => { activeOverlapCb = cb; },
  k13EvaluateReadingClear: (rec, isSil) => ({ masterStamped: !!(rec && rec.readAloudMaster), silentCompleted: isSil }),
  p67LaunchConfetti: () => {},
  kfGetCategories: () => [],
  applySettingsUI: () => {}
});

mod.p100OpenStoryLibraryModal('3', { openList: false });
const modal = bodyNodes[bodyNodes.length - 1];

// 1. Upfront completion rule line at top
const ruleLine = modal.findById('p282StoryRuleLine');
assert.ok(ruleLine && ruleLine.textContent.includes('読み方：'), 'Upfront completion rule line must be shown');

// 2. #596: Before ①② are completed, quiz choices must be locked (not answerable early)
const quizBox = modal.findById('p264StoryQuizBox');
assert.equal(quizBox.findAll(n => n.tagName === 'BUTTON' && n.textContent.includes('Library')).length, 0, '#596: Quiz choices must be locked before ①②');
assert.ok(quizBox.textContent.includes('🔒'), '#596: Locked message must be shown before ①②');

// 3. Complete ① (hear), then start ② (overlap), advance to sentence 5/8, then STOP mid-way -> MUST NOT mark done
const primaryBtn = modal.findById('p264StoryPrimaryBtn');
primaryBtn.onclick(); // ① hear
primaryBtn.onclick(); // ② start overlap
assert.ok(typeof activeOverlapCb === 'function', 'Overlap sequence must start');
activeOverlapCb({ idx: 4, phase: 'model', total: 8 });
const statusEl = modal.findById('p282StoryStatus');
assert.ok(statusEl.textContent.includes('文 5 / 8'), 'Status must reflect sentence 5/8');

assert.ok(primaryBtn.textContent.includes('止める'), 'Primary button must show stop label during overlap');
primaryBtn.onclick(); // mid-stop!
assert.equal(stoppedCount, 1);
assert.equal(!!(state.storyReadDone.st_lib && state.storyReadDone.st_lib.done), false, 'Mid-stop during overlap must NOT mark story done');
assert.ok(statusEl.textContent.includes('文 5/8 で止めました'), 'Status after mid-stop must clearly show paused state');
assert.ok(!statusEl.textContent.includes('再生中') && !statusEl.textContent.includes('読了ずみ'), 'Status must not simultaneously show playing or done');

// 4. Restart overlap and finish to phase === 'done' -> unlocks ③ quiz; answer correctly -> marks done, shows completion box + Next Story CTA
primaryBtn.onclick();
assert.ok(typeof activeOverlapCb === 'function', 'Overlap sequence must restart');
activeOverlapCb({ idx: 7, phase: 'overlap', total: 8 });
assert.equal(!!(state.storyReadDone.st_lib && state.storyReadDone.st_lib.done), false, 'Still not done until phase === done');
activeOverlapCb({ idx: -1, phase: 'done', total: 8 });
assert.equal(!!(state.storyReadDone.st_lib && state.storyReadDone.st_lib.done), false, 'Still needs ③ quiz after overlap');

const optBtns = quizBox.findAll(n => n.tagName === 'BUTTON' && n.textContent.includes('Library'));
assert.equal(optBtns.length, 1, '#596: Quiz must unlock after ①② complete');
optBtns[0].onclick();
assert.equal(state.storyReadDone.st_lib.done, true, 'Quiz pass after ①② must mark story done');

const doneBox = modal.findById('p282StoryDoneBox');
assert.equal(doneBox.style.display, 'flex', 'Completion box must be visible');
assert.ok(doneBox.textContent.includes('✅ 読了！全8文・96語を読みました'), 'Completion summary text must match');
const nextBtn = modal.findById('p282NextStoryBtn');
assert.ok(nextBtn && nextBtn.textContent.includes('次の話へ：The River Clean-Up'), 'Next story button must target The River Clean-Up');

// 1-tap transitions to next story
nextBtn.onclick();
assert.ok(modal.textContent.includes('The River Clean-Up'), 'Clicking Next Story must open The River Clean-Up directly');

// 5. Version parity (>= v228)
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 228, `Version mismatch or < v228: sw=${swVer} app=${appVer}`);

console.log('PASS: phase-282-story-completion-issue348');

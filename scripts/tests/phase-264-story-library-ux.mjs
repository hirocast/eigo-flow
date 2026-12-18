// Phase 264 (v211) regression guard (#262): Story library next-up CTA, done badges, full-screen reader, staged primary button, hidden initial translation, and sound-OFF notice
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const storyJs = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

// 1. Static guards: full-screen CSS, no E-Pencil jargon, version parity v211+
assert.ok(uxCss.includes('#p100StoryModal') && uxCss.includes('100vw') && uxCss.includes('100dvh'), 'Story modal must be full-screen in css/ux-polish.css');
assert.ok(!storyJs.includes('E-Pencil'), 'E-Pencil internal jargon must be removed from js/kumon/app-story-roadmap.js');
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 211, `Version mismatch or < v211: sw=${swVer} app=${appVer}`);

// 2. Runtime DOM simulation for list view & reader view
function makeNode(tag, attrs = {}, children = []) {
  const node = {
    tagName: String(tag).toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    style: { cssText: attrs.style || '' },
    children: [],
    listeners: {},
    _text: '',
    append(...items) {
      for (const it of items.flat()) {
        if (it == null || it === false) continue;
        if (typeof it === 'string' || typeof it === 'number') {
          this._text += String(it);
        } else {
          this.children.push(it);
        }
      }
    },
    appendChild(it) { this.append(it); return it; },
    replaceChildren(...items) { this.children = []; this._text = ''; this.append(...items); },
    remove() { this._removed = true; },
    scrollIntoView() {},
    get textContent() {
      return this._text + this.children.map(c => c.textContent).join(' ');
    },
    set textContent(v) {
      this._text = String(v);
      this.children = [];
    },
    get innerHTML() { return this.textContent; },
    set innerHTML(v) { this._text = String(v); this.children = []; },
    findById(id) {
      if (this.id === id) return this;
      for (const c of this.children) {
        const f = c.findById(id);
        if (f) return f;
      }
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
    if (k === 'onclick') node.onclick = v;
    else node[k] = v;
  }
  node.append(children);
  return node;
}

const el = (tag, attrs, ...children) => makeNode(tag, attrs || {}, children);
const stories = [
  { id: 'st_1', grade: '3', title: 'First Story', titleJa: '最初の話', theme: '学校', sentences: [{ en: 'Hello world.', ja: 'こんにちは世界。' }], quiz: { q: 'Q?', opts: ['A', 'B'], ans: 0, exp: '解説' } },
  { id: 'st_2', grade: '3', title: 'The School Festival', titleJa: '文化祭', theme: '行事', sentences: [{ en: 'We had fun.', ja: '楽しかったです。' }], quiz: { q: 'Q2?', opts: ['A2', 'B2'], ans: 0, exp: '解説2' } }
];
const state = {
  storyReadDone: { st_1: { done: true, words: 80, bestWpm: 110 } },
  DATA: { settings: { sound: false, targetGrade: '3' } }
};
const bodyNodes = [];
const sandbox = {
  window: {
    EIGO_FLOW_STORY_READERS: {
      STORIES: stories,
      getStoriesByGrade: g => stories.filter(s => s.grade === String(g)),
      countWords: st => 120,
      getMilestoneProgress: ids => ({ readStories: ids.length, totalStories: 36, readWords: 120, libraryTotalWords: 3600, nextMilestone: 1000, pct: 12 })
    }
  },
  document: {
    body: {
      appendChild(n) { bodyNodes.push(n); }
    }
  },
  Date,
  setInterval,
  clearInterval
};
vm.createContext(sandbox);
vm.runInContext(storyJs, sandbox);

const appMock = {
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
  p101CalcReadLimitSec: () => ({ targetWpm: 100, limitSec: 60 }),
  p101StopOverlap: () => {},
  p101PlayOverlapSequence: () => {},
  k13EvaluateReadingClear: (rec, isSil) => ({ masterStamped: !isSil, silentCompleted: isSil }),
  k13BuildStepBadgeRow: () => el('div', { class: 'k13-step-bar' }, 'NON_CLICKABLE'),
  p67LaunchConfetti: () => {},
  kfGetCategories: () => [],
  applySettingsUI: () => {}
};

const mod = sandbox.window.EigoFlowStoryRoadmap.create(appMock);

// Test A: List view shows title, single next-up CTA (st_2), done badge on st_1, reading time 約1分
mod.p100OpenStoryLibraryModal('3', { openList: true });
const modal = bodyNodes[bodyNodes.length - 1];
const listTxt = modal.textContent;
assert.ok(listTxt.includes('📖 多読ライブラリー'), 'Aligned title missing in list view');
assert.ok(listTxt.includes('▶ 次はこれ：The School Festival（約1分）'), 'Single next-up CTA missing or wrong story');
assert.ok(listTxt.includes('✅ 読了（約1分）'), 'Completed story must show ✅ 読了 badge');
assert.ok(listTxt.includes('累計多読：120語') && listTxt.includes('✅ 読了（約1分）'), 'Gauge word count and card reading time must both display');

// Test B: Reader view (sound OFF) starts with translation hidden, shows sound-OFF notice, tap hint, and primary button
const nextBtn = modal.findById('p264NextStoryBtn');
assert.ok(nextBtn, 'p264NextStoryBtn must exist');
nextBtn.onclick();
const readerTxtOff = modal.textContent;
assert.ok(!readerTxtOff.includes('楽しかったです。'), 'Japanese translation must be hidden initially');
assert.ok(readerTxtOff.includes('いま音OFFです。タップで音ありにできます'), 'Sound-OFF notice must appear near primary button');
assert.ok(readerTxtOff.includes('英文をタップすると'), '1-line sentence tap hint must appear');
assert.ok(!readerTxtOff.includes('k13-step-bar') && !readerTxtOff.includes('NON_CLICKABLE'), 'Non-clickable step bar must not be rendered');

// Toggle translation on
const jaBtn = modal.findById('p264ToggleJaBtn');
assert.ok(jaBtn && jaBtn.textContent.includes('訳を見る'), 'Toggle JA button must read 訳を見る initially');
jaBtn.onclick();
assert.ok(modal.textContent.includes('楽しかったです。'), 'Japanese translation must appear after clicking 訳を見る');

// Test C: Reader view (sound ON) staged primary button: 🔊 まず聞く -> 🎤 重ねて言う
state.DATA.settings.sound = true;
mod.p100OpenStoryLibraryModal('3', { openList: false });
const modalOn = bodyNodes[bodyNodes.length - 1];
const primaryOn = modalOn.findById('p264StoryPrimaryBtn');
assert.ok(primaryOn && primaryOn.textContent.includes('まず聞く'), 'Sound-ON primary button must start at 🔊 まず聞く');
primaryOn.onclick();
assert.ok(modalOn.findById('p264StoryPrimaryBtn').textContent.includes('重ねて言う'), 'Primary button must advance to 🎤 重ねて言う after hearing');

console.log('PASS: phase-264-story-library-ux (#262, v' + swVer + ', next-up/done-badge/fullscreen/staged-btn/hidden-ja/sound-off OK)');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const src = fs.readFileSync(path.join(root, 'js/step/app-story-roadmap.js'), 'utf8');
const storyDataSrc = fs.readFileSync(path.join(root, 'js/data/story-readers.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version parity >= v669
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 669, 'expected version >= 669, got v' + swVer);

// 2. Behavioral VM test: audio-off fallback Step 2 tab label + completion UI order & single primary CTA
function makeEl(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: (attrs && attrs.id) || '',
    className: (attrs && attrs.class) || '',
    hidden: Boolean(attrs && attrs.hidden),
    disabled: Boolean(attrs && attrs.disabled),
    open: Boolean(attrs && attrs.open),
    style: { display: '' },
    dataset: {},
    textContent: '',
    children: [],
    onclick: attrs && attrs.onclick,
    addEventListener() {},
    remove() {},
    append(...cs) {
      for (const c of cs.flat()) {
        if (c == null || c === false) continue;
        if (typeof c === 'string' || typeof c === 'number') {
          this.textContent += String(c);
          this.children.push({ tagName: '#TEXT', textContent: String(c) });
        } else {
          c.parentNode = this;
          this.children.push(c);
        }
      }
    },
    appendChild(c) { this.append(c); return c; },
    set innerHTML(v) { if (v === '') { this.children = []; this.textContent = ''; } },
    get innerHTML() { return ''; },
    scrollIntoView() {}
  };
  node.append(...children);
  return node;
}

function collectNodes(rootNode, pred, out = []) {
  if (!rootNode || typeof rootNode !== 'object') return out;
  if (pred(rootNode)) out.push(rootNode);
  for (const c of rootNode.children || []) collectNodes(c, pred, out);
  return out;
}
function fullText(n) {
  if (!n) return '';
  if (n.tagName === '#TEXT') return n.textContent || '';
  return (n.children || []).map(fullText).join(' ') || n.textContent || '';
}

const bodyChildren = [];
const byId = {};
const sb = {
  window: {},
  document: {
    body: { appendChild(n) { bodyChildren.push(n); return n; } },
    getElementById(id) { return byId[id] || null; }
  },
  setInterval: () => 0,
  clearInterval: () => {},
  setTimeout: (fn) => 0,
  clearTimeout: () => {},
  console
};
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(storyDataSrc, sb);
vm.runInNewContext(src, sb);

const storyMap = {
  sr5_1: { audioFallback: true, heard: false, overlapped: false, done: false }
};
const mod = sb.EigoFlowStoryRoadmap.create({
  DATA: { settings: { targetGrade: '5' }, eiken: {} },
  $: (id) => byId[id] || null,
  el: makeEl,
  sfx: { ok() {}, ng() {}, tap() {}, nudge() {} },
  saveData() {},
  soundAllowed: () => true,
  speakNow() {},
  kmState: () => ({ storyReadDone: storyMap }),
  p101CalcReadLimitSec: () => ({ targetWpm: 90, limitSec: 60 }),
  p101StopOverlap() {},
  p101PlayOverlapSequence() {},
  p67LaunchConfetti() {},
  p90ShuffleChoiceQueue: (q) => q,
  p102OpenPronLabModal() {},
  p111OpenReadAndLookUpModal() {},
  renderHome() {}
});

// Case A: Audio-off fallback Step 2 -> tab says "② 読んで確認" (matching reading guidance)
mod.p100OpenStoryLibraryModal('5');
const modalA = bodyChildren[bodyChildren.length - 1];
const stepBtnsA = collectNodes(modalA, (n) => n.tagName === 'BUTTON' && fullText(n).includes('②'));
assert.ok(stepBtnsA.some((b) => fullText(b).includes('② 読んで確認')), 'Audio-off fallback Step 2 tab must say ② 読んで確認');

// Case B: Complete Step 2 (audioFallback) -> answer Step 3 quiz correctly -> praise appears ABOVE Next Story CTA, sole primary CTA, old banner/choices/ruleLine hidden
const confirmBtn = collectNodes(modalA, (n) => n.tagName === 'BUTTON' && fullText(n).includes('本文を確認した'))[0];
assert.ok(confirmBtn && typeof confirmBtn.onclick === 'function', 'Audio-off Step 2 confirm button must exist');
confirmBtn.onclick();
const quizSecB = collectNodes(modalA, (n) => n.id === 'p264StoryQuizBox')[0];
const sr5_1 = sb.EIGO_FLOW_STORY_READERS.STORIES.find((s) => s.id === 'sr5_1');
const ansBtn = collectNodes(quizSecB, (n) => n.tagName === 'BUTTON')[sr5_1.quiz.ans];
assert.ok(ansBtn && typeof ansBtn.onclick === 'function', 'Correct quiz choice button must exist');
ansBtn.onclick();

const nextBtnB = collectNodes(modalA, (n) => n.id === 'p282NextStoryBtn')[0];
const doneBoxB = nextBtnB && nextBtnB.parentNode;
assert.ok(doneBoxB && doneBoxB.children.length >= 3, 'doneBox must be rendered on completion');
const praiseIdx = doneBoxB.children.findIndex((c) => String(c.className || '').includes('p744-done-praise'));
const nextBtnIdx = doneBoxB.children.findIndex((c) => c.id === 'p282NextStoryBtn');
assert.ok(praiseIdx >= 0 && nextBtnIdx > praiseIdx, 'Praise must appear ABOVE Next Story CTA inside doneBox');

const primaryBtnsB = collectNodes(modalA, (n) => n.tagName === 'BUTTON' && !n.hidden && /\bprimary\b/.test(String(n.className || '')));
assert.equal(primaryBtnsB.length, 1, 'Exactly one visible primary CTA must exist on completion, got ' + primaryBtnsB.map((b) => b.id || fullText(b)).join(', '));
assert.equal(primaryBtnsB[0].id, 'p282NextStoryBtn', 'Sole primary CTA on completion must be #p282NextStoryBtn');

const ruleLineB = collectNodes(modalA, (n) => n.tagName === 'DIV' && String(n.textContent || '').includes('次の操作：'))[0];
assert.ok(ruleLineB && ruleLineB.hidden === true, 'Stale ruleLine must be hidden on completion');
assert.equal(quizSecB.hidden, true, 'Old quiz choices must be hidden on completion');

console.log('PASS: phase-744-story-done-and-silent-tab verified');

#!/usr/bin/env node
// Phase 378 regression test for Issues #610, #612, #613, #614, #621
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const coreModalsSrc = (readFileSync('js/home/app-core-modals.js', 'utf8') + '\n' + readFileSync('js/home/core-logic-modal.js', 'utf8'));
const storyRoadSrc = readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
const focusHomeSrc = readFileSync('js/home/app-focus-home.js', 'utf8');
const eikenAuxSrc = readFileSync('js/eiken/app-eiken-aux.js', 'utf8');
const eikenCoreSrc = (readFileSync('js/eiken/app-eiken-core.js', 'utf8') + '\n' + readFileSync('js/eiken/eiken-svg-scenes.js', 'utf8'));
const stylesCss = readFileSync('css/styles.css', 'utf8');
const uxCss = readFileSync('css/ux-polish.css', 'utf8');

// 1. #610: Word episodes search input preserves DOM node & focus across multi-char & IME input
assert.ok(coreModalsSrc.includes('p610-word-results-host'), '#610: results container must be separated from search input');
assert.ok(coreModalsSrc.includes('p610-word-search-input'), '#610: dedicated search input class missing');
assert.ok(coreModalsSrc.includes('oncompositionstart') && coreModalsSrc.includes('oncompositionend'), '#610: IME composition guards required');
assert.ok(!coreModalsSrc.includes("oninput: (ev) => { wordFilter = ev.target.value; render(); }"), '#610: full modal re-render on oninput must be removed');

// 2. #612: Linked reading Step 2 skip reason + plain label + opaque fullscreen + sticky footer
assert.ok(eikenAuxSrc.includes('p612-step2-reason'), '#612: Step 2 skip reason banner missing');
assert.ok(eikenAuxSrc.includes('新出単語はないため') && eikenAuxSrc.includes('確認済みのため'), '#612: Step 2 reason must cover both 0-word and already-done cases');
assert.ok(!focusHomeSrc.includes('・出会い ${encCnt}'), '#612: jargon 出会い must be replaced with plain Japanese on Home');
assert.ok(uxCss.includes('#p94GrammarModal.ef-fullscreen-overlay') && uxCss.includes('#p94GrammarModal .p612-grammar-footer'), '#612: fullscreen & sticky footer CSS required');

// 3. #613: Post-answer Next bar must not cover explanation/translation/time
assert.match(stylesCss, /#ekStageWrap:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar\s*\{[^}]*position:\s*relative;/s,
  '#613: Next bar must switch to in-flow relative placement when explanation is visible');
assert.match(stylesCss, /#ekStageWrap:has\(#ekExplainBox:not\(\[hidden\]\)\)\s+#ekExplainBox\s*\{[^}]*scroll-margin-bottom:/s,
  '#613: Explanation box must reserve bottom clearance');

// 4. #614: Result CTA matches message when misses remain (including score >= 60 e.g. 75%)
assert.ok(eikenCoreSrc.includes('hasRemainingMisses614'), '#614: remaining-miss primary revenge flag missing');
assert.ok(eikenCoreSrc.includes('p614-revenge-primary-btn'), '#614: primary revenge button missing');
assert.ok(eikenCoreSrc.includes("if (preferRevengePrimary || hasRemainingMisses614)"), '#614: remaining misses must make revenge the primary CTA');

// 5. #621: Story modal & global modal Escape key behavior (executed in VM)
assert.ok(storyRoadSrc.includes('onStoryEsc') && storyRoadSrc.includes("removeEventListener('keydown', onStoryEsc)"), '#621: #p100StoryModal must bind and clean up Escape handler');
assert.ok(coreModalsSrc.includes('_p621GlobalModalEscBound'), '#621: global modal Escape handler missing');

{
  const listeners = [];
  let closed = false;
  let prevented = false;
  const closeBtn = { textContent: '✕ とじる', click() { closed = true; } };
  const fakeModal = {
    hidden: false,
    style: { display: 'flex' },
    querySelector(sel) { return sel.includes('aria-label') ? null : null; },
    querySelectorAll() { return [closeBtn]; },
    remove() { closed = true; }
  };
  const sandbox = {
    window: {},
    document: {
      addEventListener(type, fn) { if (type === 'keydown') listeners.push(fn); },
      querySelectorAll() { return [fakeModal]; }
    },
    Array, String, Number, Boolean, Object, Map, Set, Math, Date, RegExp, console
  };
  sandbox.window = sandbox;
  vm.runInNewContext(coreModalsSrc, sandbox);
  assert.ok(listeners.length >= 1, '#621: global Escape keydown listener must be registered');
  listeners[0]({ key: 'Escape', defaultPrevented: false, preventDefault() { prevented = true; } });
  assert.equal(prevented, true, '#621: Escape event should call preventDefault when closing a modal');
  assert.equal(closed, true, '#621: Escape must close the topmost modal via its close button');
}

console.log('PASS: Phase 378 (#610/#612/#613/#614/#621) UI/modal/feedback batch verified');

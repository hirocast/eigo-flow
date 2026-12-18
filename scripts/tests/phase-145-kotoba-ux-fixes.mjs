import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const drillSuiteSrc = readFileSync(new URL('../../js/kumon/kumon-drill-suite.js', import.meta.url), 'utf8');

function createMockElement(tag) {
  const listeners = {};
  const attrs = {};
  const el = {
    tagName: tag.toUpperCase(),
    id: '',
    hidden: false,
    readOnly: false,
    textContent: '',
    placeholder: '',
    value: '',
    children: [],
    className: '',
    classList: {
      add(c) { if (!el.className.split(/\s+/).includes(c)) el.className = (el.className + ' ' + c).trim(); },
      contains(c) { return el.className.split(/\s+/).includes(c); }
    },
    style: {},
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k] || null; },
    appendChild(child) {
      if (child && child.isFragment) {
        child.children.forEach(c => el.children.push(c));
      } else {
        el.children.push(child);
      }
      return child;
    },
    replaceChildren(...nodes) {
      el.children = [];
      nodes.forEach(n => el.appendChild(n));
    },
    addEventListener(ev, fn) {
      listeners[ev] = listeners[ev] || [];
      listeners[ev].push(fn);
    },
    dispatchEvent(evObj) {
      (listeners[evObj.type] || []).forEach(fn => fn(evObj));
    },
    blur() { el.blurred = true; },
    closest(sel) {
      return sel === '.kf-choice-btn' && el.classList.contains('kf-choice-btn') ? el : null;
    }
  };
  return el;
}

test('Phase 145: injects mobile sticky-hover guard, stable layout CSS, big keyboard CSS & reduces speech lag', () => {
  let cancelCalls = 0;
  let speakCalls = 0;
  const mockSpeech = {
    speaking: false,
    pending: false,
    cancel() { cancelCalls++; },
    speak() { speakCalls++; }
  };
  const headEl = createMockElement('head');
  const els = {
    viewKotobaFlow: Object.assign(createMockElement('section'), { id: 'viewKotobaFlow', hidden: false }),
    kfPlay: Object.assign(createMockElement('div'), { id: 'kfPlay', hidden: false }),
    kfPlayLevelBadge: Object.assign(createMockElement('span'), { id: 'kfPlayLevelBadge', textContent: 'Lv.1 英→日 4択' }),
    kfFeedback: Object.assign(createMockElement('div'), { id: 'kfFeedback', textContent: '' }),
    btnKfSpeak: Object.assign(createMockElement('button'), { id: 'btnKfSpeak' }),
    btnKfSlow: Object.assign(createMockElement('button'), { id: 'btnKfSlow' })
  };
  const mockDoc = {
    readyState: 'complete',
    head: headEl,
    activeElement: null,
    getElementById(id) {
      if (id === 'efPhase145Styles') return headEl.children.find(c => c.id === 'efPhase145Styles') || null;
      return els[id] || null;
    },
    createElement: createMockElement,
    createDocumentFragment() { const f = { isFragment: true, children: [], appendChild(c) { f.children.push(c); return c; } }; return f; },
    addEventListener() {}
  };
  const ctx = {
    window: null,
    globalThis: null,
    speechSynthesis: mockSpeech,
    setTimeout(fn) { fn(); },
    clearTimeout() {},
    Date
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(drillSuiteSrc, ctx);
  ctx.EigoFlowKumonSuite.installPhase145KotobaUxFixes(mockDoc, ctx);

  const styleEl = mockDoc.getElementById('efPhase145Styles');
  assert.ok(styleEl);
  assert.match(styleEl.textContent, /@media\s*\(hover:\s*none\),\s*\(pointer:\s*coarse\)/);
  assert.match(styleEl.textContent, /\.kf-choice-btn:not\(\.ok\):not\(\.ng\):hover/);
  assert.match(styleEl.textContent, /#kfTypeHint\s*\{[^}]*min-height:\s*44px/);
  assert.match(styleEl.textContent, /#kfMiniKb button\s*\{[^}]*min-height:\s*46px/);
  assert.match(styleEl.textContent, /#kfPlay\s*\{[^}]*overflow-anchor:\s*none/);

  // Idle cancel skipped
  mockSpeech.cancel();
  assert.equal(cancelCalls, 0);

  // Speaking cancel passes through
  mockSpeech.speaking = true;
  mockSpeech.cancel();
  assert.equal(cancelCalls, 1);

  // Question load Lv.1 speaks
  mockSpeech.speaking = false;
  mockSpeech.speak({ text: 'interested in' });
  assert.equal(speakCalls, 1);

  // Auto-speak right after Lv.1 correct feedback skipped
  els.kfFeedback.textContent = '⭕ 正解！ interested in ＝ 〜に興味がある';
  mockSpeech.speak({ text: 'interested in' });
  assert.equal(speakCalls, 1);

  // Manual speak button works
  els.btnKfSpeak.dispatchEvent({ type: 'click' });
  mockSpeech.speak({ text: 'interested in' });
  assert.equal(speakCalls, 2);
});

test('Phase 145: splits idioms, enforces mobile built-in keyboard, plays tactile sound, and hides answer on correct', () => {
  const observers = [];
  class MockObserver {
    constructor(cb) { this.cb = cb; }
    observe(target) { observers.push({ target, cb: this.cb }); }
  }
  let oscStarts = 0;
  class MockAudioContext {
    constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    createOscillator() {
      return {
        type: 'sine',
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        start() { oscStarts++; },
        stop() {}
      };
    }
    createGain() {
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
  }

  const keyBtn = Object.assign(createMockElement('button'), { textContent: 'a' });
  keyBtn.closest = (sel) => (sel === 'button' ? keyBtn : null);
  const miniKbEl = Object.assign(createMockElement('div'), { id: 'kfMiniKb', hidden: true });
  miniKbEl.appendChild(keyBtn);

  const els = {
    kfChoiceGrid: Object.assign(createMockElement('div'), { id: 'kfChoiceGrid' }),
    kfPromptMain: Object.assign(createMockElement('div'), { id: 'kfPromptMain', textContent: '〜に興味がある' }),
    kfSyllableHint: Object.assign(createMockElement('div'), { id: 'kfSyllableHint', textContent: '12文字' }),
    kfTileSlots: Object.assign(createMockElement('div'), { id: 'kfTileSlots' }),
    kfTypeWrap: Object.assign(createMockElement('div'), { id: 'kfTypeWrap', hidden: false }),
    kfTypeHint: Object.assign(createMockElement('div'), { id: 'kfTypeHint', textContent: 'i _ _ _ _ _ _ _ _ _   _ n' }),
    kfTypeInput: Object.assign(createMockElement('input'), { id: 'kfTypeInput', value: '' }),
    kfMiniKb: miniKbEl,
    btnKfToggleMiniKb: Object.assign(createMockElement('button'), { id: 'btnKfToggleMiniKb', hidden: false }),
    kfFeedback: Object.assign(createMockElement('div'), { id: 'kfFeedback', textContent: '' }),
    kfPlayLevelBadge: Object.assign(createMockElement('span'), { id: 'kfPlayLevelBadge', textContent: 'Lv.4 ヒント入力' })
  };
  const mockDoc = {
    readyState: 'complete',
    head: createMockElement('head'),
    activeElement: createMockElement('button'),
    getElementById(id) { return els[id] || null; },
    createElement: createMockElement,
    createDocumentFragment() { const f = { isFragment: true, children: [], appendChild(c) { f.children.push(c); return c; } }; return f; },
    addEventListener() {}
  };
  const ctx = {
    window: null,
    globalThis: null,
    MutationObserver: MockObserver,
    AudioContext: MockAudioContext,
    Event: function (t, o) { return { type: t, ...(o || {}) }; },
    matchMedia(q) { return { matches: q.includes('pointer: coarse') }; },
    EIKEN5_FULL_VOCAB: [{ cat: 'idiom', name: '熟語', items: [['interested in', '〜に興味がある']] }],
    setTimeout(fn) { fn(); },
    clearTimeout() {},
    Date
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(drillSuiteSrc, ctx);
  ctx.EigoFlowKumonSuite.installPhase145KotobaUxFixes(mockDoc, ctx);

  // Mobile built-in keyboard enforced
  assert.equal(els.kfMiniKb.hidden, false);
  assert.equal(els.btnKfToggleMiniKb.hidden, true);
  assert.equal(els.kfTypeInput.readOnly, true);
  assert.equal(els.kfTypeInput.getAttribute('inputmode'), 'none');

  // Tactile key sound fires on mini keyboard tap
  miniKbEl.dispatchEvent({ type: 'click', target: keyBtn });
  assert.equal(oscStarts, 1);

  // Correct feedback strips full answer; mistake feedback keeps full answer
  const fbObs = observers.find(o => o.target === els.kfFeedback);
  assert.ok(fbObs);
  els.kfFeedback.textContent = '⭕ 正解！ interested in ＝ 〜に興味がある';
  fbObs.cb();
  assert.equal(els.kfFeedback.textContent, '⭕ 正解！');

  els.kfFeedback.textContent = '💡 おしい！正解は「interested in（〜に興味がある）」。最後にもう1回リベンジしよう！';
  fbObs.cb();
  assert.match(els.kfFeedback.textContent, /interested in/);

  // Idiom splitting Lv.3 + Lv.4
  for (let i = 0; i < 12; i++) {
    const s = createMockElement('button');
    s.classList.add('kf-slot');
    els.kfTileSlots.appendChild(s);
  }
  observers.find(o => o.target === els.kfTileSlots).cb();
  assert.equal(els.kfTileSlots.children.length, 2);
  assert.equal(els.kfTileSlots.children[0].children.length, 10);
  assert.equal(els.kfTileSlots.children[1].children.length, 2);

  observers.find(o => o.target === els.kfTypeHint).cb();
  assert.equal(els.kfTypeHint.children[0].children.length, 2);
});

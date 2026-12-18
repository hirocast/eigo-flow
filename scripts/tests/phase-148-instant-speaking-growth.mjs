// ============================================================================
// Eigo Flow — Phase 148/150 Modular Regression Tests
// Verifies:
// 1. Grade-Scoped Instant Speaking Trainer (Grade 5/4/3) 2-stage flow:
//    - Silent mode: chunk tap -> feedback -> result
//    - Voice mode Step 1 (uncomposed): chunk tap -> model audio replay -> Step 2 unlock
//    - Voice mode Step 2 (composed): neutral reveal -> replay audio -> 1-tap next & in-session retry
// 2. Auto-Nav integration: Grade 5/4 Slot 3 (silent + voice dayIdx%3===2)
//    & Grade 3 Slot 4 (dayIdx%3===2) reach p148_instant_speaking without
//    breaking Phase 143 dayIndex 0/1 backward compatibility
// 3. Fact-based 1-line growth delta indicator (.p148-growth-line) renders
//    idempotently below result heroes with zero button bloat
// 4. Dynamic fluency-lessons.js ingestion & safety invariants
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const kumonSrc = ['kumon-promotion.js', 'study-order.js', 'study-coach.js', 'instant-speaking.js']
  .map((f) => fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8'))
  .join('\n');

// 1. Safety invariants
assert.ok(!/\b(alert|confirm)\s*\(/.test(kumonSrc), 'kumon-promotion.js must not call alert() or confirm()');
assert.ok(!/toISOString\(\)\.slice\(0,\s*10\)/.test(kumonSrc), 'kumon-promotion.js must not use UTC date slicing');

class MiniEl {
  constructor(tag, id = '', cls = '', text = '') {
    this.tagName = String(tag || 'DIV').toUpperCase();
    this.id = id;
    this.className = cls;
    this._text = text;
    this.children = [];
    this.parentNode = null;
    this.dataset = {};
    this.style = { cssText: '' };
    this.hidden = false;
    this.disabled = false;
    this.open = false;
    this.listeners = {};
  }
  get classList() {
    const self = this;
    return {
      contains(c) { return String(self.className || '').split(/\s+/).filter(Boolean).includes(c); },
      add(c) {
        const list = String(self.className || '').split(/\s+/).filter(Boolean);
        if (!list.includes(c)) list.push(c);
        self.className = list.join(' ');
      }
    };
  }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
  }
  get textContent() {
    if (!this.children.length) return this._text;
    return this._text + this.children.map((c) => c.textContent).join(' ');
  }
  set textContent(v) {
    this._text = String(v == null ? '' : v);
    this.children = [];
  }
  set innerHTML(v) {
    if (v === '') { this.children = []; this._text = ''; }
  }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  click() { if (!this.disabled) (this.listeners.click || []).forEach((fn) => fn()); }
  showModal() { this.open = true; }
  close() { this.open = false; }
  removeChild(ch) {
    const i = this.children.indexOf(ch);
    if (i >= 0) { this.children.splice(i, 1); ch.parentNode = null; }
    return ch;
  }
  appendChild(ch) {
    if (!ch) return ch;
    if (ch.parentNode) ch.parentNode.removeChild(ch);
    ch.parentNode = this;
    this.children.push(ch);
    return ch;
  }
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    if (ch.parentNode) ch.parentNode.removeChild(ch);
    const idx = this.children.indexOf(ref);
    ch.parentNode = this;
    if (idx < 0) this.children.push(ch);
    else this.children.splice(idx, 0, ch);
    return ch;
  }
  matches(sel) {
    const s = sel.trim();
    if (s.startsWith('#')) return this.id === s.slice(1);
    if (s.startsWith('.')) return this.classList.contains(s.slice(1));
    return this.tagName === s.toUpperCase();
  }
  querySelectorAll(sel) {
    const parts = sel.split(',').map((x) => x.trim()).filter(Boolean);
    const out = [];
    const walk = (n) => {
      for (const c of n.children) {
        if (parts.some((p) => c.matches(p))) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

function createEnv() {
  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
  const spoken = [];
  const speechSynthesis = {
    cancel() {},
    speak(u) { spoken.push(u.text); }
  };
  function SpeechSynthesisUtterance(text) { this.text = text; }
  const body = new MiniEl('body');
  const head = new MiniEl('head');
  const doc = {
    readyState: 'complete',
    head,
    body,
    createElement: (t) => new MiniEl(t),
    getElementById: (id) => body.querySelector('#' + id) || head.querySelector('#' + id) || null,
    querySelectorAll: (sel) => body.querySelectorAll(sel)
  };
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    document: doc,
    localStorage,
    speechSynthesis,
    SpeechSynthesisUtterance,
    EIGO_FLOW_FLUENCY_LESSONS: [
      { grade: '3', partner: 'What club are you in?', jp: 'テニス部に所属しています。', en: 'I belong to the tennis club.' }
    ]
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(kumonSrc, sb, { filename: 'js/kumon/kumon-promotion.js' });
  return { sb, doc, body, store, spoken };
}

// 2. Pool ingestion (built-in 10/grade + dynamic fluency-lessons.js) & Auto-Nav wiring
{
  const { sb } = createEnv();
  const p148 = sb.EigoFlowPhase148;
  const order = sb.EigoFlowStudyOrder;
  assert.ok(p148 && p148.VERSION === 'phase148', 'EigoFlowPhase148 must be exported');

  const g3Pool = p148.getInstantSpeakingPool('3');
  assert.ok(g3Pool.length >= 11, 'Grade 3 pool must include built-in 10 + dynamic fluency-lessons item');
  assert.ok(g3Pool.some((x) => x.en === 'I belong to the tennis club.'), 'Must ingest fluency-lessons.js item');

  // Grade 5 silent Slot 3 -> p148_instant_speaking
  const g5Card = order.selectSlotPlan({ tg: '5', silent: true, todayPrintDone: 3, dayIndex: 0 });
  assert.equal(g5Card.id, 'p148_instant_speaking', 'Grade 5 silent Slot 3 must surface p148_instant_speaking');

  // Grade 3 Slot 4 dayIndex 2 -> p148_instant_speaking
  const g3Card = order.selectSlotPlan({ tg: '3', silent: true, todayPrintDone: 4, dayIndex: 2 });
  assert.equal(g3Card.id, 'p148_instant_speaking', 'Grade 3 Slot 4 dayIndex 2 must surface p148_instant_speaking');

  // Grade 3 Slot 4 dayIndex 0 -> does NOT hijack Phase 143 K10 Story Reader
  const g3Day0 = order.selectSlotPlan({
    tg: '3', silent: true, todayPrintDone: 4, dayIndex: 0,
    actions: { openStoryLibrary: () => {} }
  });
  assert.ok(!g3Day0 || g3Day0.id !== 'p148_instant_speaking', 'dayIndex 0 must preserve Phase 143 Slot 4');
}

// 3. Live Modal Execution (Silent Chunk-Tap Mode) + Zero Native Inputs + Growth Delta Result
{
  const { sb } = createEnv();
  const p148 = sb.EigoFlowPhase148;
  const dlg = p148.openInstantSpeakingModal({ tg: '3', silent: true }, '3');
  assert.ok(dlg && dlg.open, 'Instant Speaking dialog must open');
  assert.equal(dlg.querySelectorAll('input, textarea').length, 0, 'Must have zero native inputs (no iOS ghost text)');

  // Complete all 5 items in silent chunk-tap mode
  const batch = p148.pickInstantSpeakingBatch('3', 5);
  for (let i = 0; i < 5; i++) {
    for (const ch of batch[i].chunks) {
      const btn = dlg.querySelectorAll('.p148-chunk-btn').find((b) => b.textContent === ch && !b.disabled);
      assert.ok(btn, 'Chunk button must exist for: ' + ch);
      btn.click();
    }
    const nextBtn = dlg.querySelector('.p148-step-next');
    assert.ok(nextBtn, 'Next button must render after completing chunks');
    nextBtn.click();
  }

  // Result screen: 1 primary CTA + fact-based growth line
  const growthLine = dlg.querySelector('.p148-growth-line');
  assert.ok(growthLine && growthLine.textContent.includes('累計瞬間発話：5文習得'), 'Result must display fact-based mastered count');
  const nextCta = dlg.querySelector('.p148-next-cta');
  assert.ok(nextCta && nextCta.textContent.includes('★ おすすめ本線'), 'Result must display ★ おすすめ本線 primary CTA');
}

// 3b. Voice Mode 2-Stage Progression:
//     Run 1 (new items) -> Step 1 Chunk Composition + Replay Audio
//     Run 2 (composed items) -> Step 2 Instant Speaking (neutral reveal, replay audio, in-session retry, 1-tap next)
{
  const { sb, spoken } = createEnv();
  const p148 = sb.EigoFlowPhase148;

  // Run 1: Uncomposed sentences start in Step 1 (chunk tap + replay audio)
  const batch1 = p148.pickInstantSpeakingBatch('3', 5);
  const dlg1 = p148.openInstantSpeakingModal({ tg: '3', silent: false }, '3');
  assert.ok(dlg1 && dlg1.open, 'Voice-mode Run 1 dialog must open');
  assert.ok(dlg1.querySelector('.p148-chunk-btn'), 'Uncomposed items must start in Step 1 chunk composition');
  assert.equal(dlg1.querySelector('.p148-voice-reveal'), null, 'Uncomposed items must not jump straight to cold speaking');

  for (let i = 0; i < 5; i++) {
    for (const ch of batch1[i].chunks) {
      const btn = dlg1.querySelectorAll('.p148-chunk-btn').find((b) => b.textContent === ch && !b.disabled);
      assert.ok(btn, 'Step 1 chunk button must exist for: ' + ch);
      btn.click();
    }
    const replayBtn = dlg1.querySelector('.p148-replay-audio');
    assert.ok(replayBtn, 'Step 1 feedback must include 🔊 もう1回聞く button');
    const prevSpoken = spoken.length;
    replayBtn.click();
    assert.equal(spoken.length, prevSpoken + 1, 'Clicking replay must speak model answer again');
    dlg1.querySelector('.p148-step-next').click();
  }
  assert.ok(dlg1.querySelector('.p148-growth-line').textContent.includes('Step 1 英作文クリア：5文'), 'Run 1 must report Step 1 completion');

  // Run 2: Composed sentences graduate to Step 2 (Instant Speaking)
  const dlg2 = p148.openInstantSpeakingModal({ tg: '3', silent: false }, '3');
  assert.ok(dlg2 && dlg2.open, 'Voice-mode Run 2 dialog must open');

  let retriedOnce = false;
  let steps = 0;
  while (steps < 10 && !dlg2.querySelector('.p148-next-cta')) {
    const revealBtn = dlg2.querySelector('.p148-voice-reveal');
    assert.ok(revealBtn, 'Step 2 must render neutral reveal button');
    assert.ok(revealBtn.textContent.includes('モデル返答を見る・聞く'), 'Reveal button wording must be neutral');
    revealBtn.click();

    const replayBtn = dlg2.querySelector('.p148-replay-audio');
    assert.ok(replayBtn, 'Step 2 reveal must include 🔊 もう1回聞く button');

    if (steps === 1 && !retriedOnce) {
      retriedOnce = true;
      dlg2.querySelector('.p148-voice-ng').click();
    } else {
      dlg2.querySelector('.p148-voice-ok').click();
    }
    assert.equal(dlg2.querySelector('.p148-step-next'), null, 'Step 2 must advance immediately without intermediate 次のやり取りへ button');
    steps += 1;
  }

  assert.equal(steps, 6, 'Clicking 🔁 このあと再出題 once on 5-item batch must produce 6 total turns (1 in-session retry)');
  const growthLine = dlg2.querySelector('.p148-growth-line');
  assert.ok(growthLine && growthLine.textContent.includes('累計瞬間発話：5文習得'), 'All 5 items must be mastered after clearing retry');
  assert.ok(dlg2.textContent.includes('5/5問クリア'), 'Result must display 5/5 cleared without double counting');
}

// 4. Fact-Based 1-Line Growth Feedback on #ekResultWrap (idempotent, zero button bloat)
{
  const { sb, body } = createEnv();
  const ekWrap = new MiniEl('div', 'ekResultWrap');
  const hero = new MiniEl('div', 'ekResHero', '', '100点！');
  const acts = new MiniEl('div', 'ekResActions');
  acts.appendChild(new MiniEl('button', '', 'btn primary', '▶ 次のプリントへ進む'));
  ekWrap.appendChild(hero);
  ekWrap.appendChild(acts);
  body.appendChild(ekWrap);

  sb.EigoFlowPhase148.enhanceResultGrowthDelta();
  sb.EigoFlowPhase148.enhanceResultGrowthDelta(); // idempotency check
  const lines = ekWrap.querySelectorAll('.p148-growth-line');
  assert.equal(lines.length, 1, 'Must inject exactly 1 fact-based growth line');
  assert.equal(hero.nextSibling, lines[0], 'Growth line must sit directly below #ekResHero');
  assert.equal(acts.children.length, 1, 'Must not add extra buttons to #ekResActions');
}

console.log('PASS phase-148-instant-speaking-growth.mjs');

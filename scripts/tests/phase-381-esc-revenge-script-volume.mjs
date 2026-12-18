import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: '',
    className: '',
    hidden: false,
    disabled: false,
    textContent: '',
    style: {},
    dataset: {},
    children: [],
    parentNode: null,
    _listeners: {},
    classList: {
      _set: new Set(),
      add(...xs) { xs.forEach(x => this._set.add(x)); },
      remove(...xs) { xs.forEach(x => this._set.delete(x)); },
      toggle(x, f) { if (f === undefined) { if (this._set.has(x)) this._set.delete(x); else this._set.add(x); } else if (f) this._set.add(x); else this._set.delete(x); },
      contains(x) { return this._set.has(x); }
    },
    setAttribute(k, v) { if (k === 'id') this.id = v; else if (k.startsWith('data-')) this.dataset[k.slice(5)] = v; this[k] = v; },
    addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); },
    appendChild(c) { if (c && typeof c === 'object') { c.parentNode = this; this.children.push(c); } return c; },
    append(...cs) { cs.forEach(c => { if (typeof c === 'string') this.textContent += c; else if (c) this.appendChild(c); }); },
    prepend(...cs) { cs.reverse().forEach(c => { if (c && typeof c === 'object') { c.parentNode = this; this.children.unshift(c); } }); },
    replaceChildren(...cs) { this.children = []; this.textContent = ''; this.append(...cs); },
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(x => x !== this); this.parentNode = null; },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const match = (n) => {
        if (!n || typeof n !== 'object') return false;
        if (sel.startsWith('.')) return String(n.className || '').split(/\s+/).includes(sel.slice(1));
        if (sel.startsWith('#')) return n.id === sel.slice(1);
        return n.tagName === sel.toUpperCase();
      };
      const walk = (n) => {
        for (const c of (n.children || [])) {
          if (match(c)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    click() {
      if (typeof this.onclick === 'function') this.onclick();
      (this._listeners.click || []).forEach(fn => fn());
    }
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'style' && typeof v === 'string') node.style.cssText = v;
      else if (k === 'hidden') node.hidden = !!v;
      else if (k === 'id') node.id = v;
      else node[k] = v;
    }
  }
  children.flat().forEach(c => {
    if (typeof c === 'string' || typeof c === 'number') node.textContent += String(c);
    else if (c && typeof c === 'object') node.appendChild(c);
  });
  return node;
}

function loadScript(ctx, path) {
  vm.runInContext(fs.readFileSync(path, 'utf8'), ctx, { filename: path });
}

// =========================================================================
// 1. #640: Closing Step 2 modal (p94OpenGrammarBridge) via Escape/close
//    must NEVER leave #viewKotobaFlow blank (heading-only).
// =========================================================================
{
  const body = makeEl('body');
  const viewKotobaFlow = makeEl('section', { id: 'viewKotobaFlow', hidden: false });
  const kfPlay = makeEl('div', { id: 'kfPlay', hidden: true });
  const kfClear = makeEl('div', { id: 'kfClear', hidden: true });
  const kfClearTitle = makeEl('h3', { id: 'kfClearTitle' }, '🎉 Lv.1 クリア！');
  const kfLobby = makeEl('div', { id: 'kfLobby', hidden: true });
  viewKotobaFlow.append(kfPlay, kfClear, kfLobby);
  const byId = { viewKotobaFlow, kfPlay, kfClear, kfClearTitle, kfLobby };
  let shownView = 'viewKotobaFlow';
  const ctx = vm.createContext({
    window: null,
    document: {
      body,
      getElementById: (id) => byId[id] || body.querySelector('#' + id),
      createElement: (t) => makeEl(t),
      querySelectorAll: () => []
    },
    KUMON_UNITS: [{ id: 'u1', grammar: [{ en: 'I visited a museum.', ja: '博物館を訪れた。' }] }],
    console
  });
  ctx.window = ctx;
  ctx.window.EIGO_FLOW_READING_VOCAB_BRIDGE = {
    getBridgeGrammar: () => ({ unitId: 'u1', label: '過去形', passageTitle: 'A Museum Visit' })
  };
  loadScript(ctx, 'js/eiken/app-eiken-aux.js');
  const aux = ctx.EigoFlowEikenAux.create({
    $: (id) => byId[id] || body.querySelector('#' + id),
    el: makeEl,
    KUMON_UNITS: ctx.KUMON_UNITS,
    kmState: () => ({}),
    saveData: () => {},
    sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    showView: (v) => { shownView = v; },
    renderHome: () => {},
    p96BuildGrammarMiniQuiz: () => [],
    p101PlayOverlapSequence: () => {}
  });
  aux.p94OpenGrammarBridge('p_test', () => {});
  const modal = body.querySelector('#p94GrammarModal');
  assert.ok(modal, '#640: Step 2 modal should open');
  const closeBtn = modal.querySelectorAll('button').find(b => b['aria-label'] === '閉じる');
  assert.ok(closeBtn, '#640: Step 2 modal should have aria-label="閉じる" button');
  closeBtn.click();
  assert.equal(body.querySelector('#p94GrammarModal'), null, '#640: modal should be removed on close');
  assert.equal(kfClear.hidden, false, '#640: #kfClear must be restored instead of leaving blank #viewKotobaFlow');

  // Also verify fallback to viewHome when #kfClear has no content
  kfClear.hidden = true;
  kfClearTitle.textContent = '';
  aux.p94OpenGrammarBridge('p_test', () => {});
  body.querySelector('#p94GrammarModal').querySelectorAll('button').find(b => b['aria-label'] === '閉じる').click();
  assert.equal(shownView, 'viewHome', '#640: when #kfClear is empty, closing Step 2 returns to viewHome');

  // Also verify app-kotoba-flow.js no longer hides #kfClear when clicking Step 2 button
  const kfSrc = fs.readFileSync('js/vocab/app-kotoba-flow.js', 'utf8');
  assert.doesNotMatch(kfSrc, /consumeBridgeChain\(KF\.cat\.id\);\s*\$\('kfClear'\)\.hidden\s*=\s*true/, '#640: app-kotoba-flow.js must keep #kfClear intact when opening Step 2');
}

// =========================================================================
// 2. #641: Global weak drill button label matches actual launched queue size
//    (e.g., 15問・うち5級 3問) and finishEikenSessionBase records daily print
//    so start badge (今日8枚目) and result (今日8枚完了) agree.
// =========================================================================
{
  const byId = {
    ekMenuWrap: makeEl('div', { id: 'ekMenuWrap' }),
    ekStageWrap: makeEl('div', { id: 'ekStageWrap' }),
    ekResultWrap: makeEl('div', { id: 'ekResultWrap' }),
    ekHomeWeakBadge: makeEl('span', { id: 'ekHomeWeakBadge' }),
    btnOpenEikenWeak: makeEl('button', { id: 'btnOpenEikenWeak' }),
    btnEkWeakDrill: makeEl('button', { id: 'btnEkWeakDrill' }),
    ekPartGrid: makeEl('div', { id: 'ekPartGrid' }),
    ekMockCard: makeEl('div', { id: 'ekMockCard' }),
    ekResHero: makeEl('div', { id: 'ekResHero' }),
    ekResScore: makeEl('div', { id: 'ekResScore' }),
    ekResBadge: makeEl('div', { id: 'ekResBadge' }),
    ekResMsg: makeEl('div', { id: 'ekResMsg' }),
    ekResBreakdown: makeEl('div', { id: 'ekResBreakdown' }),
    ekResActions: makeEl('div', { id: 'ekResActions' }),
    ekResReview: makeEl('div', { id: 'ekResReview' }),
    ekNextStickyBar: makeEl('div', { id: 'ekNextStickyBar' })
  };
  const makeItems = (prefix, n) => Array.from({ length: n }, (_, i) => ({ id: `${prefix}_${i}`, q: 'q', opts: ['a', 'b'], ans: 0 }));
  const examData = {
    '5': { vocab: makeItems('g5v', 3), order: [], reading: [], listening: [], speaking: [] },
    '4': { vocab: makeItems('g4v', 7), order: [], reading: [], listening: [], speaking: [] },
    '3': { vocab: makeItems('g3v', 8), order: [], reading: [], listening: [], writing: [] }
  };
  const weakMap = {};
  ['5', '4', '3'].forEach(g => examData[g].vocab.forEach(it => { weakMap[it.id] = 1; }));
  const ks = { targetGrade: '5', dailyPrintHistory: { '2026-12-18': 7 }, eikenWeak: weakMap };
  const ctx = vm.createContext({
    window: null,
    document: { getElementById: (id) => byId[id] || null, querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem: () => {} },
    console
  });
  ctx.window = ctx;
  loadScript(ctx, 'js/eiken/app-eiken-core.js');
  loadScript(ctx, 'js/eiken/app-eiken-finish.js');
  const app = {
    ekGrade: '5',
    EIKEN_EXAM_DATA: examData,
    DATA: { settings: { sound: false, silentMode: false }, eiken: { weak: weakMap, passed: {} } },
    EK: null,
    $: (id) => byId[id] || null,
    el: makeEl,
    getLocalDateStr: () => '2026-12-18',
    kmState: () => ks,
    kmGetCurrentGrade: () => '5',
    saveData: () => {},
    sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
    soundAllowed: () => false,
    toast: () => {},
    showView: () => {},
    renderHome: () => {},
    openEikenStage: () => {},
    stopEikenTimer: () => {},
    p116GetDailyPrintStats: () => {
      const done = Number(ks.dailyPrintHistory['2026-12-18']) || 0;
      return { today: '2026-12-18', done, goal: 5, remaining: Math.max(0, 5 - done), completed: done >= 5, nextNum: done + 1 };
    },
    p116RecordDailyPrintDone: () => {
      ks.dailyPrintHistory['2026-12-18'] = (Number(ks.dailyPrintHistory['2026-12-18']) || 0) + 1;
      return app.p116GetDailyPrintStats();
    },
    p116BuildPrintStackBar: (st) => makeEl('div', {}, `💮 今日 ${st.done}枚完了！`),
    p116EvaluateKumonGrade: () => ({ badge: 'A', desc: 'ok', bg: '#fff', border: '#ccc', color: '#000' }),
    p67LaunchConfetti: () => {},
    p67ComputeGrowthStats: () => ({})
  };
  const core = ctx.EigoFlowEikenCore.create(app);
  app.ekPassedMap = core.ekPassedMap;
  core.renderEikenMenuBase();
  assert.equal(byId.btnEkWeakDrill.textContent, '🔥 苦手リベンジ（15問・うち5級 3問）', '#641: button must state actual 15-question count + grade breakdown');
  core.startEikenGlobalWeakDrill();
  assert.equal(app.EK.queue.length, 15, '#641: launched queue length must match button label (15)');
  assert.equal(app.EK.queue.filter(x => x._grade === '5').length, 3, '#641: selected grade weak items must be prioritized in queue');

  // Verify daily print increment: starts at 7 done (header = 今日 8枚目) -> finishes at 8 done (今日 8枚完了)
  app.EK._p271StartPrintNum = app.p116GetDailyPrintStats().nextNum; // 8
  app.EK.ok = 15;
  const fin = ctx.EigoFlowEikenFinish.create(app);
  fin.finishEikenSessionBase();
  assert.equal(app.p116GetDailyPrintStats().done, 8, '#641: completed print count must increment from 7 to 8 matching start badge 今日8枚目');
}

// =========================================================================
// 3. #642: Listening script visibility resets on every next listening item
// =========================================================================
{
  const body = makeEl('div', { id: 'ekPlayBody' });
  const byId = {
    ekPlayBody: body,
    ekPrintNumBadge: makeEl('span', { id: 'ekPrintNumBadge' }),
    ekProgBadge: makeEl('span', { id: 'ekProgBadge' }),
    ekOkCnt: makeEl('span', { id: 'ekOkCnt' }),
    ekNgCnt: makeEl('span', { id: 'ekNgCnt' }),
    ekExplainBox: makeEl('div', { id: 'ekExplainBox' }),
    btnEkNext: makeEl('button', { id: 'btnEkNext' }),
    ekNextStickyBar: makeEl('div', { id: 'ekNextStickyBar' }),
    ekSpkLive: makeEl('span', { id: 'ekSpkLive' })
  };
  let stopSpeechCalls = 0;
  const ctx = vm.createContext({
    window: null,
    document: { getElementById: (id) => byId[id] || null },
    localStorage: { getItem: () => '0', setItem: () => {} },
    console
  });
  ctx.window = ctx;
  loadScript(ctx, 'js/eiken/app-eiken-run.js');
  const q1 = { id: 'l1', _part: 'listening', part: '第2部：会話', script: 'A: Hello.\nB: Hi.', audio: ['Hello', 'Hi'], opts: ['A', 'B', 'C', 'D'], ans: 0, exp: 'exp1' };
  const q2 = { id: 'l2', _part: 'listening', part: '第2部：会話', script: 'A: Good morning.\nB: Morning!', audio: ['Good morning', 'Morning'], opts: ['A', 'B', 'C', 'D'], ans: 1, exp: 'exp2' };
  const app = {
    DATA: { settings: { sound: true, silentMode: false } },
    EK: { kind: 'global_weak', grade: '5', queue: [q1, q2], idx: 0, ok: 0, ng: 0, missed: [], answered: false },
    $: (id) => byId[id] || null,
    el: makeEl,
    sfx: { tap: () => {} },
    soundAllowed: () => true,
    speakDialogue: () => {},
    stopSpeech: () => { stopSpeechCalls++; },
    toast: () => {},
    nsSpeakSlow: () => {},
    p116GetDailyPrintStats: () => ({ done: 1, goal: 5, nextNum: 2 })
  };
  const run = ctx.EigoFlowEikenRun.create(app);
  run.loadEikenQuestionBase();
  app.EK._p249QuestionShownAt = 0; // bypass 650ms guard
  const helpBtn1 = body.querySelectorAll('button').find(b => b.textContent.includes('聞き取れないとき'));
  assert.ok(helpBtn1, '#642: listening help button must exist');
  helpBtn1.click(); // stage 1 (slow)
  helpBtn1.click(); // stage 2 (reveal script)
  const scriptBox1 = body.querySelector('.ek-passage');
  assert.equal(scriptBox1.hidden, false, '#642: script should be visible after help stage 2 on Q1');
  const toggleBtn1 = body.querySelectorAll('button').find(b => b.textContent.includes('スクリプトを隠す'));
  assert.ok(toggleBtn1 && !toggleBtn1.hidden, '#642: toggle button should be visible once script is revealed');

  // Move to Q2: script MUST start hidden and toggle button reset
  app.EK.idx = 1;
  run.loadEikenQuestionBase();
  const scriptBox2 = body.querySelector('.ek-passage');
  assert.equal(scriptBox2.hidden, true, '#642: next listening question must start with script hidden');
  assert.ok(stopSpeechCalls >= 2, '#642: stopSpeech should be called on each question load');
}

// =========================================================================
// 4. #629: TTS utterances explicitly set volume=1.0 and mid-TTS sfx.tap /
//    gesture unlock must NOT resume AudioContext (prevents volume ducking).
// =========================================================================
{
  const spoken = [];
  let actxCreated = 0;
  let actxResumed = 0;
  const docListeners = {};
  const synth = {
    speaking: false,
    pending: false,
    getVoices: () => [{ lang: 'en-US', name: 'Samantha' }],
    speak: (u) => { spoken.push(u); },
    cancel: () => {}
  };
  class FakeUtterance { constructor(text) { this.text = text; } }
  class FakeAudioContext {
    constructor() { actxCreated++; this.state = 'suspended'; this.currentTime = 0; }
    resume() { actxResumed++; this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    createOscillator() { return { type: '', frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
  }
  const ctx = vm.createContext({
    window: null,
    document: { addEventListener: (ev, fn) => { (docListeners[ev] ||= []).push(fn); } },
    speechSynthesis: synth,
    SpeechSynthesisUtterance: FakeUtterance,
    AudioContext: FakeAudioContext,
    setTimeout,
    clearTimeout,
    console
  });
  ctx.window = ctx;
  loadScript(ctx, 'js/core/app-audio-speech.js');
  const audioMod = ctx.EigoFlowAudioSpeech.create({
    HAS_TTS: true,
    SpeechRecAPI: null,
    SPEEDS: [1.0],
    DATA: { settings: { sound: true, speedIdx: 0 } },
    isMutePlayActive: () => false,
    $: () => null,
    cleanEn: (s) => String(s || '').trim(),
    pickEnVoice: () => ({ lang: 'en-US', name: 'Samantha' }),
    saveData: () => {},
    toast: () => {}
  });
  audioMod.speakNow('We visited a history museum.');
  assert.equal(spoken.length, 1, '#629: speakNow should queue utterance');
  assert.equal(spoken[0].volume, 1.0, '#629: speakNow utterance must explicitly set volume=1.0');

  // Simulate mid-TTS typing/tapping while speechSynthesis.speaking === true
  synth.speaking = true;
  const beforeCreated = actxCreated;
  const beforeResumed = actxResumed;
  audioMod.sfx.tap();
  (docListeners.pointerdown || []).forEach(fn => fn());
  (docListeners.click || []).forEach(fn => fn());
  assert.equal(actxCreated, beforeCreated, '#629: mid-TTS tap/gesture must not create AudioContext');
  assert.equal(actxResumed, beforeResumed, '#629: mid-TTS tap/gesture must not resume AudioContext');
}

console.log('phase-381-esc-revenge-script-volume: PASS');

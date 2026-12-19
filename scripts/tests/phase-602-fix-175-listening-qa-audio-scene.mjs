// Phase 602 (v541): Grade 3 listening Q&A full A->B->A->Q playback + non-blank p30_* scene speech bubble
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer === appVer && swVer >= 541, `Version parity >= 541 required: sw=${swVer}, app=${appVer}`);

// 1. Verify app-diag-clinic.js tags Q&A dialogues as 第2部：会話 (and announcements as 第3部：パッセージ), not 第1部：応答
{
  const sb = {
    window: {},
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {} },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    Date, Math, Set, Map, Object, Array, String, Number, RegExp, JSON, Promise, setTimeout, clearTimeout
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync('js/data/core-banks.js', 'utf8'), sb, { filename: 'core-banks.js' });
  vm.runInContext(fs.readFileSync('js/data/eiken-extra.js', 'utf8'), sb, { filename: 'eiken-extra.js' });
  vm.runInContext(fs.readFileSync('js/step/app-diag-clinic.js', 'utf8'), sb, { filename: 'app-diag-clinic.js' });

  const eikenData = sb.EIGO_FLOW_EIKEN_DATA;
  sb.EigoFlowDiagClinic.create({
    $: () => null,
    el: () => ({ appendChild() {}, classList: { add() {}, remove() {}, toggle() {} }, dataset: {} }),
    saveData: () => {},
    sfx: { tap() {}, ok() {}, ng() {} },
    soundAllowed: () => true,
    speakNow: () => {},
    toast: () => {},
    showView: () => {},
    kmState: () => ({}),
    DATA: { settings: {} },
    EIKEN_EXAM_DATA: eikenData,
    EIKEN5_FULL_VOCAB: [],
    EIKEN4_FULL_VOCAB: [],
    EIKEN3_FULL_VOCAB: [],
    wrapFn: () => {}
  });

  const el3_1 = eikenData['3'].listening.find(x => x.id === 'el3_1');
  const el3_5 = eikenData['3'].listening.find(x => x.id === 'el3_5');
  const el3_7 = eikenData['3'].listening.find(x => x.id === 'el3_7');
  const el3_15 = eikenData['3'].listening.find(x => x.id === 'el3_15');
  const el4_1 = eikenData['4'].listening.find(x => x.id === 'el4_1');
  const el4_8 = eikenData['4'].listening.find(x => x.id === 'el4_8');
  const el5_1 = eikenData['5'].listening.find(x => x.id === 'el5_1');

  assert.equal(el3_1.part, '第2部：会話', 'el3_1 (A->B->A->Q) must be tagged 第2部：会話');
  assert.equal(el3_5.part, '第2部：会話', 'el3_5 (A->B->Q) must be tagged 第2部：会話');
  assert.equal(el3_7.part, '第3部：パッセージ', 'el3_7 (announcement + Q) must be tagged 第3部：パッセージ');
  assert.equal(el3_15.part, '第1部：応答', 'el3_15 (2-line Part 1 response) must remain 第1部：応答');
  assert.equal(el4_1.part, '第2部：会話', 'el4_1 must be tagged 第2部：会話');
  assert.equal(el4_8.part, '第3部：パッセージ', 'el4_8 must be tagged 第3部：パッセージ');
  assert.equal(el5_1.part, '第2部：会話', 'el5_1 must be tagged 第2部：会話');
}

// 2. Verify app-eiken-run.js plays full A->B->A->Q for Q&A items (even if part says 第1部), while keeping 2-line Part 1 anti-spoiler
{
  const makeNode = (tag, attrs = {}, ...kids) => {
    const node = {
      tag: String(tag || 'div').toLowerCase(),
      attrs: attrs || {},
      children: [],
      dataset: {},
      style: {},
      hidden: Boolean(attrs && attrs.hidden),
      disabled: false,
      className: (attrs && attrs.class) || '',
      id: (attrs && attrs.id) || '',
      textContent: '',
      innerHTML: '',
      onclick: (attrs && attrs.onclick) || null,
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      setAttribute(k, v) { this.attrs[k] = v; },
      appendChild(c) { if (c != null && c !== false) this.children.push(c); return c; },
      append(...cs) { cs.forEach(c => this.appendChild(c)); },
      replaceChildren(...cs) { this.children = []; this.append(...cs); },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      addEventListener() {},
      click() { if (typeof this.onclick === 'function') this.onclick(); }
    };
    for (const k of kids.flat()) {
      if (k == null || k === false) continue;
      if (typeof k === 'string' || typeof k === 'number') node.textContent += String(k);
      else node.children.push(k);
    }
    return node;
  };
  const findAll = (root, pred, out = []) => {
    if (!root || typeof root !== 'object') return out;
    if (pred(root)) out.push(root);
    for (const c of (root.children || [])) findAll(c, pred, out);
    return out;
  };

  const spokenCalls = [];
  const domMap = {
    ekPlayBody: makeNode('div', { id: 'ekPlayBody' }),
    ekProg: makeNode('div', { id: 'ekProg' }),
    ekScore: makeNode('div', { id: 'ekScore' }),
    ekNext: makeNode('button', { id: 'ekNext' }),
    ekExplainBox: makeNode('div', { id: 'ekExplainBox' })
  };
  const getDom = (id) => {
    if (!domMap[id]) domMap[id] = makeNode('div', { id });
    return domMap[id];
  };
  const sb = {
    window: {},
    document: { getElementById: getDom, querySelector: () => null, querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem: () => {} },
    speechSynthesis: { cancel() {} },
    Date, Math, Set, Map, Object, Array, String, Number, RegExp, JSON,
    setTimeout: () => 1,
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {}
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8'), sb, { filename: 'app-eiken-run.js' });

  const appMock = {
    $: getDom,
    el: makeNode,
    saveData: () => {},
    sfx: { tap() {}, ok() {}, ng() {} },
    soundAllowed: () => true,
    speakNow: () => {},
    speakDialogue: (src, cb, rate) => { spokenCalls.push({ src, rate }); if (cb) cb('🔊 再生完了'); },
    stopSpeech: () => {},
    stopMicRec: () => {},
    toast: () => {},
    showView: () => {},
    kmState: () => ({}),
    DATA: { settings: { silentMode: false } },
    ekGrade: '3',
    ekBuildSvgScene: () => '',
    recordEikenAnswer: () => {},
    renderEikenFinish: () => {},
    EK: null
  };
  const runMod = sb.EigoFlowEikenRun.create(appMock);

  // Case A: el3_1 with 4-turn A->B->A->Q audio (even if part says 第1部：応答)
  const qaItem = {
    id: 'el3_1',
    _part: 'listening',
    part: '第1部：応答',
    audio: [
      'Have you ever been to Canada, Mika?',
      'No, never. But my brother has lived in Toronto for two years.',
      'Really? You should visit him someday.',
      'Question: Who lives in Toronto?'
    ],
    script: 'A: Have you ever been to Canada, Mika?\nB: No, never. But my brother has lived in Toronto for two years.\nA: Really? You should visit him someday.\nQ: Who lives in Toronto?',
    opts: ['Mika', "Mika's brother", 'The boy', "Mika's friend"],
    ans: 1,
    exp: 'my brother has lived in Toronto です。'
  };
  appMock.EK = { queue: [qaItem], idx: 0, answered: false, ok: 0, total: 1, mode: 'part', part: 'listening', grade: '3', draftAnswers: {} };
  domMap.ekPlayBody.replaceChildren();
  spokenCalls.length = 0;
  runMod.loadEikenQuestionBase();

  const replayBtnA = findAll(domMap.ekPlayBody, n => n.tag === 'button' && /音声を聞く/.test(n.textContent))[0];
  const slowBtnA = findAll(domMap.ekPlayBody, n => n.tag === 'button' && /ゆっくり聞く/.test(n.textContent))[0];
  assert.ok(replayBtnA && slowBtnA, 'Replay and slow buttons must render');
  replayBtnA.click();
  slowBtnA.click();
  assert.ok(spokenCalls.length >= 2, 'Auto-play, normal replay, and slow playback must trigger speakDialogue');
  for (const call of spokenCalls) {
    assert.equal(call.src.length, 4, 'Q&A playback (auto/normal/slow) must play all 4 lines (A->B->A->Q)');
  }

  // Case B: Genuine 2-line Part 1 item (audio[1] is the answer choice) -> must still play [audio[0]] only before answer
  const p1Item = {
    id: 'el3_15',
    _part: 'listening',
    part: '第1部：応答',
    audio: ['Have you ever visited Australia, Kenji?', "No, never. But I'd love to go someday."],
    script: "A: Have you ever visited Australia, Kenji?\nB: No, never. But I'd love to go someday.",
    opts: ["No, never. But I'd love to go someday.", 'I went there tomorrow.', 'Yes, I am.', 'About two hours.'],
    ans: 0,
    exp: 'Have you ever ~? への自然な応答。'
  };
  appMock.EK = { queue: [p1Item], idx: 0, answered: false, ok: 0, total: 1, mode: 'part', part: 'listening', grade: '3', draftAnswers: {} };
  domMap.ekPlayBody.replaceChildren();
  spokenCalls.length = 0;
  runMod.loadEikenQuestionBase();

  const replayBtnB = findAll(domMap.ekPlayBody, n => n.tag === 'button' && /音声を聞く|もう一度聞く/.test(n.textContent))[0];
  assert.ok(replayBtnB, 'Part 1 replay button must render');
  replayBtnB.click();
  assert.ok(spokenCalls.length >= 1);
  for (const call of spokenCalls) {
    assert.equal(call.src.length, 1, '2-line Part 1 pre-answer playback must still play A only to avoid answer spoiler');
    assert.equal(call.src[0], p1Item.audio[0]);
  }
}

// 3. Verify EigoFlowEikenScene keeps p30_* speech bubble text visible before answer while still masking real spoiler SVGs
{
  const sbCore = { window: {}, Date, Math, Set, Object, Array, String, Number, RegExp };
  sbCore.window = sbCore;
  vm.createContext(sbCore);
  vm.runInContext(fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8'), sbCore, { filename: 'app-eiken-core.js' });
  vm.runInContext(fs.readFileSync('js/eiken/eiken-svg-scenes.js', 'utf8'), sbCore, { filename: 'eiken-svg-scenes.js' });

  const p30HomeSvg = '<svg viewBox="0 0 360 140"><rect x="128" y="28" width="204" height="44"/><text x="230" y="55">At Home</text><text x="230" y="98">家・家族との会話</text></svg>';
  const spoilerSvg = '<svg viewBox="0 0 360 140"><rect/><text x="100" y="50">500 yen</text></svg>';
  sbCore.EigoFlowEikenCore.create({
    $: () => null,
    el: () => ({}),
    saveData: () => {},
    sfx: { tap() {} },
    soundAllowed: () => true,
    kmState: () => ({}),
    EK: {},
    ekBuildSvgScene: (key) => (key === 'p30_home' ? p30HomeSvg : spoilerSvg)
  });

  const maskFn = (rawSvg) => String(rawSvg || '').replace(/<text\b[^>]*>[\s\S]*?<\/text>/gi, '');
  const boxHome = { innerHTML: '', dataset: {} };
  sbCore.EigoFlowEikenScene.render(boxHome, 'p30_home', false, maskFn);
  assert.ok(boxHome.innerHTML.includes('At Home') && boxHome.innerHTML.includes('家・家族との会話'), 'p30_home must NOT render an empty speech bubble before answering');

  const boxSpoiler = { innerHTML: '', dataset: {} };
  sbCore.EigoFlowEikenScene.render(boxSpoiler, 'apples', false, maskFn);
  assert.ok(!boxSpoiler.innerHTML.includes('500 yen'), 'Real spoiler SVG must still mask <text> before answering');

  const boxSpoilerPost = { innerHTML: '', dataset: {} };
  sbCore.EigoFlowEikenScene.render(boxSpoilerPost, 'apples', true, maskFn);
  assert.ok(boxSpoilerPost.innerHTML.includes('500 yen'), 'Real spoiler SVG must reveal <text> after answering');
}

console.log(`PASS: phase-602-fix-175-listening-qa-audio-scene (v${swVer})`);

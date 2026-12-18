// Phase 490 (#112) behavior regression test:
// - Switching targetGrade to '3' automatically selects a Grade 3 vocab stage in renderKfLobby()
// - Manual stage selection within a grade is preserved while staying on that grade, and switches when targetGrade changes
// - Home grade text avoids contradictory "今やる級：英検3級（現在地：英検5級）" phrasing

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. Behavioral test of renderKfLobby() stage auto-sync to targetGrade
{
  const options = [];
  const listeners = {};
  const fakeSel = {
    options,
    value: '',
    replaceChildren() { options.length = 0; },
    appendChild(opt) { options.push(opt); if (!fakeSel.value) fakeSel.value = opt.value; },
    addEventListener(ev, fn) { listeners[ev] = fn; }
  };
  const fakeEls = {
    kfCatSelect: fakeSel,
    kfCatProgressText: { textContent: '', parentNode: null },
    kfLevelGrid: { replaceChildren() {}, appendChild() {} },
    kfGalleryGrid: { replaceChildren() {}, appendChild() {} },
    kfGalleryCount: { textContent: '' },
    kfHomeBadge: { textContent: '' },
    btnKfBackLobby: { addEventListener() {} },
    btnKfClearToLobby: { addEventListener() {} },
    btnKfNext: { addEventListener() {} },
    btnKfSpeak: { addEventListener() {} },
    btnKfUndo: { addEventListener() {} },
    btnKfClearInput: { addEventListener() {} },
    btnKfSubmitType: { addEventListener() {} },
    kfTypeInput: { addEventListener() {} },
    btnKfIdk: { addEventListener() {} }
  };
  const cats = [
    { id: 'g5_u1', name: '🟢 5級：Unit 1-2', grade: '5', items: [{ en: 'cat', ja: '猫' }, { en: 'dog', ja: '犬' }, { en: 'pen', ja: 'ペン' }, { en: 'book', ja: '本' }] },
    { id: 'u_k4_1', name: '🔵 4級：Unit 4-1', grade: '4', items: [{ en: 'visit', ja: '訪れる' }, { en: 'trip', ja: '旅行' }, { en: 'plan', ja: '計画' }, { en: 'arrive', ja: '着く' }] },
    { id: 'u_k3_1', name: '🟣 3級：Unit 3-1', grade: '3', items: [{ en: 'protect', ja: '守る' }, { en: 'culture', ja: '文化' }, { en: 'nature', ja: '自然' }, { en: 'energy', ja: 'エネルギー' }] },
    { id: 'u_k3_2', name: '🟣 3級：Unit 3-2', grade: '3', items: [{ en: 'reduce', ja: '減らす' }, { en: 'reuse', ja: '再利用する' }, { en: 'recycle', ja: 'リサイクルする' }, { en: 'forest', ja: '森' }] }
  ];
  const ks = { targetGrade: '3', kfCleared: {}, kfArts: {} };

  const sandbox = { window: {}, console };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/vocab/app-kotoba-flow.js'), sandbox);
  const kf = sandbox.EigoFlowKotobaFlow.create({
    $: (id) => fakeEls[id] || null,
    el: (tag, attrs, text) => ({ tag, value: attrs && attrs.value, textContent: text || '', addEventListener() {}, appendChild() {} }),
    kmState: () => ks,
    DATA: { settings: { homeTargetGrade: '3', sound: false } },
    kfGetCategories: () => cats,
    KF_LEVELS: [{ lv: 1, name: 'Lv.1', desc: '', badge: '' }],
    KF_PIXEL_ARTS: [],
    kfDrawPixelArt: () => {},
    saveData: () => {},
    showView: () => {},
    stopSpeech: () => {},
    sfx: { ok: () => {}, ng: () => {}, tap: () => {}, fanfare: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    toast: () => {}
  });

  // Initial open with targetGrade='3' must auto-select Grade 3 stage (not 5級)
  kf.renderKfLobby();
  assert.equal(fakeSel.value, 'u_k3_1', '#112: Grade 3 targetGrade auto-selects Grade 3 vocab stage');

  // Switch targetGrade to '4' -> auto-selects Grade 4 stage
  ks.targetGrade = '4';
  kf.renderKfLobby();
  assert.equal(fakeSel.value, 'u_k4_1', '#112: switching to Grade 4 auto-selects Grade 4 vocab stage');

  // Switch back to '3' -> selects Grade 3 stage again
  ks.targetGrade = '3';
  kf.renderKfLobby();
  assert.equal(fakeSel.value, 'u_k3_1', '#112: switching back to Grade 3 selects Grade 3 stage');
}

// 2. Home current-grade wording avoids contradictory "（現在地：英検5級）"
{
  const homeSrc = loadSrc('js/home/app-focus-home.js');
  assert.ok(homeSrc.includes('今やる級：英検${tg}級（基礎は${goalM[1]}級範囲から確認中）'), '#112: home grade wording clarifies foundation scope without conflicting 現在地');
  assert.ok(!homeSrc.includes('（現在地：英検${goalM[1]}級）'), '#112: contradictory 現在地 phrasing removed');
}

console.log('PASS #112: vocab training stage follows targetGrade & home grade wording clarified');

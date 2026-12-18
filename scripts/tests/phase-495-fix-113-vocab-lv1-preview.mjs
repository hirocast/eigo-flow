// Phase 495 (#113) behavior regression test:
// - Lv.1 "覚える" shows meaning + full-sentence example (EN + JA) preview before 4-choice quiz for unseen words (e.g. protect)
// - Clicking "覚えた → 意味を確認する" hides preview and transitions to 4-choice quiz
// - Known words (kotobaMastery >= 1) skip preview and go directly to 4-choice quiz

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

function makeNode(tag, attrs = {}, ...kids) {
  const listeners = {};
  const n = {
    tag,
    id: attrs.id || '',
    className: attrs.class || '',
    hidden: false,
    disabled: false,
    textContent: '',
    value: attrs.value || '',
    style: {},
    dataset: {},
    children: [],
    parentNode: null,
    classList: { add() {}, remove() {} },
    appendChild(c) { if (c && typeof c === 'object') { c.parentNode = n; n.children.push(c); } return c; },
    insertBefore(c, ref) {
      if (c && typeof c === 'object') {
        c.parentNode = n;
        const idx = n.children.indexOf(ref);
        if (idx >= 0) n.children.splice(idx, 0, c);
        else n.children.push(c);
      }
      return c;
    },
    replaceChildren(...items) {
      n.children = [];
      for (const it of items) {
        if (typeof it === 'string') n.textContent += it;
        else if (it && typeof it === 'object') { it.parentNode = n; n.children.push(it); }
      }
    },
    addEventListener(ev, fn) { listeners[ev] = fn; },
    click() { if (listeners.click) listeners.click(); }
  };
  for (const k of kids) {
    if (typeof k === 'string') n.textContent += k;
    else if (k && typeof k === 'object') n.appendChild(k);
  }
  return n;
}

function collectText(node) {
  if (!node) return '';
  return [node.textContent || '', ...(node.children || []).map(collectText)].join(' ');
}

function findById(node, id) {
  if (!node) return null;
  if (node.id === id) return node;
  for (const c of (node.children || [])) {
    const hit = findById(c, id);
    if (hit) return hit;
  }
  return null;
}

function setupKotoba(ks) {
  const host = makeNode('div', { id: 'kfPlayHost' });
  const els = {
    kfLobby: makeNode('div', { id: 'kfLobby' }),
    kfPlay: makeNode('div', { id: 'kfPlay' }),
    kfClear: makeNode('div', { id: 'kfClear' }),
    kfPlayLevelBadge: makeNode('span', { id: 'kfPlayLevelBadge' }),
    kfArtCanvas: makeNode('canvas', { id: 'kfArtCanvas' }),
    kfArtTitle: makeNode('div', { id: 'kfArtTitle' }),
    kfProgText: makeNode('span', { id: 'kfProgText' }),
    kfComboBadge: makeNode('span', { id: 'kfComboBadge' }),
    kfLiveCombo: makeNode('div', { id: 'kfLiveCombo' }),
    kfFeedback: makeNode('div', { id: 'kfFeedback' }),
    btnKfNext: makeNode('button', { id: 'btnKfNext' }),
    kfChoiceGrid: makeNode('div', { id: 'kfChoiceGrid' }),
    btnKfIdk: makeNode('button', { id: 'btnKfIdk' }),
    kfTileWrap: makeNode('div', { id: 'kfTileWrap' }),
    kfTypeWrap: makeNode('div', { id: 'kfTypeWrap' }),
    kfPromptLabel: makeNode('div', { id: 'kfPromptLabel' }),
    kfPromptMain: makeNode('div', { id: 'kfPromptMain' }),
    kfSyllableHint: makeNode('div', { id: 'kfSyllableHint' }),
    kfMiniKb: makeNode('div', { id: 'kfMiniKb' }),
    kfCatSelect: makeNode('select', { id: 'kfCatSelect' })
  };
  host.appendChild(els.kfChoiceGrid);

  const sandbox = {
    window: {},
    console,
    Date,
    setTimeout,
    clearTimeout,
    EigoFlowVocabExample: {
      getExample: (en) => en === 'protect'
        ? { en: 'protect the environment', ja: '環境を守る', isCollocation: true, hasExample: true }
        : { en: '', ja: '', hasExample: false }
    }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/vocab/app-kotoba-flow.js'), sandbox);
  const kf = sandbox.EigoFlowKotobaFlow.create({
    $: (id) => els[id] || findById(host, id),
    el: (tag, attrs, ...kids) => makeNode(tag, attrs || {}, ...kids),
    kmState: () => ks,
    DATA: { settings: { homeTargetGrade: '3', sound: false } },
    kfGetCategories: () => [],
    KF_LEVELS: [{ lv: 1, name: 'Lv.1 覚える（英→日 4択）', desc: '', badge: '' }],
    KF_PIXEL_ARTS: [{ id: 'art1', name: 'テスト絵' }],
    kfDrawPixelArt: () => {},
    saveData: () => {},
    showView: () => {},
    stopSpeech: () => {},
    sfx: { ok: () => {}, ng: () => {}, tap: () => {}, fanfare: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    requestSpeak: () => {},
    toast: () => {}
  });
  return { kf, els, host };
}

const cat = {
  id: 'u_k3_8',
  grade: '3',
  name: '🟣 3級：Unit 3-8',
  items: [
    { en: 'protect', ja: '守る', grade: '3' },
    { en: 'reduce', ja: '減らす', grade: '3' },
    { en: 'reuse', ja: '再利用する', grade: '3' },
    { en: 'nature', ja: '自然', grade: '3' }
  ]
};

// 1. Unseen word (protect): shows preview with meaning + full sentence + JA translation before 4-choice
{
  const { kf, els, host } = setupKotoba({ targetGrade: '3', kotobaMastery: {}, kfCleared: {}, kfArts: {} });
  kf.startKotobaFlowStage(cat, 1);
  const previewBox = findById(host, 'kfLv1PreviewBox');
  assert.ok(previewBox && previewBox.hidden === false, '#113: unseen word shows Lv.1 preview card first');
  assert.equal(els.kfChoiceGrid.hidden, true, '#113: 4-choice grid is hidden during preview');
  const txt = collectText(previewBox);
  assert.ok(txt.includes('守る'), `#113: preview displays Japanese meaning, got: ${txt}`);
  assert.ok(txt.includes('We try to protect the environment.'), `#113: collocation expanded to full sentence, got: ${txt}`);
  assert.ok(txt.includes('環境を守る'), `#113: preview includes Japanese translation of example, got: ${txt}`);

  // Clicking confirm button transitions to 4-choice quiz
  const confirmBtn = findById(previewBox, 'btnKfLv1Confirm');
  assert.ok(confirmBtn, '#113: confirm button exists');
  confirmBtn.click();
  assert.equal(previewBox.hidden, true, '#113: preview hides after clicking confirm');
  assert.equal(els.kfChoiceGrid.hidden, false, '#113: 4-choice grid becomes visible after confirm');
}

// 2. Known word (kotobaMastery >= 1): skips preview and goes directly to 4-choice
{
  const { kf, els, host } = setupKotoba({ targetGrade: '3', kotobaMastery: { protect: 1, reduce: 1, reuse: 1, nature: 1 }, kfCleared: {}, kfArts: {} });
  kf.startKotobaFlowStage(cat, 1);
  const previewBox = findById(host, 'kfLv1PreviewBox');
  assert.ok(!previewBox || previewBox.hidden === true, '#113: known word skips preview');
  assert.equal(els.kfChoiceGrid.hidden, false, '#113: known word shows 4-choice immediately');
}

// 3. Version parity check >= v438
{
  const swVer = Number((loadSrc('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
  const appVer = Number((loadSrc('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
  assert.ok(swVer === appVer && swVer >= 438, `#113: sw/app version parity >= 438 (sw=${swVer}, app=${appVer})`);
}

console.log('PASS #113: Lv.1 vocab preview (meaning + full sentence + JA) before 4-choice verified');

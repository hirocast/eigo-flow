// Phase 499 (#125) behavior regression test:
// - Lv.1 vocab preview never outputs broken "We try to the weather forecast / bad weather." or slash-joined collocation fragments
// - Every word in WORD_EPISODES + word-episodes-ext produces grammatically valid EN/JA example sentences with zero slash fragments
// - Clean verb collocations (e.g. "protect the environment") still form natural sentences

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

function findByClass(node, cls) {
  if (!node) return null;
  if (String(node.className || '').split(/\s+/).includes(cls)) return node;
  for (const c of (node.children || [])) {
    const hit = findByClass(c, cls);
    if (hit) return hit;
  }
  return null;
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

function setupKotoba(getExampleImpl, detectPosImpl) {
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
      getExample: getExampleImpl,
      detectPos: detectPosImpl || (() => '')
    }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/vocab/app-kotoba-flow.js'), sandbox);
  const kf = sandbox.EigoFlowKotobaFlow.create({
    $: (id) => els[id] || findById(host, id),
    el: (tag, attrs, ...kids) => makeNode(tag, attrs || {}, ...kids),
    kmState: () => ({ targetGrade: '3', kotobaMastery: {}, kfCleared: {}, kfArts: {} }),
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
  return { kf, host };
}

function getPreviewExample(word, ja, exResult, pos = '') {
  const { kf, host } = setupKotoba(() => exResult, () => pos);
  kf.startKotobaFlowStage({
    id: 'bridge_test',
    grade: '3',
    name: 'test',
    items: [
      { en: word, ja, grade: '3' },
      { en: 'apple', ja: 'りんご', grade: '3' },
      { en: 'book', ja: '本', grade: '3' },
      { en: 'train', ja: '電車', grade: '3' }
    ]
  }, 1);
  const box = findById(host, 'kfLv1PreviewBox');
  assert.ok(box && !box.hidden, `preview box shown for ${word}`);
  const enEl = findByClass(box, 'p495-preview-ex-en');
  const jaEl = findByClass(box, 'p495-preview-ex-ja');
  return {
    en: String((enEl && enEl.textContent) || '').replace(/^💬 例文：/, '').trim(),
    ja: String((jaEl && jaEl.textContent) || '').trim()
  };
}

// 1. Exact #125 reported case: weather -> "the weather forecast / bad weather" / "天気予報 / 悪天候"
{
  const res = getPreviewExample(
    'weather',
    '天気',
    { en: 'the weather forecast / bad weather', ja: '天気予報 / 悪天候', isCollocation: true },
    'noun'
  );
  assert.ok(!res.en.includes(' / '), `#125: no slash fragment in EN, got: ${res.en}`);
  assert.ok(!res.ja.includes(' / '), `#125: no slash fragment in JA, got: ${res.ja}`);
  assert.ok(!/We try to the /i.test(res.en), `#125: never "We try to the ...", got: ${res.en}`);
  assert.ok(!res.ja.includes('悪天候ようにしている'), `#125: no broken JA verb attachment, got: ${res.ja}`);
  assert.equal(res.en, 'We talked about the weather forecast today.');
  assert.equal(res.ja, '今日は天気予報について話した。');
}

// 2. Clean verb collocation still works naturally (keeps #113 contract)
{
  const res = getPreviewExample(
    'protect',
    '守る',
    { en: 'protect the environment / protect animals', ja: '環境を守る / 動物を守る', isCollocation: true },
    'verb'
  );
  assert.equal(res.en, 'We try to protect the environment.');
  assert.equal(res.ja, '私たちは環境を守るようにしている。');
}

// 3. Placeholder collocation ("compare A with B / compared to") does not produce broken sentence
{
  const res = getPreviewExample(
    'compare',
    '比べる',
    { en: 'compare A with B / compared to', ja: 'AをBと比べる / 〜と比べて', isCollocation: true },
    'verb'
  );
  assert.ok(!res.en.includes(' / '), `no slash in compare EN: ${res.en}`);
  assert.ok(!res.ja.includes('〜と比べてようにしている'), `no broken JA in compare: ${res.ja}`);
}

// 4. Exhaustive sweep of ALL WORD_EPISODES + word-episodes-ext entries
{
  const epSandbox = { window: {} };
  epSandbox.window = epSandbox;
  vm.runInNewContext(loadSrc('js/vocab/core-logic.js'), epSandbox);
  vm.runInNewContext(loadSrc('js/data/word-episodes-ext.js'), epSandbox);
  const eps = (epSandbox.EIGO_FLOW_CORE_LOGIC && epSandbox.EIGO_FLOW_CORE_LOGIC.WORD_EPISODES) || [];
  assert.ok(eps.length >= 150, `loaded >=150 WORD_EPISODES entries (got ${eps.length})`);

  const broken = [];
  for (const ep of eps) {
    const colls = Array.isArray(ep.collocations) ? ep.collocations : (Array.isArray(ep.colls) ? ep.colls : []);
    if (!colls.length) continue;
    const picked = colls.slice(0, 2).map((c) => typeof c === 'string' ? { en: c, ja: '' } : { en: c.en || '', ja: c.ja || '' }).filter((c) => c.en);
    if (!picked.length) continue;
    const exObj = {
      en: picked.map((c) => c.en).join(' / '),
      ja: picked.map((c) => c.ja).filter(Boolean).join(' / '),
      isCollocation: true
    };
    const res = getPreviewExample(ep.w || ep.word || 'word', ep.ja || '', exObj, '');
    if (
      res.en.includes(' / ') ||
      res.ja.includes(' / ') ||
      /^We try to\s+(?:a|an|the|my|your|our|his|her|their|in|on|at|for|with|by|from|bad|good|very|be)\b/i.test(res.en) ||
      /[^うくすつぬふむゆるぐずぶぷ]ようにしている/.test(res.ja)
    ) {
      broken.push({ w: ep.w, en: res.en, ja: res.ja });
    }
  }
  assert.deepEqual(broken, [], `#125: zero broken sentences across all ${eps.length} WORD_EPISODES`);
}

// 5. Version parity >= v442
{
  const swVer = Number((loadSrc('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
  const appVer = Number((loadSrc('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
  assert.ok(swVer === appVer && swVer >= 442, `#125: sw/app version parity >= 442 (sw=${swVer}, app=${appVer})`);
}

console.log('PASS #125: vocab example sentence sanitization & exhaustive WORD_EPISODES sweep verified');

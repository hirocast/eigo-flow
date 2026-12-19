// Phase 604 (v542): #124 Reading-bridge Lv.1 expands to up to 30 passage words while keeping regular rounds at 12
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer === appVer && swVer >= 542, `Version parity >= 542 required: sw=${swVer}, app=${appVer}`);

function makeEl(tag, attrs = {}, ...kids) {
  const flat = kids.flat(Infinity).filter(c => c != null && c !== false);
  return {
    tag: String(tag || 'div').toLowerCase(),
    attrs: attrs || {},
    children: flat,
    dataset: {},
    style: {},
    hidden: false,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    textContent: flat.map(c => (typeof c === 'object' ? (c.textContent || '') : String(c))).join(''),
    setAttribute(k, v) { this.attrs[k] = v; },
    appendChild(c) { if (c != null && c !== false) this.children.push(c); return c; },
    replaceChildren(...cs) { this.children = cs.filter(Boolean); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener() {},
    focus() {},
    remove() {}
  };
}
function findAll(node, pred, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (pred(node)) out.push(node);
  for (const c of (node.children || [])) findAll(c, pred, out);
  return out;
}

// 1. Verify app-eiken-study.js enriches bridge_er3_1 from 6 curated words to up to 30 passage content words
{
  const sb = {
    window: {},
    console,
    Math, Date, Number, String, Array, Object, RegExp, JSON, Set, Map
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync('js/data/core-banks.js', 'utf8'), sb, { filename: 'core-banks.js' });
  vm.runInContext(fs.readFileSync('js/data/vocab-banks.js', 'utf8'), sb, { filename: 'vocab-banks.js' });
  vm.runInContext(fs.readFileSync('js/data/reading-vocab-bridge.js', 'utf8'), sb, { filename: 'reading-vocab-bridge.js' });
  vm.runInContext(fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8'), sb, { filename: 'app-eiken-study.js' });

  const started = [];
  const vb = sb.EIGO_FLOW_VOCAB_BANKS || {};
  const studyMod = sb.EigoFlowEikenStudy.create({
    el: makeEl,
    kmState: () => ({ kfCleared: {}, bridgeGrammarDone: {} }),
    soundAllowed: () => false,
    speakNow: () => {},
    EIKEN_EXAM_DATA: sb.EIGO_FLOW_EIKEN_DATA,
    EIKEN5_FULL_VOCAB: vb.EIKEN5_FULL_VOCAB || [],
    EIKEN4_FULL_VOCAB: vb.EIKEN4_FULL_VOCAB || [],
    EIKEN3_FULL_VOCAB: vb.EIKEN3_FULL_VOCAB || [],
    startKotobaFlowStage: (cat, lv) => started.push({ id: cat.id, lv, len: cat.items.length })
  });

  const cats = studyMod.kfGetCategories();
  const bCat = cats.find(c => c && c.id === 'bridge_er3_1');
  assert.ok(bCat, 'bridge_er3_1 category must exist');
  const baseWords = sb.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords('er3_1');
  assert.ok(bCat.items.length > 12 && bCat.items.length <= 30, `bridge_er3_1 must enrich to 13..30 words (got ${bCat.items.length})`);
  // Curated bridge words come first
  assert.equal(bCat.items[0].en, baseWords[0].en, 'Curated bridge words must preserve leading order');
  // Zero duplicates (case-insensitive)
  const lowerSet = new Set(bCat.items.map(w => w.en.toLowerCase()));
  assert.equal(lowerSet.size, bCat.items.length, 'Enriched bridge words must have zero duplicates');

  const panel = studyMod.p92BuildReadingBridgePanel('er3_1', { passageQuestions: [] });
  const btn = findAll(panel, n => n.attrs && String(n.attrs.class || '').includes('p597-bridge-vocab-btn'))[0];
  assert.ok(btn, '1-tap bridge vocab button must render');
  assert.equal(btn.textContent, `📝 単語${bCat.items.length}語を先にマスター`);
  btn.attrs.onclick();
  assert.equal(started.length, 1);
  assert.equal(started[0].id, 'bridge_er3_1');
  assert.equal(started[0].lv, 1);
  assert.equal(started[0].len, bCat.items.length);
}

// 2. Verify app-kotoba-flow.js allows up to 30 words for bridge_* Lv.1 while keeping regular categories at 12
{
  const domMap = {};
  const getDom = (id) => {
    if (!domMap[id]) domMap[id] = makeEl('div', { id });
    return domMap[id];
  };
  const sb = {
    window: {},
    document: { getElementById: getDom, querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {} },
    localStorage: { getItem: () => null, setItem: () => {} },
    Math, Date, Number, String, Array, Object, RegExp, JSON, Set, Map,
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync('js/vocab/app-kotoba-flow.js', 'utf8'), sb, { filename: 'app-kotoba-flow.js' });

  const kfMod = sb.EigoFlowKotobaFlow.create({
    $: getDom,
    el: makeEl,
    saveData: () => {},
    sfx: { tap() {}, ok() {}, ng() {} },
    soundAllowed: () => false,
    speakNow: () => {},
    requestSpeak: () => {},
    stopSpeech: () => {},
    toast: () => {},
    showView: () => {},
    kmState: () => ({ kotobaMastery: {}, kfCleared: {} }),
    DATA: { settings: {} },
    kfGetCategories: () => [],
    PIXEL_ART: {}
  });

  const items26 = Array.from({ length: 26 }, (_, i) => ({ en: 'word' + i, ja: '意味' + i, grade: '3' }));

  kfMod.startKotobaFlowStage({ id: 'bridge_er3_1', name: '連動単語', grade: '3', items: items26 }, 1);
  assert.ok(String(domMap.kfProgText.textContent || '').includes('26'), `bridge_* Lv.1 must schedule all 26 words (got: ${domMap.kfProgText.textContent})`);

  kfMod.startKotobaFlowStage({ id: 'g3_basic', name: '3級基本', grade: '3', items: items26 }, 1);
  assert.ok(String(domMap.kfProgText.textContent || '').includes('12'), `regular Lv.1 must stay capped at 12 words (got: ${domMap.kfProgText.textContent})`);

  kfMod.startKotobaFlowStage({ id: 'bridge_er3_1', name: '連動単語', grade: '3', items: items26 }, 2);
  assert.ok(String(domMap.kfProgText.textContent || '').includes('12'), `bridge_* Lv.2 must stay capped at 12 words (got: ${domMap.kfProgText.textContent})`);
}

console.log(`PASS: phase-604-fix-124-bridge-vocab-30 (v${swVer})`);

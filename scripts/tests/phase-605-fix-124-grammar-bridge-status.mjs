// Phase 605 (v543): #124/#43 Grammar bridge modal reflects real Step 1 completion & relays clearly to short-slash/reading
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer === appVer && swVer >= 543, `Version parity >= 543 required: sw=${swVer}, app=${appVer}`);

function makeEl(tag, attrs = {}, ...kids) {
  const flat = kids.flat(Infinity).filter(c => c != null && c !== false);
  return {
    tag: String(tag || 'div').toLowerCase(),
    attrs: attrs || {},
    children: flat,
    style: {},
    dataset: {},
    disabled: false,
    className: (attrs && attrs.class) || '',
    textContent: flat.map(c => (typeof c === 'object' ? (c.textContent || '') : String(c))).join(''),
    innerHTML: '',
    onclick: (attrs && attrs.onclick) || null,
    appendChild(c) { if (c != null && c !== false) this.children.push(c); return c; },
    append(...cs) { cs.forEach(c => this.appendChild(c)); },
    remove() {},
    addEventListener() {}
  };
}
function findAll(node, pred, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (pred(node)) out.push(node);
  for (const c of (node.children || [])) findAll(c, pred, out);
  return out;
}

function openModal({ preW, wordCount }) {
  const appended = [];
  const sb = {
    window: {},
    document: {
      body: { appendChild: (n) => appended.push(n) },
      addEventListener: () => {},
      removeEventListener: () => {},
      getElementById: () => null
    },
    EIGO_FLOW_READING_VOCAB_BRIDGE: {
      getBridgeGrammar: () => ({ unitId: 'k3_1', label: '現在完了', example: 'I have been to Kyoto.', tip: 'have + 過去分詞' }),
      getBridgeWords: () => Array.from({ length: wordCount }, (_, i) => ({ en: 'w' + i, ja: '意味' + i }))
    },
    KUMON_UNITS: [{ id: 'k3_1', title: '現在完了', sentences: [] }],
    Math, Date, Number, String, Array, Object, RegExp, JSON, Set, Map
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync('js/eiken/app-eiken-aux.js', 'utf8'), sb, { filename: 'app-eiken-aux.js' });

  const aux = sb.EigoFlowEikenAux.create({
    $: () => null,
    el: makeEl,
    saveData: () => {},
    sfx: { tap() {}, ok() {}, ng() {} },
    soundAllowed: () => false,
    speakNow: () => {},
    kmState: () => ({ kfCleared: preW ? { bridge_er3_1_lv1: true } : {}, bridgeGrammarDone: {} }),
    renderHome: () => {},
    KUMON_UNITS: sb.KUMON_UNITS
  }, {
    p96BuildGrammarMiniQuiz: () => []
  });

  aux.p94OpenGrammarBridge('er3_1', () => {});
  const root = appended[0];
  assert.ok(root, 'Modal must append to document.body');
  const reason = findAll(root, n => String(n.className || '').includes('p612-step2-reason'))[0];
  const cta = findAll(root, n => n.tag === 'button' && String(n.className || '').includes('primary'))[0];
  return { reasonText: reason ? reason.textContent : '', ctaText: cta ? cta.textContent : '' };
}

// 1. Uncompleted Step 1 must NOT falsely say "確認済み"
const rUnfinished = openModal({ preW: false, wordCount: 6 });
assert.ok(rUnfinished.reasonText.includes('未完了') && !rUnfinished.reasonText.includes('確認済み') && !rUnfinished.reasonText.includes('クリア済み'),
  `Unfinished Step 1 must not falsely claim completion: ${rUnfinished.reasonText}`);
assert.equal(rUnfinished.ctaText, '🚀 構文クリア！▶ 短文スラッシュ・長文へ');

// 2. Completed Step 1 shows accurate cleared banner
const rDone = openModal({ preW: true, wordCount: 6 });
assert.ok(rDone.reasonText.includes('確認済みのため'), `Completed Step 1 must show confirmed banner: ${rDone.reasonText}`);

// 3. Zero bridge words shows no-new-words banner
const rZero = openModal({ preW: false, wordCount: 0 });
assert.ok(rZero.reasonText.includes('新出単語はないため'), `Zero bridge words must show no-new-words banner: ${rZero.reasonText}`);

console.log(`PASS: phase-605-fix-124-grammar-bridge-status (v${swVer})`);

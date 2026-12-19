import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const swV = read('sw.js').match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appV = read('js/app.js').match(/window\.EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swV && appV && swV === appV && Number(swV) >= 523, `version mismatch or < 523: sw=${swV}, app=${appV}`);

function makeEl(tag, attrs = {}, ...kids) {
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    style: { cssText: '' },
    textContent: '',
    children: [],
    classList: { contains: (c) => classes.has(c) },
    appendChild(c) { if (c && typeof c === 'object') this.children.push(c); else if (c != null) this.textContent += String(c); return c; },
    append(...xs) { xs.forEach((x) => this.appendChild(x)); },
    remove() {},
    getAllText() { return this.textContent + this.children.map((c) => c.getAllText()).join(' '); },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          if (sel.startsWith('.') && c.classList && c.classList.contains(sel.slice(1))) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
  };
  kids.flat().forEach((k) => { if (k != null && k !== false) node.appendChild(k); });
  return node;
}

const bodyEl = makeEl('body');
const ctx = vm.createContext({
  window: {},
  document: { body: bodyEl, getElementById: () => null, addEventListener: () => {}, removeEventListener: () => {} },
  console,
});
ctx.window = ctx;
vm.runInContext(read('js/data/reading-vocab-bridge.js'), ctx);
vm.runInContext(read('js/eiken/app-eiken-aux.js'), ctx);

const unitK55 = {
  id: 'k5_5',
  title: 'Unit 5-5',
  grammar: [
    ['k5_5_g6', 'I am writing an email now.', '今メールを書いています。', 'be動詞 + ~ing（write → writing）'],
    ['k5_5_g1', 'Can you swim very well?', 'とても上手に泳げますか？', 'Can + 主語 + 動詞の原形'],
    ['k5_5_g2', 'He cannot drive a car.', '彼は車を運転できません。', 'cannot + 動詞の原形'],
    ['k5_5_g4', "Don't run in the hall.", '廊下を走ってはいけません。', "禁止の命令文 Don't + 原形"],
  ],
};

const aux = ctx.window.EigoFlowEikenAux.create({
  $: () => null,
  el: (t, a, ...k) => makeEl(t, a || {}, ...k),
  KUMON_UNITS: [unitK55],
  sfx: { ok() {}, ng() {}, tap() {} },
  soundAllowed: () => true,
  speakNow: () => {},
  kmState: () => ({}),
  saveData: () => {},
  renderHome: () => {},
}, {
  p96BuildGrammarMiniQuiz: () => [],
});

aux.p94OpenGrammarBridge('er5_1', () => {});

const cards = bodyEl.querySelectorAll('.p582-grammar-point-card');
assert.equal(cards.length, 2, `er5_1 must split into 2 grammar point cards, got ${cards.length}`);
assert.ok(cards[0].getAllText().includes('can（〜できる）') && !cards[0].getAllText().includes('禁止の命令文'), 'card 1 must be can only');
assert.ok(cards[1].getAllText().includes('禁止の命令文') && cards[1].getAllText().includes('Please do not eat or drink'), 'card 2 must be prohibition only');

const exDetails = bodyEl.querySelectorAll('.p612-grammar-examples')[0];
assert.ok(exDetails, 'examples details must exist');
const exText = exDetails.getAllText();
assert.ok(!exText.includes('I am writing an email now.'), 'unrelated present progressive example must be filtered out');
assert.ok(exText.includes('Can you swim very well?') && exText.includes("Don't run in the hall."), 'matching can & prohibition examples must be shown');

console.log('PASS: phase-582-fix-155-grammar-bridge-split');

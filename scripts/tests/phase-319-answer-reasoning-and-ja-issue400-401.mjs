import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const atSrc = fs.readFileSync('js/data/answer-translation-data.js', 'utf8') + '\n' + fs.readFileSync('js/core/answer-translation.js', 'utf8');
const g3Src = fs.readFileSync('js/data/g3-master-pack.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v265
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
assert.ok(swVer >= 265, `sw.js version ${swVer} >= 265`);
assert.ok(appSrc.includes(`v${swVer}`), `js/app.js includes v${swVer}`);

// 2. Load answer-translation & all vocab/careless banks
const sb = { console };
sb.globalThis = sb;
sb.window = sb;
vm.createContext(sb);
vm.runInContext(atSrc, sb);
const api = sb.EigoFlowAnswerTranslation;
assert.ok(api, 'EigoFlowAnswerTranslation exported');

for (const f of [
  'js/data/core-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g3-master-pack.js',
  'js/data/g3-ultimate-pack.js',
  'js/data/g54-foundation-pack.js',
]) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), sb);
}

const allItems = [
  ...Object.values(sb.EIGO_FLOW_EIKEN_DATA || {}).flatMap((x) => x.vocab || []),
  ...Object.values(sb.EIGO_FLOW_EIKEN_EXTRA?.p12Vocab || {}).flat(),
  ...Object.values(sb.EIGO_FLOW_EIKEN_EXTRA?.P30_EXTRA_VOCAB_MC || {}).flat(),
  ...(sb.EIGO_FLOW_G3_MASTER?.vocab || []),
  ...(sb.EIGO_FLOW_G3_MASTER?.carelessDrill || []),
  ...(sb.EIGO_FLOW_G3_ULTIMATE?.g4Vocab || []),
  ...(sb.EIGO_FLOW_G54_FOUNDATION?.g5Vocab || []),
];
assert.ok(allItems.length >= 255, `vocab+careless items=${allItems.length} >= 255`);

// 3. #400: 100% of all 255 vocab + carelessDrill items resolve full Japanese translation even WITH .p228-vocab-guide prefix!
const missingJa = [];
let reasoningHits = 0;
for (const it of allItems) {
  const withGuide = '（　）に入る正しい語を1つ選ぼう：' + it.q;
  const ja = api.lookupAnswerTranslation(withGuide);
  if (!ja) missingJa.push(it.id + ': ' + it.q);
  const r = api.lookupAnswerReasoning(withGuide, it.exp || '');
  if (r) reasoningHits++;
}
assert.deepEqual(missingJa, [], `All 255 vocab+careless items must have JA translation (missing: ${missingJa.slice(0, 5).join(', ')})`);
assert.ok(reasoningHits >= 70, `Concrete clue-based reasoning coverage (${reasoningHits}) >= 70`);

// 4. #400 & #401 specific examples: ev3_46 (spoken) & ev3_50 (drawn)
const r400 = api.lookupAnswerReasoning('（　）に入る正しい語を1つ選ぼう：English is (   ) in many countries around the world.', '');
assert.ok(r400.includes('話される側') && r400.includes('spoken'), '#400 reasoning must explain English=話される側 -> spoken');
assert.ok(g3Src.includes('主語 English は「話す側」ではなく「話される側」'), '#400 ev3_46.exp enriched');

const r401 = api.lookupAnswerReasoning('（　）に入る正しい語を1つ選ぼう：Look at the picture (   ) by my little sister.', '');
assert.ok(r401.includes('by') && r401.includes('drawn') && r401.includes('drawing'), '#401 reasoning must explain by -> drawn + contrast drawing/draw/drew');
assert.ok(g3Src.includes('空所の後ろに by 〜（〜によって）がある'), '#401 ev3_50.exp enriched');

// 5. Fake DOM test with .p228-vocab-guide child inside .ek-q-box
class FakeEl {
  constructor(tag) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.className = '';
    this.style = {};
    this.hidden = false;
    this._attrs = {};
    this._text = '';
  }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return this.parentNode.children[i + 1] || null;
  }
  getAttribute(n) { return this._attrs[n] || null; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) {
    c.parentNode = this;
    const i = this.children.indexOf(ref);
    if (i === -1) this.children.push(c); else this.children.splice(i, 0, c);
    return c;
  }
  querySelector(sel) {
    const cls = sel.replace(/^\./, '');
    for (const c of this.children) {
      if (String(c.className).split(/\s+/).includes(cls)) return c;
      const hit = c.querySelector(sel);
      if (hit) return hit;
    }
    return null;
  }
}

const box = new FakeEl('div');
const h = new FakeEl('div'); h._attrs.style = 'font-weight:800;'; h.textContent = '❌ もう一歩！';
const exp = new FakeEl('div'); exp.textContent = '受動態「be動詞＋過去分詞」。';
const more = new FakeEl('details'); more.className = 'p141-explain-more';
box.appendChild(h); box.appendChild(exp); box.appendChild(more);

const qBox = new FakeEl('div'); qBox.className = 'ek-q-box';
const guide = new FakeEl('div'); guide.className = 'p228-vocab-guide'; guide.textContent = '（　）に入る正しい語を1つ選ぼう：';
const qBody = new FakeEl('div'); qBody.textContent = 'Look at the picture (   ) by my little sister.';
qBox.appendChild(guide); qBox.appendChild(qBody);

const doc = {
  getElementById: (id) => (id === 'ekExplainBox' ? box : null),
  querySelector: (sel) => (sel.includes('ek-q-box') ? qBox : null),
  createElement: (t) => new FakeEl(t),
};

assert.equal(api.applyAnswerTranslation(doc), true, 'translation inserted despite .p228-vocab-guide');
assert.equal(api.applyAnswerReasoning(doc), true, 'reasoning inserted right after translation');
assert.equal(api.applyAnswerReasoning(doc), false, 'no duplicate reasoning on re-apply');
assert.ok(box.querySelector('.answer-translation-line').textContent.includes('妹によって描かれた絵を見てください。'));
assert.ok(box.querySelector('.answer-reasoning-line').textContent.includes('🧭 考え方の道筋：'));

console.log(`PASS phase-319-answer-reasoning-and-ja-issue400-401 (255/255 JA, ${reasoningHits} reasoning paths, v${swVer})`);

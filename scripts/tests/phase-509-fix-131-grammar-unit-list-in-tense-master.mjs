// Phase 509 (#131): Tense/Grammar Master view renders a collapsible 8-unit grammar list
// with completion status, "★ 次はこれ" indicator, and direct launch button for every unit (including can k5_5).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const coreBanksSrc = fs.readFileSync('js/data/core-banks.js', 'utf8');
const flSrc = fs.readFileSync('js/data/fluency-lessons.js', 'utf8');
const tmSrc = fs.readFileSync('js/vocab/app-tense-master.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const els = {};
function mkEl(tag, id = '', cls = '') {
  const n = {
    tagName: String(tag || 'div').toUpperCase(),
    id,
    className: cls,
    textContent: '',
    innerHTML: '',
    hidden: false,
    style: { cssText: '' },
    dataset: {},
    children: [],
    parentNode: null,
    onclick: null,
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    setAttribute() {}, replaceChildren(...cs) { this.children = cs.filter(Boolean); },
    addEventListener() {},
    appendChild(c) { if (c) { c.parentNode = this; this.children.push(c); if (c.id) els[c.id] = c; } return c; },
    insertBefore(c, ref) {
      if (!c) return c;
      c.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, c);
      else this.children.push(c);
      if (c.id) els[c.id] = c;
      return c;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (x) => {
        for (const c of (x.children || [])) {
          const match = (sel.startsWith('.') && String(c.className).split(/\s+/).includes(sel.slice(1))) ||
            (sel.startsWith('#') && c.id === sel.slice(1));
          if (match) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
  };
  if (id) els[id] = n;
  return n;
}

const view = mkEl('section', 'viewTenseMaster');
const shell = mkEl('div', '', 'tm-shell');
const tabs = mkEl('div', '', 'tm-tabs');
shell.appendChild(tabs);
view.appendChild(shell);
for (const id of ['tmProgBadge', 'tmTabTimeline', 'tmTabQuiz', 'tmTabPp', 'tmTimelineSvg', 'tmSceneBar', 'tmTensePills', 'tmSentenceEn', 'tmSentenceJa', 'tmSentenceTip', 'tmCoreTag']) mkEl('div', id);

let openedUnits = [];
const sandbox = {
  window: null,
  globalThis: null,
  document: {
    createElement: (t) => mkEl(t),
    getElementById: (id) => els[id] || null,
    querySelectorAll: () => []
  },
  openGrammarUnit: (id, stage) => { openedUnits.push({ id, stage }); return true; },
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(coreBanksSrc, sandbox);
vm.runInContext(flSrc, sandbox);
vm.runInContext(tmSrc, sandbox);

const tm = sandbox.EigoFlowTenseMaster.create({
  $: (id) => els[id] || mkEl('div', id),
  el: (tag, attrs, ...cs) => { const n = mkEl(tag, (attrs && attrs.id) || '', (attrs && attrs.class) || ''); cs.forEach(c => typeof c === 'string' ? (n.textContent += c) : n.appendChild(c)); return n; },
  svgEl: (t) => mkEl(t),
  sfx: { tap() {}, ok() {}, ng() {} },
  saveData() {},
  requestSpeak() {},
  stopSpeech() {},
  toast() {},
  showView() {},
  renderHome() {},
  kmState: () => ({ targetGrade: '5', passed: { k5_1_1: true, k5_1_2: true, k5_1_3: true, k5_1_4: true } }),
  TM_SCENES: { key: { pres: { raw: 'I lose keys.', en: 'I lose keys.', ja: '鍵をなくす。', tip: '習慣' } } },
  TM_QUIZ_BANK: [],
  TM_PP_LIST: []
});

tm.openTenseMaster('timeline');
const det = els['p131GrammarUnitList'];
assert.ok(det, '#p131GrammarUnitList must be rendered inside viewTenseMaster');
const rows = det.querySelectorAll('.p131-grammar-unit-row');
assert.equal(rows.length, 8, 'Grade 5 must list all 8 grammar units');
assert.ok(rows[0].children[0].textContent.includes('✅ 定着'), 'Unit 5-1 with 4/4 stages must show 定着');
assert.ok(rows[1].children[0].textContent.includes('★ 次はこれ'), 'First uncompleted unit (Unit 5-2) must show ★ 次はこれ');
const canRow = rows.find(r => r.children[0].textContent.includes('can'));
assert.ok(canRow, 'Unit 5-5 (can) must appear in the 8-unit list');
const canBtn = canRow.children[1];
assert.ok(canBtn && typeof canBtn.onclick === 'function', 'can unit row must have direct launch button');
canBtn.onclick();
assert.deepEqual(openedUnits, [{ id: 'k5_5', stage: 1 }], 'clicking can unit button must launch k5_5 stage 1');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 451 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-509-fix-131-grammar-unit-list-in-tense-master (v${swVer}, 8/8 G5 units + k5_5 verified)`);

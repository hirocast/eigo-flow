import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const runSrc = fs.readFileSync(path.join(repoRoot, 'js/step/app-step-run.js'), 'utf8');

// 1. HTML structure: top #kmNextMainBox, collapsed #kmOtherRoutesAccordion wrapping diag/scan/freeUnlock/history
assert.ok(indexHtml.includes('id="kmNextMainBox"'), 'index.html has #kmNextMainBox');
assert.ok(indexHtml.includes('<details class="p557-km-other-routes" id="kmOtherRoutesAccordion">'), 'index.html has collapsed #kmOtherRoutesAccordion');
const accStart = indexHtml.indexOf('id="kmOtherRoutesAccordion"');
const accEnd = indexHtml.indexOf('</details>', accStart);
const accHtml = indexHtml.slice(accStart, accEnd);
for (const innerId of ['btnOpenHistoryMap', 'kmFreeUnlock', 'btnKmDiagStart', 'kmScanBar', 'kmScanRecall']) {
  assert.ok(accHtml.includes(`id="${innerId}"`), `${innerId} is inside collapsed #kmOtherRoutesAccordion`);
}
assert.ok(
  indexHtml.indexOf('id="kmNextMainBox"') < indexHtml.indexOf('id="kmUnitList"') &&
  indexHtml.indexOf('id="kmUnitList"') < accStart,
  'ordering is kmNextMainBox -> kmUnitList -> kmOtherRoutesAccordion'
);

// 2. Runtime behavior in VM: single primary CTA at top, windowed units + collapsed remaining units
function makeNode(tag, attrs) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    attrs: Object.assign({}, attrs || {}),
    children: [],
    className: (attrs && attrs.class) || '',
    id: (attrs && attrs.id) || '',
    hidden: false,
    disabled: !!(attrs && attrs.disabled),
    get textContent() {
      return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    replaceChildren(...items) {
      this.children = [];
      for (const it of items.flat()) {
        if (it !== null && it !== undefined && it !== false) this.children.push(it);
      }
    },
    appendChild(it) {
      if (it !== null && it !== undefined && it !== false) this.children.push(it);
      return it;
    },
    findAll(pred) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (pred(n)) out.push(n);
        for (const c of n.children || []) walk(c);
      };
      walk(this);
      return out;
    }
  };
  return node;
}

const byId = {
  kmMapWrap: makeNode('DIV', { id: 'kmMapWrap' }),
  kmTestWrap: makeNode('DIV', { id: 'kmTestWrap' }),
  kmNextMainBox: makeNode('DIV', { id: 'kmNextMainBox' }),
  kmScanBtns: makeNode('DIV', { id: 'kmScanBtns' }),
  kmReadinessBox: makeNode('DIV', { id: 'kmReadinessBox' }),
  kmUnitList: makeNode('DIV', { id: 'kmUnitList' }),
  kmPromoCard: makeNode('DIV', { id: 'kmPromoCard' })
};
const el = (tag, attrs, ...children) => {
  const n = makeNode(tag, attrs);
  for (const c of children.flat()) {
    if (c !== null && c !== undefined && c !== false) n.appendChild(typeof c === 'object' ? c : String(c));
  }
  return n;
};
const sandbox = {
  window: null,
  document: { querySelectorAll: () => [], getElementById: (id) => byId[id] || null },
  localStorage: { getItem: () => null, setItem: () => {} },
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(runSrc, sandbox);

const units = [1, 2, 3, 4, 5].map((n) => ({
  id: `u5_${n}`,
  grade: '5',
  title: `Unit 5-${n}`,
  words: [[`w${n}`, 'cat', '猫']],
  idioms: [[`i${n}`, 'look at', '見る']],
  grammar: [[`g${n}`, 'I am a student.', '私は学生です。']]
}));

const ks = {
  targetGrade: '5',
  scanned: {},
  weak: {},
  gradePassed: {},
  shunkanMastered: {},
  patternMastered: {},
  freeSpeakDone: {},
  stagePassed: {}
};
const appObj = {
  $: (id) => byId[id] || null,
  el,
  KUMON_UNITS: units,
  KM_STAGE_ORDER: ['words', 'idioms', 'grammar', 'unit_test'],
  KM_STAGE_NAMES: { words: '単語', idioms: '熟語', grammar: '文法', unit_test: '単元テスト' },
  kmViewGrade: '5',
  kmFreeMode: false,
  kmState: () => ks,
  kmGradeRank: (g) => ({ '5': 1, '4': 2, '3': 3 }[g] || 1),
  kmAllItems: () => [],
  kmGoalProgress: () => ({ totalPct: 0 }),
  kmIsUnitUnlocked: (u) => u.id === 'u5_1',
  kmIsUnitMastered: () => false,
  kmIsStagePassed: () => false,
  kmIsStageUnlocked: (u, st) => u.id === 'u5_1' && st === 'words',
  kmIsStageProvisional: () => false,
  kmIsGradeUnitsAllMastered: () => false,
  sfx: { tap() {} },
  saveData: () => {},
  toast: () => {},
  createTypingController: () => ({})
};

const api = sandbox.EigoFlowKumonRun.create(appObj);
api.renderKumonMap();

const nextBtns = byId.kmNextMainBox.findAll((n) => n.tagName === 'BUTTON');
assert.equal(nextBtns.length, 1, '#kmNextMainBox has exactly 1 CTA button');
assert.ok(nextBtns[0].className.includes('primary'), '#btnKmNextMain is primary');
assert.ok(nextBtns[0].textContent.includes('▶ 次はこれ：Unit 5-1（単語）'), 'top CTA points to active next stage');
const nextBoxAllText = byId.kmNextMainBox.children.map((c) => String(c.textContent || '')).join('\n');
assert.ok(!/英検/.test(nextBoxAllText), '#kmNextMainBox must not contain trademark text');

const directUnitRows = byId.kmUnitList.children.filter((c) => String(c.className || '').includes('kumon-unit-row'));
assert.ok(directUnitRows.length <= 3, 'shows only active window (<=3 units) directly');
const allUnitsDetails = byId.kmUnitList.findAll((n) => n.id === 'kmAllUnitsAccordion')[0];
assert.ok(allUnitsDetails && allUnitsDetails.tagName === 'DETAILS', 'remaining units are collapsed in #kmAllUnitsAccordion');

const promoPrimary = byId.kmPromoCard.findAll((n) => n.tagName === 'BUTTON' && n.className.includes('primary'));
assert.equal(promoPrimary.length, 0, 'promo card button is demoted from primary');

console.log('PASS phase-557-fix-68-step-map-next-cta-collapse');

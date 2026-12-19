import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const stepRunSrc = fs.readFileSync(path.join(repoRoot, 'js/step/app-step-run.js'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 503, 'sw/app versions must match and be >= v503');

function makeNode(tag, attrs = {}, children = []) {
  const n = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: '',
    hidden: false,
    children: [],
    dataset: {},
    classList: { toggle() {} },
    replaceChildren(...items) {
      this.children = [];
      for (const it of items) {
        if (!it) continue;
        this.children.push(typeof it === 'string' ? { tagName: '#TEXT', textContent: it, children: [] } : it);
      }
    },
    appendChild(c) { if (c) this.children.push(c); return c; },
    allText() {
      return [this.textContent || '', ...this.children.map((c) => (c.allText ? c.allText() : (c.textContent || '')))].join(' ');
    }
  };
  for (const ch of children) {
    if (typeof ch === 'string') n.textContent += ch;
    else if (ch) n.children.push(ch);
  }
  return n;
}

function renderMode(mode) {
  const byId = {
    kmMapWrap: makeNode('DIV', { id: 'kmMapWrap' }),
    kmTestWrap: makeNode('DIV', { id: 'kmTestWrap' }),
    kmNextMainBox: makeNode('DIV', { id: 'kmNextMainBox' }),
    kmReadinessBox: makeNode('DIV', { id: 'kmReadinessBox' }),
    kmUnitList: makeNode('DIV', { id: 'kmUnitList' }),
    kmPromoCard: makeNode('DIV', { id: 'kmPromoCard' })
  };
  const sb = {
    document: { querySelectorAll: () => [], getElementById: (id) => byId[id] || null },
    localStorage: { getItem: () => null, setItem: () => {} },
    kmAllItems: () => [],
    console
  };
  sb.window = sb;
  vm.runInNewContext(stepRunSrc, sb);
  const promoPassed = mode === 'fallback' ? { '3': true } : {};
  const allMastered = mode !== 'unit';
  const api = sb.EigoFlowKumonRun.create({
    $: (id) => byId[id] || null,
    el: (tag, attrs, ...kids) => makeNode(tag, attrs || {}, kids),
    kmViewGrade: '3',
    KUMON_UNITS: [{ id: 'u3_1', grade: '3', title: 'Unit 3-1', words: [], idioms: [], grammar: [] }],
    KM_STAGES: ['words'],
    KM_STAGE_ORDER: ['words'],
    KM_STAGE_NAMES: { words: '単語' },
    kmAllItems: () => [],
    kmGradeRank: (g) => ({ '5': 1, '4': 2, '3': 3 }[String(g)] || 1),
    kmState: () => ({ targetGrade: '3', freeUnlock: false, passed: {}, promoPassed, gradePassed: mode === 'fallback' ? { '5': true, '4': true, '3': true } : { '5': true, '4': true }, eikenSolved: {}, eikenWeak: {} }),
    kmGradeProgress: () => ({ doneUnits: allMastered ? 1 : 0, totalUnits: 1, doneStages: allMastered ? 1 : 0, totalStages: 1, pct: allMastered ? 100 : 0 }),
    kmGoalProgress: () => ({ totalPct: allMastered ? 100 : 0 }),
    kmIsUnitUnlocked: () => true,
    kmIsUnitMastered: () => allMastered,
    kmIsStagePassed: () => allMastered,
    kmIsStageUnlocked: () => true,
    kmIsStageProvisional: () => false,
    kmIsGradeUnitsAllMastered: () => allMastered,
    sfx: { tap() {} },
    saveData: () => {},
    toast: () => {},
    createTypingController: () => ({})
  });
  api.renderKumonMap();
  return byId.kmNextMainBox.allText();
}

// 1. Active unit branch
const unitText = renderMode('unit');
assert.ok(unitText.includes('3級の現在地からそのまま進められます'), 'unit branch uses neutral grade wording');
assert.ok(!/英検/.test(unitText), 'unit branch must not contain trademark text');

// 2. Promo branch
const promoText = renderMode('promo');
assert.ok(promoText.includes('▶ 次はこれ：3級 進級模擬テスト'), 'promo branch uses neutral grade wording');
assert.ok(promoText.includes('3級の全単元クリア済み！'), 'promo sub uses neutral grade wording');
assert.ok(!/英検/.test(promoText), 'promo branch must not contain trademark text');

// 3. Fallback branch
const fallbackText = renderMode('fallback');
assert.ok(fallbackText.includes('▶ 次はこれ：3級 進級模擬テスト'), 'fallback branch uses neutral grade wording');
assert.ok(!/英検/.test(fallbackText), 'fallback branch must not contain trademark text');

console.log('PASS: phase-562-fix-150-step-map-no-trademark');

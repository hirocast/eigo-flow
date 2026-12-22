#!/usr/bin/env node
// Phase 625 regression test: Growth Hub 7-day bar chart explicit question units (問) & readonly notice
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const growthSrc = fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v561
const swM = swSrc.match(/CACHE_NAME\s*=\s*['"]eigo-flow-v(\d+)['"]/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 561, `sw/app must match and be >= v561 (got sw=${swM && swM[1]}, app=${appM && appM[1]})`);

// 2. Behavioral VM test: renderGrowthHubBase renders 問 unit on each bar + unit caption + readonly notice when readonly=1
function runGrowthChartCase(isReadonly) {
  const els = {};
  const mkEl = (tag, attrs, ...kids) => {
    attrs = attrs || {};
    const n = {
      tagName: String(tag || 'div').toUpperCase(),
      id: attrs.id || '',
      className: attrs.class || '',
      textContent: '',
      innerHTML: '',
      hidden: !!attrs.hidden,
      style: {},
      children: [],
      appendChild(c) { if (c && typeof c === 'object') this.children.push(c); else if (c != null) this.textContent += String(c); return c; },
      append(...xs) { xs.forEach(x => this.appendChild(x)); },
      replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.forEach(x => this.appendChild(x)); }
    };
    for (const k of kids.flat()) if (k != null) n.appendChild(k);
    if (n.id) els[n.id] = n;
    return n;
  };
  for (const id of ['p5StatGrid', 'p5ChartBox', 'p5CefrList', 'p5AdvDrillBox', 'p5CefrNowBadge', 'p8DiagWrap']) mkEl('div', { id });

  const ctx = {
    window: null,
    globalThis: null,
    EIGO_FLOW_READONLY: isReadonly,
    location: { search: isReadonly ? '?readonly=1' : '' },
    document: { getElementById: (id) => els[id] || null },
    localStorage: { getItem: () => null, setItem: () => {} },
    Date, Math, Set, Array, Object, String, Number, Boolean, RegExp
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(growthSrc, ctx, { filename: 'js/fluency/app-fluency-growth.js' });

  const app = {
    DATA: {
      settings: { targetGrade: '5' },
      history: [
        { date: '2026-12-19', ok: 400, ng: 30 },
        { date: '2026-12-22', ok: 10, ng: 0 }
      ]
    },
    EIKEN_EXAM_DATA: { '5': {}, '4': {}, '3': {} },
    KUMON_UNITS: [],
    $: (id) => els[id] || null,
    el: mkEl,
    getLocalDateStr: (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
    getTodayStr: () => '2026-12-22',
    sfx: { tap() {} },
    kmState: () => ({ fluencySolved: {}, mistakeLogs: [], tenseMastered: {}, dailyHistory: { '2026-12-19': 430, '2026-12-22': 10 } }),
    kmGoalProgress: () => ({ overallPct: 12, totalPct: 12 }),
    ekWeakMap: () => ({}),
    showView() {},
    wrapFn() {}
  };
  const mod = ctx.EigoFlowFluencyGrowth.create(app);
  mod.renderGrowthHubBase();
  return els.p5ChartBox.innerHTML;
}

const normalHtml = runGrowthChartCase(false);
assert.ok(normalHtml.includes('>単位：問</text>'), `SVG must display 単位：問 axis label (got: ${normalHtml.slice(0, 300)})`);
assert.ok(normalHtml.includes('>430</text>'), 'Bar value 430 must render in SVG');
assert.ok(normalHtml.includes('単位：1日に解いた問題数（問・全級合計）'), 'Chart must display explicit unit caption');
assert.ok(!normalHtml.includes('p625-chart-readonly-note'), 'Normal mode must not show readonly notice');

const roHtml = runGrowthChartCase(true);
assert.ok(roHtml.includes('p625-chart-readonly-note') && roHtml.includes('確認モード中'), 'Readonly mode must show readonly notice below 7-day chart');

console.log('phase-625-growth-chart-units-readonly: ALL PASS');

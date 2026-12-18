#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..', '..');

// --- #600: No duplicate answer-time line when p98SpeedMsg is present ---
{
  const src = fs.readFileSync(path.join(root, 'js/core/answer-feedback.js'), 'utf8');
  const makeNode = (text) => ({ textContent: text, hidden: false, dataset: {}, className: '' });
  const cases = [
    '⏱ 13秒・初見クリア！',
    '⏱ 14秒（目標10秒）',
    '⚡ 3秒・スラスラ正解！'
  ];
  for (const speedText of cases) {
    const badge = makeNode('🧠 忘却曲線で定着（即答マスター）: 次回 6日後 / 安定度 7日');
    const box = {
      hidden: false,
      children: [makeNode('⭕ 正解！'), makeNode(speedText), badge]
    };
    const play = { textContent: 'Q1: test' };
    const ctx = {
      window: {},
      document: {
        getElementById: (id) => (id === 'ekExplainBox' ? box : id === 'ekPlayBody' ? play : null),
        body: null,
        documentElement: null
      },
      setTimeout
    };
    ctx.window = ctx;
    vm.runInNewContext(src, ctx);
    const changed = ctx.EigoFlowAnswerFeedback.refineAnswerFeedback(Date.now() + 5000);
    assert.equal(changed, true, `#600 expected refineAnswerFeedback to process FSRS badge for "${speedText}"`);
    assert.equal(badge.hidden, true, `#600 duplicate badge must be hidden when "${speedText}" is present`);
    assert.equal(badge.textContent, '', `#600 duplicate badge text must be empty for "${speedText}"`);
  }
}

// --- #601: readonly mode removes contradictory auto-save copy & offsets sticky topbar ---
{
  const src = fs.readFileSync(path.join(root, 'js/core/debug-tools.js'), 'utf8');
  const styleProps = {};
  const bodyClasses = new Set();
  const docClasses = new Set();
  const appendedHead = [];
  const insertedBody = [];
  const saveStatusEl = {
    id: 'p166SaveStatusText',
    textContent: '💾 学習記録はこの端末に自動保存されます',
    children: []
  };
  const homeNoticeEl = {
    id: '',
    textContent: '💾 途中離脱：1問ごとに自動保存・いつでも「← ホーム」で戻れます',
    children: []
  };
  const homeEl = {
    id: 'viewHome',
    querySelectorAll: () => [saveStatusEl, homeNoticeEl]
  };
  const byId = {
    p166SaveStatusText: saveStatusEl,
    viewHome: homeEl
  };
  const makeEl = (tag) => {
    const node = {
      tagName: tag.toUpperCase(),
      id: '',
      textContent: '',
      style: { cssText: '' },
      children: [],
      appendChild(c) { this.children.push(c); if (c && c.id) byId[c.id] = c; return c; },
      getBoundingClientRect() { return { height: 34 }; }
    };
    return node;
  };
  const ctx = {
    window: {},
    URLSearchParams,
    location: { search: '?readonly=1', origin: 'https://hirocast.github.io', pathname: '/eigo-flow/' },
    document: {
      getElementById: (id) => byId[id] || null,
      createElement: makeEl,
      head: { appendChild: (n) => { appendedHead.push(n); if (n.id) byId[n.id] = n; } },
      body: {
        firstChild: null,
        classList: { add: (c) => bodyClasses.add(c) },
        insertBefore: (n) => { insertedBody.push(n); if (n.id) byId[n.id] = n; },
        appendChild: (n) => { insertedBody.push(n); if (n.id) byId[n.id] = n; }
      },
      documentElement: {
        classList: { add: (c) => docClasses.add(c) },
        style: { setProperty: (k, v) => { styleProps[k] = v; } }
      }
    },
    addEventListener: () => {},
    setTimeout
  };
  ctx.window = ctx;
  vm.runInNewContext(src, ctx);
  ctx.EigoFlowDebugTools.init({});
  assert.equal(ctx.__EIGO_FLOW_READONLY__, true, '#601 readonly flag must be set');
  assert.equal(bodyClasses.has('eigo-readonly-mode'), true, '#601 body class eigo-readonly-mode must be set');
  assert.equal(styleProps['--p478-readonly-bar-h'], '34px', '#601 banner height CSS var must be synced');
  const styleNode = appendedHead.find((n) => n.id === 'p478ReadonlyStyle');
  assert.ok(styleNode && styleNode.textContent.includes('.topbar') && styleNode.textContent.includes('--p478-readonly-bar-h'), '#601 sticky .topbar offset must be injected');
  assert.ok(!saveStatusEl.textContent.includes('自動保存されます'), '#601 auto-save copy must be replaced in readonly mode');
  assert.ok(!homeNoticeEl.textContent.includes('1問ごとに自動保存'), '#601 home auto-save notice must be replaced in readonly mode');
}

// --- #602: Spell dojo has single check button, disabled/hidden after solved, next CTA shown ---
{
  const src = fs.readFileSync(path.join(root, 'js/eiken/writing-spell-dojo.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/eiken/app-writing-accent.js'), 'utf8');
  assert.ok(!src.includes('p582-key-enter'), '#602 duplicate keyboard check button must be removed');
  assert.ok(src.includes('p602-spell-check-btn'), '#602 single spell check button must exist');
  assert.ok(src.includes('p602-spell-next-btn'), '#602 dedicated next-word button must exist');
  assert.ok(src.includes('btnAction.disabled = true;') && src.includes('btnAction.hidden = true;') && src.includes('btnNextWord.hidden = false;'), '#602 check button must be disabled/hidden and next button revealed when solved');
}

// --- #606: No be-less idiom phrase buttons in word episodes ---
{
  const g4 = fs.readFileSync(path.join(root, 'js/data/word-episodes-g4.js'), 'utf8');
  const g5a = fs.readFileSync(path.join(root, 'js/data/word-episodes-g5-a.js'), 'utf8');
  const g5b = fs.readFileSync(path.join(root, 'js/data/word-episodes-g5-b.js'), 'utf8');
  const g3b = fs.readFileSync(path.join(root, 'js/data/word-episodes-g3-b.js'), 'utf8');

  assert.ok(!g4.includes("'interested in music'") && g4.includes("'be interested in music'"), '#606 word-episodes-g4 must use be interested in music');
  assert.ok(!g5a.includes("'good at math'") && g5a.includes("'be good at math'"), '#606 word-episodes-g5-a must use be good at math');
  assert.ok(!g5b.includes("'good at math'") && g5b.includes("'be good at math'"), '#606 word-episodes-g5-b must use be good at math');
  assert.ok(!g5b.includes("'bad at math'") && g5b.includes("'be bad at math'"), '#606 word-episodes-g5-b must use be bad at math');
  assert.ok(!g3b.includes("'full of dust'") && g3b.includes("'be full of dust'"), '#606 word-episodes-g3-b must use be full of dust');
}

console.log('PASS: phase-374-fix-600-601-602-606');

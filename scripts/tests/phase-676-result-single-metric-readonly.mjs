import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const finishSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-finish.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version sync >= v607
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 607, `sw/app version must match >= 607 (got sw=${swM?.[1]}, app=${appM?.[1]})`);

// 2. Behavioral harness for finishEikenSession
function makeEl(tag, attrs = {}, ...kids) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    attrs: { ...attrs },
    style: {},
    hidden: !!attrs.hidden,
    children: [],
    parentNode: null,
    _text: '',
    classList: {
      _set: new Set(String(attrs.class || '').split(/\s+/).filter(Boolean)),
      toggle(c, f) { if (f === undefined ? !this._set.has(c) : !!f) this._set.add(c); else this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    get textContent() {
      return this._text + this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    set textContent(v) {
      this._text = String(v == null ? '' : v);
      this.children = [];
    },
    appendChild(c) {
      if (!c) return c;
      if (typeof c === 'string') { this._text += c; return c; }
      c.parentNode = this;
      this.children.push(c);
      return c;
    },
    prepend(c) {
      if (!c) return c;
      c.parentNode = this;
      this.children.unshift(c);
      return c;
    },
    replaceChildren(...arr) {
      this.children = [];
      this._text = '';
      arr.flat().forEach((c) => { if (c) this.appendChild(c); });
    },
    querySelector(sel) {
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const id = sel.startsWith('#') ? sel.slice(1) : null;
      for (const c of this.children) {
        if (typeof c !== 'object') continue;
        if (id && c.id === id) return c;
        if (cls && String(c.className || '').split(/\s+/).includes(cls)) return c;
        const found = c.querySelector ? c.querySelector(sel) : null;
        if (found) return found;
      }
      return null;
    }
  };
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

function runFinish({ ok, total, missed = [], kind = 'part', readonly = false, hasTopBanner = false }) {
  const els = {
    ekPlayCard: makeEl('div', { id: 'ekPlayCard' }),
    ekStageWrap: makeEl('div', { id: 'ekStageWrap' }),
    ekResultWrap: makeEl('div', { id: 'ekResultWrap', hidden: true }),
    ekResHero: makeEl('div', { id: 'ekResHero' }),
    ekResScore: makeEl('div', { id: 'ekResScore' }),
    ekResBadge: makeEl('div', { id: 'ekResBadge' }),
    ekResMsg: makeEl('p', { id: 'ekResMsg' }),
    ekResBreakdown: makeEl('div', { id: 'ekResBreakdown', hidden: true }),
    ekResActions: makeEl('div', { id: 'ekResActions' }),
    p478ReadonlyBanner: hasTopBanner ? makeEl('div', { id: 'p478ReadonlyBanner' }) : null
  };
  els.ekResHero.appendChild(els.ekResScore);
  els.ekResHero.appendChild(els.ekResBadge);
  els.ekResHero.appendChild(els.ekResMsg);

  const $ = (id) => {
    if (els[id]) return els[id];
    return els.ekResHero.querySelector('#' + id);
  };
  const app = {
    DATA: { settings: { sound: false, silentMode: true } },
    EK: {
      grade: '3',
      kind,
      partKey: 'vocab',
      title: 'おすすめ復習',
      queue: Array.from({ length: total }, (_, i) => ({ id: 'q' + i, _part: 'vocab' })),
      ok,
      missed,
      idkCount: 0,
      conqueredThisRun: 0,
      partStats: { vocab: { ok, tot: total } }
    }
  };
  const sb = {
    window: null,
    document: { getElementById: (id) => $(id) },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  sb.window = sb;
  sb.__EIGO_FLOW_READONLY__ = readonly;
  sb.window.__EIGO_FLOW_READONLY__ = readonly;
  vm.createContext(sb);
  vm.runInContext(finishSrc, sb);

  Object.assign(app, {
    $: (id) => $(id),
    el: makeEl,
    saveData: () => {},
    sfx: { ok: () => {}, fanfare: () => {}, nudge: () => {}, tap: () => {} },
    speakNow: () => {},
    getLocalDateStr: () => '2026-12-23',
    fmtSec: (s) => `${s}s`,
    showView: () => {},
    kmState: () => ({ audioModeSessions: [], eikenSolved: {}, eikenWeak: {}, readingReadAloudDone: {} }),
    ekPassedMap: () => ({}),
    kmGetCurrentGrade: () => '3',
    stopEikenTimer: () => {},
    p67LaunchConfetti: () => {},
    p67ComputeGrowthStats: () => ({ gradeStats: {} }),
    p116EvaluateKumonGrade: () => ({ badge: 'A評価', desc: 'よくできました', bg: '#fff', border: '#ccc', color: '#000' }),
    p116GetDailyPrintStats: () => ({ done: 0, target: 3 }),
    p116BuildPrintStackBar: () => makeEl('div'),
    p116RecordDailyPrintDone: () => {},
    k13RecordReadingAction: () => {},
    k13EvaluateReadingClear: () => ({ masterStamped: true, canClear: true }),
    k13BuildStepBadgeRow: () => makeEl('div'),
    p111OpenReadAndLookUpModal: () => {},
    openEikenStage: () => {},
    startEikenGlobalWeakDrill: () => {},
    startEikenPart: () => {},
    startEikenMock: () => {},
    startEikenWriting: () => {},
    startEikenInterview: () => {},
    p65SubmitMock: () => {},
    p65RenderMockReviewPanel: () => {},
    p65SyncReviewBar: () => {},
    loadEikenQuestion: () => {}
  });
  const api = sb.EigoFlowEikenFinish.create(app);
  api.finishEikenSessionBase();
  return els;
}

// Case A: Perfect 2/2 in readonly mode with top banner -> single score in hero, no duplicate 100点 in badge, visible readonly note near metric
{
  const els = runFinish({ ok: 2, total: 2, missed: [], readonly: true, hasTopBanner: true });
  assert.equal(els.ekResScore.textContent, '100点！', 'Primary score preserved as 100点！');
  assert.ok(!els.ekResBadge.textContent.includes('100点'), `Badge must not repeat 100点 (got: ${els.ekResBadge.textContent})`);
  assert.ok(!els.ekResBadge.textContent.includes('%'), `Badge must not repeat percentage (got: ${els.ekResBadge.textContent})`);
  const roNote = els.ekResHero.querySelector('#ekResRoNote');
  assert.ok(roNote && !roNote.hidden, 'Readonly non-save note must be visible inside #ekResHero even when top banner exists');
  assert.ok(roNote.textContent.includes('確認モード') && roNote.textContent.includes('加算されません'), `Readonly note must clarify non-increment: ${roNote.textContent}`);
}

// Case B: Non-perfect 4/5 (80%) in normal mode -> single count metric in hero, no % in badge, no repeated count in msg, no readonly note
{
  const els = runFinish({ ok: 4, total: 5, missed: [{ id: 'q4' }], readonly: false });
  assert.equal(els.ekResScore.textContent, '4 / 5 問正解');
  assert.ok(!els.ekResBadge.textContent.includes('%'), `Pass badge must not show duplicate % (got: ${els.ekResBadge.textContent})`);
  assert.ok(!els.ekResMsg.textContent.includes('4/5問正解'), `Pass msg must not repeat 4/5問正解 (got: ${els.ekResMsg.textContent})`);
  const roNote = els.ekResHero.querySelector('#ekResRoNote');
  assert.ok(!roNote || roNote.hidden, 'Normal mode must not show readonly non-save note');
}

console.log('phase-676-result-single-metric-readonly: PASS');

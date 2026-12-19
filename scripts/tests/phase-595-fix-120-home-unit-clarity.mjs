import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const numSrc = fs.readFileSync(path.join(repoRoot, 'js/home/numeric-display-unify.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');

// 1. Version parity >= v534 & size cap
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 534, 'sw/app version parity >= v534');
assert.ok(Buffer.byteLength(numSrc, 'utf8') < 81920, 'numeric-display-unify.js must stay < 80 KiB');

// 2. Behavioral VM test: clarifies basic goal vs exam-date reverse target & 1枚=1セット tooltip
function makeEl(id, text = '') {
  return {
    id,
    textContent: text,
    hidden: false,
    style: {},
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    querySelectorAll() { return []; },
    querySelector() { return null; }
  };
}

function runBar(done, goal, homeText) {
  const globalPosBar = makeEl('globalPosBar');
  const gposStage = makeEl('gposStage');
  const gposOverall = makeEl('gposOverall');
  const gposBarFill = makeEl('gposBarFill');
  const gposToday = makeEl('gposToday');
  const gposDays = makeEl('gposDays');
  const viewHome = makeEl('viewHome', homeText);
  const byId = { globalPosBar, gposStage, gposOverall, gposBarFill, gposToday, gposDays, viewHome };
  const doc = {
    getElementById: (id) => byId[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {}
  };
  const sb = {
    document: doc,
    window: null,
    Date,
    Math,
    Number,
    String,
    isFinite,
    console
  };
  sb.window = sb;
  vm.runInNewContext(numSrc, sb);
  sb.EigoFlowNumericDisplayUnify.updateGlobalPosBar(
    doc,
    () => ({ done, goal }),
    () => ({ overallPct: 12, daysLeft: 27 })
  );
  return gposToday;
}

// Case A: done < goal, exam target present (0/34 vs basic 5)
const elA = runBar(0, 5, '逆算：今日 0/34枚');
assert.equal(elA.textContent, '📚 今日 0/5枚（基本目標／逆算目安34枚）', 'must clarify both basic daily goal and exam-date target');
assert.ok(elA.getAttribute('title').includes('1枚＝1セット') && elA.getAttribute('title').includes('34枚'), 'tooltip must explain 1枚＝1セット and reverse target');

// Case B: done < goal, no exam target (preserves phase-438 exact format)
const elB = runBar(2, 5, '');
assert.equal(elB.textContent, '📚 今日 2/5枚', 'must keep concise format when exam target absent');
assert.ok(elB.getAttribute('title').includes('1枚＝1セット'), 'tooltip must still explain 1枚＝1セット');

// Case C: done >= goal, exam target > done (preserves phase-524 format)
const elC = runBar(6, 5, '逆算：今日 6/34枚');
assert.equal(elC.textContent, '📚 今日 6/34枚（基本目安クリア）', 'must keep 基本目安クリア format once basic goal met');

console.log('PASS: phase-595-fix-120-home-unit-clarity');

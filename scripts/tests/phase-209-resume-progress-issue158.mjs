import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const store = {};
const mockStorage = {
  getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};

const suiteSrc = read('js/fluency/study-suite-rlu-dictation.js') + '\n' + read('js/fluency/study-suite.js');
const sandbox = { window: {}, localStorage: mockStorage };
sandbox.global = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(suiteSrc, sandbox);
const api = sandbox.window.EigoFlowStudySuite || sandbox.EigoFlowStudySuite;

// 1. Mid-session save & same-day resume
const saved = api.saveReadLookUpResume({ title: '英検5級', total: 5, idx: 1, okCnt: 1, date: '2026-12-16' });
assert.equal(saved.idx, 1);
const resumed = api.getReadLookUpResume('2026-12-16');
assert.ok(resumed && resumed.idx === 1 && resumed.total === 5, 'must resume at 2/5 (idx=1) on same day');
assert.equal(api.getReadLookUpResume('2026-12-17'), null, 'must expire on next day');

// 2. Completing clears resume state
api.saveReadLookUpResume({ title: '英検5級', total: 5, idx: 5, okCnt: 5, date: '2026-12-16' });
assert.equal(api.getReadLookUpResume('2026-12-16'), null, 'completion must clear resume state');

// 3. UI & stat-sync hooks present
assert.ok(suiteSrc.includes('__eigoFlowRecordTodayQuestion'), 'study-suite.js must increment today question count');
assert.ok(suiteSrc.includes('__eigoFlowRefreshHome'), 'study-suite.js must refresh home on close');
assert.ok(suiteSrc.includes('から再開できるよう保存しました'), 'study-suite.js must show save reassurance toast on mid-session close');
assert.ok(suiteSrc.includes('p158ResumeNotice'), 'study-suite.js must render resume banner');

const homeSrc = read('js/home/app-focus-home.js');
assert.ok(homeSrc.includes('getReadLookUpResume'), 'app-focus-home.js must check getReadLookUpResume');
assert.ok(homeSrc.includes('リード＆ルックアップの続き（'), 'app-focus-home.js must show exact resume position in CTA');

const appSrc = read('js/app.js');
assert.ok(appSrc.includes('window.__eigoFlowRecordTodayQuestion'), 'app.js must expose __eigoFlowRecordTodayQuestion');
assert.ok(appSrc.includes('window.__eigoFlowRefreshHome'), 'app.js must expose __eigoFlowRefreshHome');

// 4. Version parity (>= v169) & module size guard
const swSrc = read('sw.js');
const swMatch = swSrc.match(/eigo-flow-v(\d+)/);
const appMatch = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swMatch && appMatch && swMatch[1] === appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 169, 'version must be >= v169');

const jsDir = path.join(root, 'js');
const jsFiles = (function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(jsDir);
for (const file of jsFiles) {
  const bytes = fs.statSync(path.join(jsDir, file)).size;
  assert.ok(bytes < 100 * 1024, 'js/' + file + ' exceeds 100 KiB');
}
assert.ok(fs.statSync(path.join(jsDir, 'kumon/kumon-promotion.js')).size <= 82 * 1024, 'kumon-promotion.js <= 82 KiB');
assert.ok(fs.existsSync(path.join(jsDir, 'vocab/study-order.js')), 'study-order.js must remain intact');

console.log('phase-209-resume-progress-issue158: PASS (v' + swMatch[1] + ', mid-session resume + home CTA + todayCount sync verified)');

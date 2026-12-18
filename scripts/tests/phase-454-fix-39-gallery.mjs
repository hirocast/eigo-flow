import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const unifySrc = fs.readFileSync(new URL('../../js/home/numeric-display-unify.js', import.meta.url), 'utf8');
const dialogsSrc = fs.readFileSync(new URL('../../js/home/app-dialogs.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 398, `version mismatch: sw=${swVer} app=${appVer}`);

// 1) Behavior test: numeric-display-unify.js home gallery button reads st.kfArts (6 items) and calls openHub('vocab', 'gallery')
const start = unifySrc.indexOf("if (body && !body.querySelector('.p439-open-gallery-btn') && doc.createElement)");
const end = unifySrc.indexOf("var vtPill = doc.getElementById", start);
assert.ok(start > 0 && end > start, 'must locate gallery button builder in numeric-display-unify.js');
const snippet = unifySrc.slice(start, end);

const opened = [];
const appended = [];
const sandbox = {
  body: {
    querySelector: () => null,
    appendChild: (node) => { appended.push(node); },
  },
  doc: {
    createElement: (tag) => ({ tag, type: '', className: '', style: { cssText: '' }, textContent: '', onclick: null }),
    getElementById: () => null,
  },
  global: {
    kmState: () => ({ kfArts: { a1: true, a2: true, a3: true, a4: true, a5: true, a6: true, a7: false } }),
    EigoFlowEntryHubs: { openHub: (h, m) => opened.push([h, m]) },
  },
  moved: 0,
};
vm.runInNewContext(snippet, sandbox);
assert.equal(appended.length, 1, 'gallery button must be created');
assert.equal(appended[0].textContent, '🎨 ごほうび図鑑を開く（6/144種）');
appended[0].onclick();
assert.equal(opened.length, 1);
assert.equal(opened[0][0], 'vocab');
assert.equal(opened[0][1], 'gallery');

// 2) Settings dialog reads p.kumon.kfArts, uses 種 unit (not 枚 / 144種), and routes to openHub('vocab', 'gallery')
assert.ok(dialogsSrc.includes('p.kumon && p.kumon.kfArts'), 'settings must read p.kumon.kfArts first');
assert.ok(dialogsSrc.includes("'ごほうび図鑑 ' + `${kfArtDone} / 144種`"), 'settings must use unified 種 unit');
assert.ok(!dialogsSrc.includes('`${kfArtDone}枚` + \' / 144種\''), 'settings must not mix 枚 and 種');
assert.ok(dialogsSrc.includes("window.EigoFlowEntryHubs.openHub('vocab', 'gallery')"), 'settings button must jump directly to gallery');

console.log('phase-454-fix-39-gallery PASS (home & settings gallery count=6/144種 + direct gallery open verified)');

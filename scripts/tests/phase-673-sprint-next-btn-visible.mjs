import assert from 'node:assert/strict';
import fs from 'node:fs';

const spSrc = fs.readFileSync('js/vocab/vocab-sprint.js', 'utf8');
const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 604, `version must be >= 604, got ${swVer}`);

// 1. Answered state switches choice grid to compact 2x2 and compacts word card padding to save ~150px vertically
assert.ok(spSrc.includes("p673-sprint-choices") && spSrc.includes("grid-template-columns:1fr 1fr;gap:6px;"), 'sprint choices must switch to compact 2x2 grid after answering');
assert.ok(spSrc.includes("p673-sprint-word-card") && spSrc.includes("10px 12px"), 'sprint word card must compact vertical padding after answering');

// 2. Next button is wrapped in sticky bottom container so it never clips off bottom of viewport
assert.ok(spSrc.includes("p673-sprint-next-wrap") && spSrc.includes("position:sticky;bottom:0;"), 'sprint Next button must sit inside sticky bottom container');
assert.match(uxCss, /\.p673-sprint-next-wrap\s*\{[^}]*position:\s*sticky;[^}]*bottom:\s*0;/s, 'ux-polish.css must enforce sticky bottom positioning for .p673-sprint-next-wrap');

console.log('PASS phase-673-sprint-next-btn-visible');

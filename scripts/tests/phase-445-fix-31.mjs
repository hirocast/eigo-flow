import assert from 'node:assert/strict';
import fs from 'node:fs';

const sw = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((app.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer === appVer && swVer >= 389, `version mismatch or too old: sw=${swVer} app=${appVer}`);

const numSrc = fs.readFileSync('js/home/numeric-display-unify.js', 'utf8');
assert.ok(numSrc.includes("viewKotobaFlow: '📚 単語トレーニング'"), 'viewKotobaFlow label should match heading');
assert.ok(numSrc.includes('今日の分クリア'), 'dedupe should handle 今日の分クリア');
assert.ok(numSrc.includes('今日の目安クリア'), 'dedupe should handle 今日の目安クリア');

const storySrc = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
assert.ok(storySrc.includes('p445BuildModalPosBar'), 'story modal should build 1-line position bar');
assert.ok(storySrc.includes('p445-modal-posbar'), 'story modal should attach .p445-modal-posbar');
assert.ok(storySrc.includes('閲覧モードのため記録されません'), 'readonly mode should replace save wording');
assert.ok(storySrc.includes("typeof document.getElementById === 'function'"), 'should guard document.getElementById');

const cssSrc = fs.readFileSync('css/styles.css', 'utf8');
assert.ok(cssSrc.includes('.p445-modal-posbar'), 'css should style .p445-modal-posbar');

console.log('phase-445-fix-31 PASS');

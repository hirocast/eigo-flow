import assert from 'node:assert/strict';
import fs from 'node:fs';

const swVer = Number((fs.readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((fs.readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.equal(swVer, appVer, 'sw/app version mismatch');
assert.ok(swVer >= 640, `expected >= v640, got v${swVer}`);

const css = fs.readFileSync('css/ux-polish.css', 'utf8');
const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');

assert.ok(runJs.includes("id: 'btnEkLisIdk'"), 'listening IDK button must keep #btnEkLisIdk ID');
assert.ok(css.includes('#ekStageWrap[data-part="listening"]:has(.p728-script-box:not([hidden])) .p728-script-box'), 'CSS must compact .p728-script-box when visible');
assert.ok(css.includes('#ekStageWrap[data-part="listening"]:has(.p728-script-box:not([hidden])) .ek-choice'), 'CSS must compact listening choices when script is open');
assert.ok(css.includes('#ekStageWrap[data-part="listening"]:has(.p728-script-box:not([hidden])) #btnEkLisIdk') && css.includes('position: sticky;') && css.includes('bottom: 0;'), 'CSS must keep #btnEkLisIdk sticky at bottom so it never clips');

console.log('PASS: phase-713-listening-script-idk-fit');

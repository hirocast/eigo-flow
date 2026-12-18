import assert from 'node:assert/strict';
import fs from 'node:fs';

const drillSrc = fs.readFileSync(new URL('../../js/kumon/kumon-drill-suite.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 413, `version mismatch: sw=${swVer} app=${appVer}`);
assert.ok(Buffer.byteLength(drillSrc, 'utf8') < 80 * 1024, `kumon-drill-suite.js must stay < 80KiB (${Buffer.byteLength(drillSrc, 'utf8')}B)`);

// #99: play correct sfx (ping-pong) before speaking English sentence in pattern drill
assert.ok(
  drillSrc.includes('sfx.ok()') && drillSrc.includes("setTimeout(() => { try { o.onAudio(step.en); } catch (_) {} }, 280);"),
  '#99 pattern drill must play sfx.ok() and delay sentence audio by 280ms'
);

// #100: close button discloses that closing resets in-progress set answers
assert.ok(
  drillSrc.includes('このセットの途中回答はリセットされます') && drillSrc.includes('k15-close-note'),
  '#100 close button must explain that closing resets in-progress answers'
);

console.log('PASS phase-469-fix-99-100-pattern-sfx-close (v' + swVer + ', ' + Buffer.byteLength(drillSrc, 'utf8') + 'B)');

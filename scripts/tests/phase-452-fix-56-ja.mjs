import assert from 'node:assert/strict';
import fs from 'node:fs';

const banks = fs.readFileSync(new URL('../../js/data/core-banks.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 396, `version mismatch: sw=${swVer} app=${appVer}`);

const m8 = banks.match(/id:\s*'el5_8'[^}]*scriptJa:\s*'([^']+)'/);
assert.ok(m8, 'el5_8 scriptJa must exist');
assert.ok(m8[1].includes('傘'), `el5_8 scriptJa must translate "take your umbrella": ${m8[1]}`);
assert.ok(m8[1].includes('だから'), `el5_8 scriptJa must translate "so": ${m8[1]}`);

// Ensure no other listening script with ", so <clause>" omits causal Japanese translation
const re = /id:\s*'(el[345]_\w+)'[^}]*script:\s*'([^']+)',\s*scriptJa:\s*'([^']+)'/g;
let m;
let checked = 0;
while ((m = re.exec(banks)) !== null) {
  checked++;
  if (/,\s*so\s+[a-z]/i.test(m[2])) {
    assert.match(m[3], /(だから|なので|それで|ので|から)/, `${m[1]} missing causal translation for ", so": ${m[3]}`);
  }
}
assert.ok(checked > 0, 'must inspect at least one listening item');
console.log(`phase-452-fix-56-ja PASS (el5_8 umbrella translation fixed, ${checked} items scanned)`);

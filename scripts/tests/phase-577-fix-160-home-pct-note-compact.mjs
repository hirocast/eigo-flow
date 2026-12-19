import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const swV = read('sw.js').match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appV = read('js/app.js').match(/window\.EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swV && appV && swV === appV && Number(swV) >= 518, `version mismatch or < 518: sw=${swV}, app=${appV}`);

const fh = read('js/home/app-focus-home.js');
assert.ok(fh.includes('p550-pct-diff-note'), 'p550-pct-diff-note class must remain');
assert.ok(fh.includes('※復習込みのため本番出題カバー率より低く表示されます。'), 'compact pct diff note missing');
assert.ok(!fh.includes('※上の「全体の進捗（復習の予測込み）」は単語・復習プリントも含むため'), 'old verbose note must be removed');

const pairBytes = fs.statSync(path.join(ROOT, 'js/home/app-focus-home.js')).size + fs.statSync(path.join(ROOT, 'js/home/focus-home-plan.js')).size;
assert.ok(pairBytes <= 81920, `home pair exceeded 80KiB: ${pairBytes}`);

console.log(`PASS: phase-577-fix-160-home-pct-note-compact (pair=${pairBytes}B)`);

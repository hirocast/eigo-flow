import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const swV = read('sw.js').match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appV = read('js/app.js').match(/window\.EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swV && appV && swV === appV && Number(swV) >= 517, `version mismatch or < 517: sw=${swV}, app=${appV}`);

const slash = read('js/vocab/reading-slash-flow.js');
assert.ok(slash.includes('チャンク訳を確認→「前から訳せた」で次へ。'));
assert.ok(slash.includes('p496-slash-purpose-note'));
assert.ok(slash.includes('💡 工程④→⑤：区切り読みで長文も速く読めます。'));
assert.ok(!slash.includes('返り読みせずスラスラ読めます'));

const run = read('js/eiken/app-eiken-run.js');
assert.ok(run.includes('p243-order-hint'));
assert.ok(run.includes('全チップ発音🔊対応'));
assert.ok(run.includes('1つずつ取り消せます'));
assert.ok(run.includes('p259-listening-intro'));
assert.ok(!run.includes('分からなければ下の「❓ 分からない」でOK'));

const core = read('js/eiken/app-eiken-core.js');
assert.ok(core.includes('本番4パート計24問。'));
assert.ok(core.includes('※ 戻るで途中保存・再開できます。'));
assert.ok(!core.includes('確認ダイアログが開き、途中保存・再開ができます'));

const out = read('js/eiken/app-eiken-output.js');
assert.ok(out.includes('💡 AI添削は「⚙️ 設定」でキー登録（精密添削は不要）。'));
assert.ok(!out.includes('登録不要の「🌐 オンライン精密文法・スペル添削」'));

console.log('PASS: phase-576-fix-160-exercise-text-compact');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

function loadInVm(relPath) {
  const src = fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
  const sb = { window: null, globalThis: null };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(src, sb);
  return { src, sb };
}

// 1. #408: All g54-foundation-pack listening items have array audio; all 21 Part 2 items have Question:
{
  const { sb } = loadInVm('js/data/g54-foundation-pack.js');
  const pack = sb.EIGO_FLOW_G54_FOUNDATION;
  const all = [...pack.g4Listening, ...pack.g5Listening];
  assert.ok(all.length === 30, `Expected 30 g54 listening items, got ${all.length}`);
  for (const it of all) {
    assert.ok(Array.isArray(it.audio) && it.audio.length >= 2, `${it.id} audio must be array of >=2 lines`);
    assert.ok(it.part && /第[123]部/.test(it.part), `${it.id} must have part label`);
    if (/第[23]部/.test(it.part)) {
      const last = it.audio[it.audio.length - 1];
      assert.ok(/^Question: /.test(last), `${it.id} last audio line must start with Question: (got ${last})`);
    }
  }
  const el5_75 = all.find((x) => x.id === 'el5_75');
  assert.deepEqual(Array.from(el5_75.opts), ['Their mother', 'Their classmate', 'Their English teacher', 'A doctor']);
}

// 2. #408 + #409: g3-master-pack part name unified & el3_81 fixed
{
  const { src, sb } = loadInVm('js/data/g3-master-pack.js');
  assert.ok(!src.includes('第3部：説明文'), 'g3-master-pack must use 第3部：パッセージ instead of 第3部：説明文');
  const el3_81 = sb.EIGO_FLOW_G3_MASTER.listening.find((x) => x.id === 'el3_81');
  assert.equal(el3_81.audio[3], 'Question: What will Ken do after school today?');
  assert.equal(el3_81.opts[el3_81.ans], 'Pick up a birthday cake');
}

// 3. #409: core-banks.js fixes
{
  const src = fs.readFileSync(path.join(repoRoot, 'js/data/core-banks.js'), 'utf8');
  assert.ok(src.includes('Really? You should visit him someday.'), 'el3_1 line 3 fixed');
  assert.ok(src.includes('Question: How long does it take to get to the museum by bus?'), 'el3_6 grammar fixed');
  assert.ok(!src.includes('teachers room'), 'el3_8 teachers\' room fixed');
  assert.ok(!src.includes('two o clock') && !src.includes('Two o clock'), 'el4_4 o\'clock fixed');
  assert.ok(!src.includes('teachers meeting'), 'el4_8 teachers\' meeting fixed');
  assert.ok(src.includes('Question: What will Ken do?'), 'el4_6 speaker disambiguated');
}

// 4. #409: eiken-extra.js fixes
{
  const src = fs.readFileSync(path.join(repoRoot, 'js/data/eiken-extra.js'), 'utf8');
  assert.ok(src.includes('Question: What will Lisa bring?'), 'el4_60 speaker disambiguated');
  assert.ok(src.includes('Would you mind 〜ing?（〜していただけませんか）'), 'el3_18 translation fixed');
  assert.ok(src.includes('Is this seat taken?（この席はふさがっていますか？）'), 'el3_45 translation fixed');
  assert.ok(src.includes('"It is a big station."'), 'el5_15 distractor fixed');
  assert.ok(!src.includes('On foot (Walks)'), 'el5_22 parenthetical removed from option');
  assert.ok(src.includes('Which is taller, Mount Fuji or Mount Kita?'), 'el4_46 audio uses Mount');
}

// 5. #409: grade-2p.js el2p_8 fix
{
  const src = fs.readFileSync(path.join(repoRoot, 'js/data/grade-2p.js'), 'utf8');
  assert.ok(src.includes('Question: What does Lisa say about her presentation?'), 'el2p_8 question fixed');
  assert.ok(src.includes("'She spoke a little too fast.'"), 'el2p_8 answer option fixed');
}

console.log('PASS phase-304-listening-data-fixes-issue408-409.mjs');

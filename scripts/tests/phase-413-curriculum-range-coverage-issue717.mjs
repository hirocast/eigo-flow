import assert from 'node:assert/strict';
import fs from 'node:fs';

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

// 1. Grade 5 reading/listening must not contain Grade 4 grammar (past tense / be going to / will / have to)
{
  const core = read('js/data/core-banks.js');
  const extra = read('js/data/eiken-extra.js');
  const bridge = read('js/data/reading-vocab-bridge.js');

  const er52Block = core.slice(core.indexOf("id: 'er5_2'"), core.indexOf("id: 'er5_3'"));
  assert.ok(!/\b(visited|drank|are going to|will buy)\b/i.test(er52Block), 'er5_2 must use Grade 5 grammar (no past/will/be going to)');
  assert.ok(er52Block.includes('【正解の理由】') && er52Block.includes('【バツの理由】'), 'er5_2 explanations follow 5-step structure');

  const el55Block = core.slice(core.indexOf("id: 'el5_5'"), core.indexOf("id: 'el5_6'"));
  assert.ok(!/\b(have to|will)\b/i.test(el55Block), 'el5_5 must use Grade 5 grammar (no have to / will)');
  assert.ok(el55Block.includes('1. 会話で') && el55Block.includes('5. 誤答：'), 'el5_5 explanation follows 5-step structure');

  const er510Block = extra.slice(extra.indexOf("id: 'er5_10'"), extra.indexOf("id: 'er4_9'"));
  assert.ok(!/\b(will be|is going to|will play)\b/i.test(er510Block), 'er5_10 must use Grade 5 grammar (no will / be going to)');
  assert.ok(er510Block.includes('【正解の理由】') && er510Block.includes('【バツの理由】'), 'er5_10 explanations follow 5-step structure');

  assert.ok(bridge.includes("example: 'We visit a big farm every morning'"), 'er5_2 grammar bridge example matches rewritten passage');
}

// 2. Grade 4 reading must not contain past perfect (had never seen / had ever eaten)
{
  const extra = read('js/data/eiken-extra.js');
  const g54 = read('js/data/g54-foundation-pack.js');
  const er410Block = extra.slice(extra.indexOf("id: 'er4_10'"), extra.indexOf("id: 'er4_11'"));
  const er415Block = g54.slice(g54.indexOf("id: 'er4_15'"), g54.indexOf("id: 'er4_16'"));
  assert.ok(!/\bhad never seen\b/i.test(er410Block), 'er4_10 must not use past perfect');
  assert.ok(!/\bhad ever eaten\b/i.test(er415Block), 'er4_15 must not use past perfect');
}

// 3. Reading vocabulary coverage (er3_7 honeybee/beehive/nectar/rooftop & er3_11 pronunciation/commute/melody/accurately)
//    and A-Z alphabet coverage + outlier removal in P46_G3_EXTRA & g4_verbs_adj2
{
  const vb = read('js/data/vocab-banks.js');
  for (const w of ['honeybee', 'beehive', 'nectar', 'rooftop', 'pronunciation', 'melody', 'commute', 'accurately']) {
    assert.ok(vb.includes(`"${w}"`), `vocab-banks.js must include reading word "${w}"`);
  }
  const mG3Soc = vb.match(/"cat":\s*"g3_society_env"[\s\S]*?"items":\s*(\[[\s\S]*?\])\s*\}/);
  const g3Soc = JSON.parse(mG3Soc[1]);
  assert.ok(g3Soc.some(([w]) => /^z/i.test(w)), 'g3_society_env covers through z (no premature cutoff at f)');

  const mG3Verb = vb.match(/"cat":\s*"g3_verbs_idioms2"[\s\S]*?"items":\s*(\[[\s\S]*?\])\s*\}/);
  const g3Verb = JSON.parse(mG3Verb[1]);
  assert.ok(g3Verb.some(([w]) => /^w/i.test(w)), 'g3_verbs_idioms2 covers through w (no premature cutoff at c)');
  assert.ok(!g3Verb.some(([w]) => /^(abandon|accelerate|accumulate|compile)$/i.test(w)), 'g3_verbs_idioms2 removes out-of-range advanced outliers');

  const mG4Verb = vb.match(/"cat":\s*"g4_verbs_adj2"[\s\S]*?"items":\s*(\[[\s\S]*?\])\s*\}/);
  const g4Verb = JSON.parse(mG4Verb[1]);
  assert.ok(g4Verb.some(([w]) => /^y/i.test(w)), 'g4_verbs_adj2 covers through y (no premature cutoff at s)');
}

// 4. Listening scripts in core-banks.js & g3-master-pack.js must not be shortened summaries (<85% of audio)
{
  for (const rel of ['js/data/core-banks.js', 'js/data/g3-master-pack.js']) {
    const s = read(rel);
    const re = /id:\s*['"](el\d+_[^'"]+)['"][\s\S]{0,600}?audio:\s*(\[[\s\S]*?\])\s*,\s*script:\s*(['"][\s\S]*?['"])\s*,/g;
    let m;
    while ((m = re.exec(s)) !== null) {
      const a = eval(m[2]).join(' ');
      const sc = eval(m[3]);
      assert.ok(sc.length >= a.length * 0.85, `${rel} ${m[1]} script must not be a shortened summary of audio`);
    }
  }
}

console.log('PASS phase-413-curriculum-range-coverage-issue717');

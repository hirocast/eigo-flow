import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const writingSrc = read('js/eiken/writing-spell-dojo.js') + '\n' + read('js/eiken/app-writing-accent.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// Size guard
const writingBytes = Buffer.byteLength(writingSrc, 'utf8');
assert.ok(writingBytes < 80 * 1024, `js/eiken/app-writing-accent.js must be < 80KiB, got ${writingBytes}`);

// 1. #582: Dedicated in-app QWERTY keyboard + iOS soft keyboard suppression + PC physical keyboard support
assert.match(writingSrc, /inputmode:\s*'none'/, '#582: spell input must set inputmode="none"');
assert.match(writingSrc, /readOnly:\s*true/, '#582: spell input must set readOnly=true to suppress iOS native keyboard');
assert.ok(writingSrc.includes("const kbdRows582 = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];"), '#582: in-app keyboard must include a-z QWERTY rows');
assert.ok(writingSrc.includes("'data-spell-key': 'backspace'") && writingSrc.includes("'⌫'"), '#582: in-app keyboard must include delete key');
assert.ok(writingSrc.includes('p602-spell-check-btn') && writingSrc.includes('スペル判定する'), '#582/#602: single check button must exist (duplicate keyboard check key removed in #602)');
assert.ok(writingSrc.includes("document.removeEventListener('keydown', onSpellDocKey);"), '#582: PC keyboard listener must be cleaned up on close');
assert.match(writingSrc, /\^\[a-zA-Z\]\$\/\.test\(e\.key\)/, '#582: PC physical keyboard a-z input must be supported');

// 2. #584: 10-word review list in Spell Dojo result unified with #546
assert.ok(
  writingSrc.includes("window.p546BuildVocabReviewList(spellReviewWords584, missedIds584"),
  '#584: Spell Dojo result must render unified 10-word review list via p546BuildVocabReviewList'
);
assert.ok(
  writingSrc.includes("className: 'p546-vocab-review-list p584-spell-review-list'"),
  '#584: Spell Dojo review list must include p584-spell-review-list class'
);

// 3. #585: Primary result CTA directly launches next recommended sheet via p116RunNextPrint + secondary Home button
const nextCalls = (writingSrc.match(/window\.p116RunNextPrint\(\)/g) || []).length;
assert.ok(nextCalls >= 2, `#585: Both Spell Dojo and Flash Time Attack results must invoke p116RunNextPrint(), got ${nextCalls}`);
assert.ok(writingSrc.includes('▶ 次のおすすめへ進む'), '#585: Primary button must launch next recommended sheet');
assert.ok(writingSrc.includes('🏠 ホームへ戻る'), '#585: Secondary button to return to Home must be provided');

// 4. Version parity >= v317
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 317, `sw.js version should be >= 317, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) versions must match`);

console.log(`PASS phase-370-spell-kbd-review-next-issue582-584-585 (v${swVer}, writing=${writingBytes}B)`);

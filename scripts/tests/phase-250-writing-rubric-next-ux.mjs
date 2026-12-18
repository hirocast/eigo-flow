import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const audioJs = fs.readFileSync('js/core/app-audio-speech.js', 'utf8');
const writingAccentJs = fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');
const eikenOutputJs = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
const autoNavJs = fs.readFileSync('js/home/auto-nav-plugins.js', 'utf8');

// 1. Dynamic version parity (>= v200)
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch, 'Version markers must exist');
assert.equal(swMatch[1], appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 200, 'Version must be >= v200');

// 2. #294: Consonant+y pluralization typo detection (e.g. countrys)
assert.ok(audioJs.includes('(country|city|family|hobby|party|story|study|baby|library|activity|diary|factory)s'), '#294: consonant+y plural typo rule must exist');

// 3. #294: E-mail reverse-question (?) scoring cap & advice in p41ScoreOfficial16
assert.ok(writingAccentJs.includes('const emailQMarks = isEmail ?'), '#294: p41ScoreOfficial16 must count email reverse questions');
assert.ok(writingAccentJs.includes('content = Math.min(content, emailQMarks === 0 ? 2 : 3);'), '#294: missing reverse questions must cap content score');
assert.ok(writingAccentJs.includes('相手への逆質問（?）が0個です'), '#294: explicit advice for 0 reverse questions');

// 4. #294: Pre-writing reverse-question guide & Basic Check deduction in app-eiken-output.js
assert.ok(eikenOutputJs.includes('p250-reverse-q-guide') && eikenOutputJs.includes('逆質問とは：'), '#294: pre-writing reverse-question explanation must be shown for email prompts');
assert.ok(eikenOutputJs.includes('const mailQMarks = isMail ?'), '#294: Basic Check must deduct for missing reverse questions');

// 5. #295: Bottom primary "次の問題へ ▶" CTA (>=48px) in feedback footer & optional rewrite button wording
assert.ok(eikenOutputJs.includes('p250-writing-next-btn') && eikenOutputJs.includes("'次の問題へ ▶'"), '#295: bottom primary Next Question button must exist in writing feedback');
assert.ok(autoNavJs.includes("'✏️ 任意：さらに磨いて再提出する'"), '#295: rewrite button must clearly state optionality');

console.log('PASS: phase-250-writing-rubric-next-ux (#294, #295, v200+)');

// Phase 252 (#252, #253): Grade 3 Interview start screen + model-answer toggle + rehearsal step gates (v201+)
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 201, `Version parity >= v201 failed: sw=${swVer} app=${appVer}`);

const outJs = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
const rehJs = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');

// #253: Interview start screen with time, mic/silent guidance, mode distinction, primary/secondary CTAs
assert.ok(outJs.includes("let ivMode = 'start';"), '#253: ivMode default start missing');
assert.ok(outJs.includes('p252IvStartCard'), '#253: start card element missing');
assert.ok(outJs.includes('約3〜5分'), '#253: estimated duration missing');
assert.ok(outJs.includes('マイク推奨・声なし（文字入力／自己チェック）でも最後までOK'), '#253: mic/silent alternative guidance missing');
assert.ok(outJs.includes('本番フル通し開始 ▶') && outJs.includes('カードを選んで個別練習'), '#253: primary/secondary CTA missing');
assert.ok(outJs.includes('← 面接スタート画面へ'), '#253: back to start screen button missing');

// #252: Card screen model answer toggle button wording & aria-expanded
assert.ok(outJs.includes('👀 模範解答を見る（声に出してから）'), '#252: card model answer initial label missing');
assert.ok(outJs.includes('🙈 模範解答を閉じる'), '#252: card model answer close label missing');
assert.ok(outJs.includes("'aria-expanded'"), '#252: aria-expanded toggle missing');

// #252: Rehearsal Step ①/⑤ hidden model example + self-check gate
assert.ok(rehJs.includes("const modelBox = el('div', { class: 'sub', hidden: true"), '#252: enter/exit modelBox must be hidden initially');
assert.ok(rehJs.includes('👀 返答例を見る') && rehJs.includes('🙈 返答例を閉じる'), '#252: enter/exit model toggle missing');
assert.ok(rehJs.includes('✅ 声に出して返答した') && rehJs.includes('🤫 声なしで確認した'), '#252: enter/exit self-check buttons missing');

// #252: Rehearsal Step ② 20s silent reading timer gate
assert.ok(rehJs.includes('20秒黙読が終わると進めます'), '#252: silent reading timer gate label missing');
assert.ok(rehJs.includes('nextBtn.disabled = false;') && rehJs.includes('nextBtn.disabled = true;'), '#252: nextBtn gating missing');

// #252: Rehearsal Step ③ read self-check/mic gate
assert.ok(rehJs.includes('nextBtn.disabled = !(micReadPts > 0 || cCnt > 0);'), '#252: read step gate missing');

// #252: Rehearsal Step ④ Q1-Q5 non-empty/silent-review gate
assert.ok(rehJs.includes('nextBtn.disabled = !(qScored || silentReviewed || inp.value.trim().length > 0);'), '#252: Q step gate missing');
assert.ok(rehJs.includes('🤫 声なしで模範解答を確認'), '#252: Q step silent review button missing');

console.log(`PASS: phase-252-interview-start-gates-ux (#252, #253, v${swVer})`);

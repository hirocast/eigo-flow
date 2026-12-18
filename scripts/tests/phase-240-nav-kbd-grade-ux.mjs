import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(p, 'utf8');

// 1. Version parity (>= v191)
const swM = read('sw.js').match(/eigo-flow-v(\d+)/);
const appM = read('js/app.js').match(/['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 191, 'version must match and be >= 191');

// 2. #173 学習中ブラウザ戻る確認モーダル（confirm/alert禁止）
const typingUi = read('js/core/app-typing-ui.js');
assert.ok(typingUi.includes('dlgConfirmLeaveStudy'), 'popstate must open #dlgConfirmLeaveStudy modal');
assert.ok(typingUi.includes('ホームに戻る？'), 'leave-study modal must ask ホームに戻る？');
assert.ok(typingUi.includes('ホームへ戻る') && typingUi.includes('つづける'), 'leave-study modal must provide both buttons');
assert.ok(!/\b(confirm|alert)\s*\(/.test(typingUi), 'confirm/alert must never be used');

// 3. #176 4択キーボード（1-4/矢印/Enter）・判定後フォーカス・主CTAフォーカス・スペル道場Esc/フォーカストラップ
const eikenRun = read('js/eiken/app-eiken-run.js') + '\n' + read('js/eiken/app-eiken-finish.js');
assert.ok(eikenRun.includes('_p240EikenKbdBound'), 'Eiken keyboard handler must be bound');
assert.ok(eikenRun.includes('/^[1-4]$/'), '1-4 numeric key selection must exist');
assert.ok(eikenRun.includes('ArrowDown') && eikenRun.includes('ArrowUp'), 'Arrow key choice navigation must exist');
assert.ok(eikenRun.includes('ek-kbd-hint'), 'Keyboard hint line must be rendered');

const eikenStudy = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
assert.ok(eikenStudy.includes("nb.focus({ preventScroll: true })"), 'btnEkNext must receive focus after grading');

const accent = read('js/eiken/writing-spell-dojo.js') + '\n' + read('js/eiken/app-writing-accent.js');
assert.ok(accent.includes('onSpellModalKey'), 'Spell dojo modal must bind Escape & Tab focus trap');
assert.ok(accent.includes("aria-modal': 'true'"), 'Spell dojo modal must set aria-modal=true');

const css = read('css/styles.css');
assert.ok(css.includes('.p85-main-cta:focus-visible'), 'Main CTA must have distinct :focus-visible outline');

// 4. #177 級切替ラベル・切替案内・目標級整合・試験日リンク分離
const home = read('js/home/app-focus-home.js') + '\n' + read('js/home/app-focus-home-cards.js');
assert.ok(home.includes('p85-grade-lbl') && home.includes('今やる級'), 'Grade selector must display 今やる級 label');
assert.ok(home.includes('級に切り替えました（おすすめ・進捗%も'), 'Grade switch must show brief toast notice');
assert.ok(home.includes('p50-days-link'), 'Exam date badge must use non-pill link styling');
assert.ok(home.includes('今やる級：英検'), 'Selected grade vs goal grade mismatch must be clarified');

console.log('PASS: phase-240-nav-kbd-grade-ux.mjs');

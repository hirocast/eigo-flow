import assert from 'node:assert/strict';
import fs from 'node:fs';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const focusHomeJs = fs.readFileSync('js/home/app-focus-home.js', 'utf8');

// 1. Dynamic version parity (>= v219)
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch, 'Version markers must exist');
assert.equal(swMatch[1], appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 219, 'Version must be >= v219');

// 2. Issue #335: Goal-met main CTA launches plan.run() directly instead of toast-only dead end
assert.ok(
  focusHomeJs.includes("class: 'p85-main-cta'") && focusHomeJs.includes("onclick: () => plan.run()"),
  '#335: .p85-main-cta must invoke plan.run() directly even when todayGoalMet is true'
);
assert.ok(
  focusHomeJs.includes("todayGoalMet ? p196FormatCtaLabel('▶ 追加でもう1枚（任意）：', plan.cta)"),
  '#335/#404/#439: goal-met primary CTA label must clearly indicate optional extra sheet'
);
assert.ok(
  !focusHomeJs.includes('✅ 今日は終了（おつかれさま）'),
  '#335: clickable purple button must not say 今日は終了 without starting study'
);
assert.ok(
  focusHomeJs.includes('今日は終了してOK！おつかれさま。'),
  '#335: goal-met description must still clearly reassure user they may rest today'
);

// 3. No duplicate plan.run() button inside the optional accordion
assert.ok(
  !focusHomeJs.includes('▶ 任意で${todayActualDone + 1}枚目：'),
  '#335: avoid duplicate next-sheet button inside details now that main CTA starts it directly'
);

console.log('PASS: phase-273-goal-met-cta-issue335 (#335, v219+)');

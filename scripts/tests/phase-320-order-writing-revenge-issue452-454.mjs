import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const gradingSrc = fs.readFileSync('js/core/grading.js', 'utf8');
const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const outSrc = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
const anpSrc = fs.readFileSync('js/home/auto-nav-plugins.js', 'utf8');
const fhSrc = fs.readFileSync('js/home/focus-home-plan.js', 'utf8') + '\n' + fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 0. Version parity >= v266
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
assert.ok(swVer >= 266, `sw.js version ${swVer} >= 266`);
assert.ok(appSrc.includes(`v${swVer}`), `js/app.js synced to v${swVer}`);

// 1. #452: Load grading.js + all order banks and verify 0 trailing punctuation on chips & proper slot capitalization/punctuation
const sb = { console };
sb.window = sb;
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(gradingSrc, sb);
const G = sb.EigoFlowGrading;
assert.equal(typeof G.formatOrderChipText, 'function', '#452 formatOrderChipText exported');
assert.equal(typeof G.formatOrderSlotText, 'function', '#452 formatOrderSlotText exported');

for (const f of [
  'js/data/core-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g3-ultimate-pack.js',
  'js/data/g54-foundation-pack.js',
]) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), sb);
}
const orders = [
  ...Object.values(sb.EIGO_FLOW_EIKEN_DATA || {}).flatMap((x) => x.order || []),
  ...Object.values(sb.EIGO_FLOW_EIKEN_EXTRA?.p12Order || {}).flat(),
  ...Object.values(sb.EIGO_FLOW_EIKEN_EXTRA?.P33_EXTRA_ORDER || {}).flat(),
  ...(sb.EIGO_FLOW_G3_ULTIMATE?.g3Order || []),
  ...(sb.EIGO_FLOW_G3_ULTIMATE?.g4Order || []),
  ...(sb.EIGO_FLOW_G54_FOUNDATION?.g5Order || []),
];
assert.ok(orders.length >= 100, `orders=${orders.length} >= 100`);

for (const it of orders) {
  for (const ch of it.chunks || []) {
    const formatted = G.formatOrderChipText(ch);
    assert.ok(!/[.?!]$/.test(formatted), `#452 chip must not end with punctuation: "${ch}" -> "${formatted}"`);
  }
}
// Specific #452 example: "soccer." -> chip "soccer", first slot "Soccer", last slot "soccer."
assert.equal(G.formatOrderChipText('soccer.'), 'soccer');
assert.equal(G.formatOrderChipText('Do'), 'do');
assert.equal(G.formatOrderChipText('I'), 'I');
assert.equal(G.formatOrderChipText('English.'), 'English');
assert.equal(G.formatOrderSlotText('soccer.', 0, 1, 5, 'I used to come here to play soccer.'), 'Soccer');
assert.equal(G.formatOrderSlotText('soccer.', 4, 5, 5, 'I used to come here to play soccer.'), 'soccer.');
assert.equal(G.formatOrderSlotText('you?', 3, 4, 4, 'How old are you?'), 'you?');
assert.ok(runSrc.includes('formatOrderChipText') && runSrc.includes('formatOrderSlotText'), '#452 wired in app-eiken-run.js');

// 2. #453: Writing off-topic praise suppressed + single word count display
assert.ok(outSrc.includes('p320-wc-hidden') && outSrc.includes('hidden: true'), '#453 duplicate wcEl hidden');
assert.ok(
  outSrc.includes("tips.unshift('📋 提出前チェック: 形はそろっていますが、お題に沿っていないため未完成です')"),
  '#453 off-topic must not emit 提出前チェックOK'
);
assert.ok(
  anpSrc.includes('const currOffTopic = currChecks.some') && anpSrc.includes('リライト比較（点数アップ）は参考対象外です'),
  '#453 off-topic suppresses Z-kai rewrite score praise'
);

// 3. #454: Weak total denominator unified & duplicate todayGoalMet count removed
assert.ok(fhSrc.includes('苦手の残り全体'), '#454 home displays full weak denominator 苦手の残り全体');
assert.ok(!fhSrc.includes("`🎉 今日の目安クリア！（今日 ${todayActualDone}枚完了）`"), '#454 duplicate 今日 X枚完了 removed from todayPillTxt');
assert.ok(fhSrc.includes("? '✅ 今日の目安クリア済み'"), '#454 concise todayPillTxt when goal met');

console.log(`PASS phase-320-order-writing-revenge-issue452-454 (${orders.length} order items verified, #452/#453/#454, v${swVer})`);

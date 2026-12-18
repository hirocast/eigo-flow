import assert from 'node:assert/strict';
import fs from 'node:fs';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const homeJs = fs.readFileSync('js/home/focus-home-plan.js', 'utf8') + '\n' + fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const cloudJs = fs.readFileSync('js/core/cloud-sync.js', 'utf8');
const indexHtml = fs.readFileSync('index.html', 'utf8');

// 1. Version parity >= v216
const swVer = swJs.match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appVer = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.equal(swVer, appVer, `Version mismatch: sw=v${swVer} vs app=v${appVer}`);
assert.ok(Number(swVer) >= 216, `Expected version >= v216, got v${swVer}`);

// 2. #249/#251 P1: Single ★ おすすめ本線 primary badge & concise CTA without redundant count/mode suffixes
assert.ok(homeJs.includes('★ おすすめ本線｜'), 'Primary auto-nav badge must highlight ★ おすすめ本線');
assert.ok(homeJs.includes("cleanCta.replace(/（(?:次の)?(?:10問|10語|12問|2題|落下4択)）/g, '')"), 'Hero CTA must strip redundant count/mode repetitions');

// 3. #249/#251 P3: Remove redundant "べつの練習をえらぶ（必要なときだけ）" from hero card on initial view
assert.ok(!homeJs.includes('▸ べつの練習をえらぶ（必要なときだけ）'), 'Duplicate other-practice summary must be removed from hero card');
assert.ok(homeJs.includes('▸ 追加で練習する（任意・${todayActualDone + 1}枚目）'), 'Goal-met optional extra practice summary must remain');

// 4. #249/#251 P3: Front-face growth pills keep only today + overall %; 苦手克服/100点満点/模試 + ledger moved to p270-fold-bundle
assert.ok(homeJs.includes("class: 'p270-fold-bundle'"), 'Secondary pills, ledger details, and sub-links must be grouped in p270-fold-bundle for single collapsible folding');
assert.ok(homeJs.includes("class: 'p270-detail-pills'"), '苦手克服/100点満点 pills must be placed in p270-detail-pills inside folded bundle');
const pillsIdx = homeJs.indexOf("class: 'p67-growth-pills'");
const foldIdx = homeJs.indexOf("class: 'p270-fold-bundle'");
const conqueredIdx = homeJs.indexOf('✨ 苦手克服');
const perfectIdx = homeJs.indexOf('👑 100点満点');
assert.ok(pillsIdx > 0 && foldIdx > pillsIdx, 'p270-fold-bundle must appear after p67-growth-pills');
assert.ok(conqueredIdx > foldIdx && perfectIdx > foldIdx, '苦手克服 and 100点満点 must be inside folded bundle, not front-face p67-growth-pills');

// 5. #249/#251 P3: Suppress secondary duplicate status rows inside k19BadgeNode
assert.ok(homeJs.includes('/次の進級テスト|合格ロード|開始〜準備OK|学年設定/.test(txt)'), 'Duplicate status rows on k19BadgeNode must be suppressed');

// 6. #249/#251 P3: Shorten #p9WelcomeBar copy and remove always-visible boilerplate
assert.ok(!indexHtml.includes('塾も参考書もいらない'), 'Verbose welcome tagline must be removed from #p9WelcomeBar');
assert.ok(!cloudJs.includes('登録不要・開くだけで自分のペースで学習スタート'), 'Always-visible welcome boilerplate injection must be removed from js/core/cloud-sync.js');
assert.ok(indexHtml.includes('迷ったら12問のレベル診断で今の級を自動セットできます'), 'Concise 1-line placement diag prompt must exist in #p9WelcomeBar');

// 7. Module size cap guard (< 81,920 B for js/home/app-focus-home.js)
const homeBytes = fs.statSync('js/home/app-focus-home.js').size;
assert.ok(homeBytes < 81920, `js/home/app-focus-home.js exceeds 80 KiB cap (${homeBytes} B)`);

console.log(`PASS: phase-270-home-priority-declutter (v${swVer}, app-focus-home.js=${homeBytes} B, #249/#251 OK)`);

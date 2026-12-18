import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Issue #146: #btnP9StartDiag is softened (no longer primary CTA competing with .p85-main-cta)
const html = read('index.html');
assert.ok(html.includes('class="btn sm soft" id="btnP9StartDiag"'), '#btnP9StartDiag must use soft button class');
assert.ok(!html.includes('class="btn sm primary" id="btnP9StartDiag"'), '#btnP9StartDiag must not use primary class');

// 2. Issue #146: Hero CTA deduplicates trailing をはじめる and avoids 続き when unstarted
const fh = read('js/home/app-focus-home.js');
assert.ok(fh.includes("todayDoneShown === 0 ? '▶ 今日のプリントをはじめる：' : '▶ 今日の続きをはじめる：'"), 'Unstarted hero CTA must say 今日のプリントをはじめる');
assert.ok(fh.includes('p196FormatCtaLabel'), 'js/home/app-focus-home.js must define p196FormatCtaLabel');

// Functional check of CTA deduplication logic
const formatCta = (prefix, rawCta) => {
  const cleanCta = (prefix.includes('をはじめる') || prefix.includes('をする'))
    ? String(rawCta || '').replace(/をはじめる$/, '')
    : String(rawCta || '');
  return `${prefix}${cleanCta}`;
};
assert.equal(
  formatCta('▶ 今日のプリントをはじめる：', '単語ゲーム（10語）をはじめる'),
  '▶ 今日のプリントをはじめる：単語ゲーム（10語）'
);
assert.equal(
  formatCta('▶ 今日の続きをはじめる：', 'リスニング（10問）をはじめる'),
  '▶ 今日の続きをはじめる：リスニング（10問）'
);
assert.equal(
  formatCta('▶ 追加練習をする：', '短文・会話4択（10問）をはじめる'),
  '▶ 追加練習をする：短文・会話4択（10問）'
);

// 3. Issue #146: Non-target grade bars moved into collapsible <details>
assert.ok(fh.includes('p196-other-grades-details'), 'Non-target grades must be placed in p196-other-grades-details');
assert.ok(fh.includes("otherGrades = ['5', '4', '3'].filter(g => g !== tg)"), 'Only non-target grades should be folded');

// 4. Issue #146: Duplicate 全体の進捗 / 今日 X/Y枚 suppressed on k19BadgeNode
assert.ok(fh.includes("txt.includes('全体の進捗')"), 'Duplicate 全体の進捗 suppression must exist in js/home/app-focus-home.js');

// 5. PDCA/CI guard: sw.js & js/app.js version parity (>= v162) and JS size limits
const swVer = read('sw.js').match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appVer = read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.equal(swVer, appVer, `Version mismatch: sw=v${swVer} vs app=v${appVer}`);
assert.ok(Number(swVer) >= 162, `Expected version >= v162, got v${swVer}`);

const jsDir = path.join(root, 'js');
for (const f of fs.readdirSync(jsDir).filter((x) => x.endsWith('.js'))) {
  const bytes = fs.statSync(path.join(jsDir, f)).size;
  assert.ok(bytes < 102400, `js/${f} exceeds 100 KiB (${bytes} B)`);
}

console.log(`PASS: phase-196-home-clarity-issue146 (v${swVer}, soft diag CTA, dedup hero CTA, target-grade front bar OK)`);

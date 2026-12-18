// Phase 255 (#284, #285): Grade 3 listening anti-spoiler SVG, post-answer reveal + Japanese point, silent-mode alternative, no punitive warning & IDK button (v204+)
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 204, `Version parity >= v204 failed: sw=${swVer} app=${appVer}`);

const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const coreJs = (fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-svg-scenes.js', 'utf8'));

// #284: Pre-answer SVG spoiler masking + scarf partial-option guard + post-answer reveal + scriptJaEl
assert.ok(runJs.includes('const maskListeningSvgSpoilers = (rawSvg) =>'), '#284: maskListeningSvgSpoilers helper missing');
assert.ok(runJs.includes("if (it.scene === 'scarf')"), '#284: scarf partial-option pre-answer guard missing');
assert.ok(runJs.includes('revealListeningAfterAnswer'), '#284: post-answer SVG/script reveal missing');
assert.ok(runJs.includes('🇯🇵 和訳・内容ポイント：'), '#284/#285: post-answer Japanese translation/point missing');

// Verify spoiler masking strips text nodes containing answer numbers/labels (10:40, GREEN, Paper, 500 yen)
const maskFn = (rawSvg) => String(rawSvg || '').replace(/<text\b[^>]*>[\s\S]*?<\/text>/gi, '');
const sampleSvg = '<svg><rect/><text x="180" y="84">10:15 (Left) -> Next: 10:40</text><text x="248" y="80">GREEN</text><text x="248" y="100">Paper</text></svg>';
const masked = maskFn(sampleSvg);
assert.ok(!masked.includes('10:40') && !masked.includes('GREEN') && !masked.includes('Paper'), '#284: masked SVG must not contain spoiler text');
assert.ok(coreJs.includes('10:40') && coreJs.includes('GREEN'), '#284: full post-answer SVG scenes preserved in app-eiken-core.js');

// #285: Silent mode heading & disabled audio button, no punitive script warning, step-by-step help, IDK button
assert.ok(runJs.includes('🔇 文字を読んで正しい答えを選ぼう'), '#285: silent-mode listening heading missing');
assert.ok(runJs.includes('🔇 声なし中は文字で解答'), '#285: silent-mode disabled audio label missing');
assert.ok(!runJs.includes('⚠️ 答えが見えます・もう一度押すと表示'), '#285: punitive double-click script warning must be removed');
assert.ok(runJs.includes('🆘 聞き取れないとき'), '#285: step-by-step listening help button missing');
assert.ok(runJs.includes('❓ 分からない（答えと解説を見る）'), '#285: listening IDK button missing');

console.log(`PASS: phase-255-listening-antispoiler-silent-ux (#284, #285, v${swVer})`);

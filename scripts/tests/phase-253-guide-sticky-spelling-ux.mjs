// Phase 253 (#278, #279): Unit guide sticky start CTA + spelling Lv2 purpose & retry total-count reason (v202+)
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 202, `Version parity >= v202 failed: sw=${swVer} app=${appVer}`);

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('css/styles.css', 'utf8');
const runJs = fs.readFileSync('js/kumon/app-kumon-run.js', 'utf8');
const coreJs = fs.readFileSync('js/kumon/app-kumon-core.js', 'utf8');

// #278: Sticky start CTA bar, intro line, skip moved into sticky bar as subtle secondary
const guideMatch = html.match(/<div id="kmGuideCard"[\s\S]*?<\/div>\s*\n\s*<!-- Step-Up Typing Stage -->/);
assert.ok(guideMatch, '#278: kmGuideCard block not found');
const guideBlock = guideMatch[0];
assert.ok(guideBlock.includes('id="kmGuideIntro"') && guideBlock.includes('まず1分だけポイントを見て'), '#278: guide intro line missing');
assert.ok(guideBlock.includes('class="km-guide-sticky-bar"'), '#278: sticky bar wrapper missing');
const stickyIdx = guideBlock.indexOf('km-guide-sticky-bar');
const startIdx = guideBlock.indexOf('id="btnKmGuideStart"');
const skipIdx = guideBlock.indexOf('id="btnKmGuideSkip"');
assert.ok(startIdx > stickyIdx && skipIdx > startIdx, '#278: btnKmGuideStart and btnKmGuideSkip must both sit inside sticky bar with Start first');
assert.ok(guideBlock.includes('練習をはじめる') && guideBlock.includes('説明をとばす'), '#278: updated CTA wording missing');
assert.ok(css.includes('.km-guide-sticky-bar') && css.includes('position: sticky; bottom: 0;'), '#278: sticky CSS missing');

// #279: Lv-specific purpose copy + immediate retry count explanation
assert.ok(runJs.includes('答えを見ながら打ってつづりを覚えよう（次のレベルでは隠れるよ）'), '#279: Lv2 faint-guide purpose message missing');
assert.ok(runJs.includes('頭文字を手がかりに思い出して打とう（次のレベルではヒントなし）'), '#279: scaffold-level purpose message missing');
assert.ok(runJs.includes('見本なしで思い出して打とう！'), '#279: recall-level purpose message missing');
assert.ok(coreJs.includes('ミスした1問をあとでもう一度出すよ（全${app.KM.queue.length}問'), '#279: retry queue count increase explanation missing');

console.log(`PASS: phase-253-guide-sticky-spelling-ux (#278, #279, v${swVer})`);

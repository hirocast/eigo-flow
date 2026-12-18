import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const jsSrc = fs.readFileSync(path.join(root, 'js/core/feedback-report.js'), 'utf8');

// 1. Entry point lives inside #dlgSettings (not home), script wired in index.html & sw.js
assert.ok(html.includes('id="btnOpenFeedbackReport"'), 'index.html must include #btnOpenFeedbackReport inside #dlgSettings');
assert.ok(html.includes('<script src="./js/core/feedback-report.js"></script>'), 'index.html must load js/core/feedback-report.js');
assert.ok(sw.includes("'./js/core/feedback-report.js'"), 'sw.js ASSETS must cache js/core/feedback-report.js');

// 2. Zero client-embedded GitHub tokens or confirm()/alert()
assert.ok(!/ghp_|github_pat_/i.test(jsSrc), 'Client feedback module must never embed any GitHub token');
assert.ok(!/\b(?:alert|confirm)\s*\(/.test(jsSrc), 'Client feedback module must not use alert() or confirm()');

// 3. Behavioral verification of collectAutoMeta, validateReport, formatCopyText
const sandbox = {
  window: {},
  globalThis: {},
  EIGO_FLOW_VERSION: 'v366',
  innerWidth: 1365,
  innerHeight: 647,
  navigator: { userAgent: 'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36' },
  p116GetDailyPrintStats: () => ({ done: 2, goal: 5 }),
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(jsSrc, sandbox);
const api = sandbox.EigoFlowFeedbackReport;
assert.ok(api && typeof api.collectAutoMeta === 'function');

const fakeDoc = {
  querySelectorAll: () => [],
  querySelector: (sel) => {
    if (sel.includes('section.view')) return { id: 'viewKotobaFlow' };
    if (sel.includes('data-grade')) return { getAttribute: () => '4' };
    return null;
  }
};
const meta = api.collectAutoMeta(fakeDoc, sandbox);
assert.equal(meta.screen, 'viewKotobaFlow');
assert.equal(meta.grade, '4級');
assert.equal(meta.printNum, '今日 2/5枚');
assert.equal(meta.version, 'v366');
assert.equal(meta.viewport, '1365x647');
assert.equal(meta.browser, 'Chrome');
assert.equal(Object.keys(meta).length, 6, 'collectAutoMeta must only collect the 6 non-PII diagnostic fields');

// Validation: short body, oversized body, oversized image, cooldown, valid
assert.equal(api.validateReport({ body: 'abc', now: 100000, lastSentAt: 0 }).ok, false);
assert.equal(api.validateReport({ body: 'a'.repeat(1001), now: 100000, lastSentAt: 0 }).ok, false);
assert.equal(api.validateReport({ body: 'ボタンが重なっています', screenshotBytes: 500 * 1024, now: 100000, lastSentAt: 0 }).ok, false);
assert.equal(api.validateReport({ body: 'ボタンが重なっています', now: 120000, lastSentAt: 100000 }).ok, false);
assert.equal(api.validateReport({ body: 'ボタンが重なっています', screenshotBytes: 120 * 1024, now: 200000, lastSentAt: 100000 }).ok, true);

// Copy fallback text includes category, body, and non-PII metadata
const copyTxt = api.formatCopyText({ category: 'bug', body: '画面の表示が崩れています', meta, hasScreenshot: true });
assert.ok(copyTxt.includes('[不具合]'));
assert.ok(copyTxt.includes('画面の表示が崩れています'));
assert.ok(copyTxt.includes('viewKotobaFlow'));
assert.ok(copyTxt.includes('スクリーンショット: 添付あり'));

console.log('PASS phase-421-feedback-report-issue147.mjs');

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd());
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const fbJs = read("js/core/feedback-report.js");
assert.ok(!fbJs.includes("github.com/hirocast/eigo-flow/issues/new"), "feedback-report.js must NOT link to Issues-disabled hirocast/eigo-flow/issues/new");
assert.ok(fbJs.includes("hirocast/eigo-flow-logs"), "feedback-report.js must default GitHub Issue target to hirocast/eigo-flow-logs");
assert.ok(fbJs.includes("buildIssueNewUrl("), "feedback-report.js must build Issue URL via buildIssueNewUrl");
assert.ok(fbJs.includes("タイトル・本文自動入力済み"), "fallback guidance must clearly explain GitHub direct Issue submission");

const swVer = read("sw.js").match(/CACHE_NAME\s*=\s*\x27eigo-flow-v(\d+)\x27/)?.[1];
const appVer = read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*\x27v(\d+)\x27/)?.[1];
assert.equal(swVer, appVer);
assert.ok(Number(swVer) >= 490);
const fbBytes = fs.statSync(path.join(root, "js/core/feedback-report.js")).size;
assert.ok(fbBytes < 102400, `feedback-report.js must stay < 100 KiB (got ${fbBytes} B)`);

console.log(`PASS: phase-549-fix-147-feedback-issue-repo-target (v${swVer}, fb=${fbBytes}B, target=hirocast/eigo-flow-logs OK)`);

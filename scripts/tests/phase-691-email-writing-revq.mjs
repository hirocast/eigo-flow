import assert from "node:assert/strict";
import fs from "node:fs";

const src = fs.readFileSync("js/eiken/app-eiken-output.js", "utf8");

// 1. Email template must include two reverse questions (?)
const tplMatch = src.match(/const tplText = isMailPrompt\s*\?\s*(\[[\s\S]*?\])\.join/);
assert.ok(tplMatch, "email tplText must exist");
const qCount = (tplMatch[1].match(/\?/g) || []).length;
assert.ok(qCount >= 2, `email template must include at least 2 reverse questions (?), got ${qCount}`);

// 2. Real-time self-check must track reverse questions (? count / 2)
assert.ok(src.includes("p691-revq-pill") && src.includes("逆質問 0/2（?を2つ）"), "email live self-check pill for 2 reverse questions must be rendered");
assert.ok(src.includes("qMarksLive >= 2"), "real-time reverse question check must verify >= 2 question marks");

// 3. Collapsible Japanese translation for email prompts lacking promptJa
assert.ok(src.includes("p691-email-ja-details") && src.includes("P691_EMAIL_JA"), "email prompt Japanese translation collapsible block must exist");

// 4. Both writing formats & word counts shown in intro guide
assert.ok(src.includes("2形式：意見文25〜35語／Eメール15〜25語"), "writing intro must clarify both opinion and email word counts");

// 5. Version bump match
const sw = fs.readFileSync("sw.js", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const swV = Number((sw.match(/eigo-flow-v(\d+)/) || sw.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
const appV = Number((app.match(/eigo-flow-v(\d+)/) || app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 620 && swV === appV, `sw/app version mismatch: sw=${swV} app=${appV}`);

console.log("PASS: phase-691-email-writing-revq");

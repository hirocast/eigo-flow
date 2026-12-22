import assert from "node:assert/strict";
import fs from "node:fs";

const modal = fs.readFileSync("js/home/core-logic-modal.js", "utf8");

// 1. Readonly guard prevents setting _printCounted or recording daily print
assert.ok(modal.includes("isRo696Rec") && modal.includes("!isRo696Rec && !qz.isRetry && !qz._printCounted"), "readonly mode must not mark _printCounted or record daily print");

// 2. Readonly result screen shows non-persisted notice instead of 'ホームの枚数に反映済み'
assert.ok(modal.includes("🔒 確認モードのため、今日の枚数には反映されません（通常なら +1枚完了）"), "readonly mode must show non-persisted print note");

// 3. app-eiken-finish.js also guards daily print recording and stack bar on readonly
const fin = fs.readFileSync("js/eiken/app-eiken-finish.js", "utf8");
assert.ok(fin.includes("if (!isRo743 && app.EK && app.EK.kind !== 'mock')"), "app-eiken-finish must not record daily print in readonly");
assert.ok(fin.includes("!isRo743 ? el('div', { style: 'margin-top:7px;' }, p116BuildPrintStackBar(pStats116)) : null"), "app-eiken-finish must hide print stack bar in readonly");
assert.ok(fin.includes("🔒 確認モードのため、今日の枚数・進捗には加算されません"), "app-eiken-finish must show readonly non-counting notice");

// 4. Version match >= 625
const sw = fs.readFileSync("sw.js", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 625 && swV === appV, `sw/app version mismatch: sw=${swV} app=${appV}`);

console.log("PASS: phase-696-readonly-print-count-consistency");

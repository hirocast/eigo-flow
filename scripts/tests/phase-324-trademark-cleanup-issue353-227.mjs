// Phase 324 (v270): Regression guard for #353 (third-party trademark UI cleanup) & #227
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const uiBrandRe = new RegExp(
  "(\\u516c\\u6587(?!\\u66f8)|\\u304f\\u3082\\u3093|\\u30af\\u30e2\\u30f3|" +
  "E-\\u30da\\u30f3\\u30b7\\u30eb|E-Pencil|\\u307f\\u304b\\u3093\\u5f0f|" +
  "Z\\u4f1a|Z-kai|\\u30b9\\u30bf\\u30c7\\u30a3\\u30b5\\u30d7\\u30ea|\\u30b9\\u30bf\\u30b5\\u30d7|StudySapuri|Studysapuri|" +
  "\\u95a2\\u6b63\\u751f|\\u95a2\\u5148\\u751f|Seki Masao|Duolingo|\\u30c7\\u30e5\\u30aa\\u30ea\\u30f3\\u30b4|" +
  "\\bAnki\\b|SuperMemo|\\bORT\\b|Stock\\u5f0f|\\u30a2\\u30d7\\u30ea\\u30e2\\u30f3|\\u30cd\\u30d7\\u30ea\\u30fc\\u30b0)"
);

const targets = ["index.html"];
for (const dir of ["js", "js/data"]) {
  for (const f of fs.readdirSync(dir)) {
    if (f.endsWith(".js") && f !== "kumon-promotion.js") {
      targets.push(path.join(dir, f));
    }
  }
}

const leaks = [];
for (const file of targets) {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  lines.forEach((line, idx) => {
    const t = line.trim();
    if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) return;
    if (uiBrandRe.test(t)) {
      leaks.push(`${file}:${idx + 1}`);
    }
  });
}

assert.equal(leaks.length, 0, `Unexpected third-party brand strings in UI/code: ${leaks.join(", ")}`);

// Verify clean generic labels are present
assert.ok(fs.readFileSync("index.html", "utf8").includes("ステップ合格ロード"), "index.html privacy row updated");
assert.ok((fs.readFileSync("js/eiken/app-eiken-study.js", "utf8") + fs.readFileSync("js/eiken/app-eiken-aux.js", "utf8")).includes("1文タップ音読＆確認テスト"), "app-eiken-study/aux read-aloud label updated");
assert.ok(fs.readFileSync("js/home/app-focus-home.js", "utf8").includes("進級テスト（"), "app-focus-home.js promotion test label updated");
assert.ok(fs.readFileSync("js/kumon/app-kumon-core.js", "utf8").includes("💮 A評価（100点・標準時間内クリア！）"), "app-kumon-core.js grade A badge updated");

// Verify version parity >= v270
const swVer = Number((fs.readFileSync("sw.js", "utf8").match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((fs.readFileSync("js/app.js", "utf8").match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer >= 270 && swVer === appVer, `Version mismatch or < v270: sw=${swVer}, app=${appVer}`);

console.log(`PASS phase-324-trademark-cleanup-issue353-227 (v${swVer}, ${targets.length} files scanned, 0 UI brand leaks)`);

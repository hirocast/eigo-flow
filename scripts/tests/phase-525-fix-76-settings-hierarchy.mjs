import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd());
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

const dlgStart = html.indexOf("<dialog id=\"dlgSettings\"");
const dlgEnd = html.indexOf("</dialog>", dlgStart);
assert.ok(dlgStart !== -1 && dlgEnd > dlgStart, "#dlgSettings must exist");
const dlgHtml = html.slice(dlgStart, dlgEnd);

const advStart = dlgHtml.indexOf("<details id=\"settingsAdvancedDetails\"");
const advEnd = dlgHtml.lastIndexOf("</details>");
assert.ok(advStart !== -1 && advEnd > advStart, "#settingsAdvancedDetails must exist inside #dlgSettings");

const aboveFold = dlgHtml.slice(0, advStart);
const insideAdv = dlgHtml.slice(advStart, advEnd);

// 1. Everyday sound/display toggles remain directly visible above the fold
for (const id of ["setSound", "setSpeed", "setCud", "setReduce", "setTheme"]) {
  assert.ok(aboveFold.includes(`id="${id}"`), `Everyday toggle #${id} must stay directly visible in #dlgSettings`);
}

// 2. Sync & persistence controls must live inside collapsed #settingsAdvancedDetails (parent/multi-device tier)
assert.ok(!/<details id="settingsAdvancedDetails"[^>]*\bopen\b/.test(dlgHtml), "#settingsAdvancedDetails must be collapsed by default");
for (const id of ["setPersist", "btnFbSignIn", "btnFbSyncNow", "btnExportCode", "btnImportCode", "btnResetAll"]) {
  assert.ok(!aboveFold.includes(`id="${id}"`), `#${id} must not appear in the primary everyday settings area`);
  assert.ok(insideAdv.includes(`id="${id}"`), `#${id} must live inside #settingsAdvancedDetails`);
}
assert.ok(insideAdv.includes("保護者・別端末向け"), "#settingsAdvancedDetails summary must clearly mark parent/multi-device scope");

console.log("PASS: phase-525 settings dialog separates everyday toggles from sync & data management");

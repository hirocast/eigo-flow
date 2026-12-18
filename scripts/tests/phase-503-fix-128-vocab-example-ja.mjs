// Phase 503 (#128): Vocab card example & JA translation never splice study notes or sentences into "〜について話した"
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";

const ROOT = process.cwd();
const load = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

// 1. Load real EigoFlowVocabExample with all word episodes
const exCtx = {
  window: {}, globalThis: {}, console, Math, Date,
  document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, dataset: {}, classList: { add(){}, remove(){}, contains(){ return false; } }, appendChild(){} }) }
};
exCtx.window = exCtx;
exCtx.globalThis = exCtx;
for (const f of [
  "js/vocab/core-logic.js",
  "js/data/word-episodes-ext.js",
  "js/data/word-episodes-g5-a.js",
  "js/data/word-episodes-g5-b.js",
  "js/data/word-episodes-g4.js",
  "js/data/word-episodes-g3-a.js",
  "js/data/word-episodes-g3-b.js",
  "js/data/vocab-banks.js",
  "js/fluency/app-pinnacle-drill.js"
]) {
  vm.runInNewContext(load(f), exCtx);
}
// Merge G5/G4/G3 episode tuples into WORD_EPISODES just like runtime
const allEps = (exCtx.EIGO_FLOW_CORE_LOGIC && exCtx.EIGO_FLOW_CORE_LOGIC.WORD_EPISODES) || [];
for (const key of ["EIGO_FLOW_WORD_EPISODES_G5A", "EIGO_FLOW_WORD_EPISODES_G5B", "EIGO_FLOW_WORD_EPISODES_G4", "EIGO_FLOW_WORD_EPISODES_G3A", "EIGO_FLOW_WORD_EPISODES_G3B"]) {
  const arr = exCtx[key];
  if (Array.isArray(arr)) {
    for (const row of arr) {
      if (Array.isArray(row) && row[0]) {
        allEps.push({ w: row[0], ja: row[1] || "", core: row[2] || "", memoryHook: row[3] || "", collocations: row[4] || [] });
      }
    }
  }
}
exCtx.EigoFlowPinnacleDrill.create({
  EIKEN_EXAM_DATA: { 5: {}, 4: {}, 3: {} },
  EIKEN5_FULL_VOCAB: [],
  $: () => null,
  el: () => ({}),
  wrapFn: () => {},
  sfx: {},
  kmState: () => ({}),
  saveData: () => {}
});
const exApi = exCtx.EigoFlowVocabExample;
assert.ok(exApi && typeof exApi.getExample === "function", "EigoFlowVocabExample.getExample loaded");

// 2. Build KotobaFlow preview runner
const mkEl = (id) => ({
  id, hidden: false, textContent: "", innerHTML: "", value: "", style: {}, dataset: {},
  children: [], options: [],
  classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
  appendChild(c) { if (c) { c.parentNode = this; this.children.push(c); } return c; },
  insertBefore(c) { if (c) { c.parentNode = this; this.children.unshift(c); } return c; },
  replaceChildren(...cs) { this.children = cs.filter(Boolean); },
  addEventListener() {}, setAttribute() {}, removeAttribute() {}, focus() {}, scrollIntoView() {},
  querySelector() { return null; }, querySelectorAll() { return []; }
});

function findByClass(node, cls) {
  if (!node) return null;
  if (node.className === cls || (node._attrs && node._attrs.class === cls)) return node;
  for (const ch of (node.children || [])) {
    const f = findByClass(ch, cls);
    if (f) return f;
  }
  return null;
}

function previewWord(en, ja, customGetEx) {
  const els = {
    viewKotobaFlow: mkEl("viewKotobaFlow"),
    kfLobby: mkEl("kfLobby"),
    kfPlay: mkEl("kfPlay"),
    kfClear: mkEl("kfClear"),
    kfPlayLevelBadge: mkEl("kfPlayLevelBadge"),
    kfMiniKb: mkEl("kfMiniKb"),
    kfCatSelect: mkEl("kfCatSelect"),
    kfPromptLabel: mkEl("kfPromptLabel"),
    kfPromptMain: mkEl("kfPromptMain"),
    kfSyllableHint: mkEl("kfSyllableHint"),
    kfChoiceGrid: mkEl("kfChoiceGrid"),
    kfLv1PreviewBox: mkEl("kfLv1PreviewBox"),
    btnKfIdk: mkEl("btnKfIdk")
  };
  els.kfChoiceGrid.parentNode = els.kfPlay;
  const ctx = {
    window: {}, console, Math, Date,
    setTimeout: () => 0, clearTimeout: () => {},
    document: { getElementById: (id) => els[id] || null, querySelector: () => null },
    EigoFlowVocabExample: customGetEx ? { getExample: customGetEx, detectPos: exApi.detectPos } : exApi
  };
  ctx.window = ctx;
  vm.runInNewContext(load("js/vocab/app-kotoba-flow.js"), ctx);
  const item = { en, ja };
  const api = ctx.EigoFlowKotobaFlow.create({
    KUMON_UNITS: [],
    $: (id) => els[id] || (els[id] = mkEl(id)),
    el: (tag, attrs, ...children) => {
      const node = mkEl(tag);
      node._attrs = attrs || {};
      if (attrs && attrs.class) node.className = attrs.class;
      for (const ch of children) {
        if (typeof ch === "string") node.textContent += ch;
        else if (ch) node.appendChild(ch);
      }
      return node;
    },
    showView: () => {},
    sfx: { tap() {}, ok() {}, ng() {} },
    stopSpeech: () => {},
    requestSpeak: () => {},
    saveData: () => {},
    recordStudyActivity: () => {},
    kfGetCategories: () => [{ id: "g5_family", name: "家族・人", items: [item] }],
    kmNormalizeForEval: (x) => String(x || "").toLowerCase(),
    kmAnalyzeAnswerDiff: () => ({}),
    kmRecordMistakeLog: () => {},
    kmState: () => ({ kotobaMastery: {}, g5VocabDone: {}, fsrsMap: {}, kfDone: {}, kfUnlocked: [], kfCleared: {}, kfPrizes: [], kfRevenge: [] }),
    kmSyllabifyWord: (w) => w,
    p104RecordFsrs: () => {},
    p109RenderKfStockTip: () => {},
    renderHome: () => {}
  });
  api.startKotobaFlowStage({ id: "g5_family", name: "家族・人", items: [item] }, 1);
  const enEl = findByClass(els.kfLv1PreviewBox, "p495-preview-ex-en");
  const jaEl = findByClass(els.kfLv1PreviewBox, "p495-preview-ex-ja");
  const noteEl = findByClass(els.kfLv1PreviewBox, "p503-preview-note");
  return {
    en: enEl ? enEl.textContent.replace(/^💬 例文：/, "") : "",
    ja: jaEl ? jaEl.textContent : "",
    note: noteEl ? noteEl.textContent : ""
  };
}

// 3. Verify exact #128 repro cases
for (const [en, ja] of [["father", "父"], ["mother", "母"], ["parent", "親"], ["sister", "姉・妹"], ["brother", "兄・弟"]]) {
  const res = previewWord(en, ja);
  assert.ok(res.en && !res.en.includes("We talked about parent") && !res.en.includes("We talked about older sister"), `#128: natural EN for ${en}: ${res.en}`);
  assert.ok(res.ja && !res.ja.includes("について話した"), `#128: natural JA for ${en}: ${res.ja}`);
  assert.ok(!/[A-Za-z]/.test(res.ja), `#128: no English note leaked into JA for ${en}: ${res.ja}`);
}

// 4. Verify full sentence JA in collocation never gets "について話した" appended
{
  const res = previewWord("father", "父", () => ({ en: "my father", ja: "私の父はやさしい", isCollocation: true }));
  assert.ok(!res.ja.includes("やさしいについて話した"), `#128: full sentence JA must not get について話した: ${res.ja}`);
}

// 5. Verify note-flagged collocation separates tip into .p503-preview-note
{
  const res = previewWord("parent", "親");
  assert.ok(res.note.includes("💡 ポイント：") && res.note.includes("parents"), `#128: tip should appear in separate note line: ${res.note}`);
  assert.ok(!res.ja.includes("parents"), `#128: tip must not appear in JA translation: ${res.ja}`);
}

// 6. Sweep ALL words in WORD_EPISODES (G5/G4/G3/ext)
const bad = [];
const seen = new Set();
for (const ep of allEps) {
  const w = String(ep.w || "").trim();
  if (!w || seen.has(w.toLowerCase())) continue;
  seen.add(w.toLowerCase());
  const res = previewWord(w, ep.ja || "");
  if (/(?:[。、！？!?A-Za-z]|[はが]|(?:です|ます|だ|た|ない|しい|上手|やさしい|優しい))[^。]{0,40}について話した/.test(res.ja.replace(/^今日は/, ''))) {
    bad.push({ w, en: res.en, ja: res.ja });
  }
}
assert.deepEqual(bad, [], `#128: zero broken について話した translations across ${seen.size} words`);

console.log(`PASS phase-503-fix-128-vocab-example-ja (${seen.size} words verified)`);

// Phase 502: Linked reading (bridge_) shows matching title & step indicator in viewKotobaFlow
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";

const ROOT = process.cwd();
const ktSrc = fs.readFileSync(path.join(ROOT, "js/vocab/app-kotoba-flow.js"), "utf8");
const nuSrc = fs.readFileSync(path.join(ROOT, "js/home/numeric-display-unify.js"), "utf8");

// Load numeric-display-unify
const nuCtx = { window: {}, globalThis: {}, console };
nuCtx.window = nuCtx;
nuCtx.globalThis = nuCtx;
vm.runInNewContext(nuSrc, nuCtx);
const { updateGlobalPosBar } = nuCtx.EigoFlowNumericDisplayUnify;
assert.equal(typeof updateGlobalPosBar, "function", "updateGlobalPosBar exported");

// Build minimal DOM mocks
const mkEl = (id) => ({
  id,
  hidden: false,
  textContent: "",
  innerHTML: "",
  value: "",
  style: {},
  dataset: {},
  children: [],
  options: [],
  setAttribute() {},
  removeAttribute() {},
  focus() {},
  addEventListener() {},
  classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
  appendChild(c) { this.children.push(c); return c; },
  replaceChildren(...c) { this.children = [...c]; },
  querySelectorAll() { return []; },
  scrollIntoView() {},
  querySelector() { return null; }
});

const h2El = mkEl("kfH2");
h2El.textContent = "📚 単語トレーニング（5段階練習・全単語帳）";
const viewKf = mkEl("viewKotobaFlow");
viewKf.querySelector = (sel) => (sel === "h2" ? h2El : null);
const els = {
  viewKotobaFlow: viewKf,
  kfLobby: mkEl("kfLobby"),
  kfPlay: mkEl("kfPlay"),
  kfClear: mkEl("kfClear"),
  kfPlayLevelBadge: mkEl("kfPlayLevelBadge"),
  kfMiniKb: mkEl("kfMiniKb"),
  kfCatSelect: mkEl("kfCatSelect"),
  kfPlayProgress: mkEl("kfPlayProgress"),
  kfPlayWord: mkEl("kfPlayWord"),
  kfPlayHint: mkEl("kfPlayHint"),
  kfChoices: mkEl("kfChoices"),
  kfFeedback: mkEl("kfFeedback"),
  kfNextBtn: mkEl("kfNextBtn"),
  kfStageMeter: mkEl("kfStageMeter"),
  kfPlayEmoji: mkEl("kfPlayEmoji"),
  kfPlayKana: mkEl("kfPlayKana"),
  kfTileArea: mkEl("kfTileArea"),
  kfTypeArea: mkEl("kfTypeArea"),
  kfHintBtn: mkEl("kfHintBtn"),
  kfCombo: mkEl("kfCombo"),
  kfSkipBtn: mkEl("kfSkipBtn"),
  globalPosBar: mkEl("globalPosBar"),
  gposStage: mkEl("gposStage"),
  gposOverall: mkEl("gposOverall"),
  gposBarFill: mkEl("gposBarFill"),
  gposToday: mkEl("gposToday"),
  gposDays: mkEl("gposDays"),
  viewHome: mkEl("viewHome")
};
els.viewHome.hidden = true;
const mockDoc = {
  getElementById: (id) => els[id] || null,
  querySelector: () => null,
  createElement: () => mkEl("dyn")
};

// Load app-kotoba-flow factory
const kfCtx = {
  window: {},
  document: mockDoc,
  console,
  Math,
  Date,
  setTimeout: () => 0,
  clearTimeout: () => {}
};
kfCtx.window = kfCtx;
vm.runInNewContext(ktSrc, kfCtx);

const sampleItem = { en: "apple", ja: "りんご", kana: "アップル", emoji: "🍎", ex: "I like an apple." };
const api = kfCtx.EigoFlowKotobaFlow.create({
  KUMON_UNITS: [],
  $: (id) => els[id] || mkEl(id),
  el: (tag, attrs, ...children) => {
    const node = mkEl(tag);
    node.textContent = children.filter(Boolean).join("");
    return node;
  },
  showView: (id) => {
    els.viewHome.hidden = id !== "viewHome";
    els.viewKotobaFlow.hidden = id !== "viewKotobaFlow";
  },
  sfx: { tap() {}, ok() {}, ng() {} },
  stopSpeech: () => {},
  requestSpeak: () => {},
  saveData: () => {},
  recordStudyActivity: () => {},
  kfGetCategories: () => [{ id: "g5_basic", name: "基本単語", items: [sampleItem] }],
  kmNormalizeForEval: (x) => String(x || "").toLowerCase(),
  kmAnalyzeAnswerDiff: () => ({}),
  kmRecordMistakeLog: () => {},
  kmState: () => ({ kotobaMastery: {}, g5VocabDone: {}, fsrsMap: {}, kfDone: {}, kfUnlocked: [], kfCleared: {}, kfPrizes: [], kfRevenge: [] }),
  kmSyllabifyWord: (w) => w,
  p104RecordFsrs: () => {},
  p109RenderKfStockTip: () => {},
  renderHome: () => {}
});

// 1. Bridge category launch shows linked-reading title & step indicator
api.openKotobaFlow(false);
api.startKotobaFlowStage({ id: "bridge_g5_p1", name: "連動単語", items: [sampleItem] }, 1);
assert.equal(viewKf.dataset.kfBridgeMode, "1", "kfBridgeMode should be 1 for bridge_");
assert.ok(h2El.textContent.includes("連動長文") && h2El.textContent.includes("①単語"), "h2 should show linked reading step 1");
assert.ok(els.kfPlayLevelBadge.textContent.includes("連動長文") && els.kfPlayLevelBadge.textContent.includes("①単語"), "badge should show linked reading step 1");
updateGlobalPosBar(mockDoc, () => ({ done: 1, goal: 5 }), () => ({ overallPct: 20 }));
assert.equal(els.gposStage.textContent, "📖 連動長文 ①単語", "globalPosBar stage should match linked reading step 1");

// 2. Normal vocab category restores standard vocab training title & globalPosBar
api.startKotobaFlowStage({ id: "g5_basic", name: "基本単語", items: [sampleItem] }, 1);
assert.equal(viewKf.dataset.kfBridgeMode, "0", "kfBridgeMode should reset to 0 for normal vocab");
assert.equal(h2El.textContent, "📚 単語トレーニング（5段階練習・全単語帳）", "h2 should restore standard vocab title");
assert.ok(els.kfPlayLevelBadge.textContent.startsWith("🎨 絵あわせ単語｜"), "badge should restore standard vocab label");
updateGlobalPosBar(mockDoc, () => ({ done: 1, goal: 5 }), () => ({ overallPct: 20 }));
assert.equal(els.gposStage.textContent, "📚 単語トレーニング", "globalPosBar stage should restore standard vocab label");

console.log("PASS phase-502-fix-127-linked-reading-title");

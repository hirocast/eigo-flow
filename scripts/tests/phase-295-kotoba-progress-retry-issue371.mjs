// Phase 295 (v241) regression test for #371: KotobaFlow mastery progress ("習得 n / 8 語（あとm語）") & retry badge ("🔁 もう一度")
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const sw = fs.readFileSync("sw.js", "utf8");
const appJs = fs.readFileSync("js/app.js", "utf8");
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 241, `Version parity >= v241 failed: sw=${swVer} app=${appVer}`);

const kfJs = fs.readFileSync("js/vocab/app-kotoba-flow.js", "utf8");
assert.ok(!kfJs.includes("/ ${KF.totalOrig} 問"), "#371: ambiguous n / 8 問 label must be replaced with mastery-based wording");

const dom = {};
function makeEl(tag, props, ...children) {
  const node = {
    tag, props: props || {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    children: [], textContent: "", hidden: false, disabled: false,
    appendChild(c) { if (c) this.children.push(c); return c; },
    replaceChildren(...arr) { this.children = arr.filter(Boolean); },
    getContext: () => ({ clearRect() {}, fillRect() {}, fillStyle: "" }),
    focus() {}, addEventListener(ev, fn) { if (ev === "click") this.onclick = fn; },
    onclick: (props && props.onclick) || null
  };
  for (const ch of children.flat()) {
    if (ch == null || ch === false) continue;
    if (typeof ch === "string" || typeof ch === "number") node.textContent += String(ch);
    else node.children.push(ch);
  }
  return node;
}
for (const id of [
  "kfLobby", "kfClear", "kfPlay", "kfPlayLevelBadge", "kfArtCanvas", "kfArtTitle",
  "kfProgText", "kfComboBadge", "kfLiveCombo", "kfFeedback", "btnKfNext",
  "kfChoiceGrid", "btnKfIdk", "kfTileWrap", "kfTypeWrap", "kfPromptLabel",
  "kfPromptMain", "kfSyllableHint", "kfTypeInput", "kfMiniKb"
]) {
  dom[id] = makeEl("div");
}

const timers = [];
const kfRaster = { total: 1, list: [{ id: "duck", name: "あひる", artId: "duck" }], getArt: () => null };
const sandbox = {
  KF_RASTER: kfRaster,
  window: { EIGO_FLOW_PIXEL_ART: kfRaster },
  document: { getElementById: (id) => dom[id] || null },
  setTimeout: (fn) => { timers.push(fn); return timers.length; },
  clearTimeout: () => {},
  Date, Math, Set, Object, Array, String, Number, RegExp
};
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(kfJs, sandbox);

const items = [
  { en: "book", ja: "本", grade: "5" },
  { en: "pen", ja: "ペン", grade: "5" },
  { en: "desk", ja: "机", grade: "5" },
  { en: "chair", ja: "いす", grade: "5" },
  { en: "bag", ja: "かばん", grade: "5" },
  { en: "clock", ja: "時計", grade: "5" },
  { en: "door", ja: "ドア", grade: "5" },
  { en: "room", ja: "部屋", grade: "5" }
];
const cat = { id: "g5_school", name: "学校", grade: "5", items };
const kfMod = sandbox.window.EigoFlowKotobaFlow.create({
  $: (id) => (dom[id] || (dom[id] = makeEl("div"))),
  el: makeEl,
  sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
  requestSpeak: () => {},
  saveData: () => {},
  recordStudyActivity: () => {},
  kmState: () => ({ g5VocabDone: {}, kfCleared: {}, kfArts: {} }),
  kmRecordMistakeLog: () => {},
  kmAnalyzeAnswerDiff: () => "",
  kmNormalizeForEval: (s) => s.toLowerCase(),
  kmSyllabifyWord: (w) => w,
  p104RecordFsrs: () => {},
  p109RenderKfStockTip: () => {},
  kfGetCategories: () => [cat],
  KF_RASTER: kfRaster,
  KF_LEVELS: [
    { lv: 1, name: "Lv.1 英→日 4択" },
    { lv: 2, name: "Lv.2 日→英 4択" },
    { lv: 3, name: "Lv.3 タイル" },
    { lv: 4, name: "Lv.4 ヒント" },
    { lv: 5, name: "Lv.5 ノーヒント" }
  ]
});

kfMod.bindKotobaFlowEvents();
kfMod.startKotobaFlowStage(cat, 1);
assert.equal(dom.kfProgText.textContent, "習得 0 / 8 語（あと8語）", `Initial label mismatch: ${dom.kfProgText.textContent}`);
assert.ok(!dom.kfPromptLabel.textContent.includes("🔁 もう一度"), "First-pass prompt must not show retry badge");

const confirmPreviewIfShown = () => {
  const pv = dom.kfLv1PreviewBox;
  if (pv && !pv.hidden && Array.isArray(pv.children)) {
    const btn = pv.children.find(c => c && c.props && c.props.id === "btnKfLv1Confirm");
    if (btn && typeof btn.onclick === "function") btn.onclick();
  }
};

// Click wrong choice on first word -> requeues with _isRetry: true
confirmPreviewIfShown();
const firstWordEn = dom.kfPromptMain.textContent;
const firstItem = items.find(x => x.en === firstWordEn);
const wrongBtn = dom.kfChoiceGrid.children.find(b => b.textContent !== firstItem.ja);
wrongBtn.onclick();
assert.ok(dom.kfFeedback.textContent.includes("あとでもう一度"), "Miss feedback must mention retry");
assert.equal(dom.btnKfNext.disabled, true, "#654: btnKfNext must be locked until learner fixes choice");
// Fix choice in-place (#654) to unlock Next
const fixOkBtn = dom.kfChoiceGrid.children.find(b => b.textContent === firstItem.ja);
fixOkBtn.onclick();
assert.equal(dom.btnKfNext.disabled, false, "#654: clicking correct choice must unlock btnKfNext");

// Advance through the remaining 7 original words by answering correctly
for (let i = 0; i < 7; i++) {
  if (i === 0) {
    dom.btnKfNext.onclick();
  } else {
    const fn = timers.pop();
    if (fn) fn();
  }
  confirmPreviewIfShown();
  const curEn = dom.kfPromptMain.textContent;
  const curItem = items.find(x => x.en === curEn);
  const okBtn = dom.kfChoiceGrid.children.find(b => b.textContent === curItem.ja);
  okBtn.onclick();
}

// Now advance to the re-queued 1st word!
const lastTimer = timers.pop();
if (lastTimer) lastTimer();
assert.equal(dom.kfPromptMain.textContent, firstWordEn, "Missed word must be re-asked");
assert.equal(dom.kfProgText.textContent, "習得 7 / 8 語（あと1語・再出題）", `Retry progress mismatch: ${dom.kfProgText.textContent}`);
assert.ok(dom.kfPromptLabel.textContent.includes("🔁 もう一度"), `Retry prompt badge missing: ${dom.kfPromptLabel.textContent}`);

console.log("PASS: phase-295-kotoba-progress-retry-issue371");

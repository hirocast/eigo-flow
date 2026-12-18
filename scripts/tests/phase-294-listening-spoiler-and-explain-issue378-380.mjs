// Phase 294 (v240) regression test for #378 (listening pre-answer anti-spoiler) & #380 (moving/moved explanation accuracy)
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const sw = fs.readFileSync("sw.js", "utf8");
const appJs = fs.readFileSync("js/app.js", "utf8");
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 240, `Version parity >= v240 failed: sw=${swVer} app=${appVer}`);

// --- Part A: #378 Pre-answer listening scene anti-spoiler ---
const coreJs = (fs.readFileSync("js/eiken/app-eiken-core.js", "utf8") + '\n' + fs.readFileSync("js/eiken/eiken-svg-scenes.js", "utf8"));
const sbCore = { window: {}, Date, Math, Set, Object, Array, String, Number, RegExp };
sbCore.window = sbCore;
vm.createContext(sbCore);
vm.runInContext(coreJs, sbCore);
const coreMod = sbCore.EigoFlowEikenCore.create({
  $: () => null, el: () => ({}), saveData: () => {}, sfx: { tap: () => {} },
  soundAllowed: () => true, kmState: () => ({}), EK: {}
});
const sceneApi = sbCore.EigoFlowEikenScene;
const maskFn = s => String(s || "").replace(/<text\b[^>]*>[\s\S]*?<\/text>/gi, "");

// 1. train_board pre-answer: zero ★ / Left / Next / highlight; post-answer: ★ 次の電車
for (const falsyOrPre of [false, undefined, 0, "true"]) {
  const box = { innerHTML: "", dataset: {} };
  sceneApi.render(box, "train_board", falsyOrPre, maskFn);
  assert.ok(!box.innerHTML.includes("★"), `Pre-answer train_board must not contain ★ (arg=${falsyOrPre})`);
  assert.ok(!box.innerHTML.includes("発車済"), "Pre-answer train_board must not contain 発車済");
  assert.ok(!box.innerHTML.includes("#fef9c3"), "Pre-answer train_board must not highlight answer row");
  assert.equal(box.dataset.sceneRevealed, "0");
}
const boxPost = { innerHTML: "", dataset: {} };
sceneApi.render(boxPost, "train_board", true, maskFn);
assert.ok(boxPost.innerHTML.includes("★ 次の電車") && boxPost.innerHTML.includes("10:40"), "Post-answer train_board must highlight 10:40");
assert.equal(boxPost.dataset.sceneRevealed, "1");

// Fallback SVG must not leak Next: 10:40
const fallbackTrainSvg = coreMod.ekBuildSvgSceneBase("train_board");
assert.ok(!fallbackTrainSvg.includes("Next:") && !fallbackTrainSvg.includes("Left"), "Fallback train_board SVG must be neutral");

// 2. All visual-spoiler SVGs hidden before answer, revealed after answer
for (const key of ["scarf", "clock7", "clock2", "map_left", "tree_boy", "rain_umb", "bags"]) {
  const pre = { innerHTML: "", dataset: {} };
  sceneApi.render(pre, key, false, maskFn);
  assert.ok(!pre.innerHTML.includes("<svg"), `Pre-answer ${key} must hide visual-spoiler SVG`);
  const post = { innerHTML: "", dataset: {} };
  sceneApi.render(post, key, true, maskFn);
  assert.ok(post.innerHTML.includes("<svg"), `Post-answer ${key} must reveal SVG`);
}

// --- Part B: #380 moving/moved wrong-reason, focused explanation, no unrelated everyone chip, k3_5 unit ---
const diagJs = fs.readFileSync("js/kumon/app-diag-clinic.js", "utf8");
assert.ok(!diagJs.includes("進行形（be＋ing）または動名詞（〜ing）"), "#380: blind progressive/gerund template must be removed");
assert.ok(diagJs.includes("moving: 'moved'"), "#380: emotion participle pair contrast must exist");

const extraJs = fs.readFileSync("js/data/eiken-extra.js", "utf8");
assert.ok(extraJs.includes("moving＝「感動させる」（主語がモノ）／moved＝「感動した」（主語が人）"), "#380: ev3_43 exp must lead with moving/moved contrast");

// Verify p108BuildHiddenCoreBox does NOT attach unrelated "everyone" chip when missing ev3_43
const modalsJs = (fs.readFileSync("js/home/app-core-modals.js", "utf8") + '\n' + fs.readFileSync("js/home/core-logic-modal.js", "utf8"));
function makeEl(tag, props, ...children) {
  const node = { tag, props: props || {}, children: [], textContent: "" };
  for (const ch of children.flat()) {
    if (ch == null || ch === false) continue;
    if (typeof ch === "string" || typeof ch === "number") node.textContent += String(ch);
    else { node.children.push(ch); node.textContent += " " + (ch.textContent || ""); }
  }
  return node;
}
const sbModals = {
  window: {
    EIGO_FLOW_CORE_LOGIC: {
      GRAMMAR_CORES: [],
      PREPOSITION_CORES: [],
      VERB_CHARACTERS: [],
      findCoreByText: () => ({ grammar: [], preps: [], verbs: [] }),
      compareWrongVsRight: () => null,
      findWordEpisode: (txt) => /everyone/i.test(txt) ? [{ w: "everyone", ja: "みんな", root: "every + one", collocations: [] }] : []
    }
  },
  Date, Math, Set, Object, Array, String, Number, RegExp
};
sbModals.window.window = sbModals.window;
vm.createContext(sbModals);
vm.runInContext(modalsJs, sbModals);
const modalsMod = sbModals.window.EigoFlowCoreModals.create({
  el: makeEl, $: () => null, sfx: { tap: () => {} }, toast: () => {},
  soundAllowed: () => false, speakNow: () => {}, kmState: () => ({}),
  saveData: () => {}, p104RecordFsrs: () => ({}), p102OpenPronLabModal: () => {},
  p102DetectConnectedSpeech: () => [], EIKEN_EXAM_DATA: {}
});
const ev3_43 = {
  id: "ev3_43", _part: "vocab",
  q: "The movie was so (     ) that everyone cried.",
  opts: ["move", "moved", "moving", "moves"], ans: 2,
  full: "The movie was so moving that everyone cried.",
  exp: "moving＝「感動させる」（主語がモノ）／moved＝「感動した」（主語が人）。主語が映画（The movie）なので moving が正解。"
};
const hiddenOnMiss = modalsMod.p108BuildHiddenCoreBox(ev3_43, false, "moved");
assert.ok(!hiddenOnMiss || !String(hiddenOnMiss.textContent || "").includes("everyone"), "#380: miss on ev3_43 must not show unrelated everyone episode");

// Verify ekFindRelatedUnit maps ev3_43 to k3_5 (so~that), NOT k3_4 (関係代名詞・分詞)
const studyJs = (fs.readFileSync("js/eiken/app-eiken-study.js", "utf8") + '\n' + fs.readFileSync("js/eiken/eiken-answer-recorder.js", "utf8"));
const sbStudy = { window: {}, Date, Math, Set, Object, Array, String, Number, RegExp };
sbStudy.window = sbStudy;
vm.createContext(sbStudy);
vm.runInContext(studyJs, sbStudy);
const studyMod = sbStudy.window.EigoFlowEikenStudy.create({
  KUMON_UNITS: [
    { id: "k3_4", grade: "3", title: "Unit 3-4：関係代名詞（who/which/that）と分詞修飾" },
    { id: "k3_5", grade: "3", title: "Unit 3-5：間接疑問文・so〜that・重要熟語" }
  ],
  $: () => null, el: makeEl
});
const rel = studyMod.ekFindRelatedUnit("3", ev3_43);
assert.equal(rel && rel.id, "k3_5", `#380: ev3_43 should map to k3_5 (so~that), got ${rel && rel.id}`);

console.log("PASS: phase-294-listening-spoiler-and-explain-issue378-380");

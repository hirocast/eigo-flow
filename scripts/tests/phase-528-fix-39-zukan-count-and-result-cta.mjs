import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const unifySrc = load("js/home/numeric-display-unify.js");
const appSrc = load("js/app.js");
const roadmapSrc = load("js/step/step-roadmap.js");
const promoSrc = load("js/step/step-promotion.js");
const cssSrc = load("css/styles.css");
const swSrc = load("sw.js");

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 469, `version parity >= v469 required (sw=${swVer}, app=${appVer})`);

// 1. Home gallery button reads EigoFlowApp.kmState / localStorage even when global.kmState is undefined, and refreshes on re-run
const start = unifySrc.indexOf("if (body && !body.querySelector('.p439-open-gallery-btn') && doc.createElement)");
const end = unifySrc.indexOf("var vtPill = doc.getElementById", start);
assert.ok(start > 0 && end > start, "must locate gallery button builder in numeric-display-unify.js");
const snippet = unifySrc.slice(start, end);

let btnNode = null;
const storeJson = JSON.stringify({
  activeProfileId: "p1",
  profiles: { p1: { kumon: { kfArts: { a1: true, a2: true, a3: true, a4: true, a5: true, a6: true } } } },
});
const sandbox = {
  body: {
    querySelector: (sel) => (sel === ".p439-open-gallery-btn" ? btnNode : null),
    appendChild: (n) => { btnNode = n; },
  },
  doc: {
    createElement: (tag) => ({ tag, type: "", className: "", style: { cssText: "" }, textContent: "", onclick: null }),
    getElementById: () => null,
  },
  global: {
    localStorage: { getItem: (k) => (k === "eigo_flow_store_v1" ? storeJson : null) },
  },
  moved: 0,
};
vm.runInNewContext(snippet, sandbox);
assert.ok(btnNode, "gallery button must be created");
assert.equal(btnNode.textContent, "🎨 ごほうび図鑑を開く（6/144種）", "must read 6 unlocked arts from localStorage fallback");

// Re-run with updated EigoFlowApp.kmState() (7 arts) and confirm existing button refreshes
sandbox.global.EigoFlowApp = { kmState: () => ({ kfArts: { a1: true, a2: true, a3: true, a4: true, a5: true, a6: true, a7: true } }) };
vm.runInNewContext(snippet, sandbox);
assert.equal(btnNode.textContent, "🎨 ごほうび図鑑を開く（7/144種）", "existing gallery button must refresh count on re-render");

// 2. Direct gallery jump & unified 種 unit
assert.ok(appSrc.includes("if (stSec) stSec.hidden = true;") && appSrc.includes("if (galSec) galSec.hidden = false;"), "openPixelArtGallery must directly reveal #kfGallerySection");
assert.ok(roadmapSrc.includes("'図鑑 ' + snap.artDone + '種'"), "step-roadmap must use unified 種 unit for gallery count");

// 3. CSS prevents narrow-column clipping on .p310-miss-review-box inside .ek-breakdown
assert.ok(
  cssSrc.includes(".ek-breakdown > .p310-miss-review-box") && cssSrc.includes("grid-column: 1 / -1"),
  ".p310-miss-review-box must span full width inside .ek-breakdown"
);

// 4. Result details resets to closed (open = false) on new result screen instead of carrying over previous open state
const rStart = promoSrc.indexOf("function refineResultContainer(");
const rEnd = promoSrc.indexOf("function isMeaninglessWrongReasonText(", rStart);
assert.ok(rStart > 0 && rEnd > rStart, "must locate refineResultContainer");
const rSnippet = promoSrc.slice(rStart, rEnd);

function makeNode(tag, id, cls, text = "") {
  const classes = new Set(String(cls || "").split(/\s+/).filter(Boolean));
  const n = {
    tagName: tag.toUpperCase(),
    id: id || "",
    className: cls || "",
    textContent: text,
    hidden: false,
    open: false,
    dataset: {},
    style: { cssText: "" },
    children: [],
    parentNode: null,
    classList: { contains: (c) => classes.has(c) },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (x) => {
        for (const c of x.children || []) {
          const hit = sel.split(",").some((part) => {
            const p = part.trim();
            if (p.startsWith("#")) return c.id === p.slice(1);
            if (p.startsWith(".")) return String(c.className || "").split(/\s+/).includes(p.slice(1));
            return c.tagName === p.toUpperCase();
          });
          if (hit) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
  };
  return n;
}

const wrap = makeNode("div", "ekResultWrap", "");
const titleNode = makeNode("h2", "ekResTitle", "", "結果 1回目");
const acts = makeNode("div", "ekResActions", "");
acts.appendChild(makeNode("button", "", "btn primary", "▶ 間違えた1問だけリベンジ"));
acts.appendChild(makeNode("button", "", "btn soft", "📝 別の形式をえらぶ"));
const bd = makeNode("div", "ekResBreakdown", "", "ミス1問");
wrap.appendChild(titleNode);
wrap.appendChild(acts);
wrap.appendChild(bd);

const docMock = {
  getElementById: (id) => ({ ekResultWrap: wrap, ekResActions: acts, ekResBreakdown: bd }[id] || null),
  createElement: (tag) => makeNode(tag, "", ""),
};
const rCtx = { document: docMock, Array, String };
vm.runInNewContext(`${rSnippet}\nrefineResultContainer('ekResultWrap', 'ekResActions', ['ekResBreakdown']);`, rCtx);
const det = wrap.querySelector(".p141-result-details");
assert.ok(det, ".p141-result-details must be created");
assert.equal(det.open, false, "details must start closed");

// User opens details on Result 1, then Result 2 renders -> details must reset to closed
det.open = true;
titleNode.textContent = "結果 2回目";
vm.runInNewContext(`${rSnippet}\nrefineResultContainer('ekResultWrap', 'ekResActions', ['ekResBreakdown']);`, rCtx);
assert.equal(det.open, false, "details must reset to closed on a new result screen");

console.log("PASS: phase-528 gallery count sync, direct gallery jump, full-width miss review & result details reset verified");

#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

// Version check (sw/app match && >= 455)
const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 455, `expected version >= 455, got v${swVer}`);

function makeEl(tag, cls = "", text = "") {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    className: cls,
    id: "",
    textContent: text,
    style: { cssText: "" },
    dataset: {},
    hidden: false,
    open: false,
    children: [],
    parentNode: null,
    appendChild(c) {
      if (!c) return c;
      if (c.parentNode && Array.isArray(c.parentNode.children)) {
        const idx = c.parentNode.children.indexOf(c);
        if (idx >= 0) c.parentNode.children.splice(idx, 1);
      }
      c.parentNode = this;
      this.children.push(c);
      return c;
    },
    insertBefore(c, ref) {
      if (!c) return c;
      if (c.parentNode && Array.isArray(c.parentNode.children)) {
        const oi = c.parentNode.children.indexOf(c);
        if (oi >= 0) c.parentNode.children.splice(oi, 1);
      }
      c.parentNode = this;
      const ri = ref ? this.children.indexOf(ref) : -1;
      if (ri >= 0) this.children.splice(ri, 0, c);
      else this.children.push(c);
      return c;
    },
    querySelector(sel) {
      const clsName = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (clsName && String(ch.className || "").split(/\s+/).includes(clsName)) return ch;
          const sub = walk(ch);
          if (sub) return sub;
        }
        return null;
      };
      return walk(this);
    },
    querySelectorAll() { return []; },
    getAttribute() { return null; }
  };
  return node;
}

function loadPromo(ekExplainBox) {
  const ctx = {
    console, Date, Math, Array, Object, String, Number, Boolean, RegExp, Set,
    setTimeout: () => 0,
    clearTimeout: () => {},
    document: {
      getElementById: (id) => (id === "ekExplainBox" ? ekExplainBox : null),
      createElement: (tag) => makeEl(tag),
      querySelector: () => null,
      querySelectorAll: () => [],
      body: null,
      documentElement: null
    },
    window: null
  };
  ctx.window = ctx;
  vm.runInNewContext(read("js/step/step-promotion.js"), ctx, { filename: "js/step/step-promotion.js" });
  return ctx.EigoFlowHomeUx;
}

// Case 1: Correct answer folds idiom card, reasoning line, distractor-why, and hidden core into .p141-explain-more
{
  const box = makeEl("div");
  box.id = "ekExplainBox";
  const head = makeEl("div", "p268-result-heading", "⭕ 正解！");
  const body = makeEl("div", "p268-explain-body", "be good at 〜 で「〜が得意だ」を表します。");
  const idiom = makeEl("div", "answer-idiom-card", "📌 形ごと覚える表現：be good at 〜");
  const reason = makeEl("div", "answer-reasoning-line", "🧭 考え方の道筋：at は得意な対象の一点を指す");
  const dist = makeEl("div", "distractor-why-line", "❌ in：場所の中を表すのでNG");
  const core = makeEl("div", "p108-hidden-core-box", "コア解説");
  box.appendChild(head);
  box.appendChild(body);
  box.appendChild(idiom);
  box.appendChild(reason);
  box.appendChild(dist);
  box.appendChild(core);

  const api = loadPromo(box);
  api.refineAllWizardScreens();

  const more = box.querySelector(".p141-explain-more");
  assert.ok(more && more.tagName === "DETAILS", "correct answer must create .p141-explain-more");
  assert.equal(more.open, false, ".p141-explain-more must be collapsed by default");
  const moreBody = more.querySelector(".p141-explain-more-body");
  assert.ok(moreBody.children.includes(idiom), "idiom card must be folded on correct answer");
  assert.ok(moreBody.children.includes(reason), "reasoning line must be folded on correct answer");
  assert.ok(moreBody.children.includes(dist), "distractor-why must be folded on correct answer");
  assert.ok(moreBody.children.includes(core), "hidden-core box must be folded on correct answer");
  assert.ok(box.children.includes(head), "heading must remain directly visible");
  assert.ok(box.children.includes(body), "short explanation must remain directly visible");
  assert.ok(!box.children.includes(idiom), "idiom card must not stay outside details");
}

// Case 2: Late-injected idiom card & distractor-why after .p141-explain-more exists (even if hidden) get moved inside
{
  const box = makeEl("div");
  box.id = "ekExplainBox";
  const head = makeEl("div", "p268-result-heading", "⭕ ⚡ 4秒・スラスラ正解！");
  const btn = makeEl("button", "ek-explain-audio-btn", "🔊 英語を聞く");
  box.appendChild(head);
  box.appendChild(btn);

  const api = loadPromo(box);
  api.refineAllWizardScreens();

  const more = box.querySelector(".p141-explain-more");
  assert.ok(more, "initial .p141-explain-more created");
  more.hidden = true; // simulate cleanupEmptyExplainMore hiding button-only details

  const lateIdiom = makeEl("div", "answer-idiom-card", "📌 形ごと覚える表現：be good at 〜");
  const lateDist = makeEl("div", "distractor-why-line", "❌ on：接触を表すのでNG");
  box.insertBefore(lateIdiom, more);
  box.insertBefore(lateDist, more);

  api.refineAllWizardScreens();
  const moreBody = more.querySelector(".p141-explain-more-body");
  assert.equal(more.hidden, false, "details must unhide once substantive idiom/distractor details move inside");
  assert.ok(moreBody.children.includes(lateIdiom), "late idiom card must move into .p141-explain-more-body");
  assert.ok(moreBody.children.includes(lateDist), "late distractor-why must move into .p141-explain-more-body");
  assert.ok(!box.children.includes(lateIdiom), "late idiom card must not stay directly in box");
}

// Case 3: Wrong answer keeps idiom card and distractor-why directly visible outside details
{
  const box = makeEl("div");
  box.id = "ekExplainBox";
  const head = makeEl("div", "p268-result-heading", "❌ おしい！正解は 1番「at」だよ");
  const idiom = makeEl("div", "answer-idiom-card", "📌 形ごと覚える表現：be good at 〜");
  const dist = makeEl("div", "distractor-why-line", "❌ in：場所の中を表すのでNG");
  const core = makeEl("div", "p108-hidden-core-box", "コア解説");
  box.appendChild(head);
  box.appendChild(idiom);
  box.appendChild(dist);
  box.appendChild(core);

  const api = loadPromo(box);
  api.refineAllWizardScreens();

  assert.ok(box.children.includes(idiom), "wrong answer must keep idiom card visible");
  assert.ok(box.children.includes(dist), "wrong answer must keep distractor-why visible");
  const more = box.querySelector(".p141-explain-more");
  const moreBody = more.querySelector(".p141-explain-more-body");
  assert.ok(moreBody.children.includes(core), "core supplement still folds on wrong answer");
  assert.ok(!moreBody.children.includes(idiom), "wrong answer must not fold idiom card");
}

console.log("PASS: phase-513-fix-119-fold-detailed-explain-on-correct");

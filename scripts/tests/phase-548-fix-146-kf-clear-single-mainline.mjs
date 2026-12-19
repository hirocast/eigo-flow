import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const studyVocabSrc = read("js/vocab/study-vocab.js");
const css = read("css/styles.css");

function makeNode(tag, id) {
  const n = {
    tagName: tag.toUpperCase(),
    id: id || "",
    className: "",
    hidden: false,
    open: false,
    dataset: {},
    style: { cssText: "" },
    textContent: "",
    children: [],
    parentNode: null,
    parentElement: null,
    addEventListener() {},
    get firstElementChild() { return this.children[0] || null; },
    appendChild(c) {
      if (!c) return c;
      if (c.parentNode && Array.isArray(c.parentNode.children)) {
        const i = c.parentNode.children.indexOf(c);
        if (i >= 0) c.parentNode.children.splice(i, 1);
      }
      c.parentNode = this;
      c.parentElement = this;
      this.children.push(c);
      return c;
    },
    prepend(c) {
      if (!c) return c;
      if (c.parentNode && Array.isArray(c.parentNode.children)) {
        const i = c.parentNode.children.indexOf(c);
        if (i >= 0) c.parentNode.children.splice(i, 1);
      }
      c.parentNode = this;
      c.parentElement = this;
      this.children.unshift(c);
      return c;
    },
    querySelector() { return btnRow; },
  };
  return n;
}

const btnRow = makeNode("div", "kfClearRow");
const btnNextLevel = makeNode("button", "btnKfNextLevel");
const btnBridge = makeNode("button", "btnKfBridgeContinue");
const btnLobby = makeNode("button", "btnKfClearToLobby");
btnRow.appendChild(btnNextLevel);
btnRow.appendChild(btnBridge);
btnRow.appendChild(btnLobby);

const kfClear = makeNode("div", "kfClear");
const kfPlay = makeNode("div", "kfPlay");
kfPlay.hidden = true;
const kfClearMsg = makeNode("p", "kfClearMsg");
kfClearMsg.textContent = "初回 6/6問正解！";

const byId = { kfClear, kfPlay, kfClearMsg, btnKfNextLevel: btnNextLevel, btnKfBridgeContinue: btnBridge, btnKfClearToLobby: btnLobby };
const created = {};
const doc = {
  readyState: "complete",
  documentElement: { dataset: {} },
  getElementById: (id) => byId[id] || created[id] || null,
  createElement: (tag) => {
    const n = makeNode(tag, "");
    return new Proxy(n, {
      set(target, prop, val) {
        target[prop] = val;
        if (prop === "id" && val) created[val] = target;
        return true;
      },
    });
  },
  addEventListener() {},
};

const sb = {
  window: {},
  document: doc,
  MutationObserver: class { constructor() {} observe() {} },
  localStorage: { getItem: () => null, setItem: () => {} },
  setTimeout,
  clearTimeout,
  console,
  p116GetDailyPrintStats: () => ({ done: 1, goal: 5, nextNum: 2, completed: false }),
};
sb.window = sb;
vm.runInNewContext(studyVocabSrc, sb);

const moreDetails = created.p548KfMoreDetails;
const moreBody = created.p548KfMoreBody;
assert.ok(moreDetails && moreBody, "collapsed details wrapper must be created");
assert.equal(moreDetails.open, false, "secondary actions must start collapsed");
assert.equal(btnRow.firstElementChild, btnBridge, "Step 2 bridge button must be the sole visible primary button");

const foldedIds = moreBody.children.map((c) => c.id);
assert.ok(foldedIds.includes("btnKfNextPrint"), "secondary おすすめ本線 button must be folded during linked reading");
assert.ok(foldedIds.includes("btnKfNextLevel"), "next level button must be folded");
assert.ok(foldedIds.includes("btnKfClearToLobby"), "stage list button must be folded");
assert.ok(foldedIds.includes("btnKfClearGrowth"), "growth button must be folded");

assert.match(css, /#kfClearTitle,\s*#kfClearMsg\s*\{[^}]*word-break:\s*auto-phrase;[^}]*line-break:\s*strict;/s, "CSS must prevent mid-word Japanese breaks on #kfClearTitle/#kfClearMsg");

const swVer = read("sw.js").match(/CACHE_NAME\s*=\s*\x27eigo-flow-v(\d+)\x27/)?.[1];
const appVer = read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*\x27v(\d+)\x27/)?.[1];
assert.equal(swVer, appVer);
assert.ok(Number(swVer) >= 489);
const svBytes = fs.statSync(path.join(root, "js/vocab/study-vocab.js")).size;
assert.ok(svBytes < 81920, `study-vocab.js must stay < 80 KiB (got ${svBytes} B)`);

console.log(`PASS: phase-548-fix-146-kf-clear-single-mainline (v${swVer}, study-vocab=${svBytes}B, single CTA + collapsed secondary OK)`);

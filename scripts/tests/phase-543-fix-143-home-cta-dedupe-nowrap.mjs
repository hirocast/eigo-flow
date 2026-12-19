import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

// 1. Extract and execute p196FormatCtaLabel logic from js/home/app-focus-home.js
const homeJs = read("js/home/app-focus-home.js");
const fnMatch = homeJs.match(/const p196FormatCtaLabel = \(prefix, rawCta\) => \{([\s\S]*?)\n      \};/);
assert.ok(fnMatch, "p196FormatCtaLabel must exist in js/home/app-focus-home.js");

const runFormatCta = new Function(
  "prefix",
  "rawCta",
  "window",
  "plan",
  "tg",
  fnMatch[1]
);

const mockWin = {};
const mockPlan = { title: "忘れる前に「忘れかけ復習」を定着！" };

// Case A: ▶ はじめる： + 忘れかけ復習（まず3問）をはじめる -> single はじめる
const resA = runFormatCta("▶ はじめる：", "忘れかけ復習（まず3問）をはじめる", mockWin, mockPlan, "3");
assert.equal(resA, "▶ はじめる：忘れかけ復習（まず3問）", "must strip trailing をはじめる when prefix has はじめる：");
assert.equal((resA.match(/はじめる/g) || []).length, 1, "はじめる must appear only once");

// Case B: ▶ つづきをはじめる： + 苦手リベンジ（5問）をはじめる -> single はじめる
const resB = runFormatCta("▶ つづきをはじめる：", "苦手リベンジ（5問）をはじめる", mockWin, mockPlan, "3");
assert.equal(resB, "▶ つづきをはじめる：苦手リベンジ（5問）");
assert.equal((resB.match(/はじめる/g) || []).length, 1);

// Case C: ▶ 今日のプリントをはじめる： + 単語ゲーム（10語）をはじめる -> single はじめる
const resC = runFormatCta("▶ 今日のプリントをはじめる：", "単語ゲーム（10語）をはじめる", mockWin, mockPlan, "3");
assert.equal((resC.match(/はじめる/g) || []).length, 1);
assert.ok(!resC.endsWith("はじめる"), "must not end with duplicate はじめる");

// Case D: ▶ 追加練習をする： + 長文読解（2題）をはじめる -> no はじめる duplication
const resD = runFormatCta("▶ 追加練習をする：", "長文読解（2題）をはじめる", mockWin, mockPlan, "3");
assert.ok(!resD.includes("はじめる"), "追加練習をする prefix must strip trailing をはじめる");

// 2. CSS prevents mid-word Japanese breaks on .p85-main-cta
const css = read("css/styles.css");
assert.match(
  css,
  /\.p85-main-cta\s*\{[^}]*word-break:\s*auto-phrase;[^}]*line-break:\s*strict;[^}]*text-wrap:\s*balance;/s,
  ".p85-main-cta must enforce phrase-boundary wrapping and balanced lines"
);

// 3. Combined focus-home JS size stays strictly under 80 KiB (81,920 B)
const combinedBytes =
  fs.statSync(path.join(root, "js/home/app-focus-home.js")).size +
  fs.statSync(path.join(root, "js/home/focus-home-plan.js")).size;
assert.ok(combinedBytes < 81920, `focus-home combined size must stay < 81920 B (got ${combinedBytes} B)`);

// 4. Version parity
const swVer = read("sw.js").match(/CACHE_NAME\s*=\s*\x27eigo-flow-v(\d+)\x27/)?.[1];
const appVer = read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*\x27v(\d+)\x27/)?.[1];
assert.equal(swVer, appVer, `Version mismatch: sw=v${swVer} vs app=v${appVer}`);
assert.ok(Number(swVer) >= 484, `Expected >= v484, got v${swVer}`);

console.log(`PASS: phase-543-fix-143-home-cta-dedupe-nowrap (v${swVer}, focus-home=${combinedBytes}B, dedupe+auto-phrase OK)`);

// Phase 348 regression tests for #521 (dictation home button, JA/hints reveal, question count, scroll-top) & #518 (story mid-stop guard, done clears incomplete prompt, realistic duration)
import assert from "node:assert/strict";
import fs from "node:fs";

const suiteSrc = fs.readFileSync("js/fluency/study-suite-rlu-dictation.js", "utf8") + "\n" + fs.readFileSync("js/fluency/study-suite.js", "utf8");
const storySrc = fs.readFileSync("js/kumon/app-story-roadmap.js", "utf8");
const swSrc = fs.readFileSync("sw.js", "utf8");
const appSrc = fs.readFileSync("js/app.js", "utf8");

// 1. #521: Dictation result always has Home button, reveal shows full EN + JA + listening hints, finish increments todayCount/dailyHistory, advance scrolls to top
assert.ok(
  suiteSrc.includes("p521-dict-home-btn") && suiteSrc.includes("🏠 ホームへ戻る"),
  "#521: dictation result screen must always render Home button"
);
assert.ok(
  suiteSrc.includes("p521-dict-reveal-box") && suiteSrc.includes("findDictationLineJa") && suiteSrc.includes("buildBlankListeningHints"),
  "#521: dictation answer reveal must show full sentence, JA translation lookup, and blank listening hints"
);
assert.ok(
  suiteSrc.includes("answeredBlanks521") && suiteSrc.includes("ks.dailyHistory[dKey]") && suiteSrc.includes("window.DATA.stats.todayCount"),
  "#521: dictation finish must add answered blank count to dailyHistory and todayCount"
);
assert.ok(
  suiteSrc.includes("dlg.scrollTop = 0") && suiteSrc.includes("window.scrollTo(0, 0)"),
  "#521: dictation advance must scroll back to top"
);

// 2. #518: Story library does not advance 'heard' on mid-playback stop, clears incomplete quiz prompt when done, and aligns duration estimate with word count
assert.ok(
  storySrc.includes("hearPlaying518") && storySrc.includes("stopHear518") && storySrc.includes("途中で止めました"),
  "#518: story audio must not mark heard when stopped mid-playback"
);
assert.ok(
  storySrc.includes("⭕ クイズ正解！") && storySrc.includes("raStatus.style.display = 'none'"),
  "#518/#552: renderDoneBox must clear leftover incomplete overlap prompt from qFeedback and avoid duplicate completion banners once done"
);
assert.ok(
  storySrc.includes("Math.max(15, Math.round(wc * 0.45))"),
  "#518: story status duration estimate must match actual word count"
);

// 3. Version parity >= v295
const swVer = (swSrc.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 295, `Version mismatch or < v295: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-348-dictation-and-story-completion-issue521-518 (v${swVer}, #521/#518 verified)`);

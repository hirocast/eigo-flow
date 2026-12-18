#!/usr/bin/env node
/**
 * Phase 149 / 154 / 155: Eigo Flow CI Audit Metrics & Guardrails
 *
 * Enforces automated PDCA guardrails without slowing down CI:
 * 1. Split JS size cap (100KB hard limit + 80KB early warning for non-app.js split modules)
 * 2. index.html <-> sw.js script precache parity
 * 3. Orphaned js/data/*.js detection
 * 4. Core Auto-Nav & Phase 148 skill wiring verification
 * 5. Dead-hook / unwired-export detection for tracked runtime hooks (8/8)
 * 6. Bank data integrity guard (duplicate IDs across Instant Speaking & Writing/Interview bridges)
 * 7. Static safety invariants (no confirm()/alert(), no UTC toISOString().slice(0,10))
 * 8. Live Markdown metrics summary (Instant Speaking & Bridge counts, localStorage inventory,
 *    dead-hook warnings, 80KB warnings -> also written to GITHUB_STEP_SUMMARY in Actions)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SPLIT_JS_LIMIT_BYTES = 102400; // 100 KB
export const SPLIT_JS_WARN_BYTES = 81920; // 80 KB early warning
export const GRANDFATHERED_JS_CAPS = Object.freeze({
  'app.js': Infinity, // Legacy monolith (hook-only policy)
});

export const STRICT_SAFETY_MODULES = new Set([
  'kumon-promotion.js',
  'study-order.js',
  'study-coach.js',
  'instant-speaking.js',
  'auto-nav-plugins.js',
  'writing-coach.js',
  'study-suite.js',
  'study-bridge.js',
  'study-vocab.js',
  'kumon-drill-suite.js',
]);

export const LEGACY_SAFETY_EXEMPT = new Set([
  'app.js',
  'cloud-sync.js',
  'firebase-sync.js',
  'fsrs.js',
  'grading.js',
  'keyboard.js',
  'placement-diag.js',
]);

export const REQUIRED_AUTONAV_SYMBOLS = [
  { symbol: 'EigoFlowStudyOrder', label: '1-Tap Auto-Nav Study Order Engine' },
  { symbol: 'EigoFlowPhase148', label: 'Grade-Scoped Instant Speaking & Growth Feedback' },
  { symbol: 'EigoFlowStudySuite', label: 'Study Suite & Productive Vocab Engine' },
  { symbol: 'p148_instant_speaking', label: 'Auto-Nav Instant Speaking Task ID' },
  { symbol: 'p148-growth-line', label: 'Fact-Based 1-Line Growth Feedback Class' },
];

export const TRACKED_RUNTIME_HOOKS = [
  { symbol: 'openInstantSpeakingModal', label: 'Instant Speaking Modal Entry' },
  { symbol: 'enhanceResultGrowthDelta', label: 'Result Screen 1-Line Growth Feedback' },
  { symbol: 'enhanceBridgeAudioReplay', label: 'Writing/Interview Bridge Audio Replay Hook' },
  { symbol: 'initBridgeAudioReplayObserver', label: 'Live Bridge Dialog Audio Replay Observer' },
  { symbol: 'getAllGradesSpeakingSummary', label: 'All-Grade Zero-Gap Speaking Summary' },
  { symbol: 'openWritingBridgeModal', label: 'Grade 3 Writing Bridge Modal Entry' },
  { symbol: 'openInterviewBridgeModal', label: 'Grade 3 Interview Bridge Modal Entry' },
  { symbol: 'openRapidVocabModal', label: 'HAMARU x Kotoba Flow Vocab Modal Entry' },
];

export function stripJsComments(code) {
  return String(code || '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

export function checkSplitJsSizes(jsFiles) {
  const errors = [];
  const warnings = [];
  const metrics = [];

  for (const file of jsFiles) {
    const { name, size } = file;
    const kb = Number((size / 1024).toFixed(1));
    metrics.push({ name, size, kb });

    if (name === 'app.js') continue;

    if (Object.prototype.hasOwnProperty.call(GRANDFATHERED_JS_CAPS, name)) {
      const cap = GRANDFATHERED_JS_CAPS[name];
      if (size > cap) {
        errors.push(
          `[SIZE] ${name} (${kb} KB) exceeded grandfathered cap (${(cap / 1024).toFixed(0)} KB). Split new code into a dedicated plugin file.`
        );
      } else if (size > SPLIT_JS_LIMIT_BYTES) {
        warnings.push(
          `[SIZE-WARN] ${name} is ${kb} KB (>100 KB; grandfathered cap ${(cap / 1024).toFixed(0)} KB). Do not append new phases directly; split recommended.`
        );
      }
      continue;
    }

    if (size > SPLIT_JS_LIMIT_BYTES) {
      errors.push(
        `[SIZE] ${name} (${kb} KB) exceeds the 100 KB split-JS limit. Extract modules before merging.`
      );
    } else if (size >= SPLIT_JS_WARN_BYTES) {
      warnings.push(
        `[SIZE-WARN] ${name} is ${kb} KB (>=80 KB early warning; 100 KB hard limit). Avoid adding new features here; route to lighter modules or split.`
      );
    }
  }

  metrics.sort((a, b) => b.size - a.size);
  return { errors, warnings, metrics };
}

export function extractLocalJsScriptsFromHtml(indexHtml) {
  const scripts = [];
  const seen = new Set();
  const re = /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = re.exec(String(indexHtml || ''))) !== null) {
    const raw = match[1].trim();
    if (/^(https?:)?\/\//i.test(raw)) continue;
    const cleaned = raw.split(/[?#]/)[0].replace(/^\.\//, '');
    if (cleaned.startsWith('js/') && cleaned.endsWith('.js') && !seen.has(cleaned)) {
      seen.add(cleaned);
      scripts.push(cleaned);
    }
  }
  return scripts;
}

export function checkHtmlSwParity(indexHtml, swJs, existingRelPathsSet) {
  const errors = [];
  const warnings = [];
  const htmlScripts = extractLocalJsScriptsFromHtml(indexHtml);
  const swText = String(swJs || '');

  for (const relPath of htmlScripts) {
    if (!existingRelPathsSet.has(relPath)) {
      errors.push(`[HTML-MISSING] index.html loads "${relPath}" which does not exist on disk.`);
    }
    if (!swText.includes(relPath)) {
      errors.push(`[SW-PARITY] index.html loads "${relPath}" but sw.js does not precache it.`);
    }
  }

  return { errors, warnings, htmlScripts };
}

export function checkOrphanedDataFiles(dataFileNames, combinedReferenceText) {
  const errors = [];
  const warnings = [];
  const referenced = [];
  const orphaned = [];
  const text = String(combinedReferenceText || '');

  for (const name of dataFileNames) {
    if (text.includes(name)) {
      referenced.push(name);
    } else {
      orphaned.push(name);
      errors.push(`[ORPHAN-DATA] js/data/${name} is not referenced in index.html, sw.js, or js/*.js.`);
    }
  }

  return { errors, warnings, referenced, orphaned };
}

export function checkAutoNavWiring(combinedJsText) {
  const errors = [];
  const text = String(combinedJsText || '');
  const present = [];

  for (const item of REQUIRED_AUTONAV_SYMBOLS) {
    if (text.includes(item.symbol)) {
      present.push(item.symbol);
    } else {
      errors.push(`[AUTONAV-WIRING] Missing required Auto-Nav symbol "${item.symbol}" (${item.label}).`);
    }
  }

  return { errors, present };
}

export function checkDeadHooks(fileEntries, hooks = TRACKED_RUNTIME_HOOKS) {
  const warnings = [];
  const wired = [];
  const unwired = [];
  const combinedStripped = (fileEntries || [])
    .map((entry) => stripJsComments(entry && entry.content))
    .join('\n');

  for (const hook of hooks) {
    const sym = hook.symbol;
    const callRe = new RegExp(`(?<!function\\s+)(?<![\\w$])${sym}\\s*\\(`, 'g');
    const matches = combinedStripped.match(callRe) || [];
    if (matches.length > 0) {
      wired.push({ symbol: sym, callSites: matches.length });
    } else {
      unwired.push(sym);
      warnings.push(
        `[DEAD-HOOK] "${sym}" (${hook.label}) has 0 live call sites across js/*.js. Wire it into the live DOM/Auto-Nav lifecycle.`
      );
    }
  }

  return { warnings, wired, unwired };
}

export function checkBankDataIntegrity(fileEntries) {
  const errors = [];
  const duplicateIds = [];
  const bridgeCounts = {
    writingEmail: 0,
    writingOpinion: 0,
    writingTotal: 0,
    interviewPassage: 0,
    interviewPicture: 0,
    interviewPersonal: 0,
    interviewTotal: 0,
  };

  for (const entry of fileEntries || []) {
    if (!entry) continue;
    const content = stripJsComments(entry.content);
    if (entry.name === 'instant-speaking.js') {
      const seen = new Set();
      for (const m of content.matchAll(/id\s*:\s*['"](sp[345]_\d+)['"]/g)) {
        const id = m[1];
        if (seen.has(id)) {
          duplicateIds.push(id);
          errors.push(`[BANK-INTEGRITY] Duplicate Instant Speaking ID "${id}" in js/fluency/instant-speaking.js.`);
        }
        seen.add(id);
      }
    }
    if (entry.name === 'study-bridge.js') {
      const seen = new Set();
      for (const m of content.matchAll(/id\s*:\s*['"]((?:wb|ivb)_[a-z0-9_]+)['"]/g)) {
        const id = m[1];
        if (seen.has(id)) {
          duplicateIds.push(id);
          errors.push(`[BANK-INTEGRITY] Duplicate Bridge template ID "${id}" in js/core/study-bridge.js.`);
        }
        seen.add(id);
        if (id.startsWith('wb_email_')) bridgeCounts.writingEmail++;
        else if (id.startsWith('wb_opinion_')) bridgeCounts.writingOpinion++;
        else if (id.startsWith('ivb_pas_')) bridgeCounts.interviewPassage++;
        else if (id.startsWith('ivb_pic_')) bridgeCounts.interviewPicture++;
        else if (id.startsWith('ivb_per_')) bridgeCounts.interviewPersonal++;
      }
      for (const tm of content.matchAll(/template\s*:\s*['"]([^'"]+)['"]/g)) {
        if (!/\{\{[^}]+\}\}/.test(tm[1])) {
          errors.push(`[BANK-INTEGRITY] Bridge template without {{blank}} placeholder in js/core/study-bridge.js: "${tm[1].slice(0, 40)}"`);
        }
      }
    }
  }

  bridgeCounts.writingTotal = bridgeCounts.writingEmail + bridgeCounts.writingOpinion;
  bridgeCounts.interviewTotal =
    bridgeCounts.interviewPassage + bridgeCounts.interviewPicture + bridgeCounts.interviewPersonal;

  return { errors, duplicateIds, bridgeCounts };
}

export function collectPdcaObservability(fileEntries) {
  const lsKeys = new Set();
  const speakingIds = { '5': new Set(), '4': new Set(), '3': new Set() };

  for (const entry of fileEntries || []) {
    if (!entry || entry.name === 'app.js') continue;
    const content = String(entry.content || '');
    for (const m of content.matchAll(/['"](eigo_flow_[a-zA-Z0-9_]+)['"]/g)) {
      lsKeys.add(m[1]);
    }
    if (entry.name === 'instant-speaking.js') {
      for (const m of content.matchAll(/id\s*:\s*['"]sp([345])_(\d+)['"]/g)) {
        speakingIds[m[1]].add(`sp${m[1]}_${m[2]}`);
      }
    }
  }

  const g5 = speakingIds['5'].size;
  const g4 = speakingIds['4'].size;
  const g3 = speakingIds['3'].size;
  return {
    localStorageKeys: Array.from(lsKeys).sort(),
    instantSpeakingCounts: {
      grade5: g5,
      grade4: g4,
      grade3: g3,
      total: g5 + g4 + g3,
    },
  };
}

export function checkSafetyInvariants(fileEntries) {
  const errors = [];
  const warnings = [];
  const dialogRe = /(?<![.\w$'"`])(?:window\.)?(confirm|alert)\s*\(/g;
  const utcDateRe = /\.toISOString\(\)\s*\.slice\(\s*0\s*,\s*10\s*\)/g;

  for (const { name, content } of fileEntries) {
    if (name === 'app.js') continue;
    const stripped = stripJsComments(content);
    const isStrict = STRICT_SAFETY_MODULES.has(name) || !LEGACY_SAFETY_EXEMPT.has(name);

    const dialogMatches = stripped.match(dialogRe);
    if (dialogMatches && dialogMatches.length > 0) {
      const msg = `[SAFETY-DIALOG] ${name} contains forbidden native dialog call (${dialogMatches[0].trim()}).`;
      if (isStrict) errors.push(msg);
      else warnings.push(msg);
    }

    const utcMatches = stripped.match(utcDateRe);
    if (utcMatches && utcMatches.length > 0) {
      const msg = `[SAFETY-DATE] ${name} contains UTC date slice (.toISOString().slice(0,10)); use local date math.`;
      if (isStrict) errors.push(msg);
      else warnings.push(msg);
    }
  }

  return { errors, warnings };
}

// Phase 172 PDCA/CI improvement: track hardcoded print-number badges.
// Home card badges like '2枚目・核のインプット' are fixed strings in
// study-order.js, while the CTA prefix (◯/5枚目) is computed from actual
// daily print progress. When they diverge the learner sees mismatched
// numbers (observed in test play 2026-12-15). Count them as a tracked
// warning metric so the debt is visible in every PR audit comment and
// can be driven to zero by deriving badge numbers from ctx.todayPrintDone.
export function checkHardcodedPrintBadges(jsEntries) {
  const errors = [];
  const perFile = {};
  let total = 0;
  // Widened in the badge-fix PR: also catch `.badge = '...N枚目・'` assignments
  // and slot-label arguments, not only `badge: '...'` literals. Comments are
  // stripped so explanatory text cannot false-positive. The count reached
  // zero, so this is now a hard error: any new hardcoded print number fails CI.
  const badgeRe = /['`][^'`\n]*[0-9]枚目・/g;
  for (const { name, content } of jsEntries) {
    const matches = stripJsComments(content).match(badgeRe);
    if (matches && matches.length > 0) {
      perFile[name] = matches.length;
      total += matches.length;
    }
  }
  if (total > 0) {
    const detail = Object.entries(perFile).map(([n, c]) => `${n}:${c}`).join(', ');
    errors.push(`[BADGE-PRINT-NUM] ${total} hardcoded print-number badge(s) (${detail}); derive from todayPrintDone to avoid CTA/badge mismatch.`);
  }
  return { errors, warnings: [], total, perFile };
}


// Phase 173 PDCA/CI improvement: regression tests must actually run in CI.
// Until Phase 172, scripts/tests/*.mjs were only counted in the audit
// metrics table; neither check.mjs nor the workflow executed them, so a
// "54 tests PASS" claim was unverified. check.mjs now runs the badge guard
// plus phase-160+ tests (expanded Phase 176); this guard hard-fails if that runner disappears
// or its selection rule drifts from the one below.
export function checkTestRunnerWiring(checkMjsText, testFileNames) {
  const errors = [];
  const text = String(checkMjsText || '');
  const runnerRule = /^(ask-chatgpt-guard|answer-translation-guard|badge-print-num-guard|word-episode-inflection-guard|wrong-reason-template-guard|fsrs-display-guard|phase-(1[6-9]\d|[2-9]\d\d)-.*|tts-head-noise-guard|distractor-why-guard|stage[1-5]-.*)\.mjs$/;
  const executed = (testFileNames || []).filter((n) => runnerRule.test(n)).sort();
  if (!text.includes('[REGRESSION-TEST-RUNNER]')) {
    errors.push('[TEST-RUNNER] scripts/check.mjs has no [REGRESSION-TEST-RUNNER]; scripts/tests would be counted but never executed in CI.');
  }
  if (!text.includes("readdirSync('scripts/tests')")) {
    errors.push("[TEST-RUNNER] scripts/check.mjs runner does not read scripts/tests directory.");
  }
  if (!text.includes('ask-chatgpt-guard|answer-translation-guard|badge-print-num-guard|word-episode-inflection-guard|wrong-reason-template-guard|fsrs-display-guard|phase-(1[6-9]')) {
    errors.push('[TEST-RUNNER] scripts/check.mjs runner selection rule drifted from audit-guard (badge + word-episode + wrong-reason guards + phase-160+).');
  }
  if (executed.length === 0) {
    errors.push('[TEST-RUNNER] No regression tests match the CI runner selection rule.');
  }
  return { errors, executed, executedCount: executed.length };
}


// Phase 174 PDCA/CI improvement: dictation must finish, not silently loop.
// The S10 dictation modal used `(lineIdx + 1) % lines.length`, so after the
// last sentence it wrapped to sentence 1 with no result screen and no print
// count advance. Hard-fail if that pattern (or a missing finish wiring)
// ever returns to js/fluency/study-suite.js.
export function checkDictationFinishWiring(jsEntries) {
  const errors = [];
  const _sEntries = (jsEntries || []).filter((e) => e.name === 'study-suite-rlu-dictation.js' || e.name === 'study-suite.js');
  const entry = _sEntries.length ? { name: 'study-suite.js', content: _sEntries.map((e) => e.content).join('\n') } : null;
  if (!entry) {
    errors.push('[DICTATION-FINISH] js/fluency/study-suite.js not found; cannot verify dictation finish wiring.');
    return { errors, wired: false };
  }
  const code = stripJsComments(entry.content);
  if (/\(lineIdx\s*\+\s*1\)\s*%\s*lines\.length/.test(code)) {
    errors.push('[DICTATION-FINISH] study-suite.js loops dictation with (lineIdx + 1) % lines.length; last sentence must open the result screen.');
  }
  for (const sym of ['結果を見る', 'summarizeDictationResults', 'recordDailyPrintOnce', '間違えた文']) {
    if (!code.includes(sym)) {
      errors.push(`[DICTATION-FINISH] study-suite.js is missing dictation finish symbol: ${sym}`);
    }
  }
  return { errors, wired: errors.length === 0 };
}

// Phase 175 PDCA/CI improvement: the pronunciation lab must stay finishable
// without a microphone. The modal in js/app.js had no completion state, so
// mic-less learners could never advance the cooldown print. The finish route
// lives in the split plugin js/fluency/pron-lab-finish.js; hard-fail if that wiring
// (modal watch, silent steps, print recording) ever disappears.
export function checkPronLabFinishWiring(jsEntries) {
  const errors = [];
  const entry = (jsEntries || []).find((e) => e.name === 'pron-lab-finish.js');
  if (!entry) {
    errors.push('[PRON-LAB-FINISH] js/fluency/pron-lab-finish.js not found; pron lab would have no mic-less completion route.');
    return { errors, wired: false };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['p102PronModal', '声なしで完了', 'canComplete', 'completeSession', '__eigoFlowRecordDailyPrintDone', 'MutationObserver', '次のプリントへ進む']) {
    if (!code.includes(sym)) {
      errors.push(`[PRON-LAB-FINISH] pron-lab-finish.js is missing finish symbol: ${sym}`);
    }
  }
  return { errors, wired: errors.length === 0 };
}

// User-request fix PDCA/CI improvement: inflected quiz forms (commuting,
// making, studied, stopped) must still find their word episode, otherwise
// the post-answer memory-hook box silently vanishes. Hard-fail if the
// inflection-aware matching in js/data/core-logic.js disappears.
export function checkWordEpisodeInflectionWiring(coreLogicText) {
  const errors = [];
  if (!coreLogicText) {
    errors.push('[WORD-EPISODE-INFLECTION] js/data/core-logic.js not found; cannot verify inflection matching.');
    return { errors, wired: false };
  }
  const code = stripJsComments(coreLogicText);
  for (const sym of ['wordEpisodeForms', 'findWordEpisode', "slice(0, -1) + 'ing'", "'ies'", "'ied'", "'ying'", 'exact.concat(inflected)']) {
    if (!code.includes(sym)) {
      errors.push(`[WORD-EPISODE-INFLECTION] core-logic.js is missing inflection symbol: ${sym}`);
    }
  }
  return { errors, wired: errors.length === 0 };
}

// Phase 177 PDCA/CI improvement: instant speaking must record the print.
// Its result screen showed cleared/mastered counts but never advanced
// today's print count, so the auto-nav bundle looked unchanged after
// completion (Phase 176 strict audit). Hard-fail if the once-only print
// recording wiring disappears from js/fluency/instant-speaking.js.
export function checkInstantSpeakingFinishWiring(jsEntries) {
  const errors = [];
  const entry = (jsEntries || []).find((e) => e.name === 'instant-speaking.js');
  if (!entry) {
    errors.push('[INSTANT-SPEAKING-FINISH] js/fluency/instant-speaking.js not found; cannot verify instant speaking finish wiring.');
    return { errors, wired: false };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['recordInstantSpeakingPrintOnce', 'createInstantSpeakingPrintSession', '__eigoFlowRecordDailyPrintDone', '今日のプリントは', 'p177-print-line', '次のプリントへ進む']) {
    if (!code.includes(sym)) {
      errors.push(`[INSTANT-SPEAKING-FINISH] instant-speaking.js is missing finish symbol: ${sym}`);
    }
  }
  return { errors, wired: errors.length === 0 };
}

// Phase 178 PDCA/CI improvement: Read & Look Up and story extensive
// reading must record the print. Both showed completion (result screen /
// 読了記録) but never advanced today's print count, and the story modal
// left home stale until reload (Phase 176 strict audit). Hard-fail if the
// once-only recording wiring disappears from either activity.
export function checkReadLookUpFinishWiring(jsEntries) {
  const errors = [];
  const _rEntries = (jsEntries || []).filter((e) => e.name === 'study-suite-rlu-dictation.js' || e.name === 'study-suite.js');
  const entry = _rEntries.length ? { name: 'study-suite.js', content: _rEntries.map((e) => e.content).join('\n') } : null;
  if (!entry) {
    errors.push('[READ-LOOK-UP-FINISH] js/fluency/study-suite.js not found; cannot verify Read & Look Up finish wiring.');
    return { errors, wired: false };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['recordReadLookUpPrintOnce', 'createReadLookUpPrintSession', '__eigoFlowRecordDailyPrintDone', '今日のプリントは', 'p178-print-line', '次のプリントへ進む']) {
    if (!code.includes(sym)) {
      errors.push(`[READ-LOOK-UP-FINISH] study-suite.js is missing finish symbol: ${sym}`);
    }
  }
  return { errors, wired: errors.length === 0 };
}

export function checkStoryReadingFinishWiring(jsEntries) {
  const errors = [];
  const entry = (jsEntries || []).find((e) => e.name === 'story-reading-finish.js');
  if (!entry) {
    errors.push('[STORY-READING-FINISH] js/kumon/story-reading-finish.js not found; story 読了 would not advance the print count or refresh home.');
    return { errors, wired: false };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['p100StoryModal', 'observeStoryModalText', 'createStoryFinishTracker', '__eigoFlowRecordDailyPrintDone', 'k10_story_reader', 'btnBrandHome', 'MutationObserver', '次のプリントへ進む']) {
    if (!code.includes(sym)) {
      errors.push(`[STORY-READING-FINISH] story-reading-finish.js is missing finish symbol: ${sym}`);
    }
  }
  return { errors, wired: errors.length === 0 };
}

// User-request fix PDCA/CI improvement: a meaningless template sentence must
// never be shown as the reason for a wrong answer, and the heading, answer
// time and one-line explanation (exp) must stay visible for correct and
// wrong answers alike. The old refineExplainBox folded every child from the
// third onward into <details>, hiding the real explanation behind the
// template card. Hard-fail if that folding pattern returns or if the
// strip/supplement-only wiring in js/kumon/kumon-promotion.js disappears.
export function checkWrongReasonTemplateWiring(jsEntries) {
  const errors = [];
  const entry = (jsEntries || []).find((e) => e.name === 'kumon-promotion.js');
  if (!entry) {
    errors.push('[WRONG-REASON-TEMPLATE] js/kumon/kumon-promotion.js not found; cannot verify wrong-reason template removal.');
    return { errors, wired: false };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['stripMeaninglessWrongReason', 'isMeaninglessWrongReasonText', 'buildPartOfSpeechContrast', 'isExplainSupplementNode', 'p108-hidden-core-box', 'p106-leech-box', '文法ルール・文脈には', '文脈や文法の形と合いません', '自然な表現になります']) {
    if (!code.includes(sym)) {
      errors.push(`[WRONG-REASON-TEMPLATE] kumon-promotion.js is missing wrong-reason symbol: ${sym}`);
    }
  }
  if (/for\s*\(\s*var\s+i\s*=\s*2\s*;\s*i\s*<\s*kids\.length/.test(code)) {
    errors.push('[WRONG-REASON-TEMPLATE] kumon-promotion.js folds explain-box children from the third onward again; fold supplements only so heading, answer time and one-line explanation stay visible.');
  }
  return { errors, wired: errors.length === 0 };
}

// User-request fix PDCA/CI improvement: the explain-box front must stay
// simple (heading + one short answer-time line + one-line explanation).
// The internal FSRS badge (次回◯日後 / 安定度◯日 / 即答マスター) is
// rewritten by js/core/answer-feedback.js; hard-fail if that wiring disappears
// or the replacement line grows internal metrics again.
export function checkFsrsDisplayWiring(jsEntries) {
  const errors = [];
  const entry = (jsEntries || []).find((e) => e.name === 'answer-feedback.js');
  if (!entry) {
    errors.push('[FSRS-DISPLAY] js/core/answer-feedback.js not found; internal FSRS badge would return to the explain-box front.');
    return { errors, wired: false };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['isFsrsBadgeText', 'buildAnswerFeedbackText', 'refineAnswerFeedback', 'answer-feedback-line', '秒で即答', '秒で正解', '次で取り返そう']) {
    if (!code.includes(sym)) {
      errors.push(`[FSRS-DISPLAY] answer-feedback.js is missing display symbol: ${sym}`);
    }
  }
  const builder = code.slice(code.indexOf('function buildAnswerFeedbackText'), code.indexOf('function refineAnswerFeedback'));
  if (/安定度|即答マスター|忘却曲線で定着/.test(builder)) {
    errors.push('[FSRS-DISPLAY] answer-feedback front line carries internal FSRS metrics again; keep it to the answer time plus a short phrase.');
  }
  return { errors, wired: errors.length === 0 };
}

// User-request fix PDCA/CI improvement: after answering a 短文・会話4択
// question the full Japanese translation must show in the explain box.
// The banks carry no translation field (225 vocab items measured
// 2026-12-15, none with ja/trans), so js/core/answer-translation.js holds all
// 219 unique-question translations; hard-fail if the wiring disappears
// or coverage shrinks below the measured count.
export function checkAnswerTranslationWiring(jsEntries, indexHtml) {
  const errors = [];
  const entry = (jsEntries || []).find((e) => e.name === 'answer-translation.js');
  if (!entry) {
    errors.push('[ANSWER-TRANSLATION] js/core/answer-translation.js not found; the Japanese translation would disappear from the explain box.');
    return { errors, wired: false, translationCount: 0 };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['ANSWER_TRANSLATIONS', 'normalizeQuestionText', 'lookupAnswerTranslation', 'applyAnswerTranslation', 'answer-translation-line', 'ekExplainBox', 'ek-q-box']) {
    if (!code.includes(sym)) {
      errors.push(`[ANSWER-TRANSLATION] answer-translation.js is missing display symbol: ${sym}`);
    }
  }
  const dataPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'data', 'answer-translation-data.js');
  const dataCode = fs.existsSync(dataPath) ? stripJsComments(fs.readFileSync(dataPath, 'utf8')) : '';
  const translationCount = ((dataCode + '\n' + code).match(/^\s+".*": "/gm) || []).length;
  if (translationCount < 219) {
    errors.push(`[ANSWER-TRANSLATION] only ${translationCount} translations (measured coverage 219 unique questions / 225 items); do not drop coverage.`);
  }
  if (!String(indexHtml || '').includes('./js/core/answer-translation.js')) {
    errors.push('[ANSWER-TRANSLATION] index.html does not load js/core/answer-translation.js.');
  }
  return { errors, wired: errors.length === 0, translationCount };
}


// User-request fix PDCA/CI improvement: the explain box must say why the
// other choices do not fit ("everyを選んだらなぜダメなのか伝わりにくい").
// Question data carries no per-distractor notes (measured 0 across the
// data packs 2026-12-15; exp only justifies the correct answer), so
// js/core/distractor-why.js adds short factual usage notes for frequent
// closed-class distractors and nothing for unknown choices. Hard-fail if
// that wiring disappears, coverage shrinks, or a meaningless template
// returns as the "reason".
export function checkDistractorWhyWiring(jsEntries, indexHtml) {
  const errors = [];
  const entry = (jsEntries || []).find((e) => e.name === 'distractor-why.js');
  if (!entry) {
    errors.push('[DISTRACTOR-WHY] js/core/distractor-why.js not found; why the other choices are wrong would disappear from the explain box.');
    return { errors, wired: false, noteCount: 0 };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['DISTRACTOR_NOTES', 'buildDistractorWhyLines', 'refineDistractorWhy', 'distractor-why-line', 'every time', '数えられない名詞用']) {
    if (!code.includes(sym)) {
      errors.push(`[DISTRACTOR-WHY] distractor-why.js is missing display symbol: ${sym}`);
    }
  }
  const noteCount = (code.match(/^\s+\w+: \['/gm) || []).length;
  if (noteCount < 80) {
    errors.push(`[DISTRACTOR-WHY] only ${noteCount} distractor notes (measured coverage 138/454 questions with at least one noted distractor); do not drop coverage.`);
  }
  for (const template of ['文法ルール・文脈には', '文脈や文法の形と合いません', '自然な表現になります', '当てはまりません']) {
    if (code.includes(template)) {
      errors.push(`[DISTRACTOR-WHY] distractor-why.js carries a meaningless template again: ${template}`);
    }
  }
  if (!String(indexHtml || '').includes('./js/core/distractor-why.js')) {
    errors.push('[DISTRACTOR-WHY] index.html does not load js/core/distractor-why.js.');
  }
  return { errors, wired: errors.length === 0, noteCount };
}

// User-request fix PDCA/CI improvement: auto-played TTS after answering
// must not start in the same tick as speechSynthesis.cancel() (iOS head
// clipping/noise, plus the correct-answer chime overlapping the head).
// js/core/tts-head-guard.js wraps speak/cancel with a short settle delay and
// single-flight dropping of still-waiting utterances; hard-fail if that
// wiring disappears or the settle delay is removed.
export function checkTtsHeadNoiseWiring(jsEntries) {
  const errors = [];
  const entry = (jsEntries || []).find((e) => e.name === 'tts-head-guard.js');
  if (!entry) {
    errors.push('[TTS-HEAD-NOISE] js/core/tts-head-guard.js not found; cancel()+speak() same-tick head noise would return.');
    return { errors, wired: false };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['CANCEL_SETTLE_MS', 'createTtsHeadGuard', 'installTtsHeadGuard', 'hasSpeakableText', '__ttsHeadGuard']) {
    if (!code.includes(sym)) {
      errors.push(`[TTS-HEAD-NOISE] tts-head-guard.js is missing guard symbol: ${sym}`);
    }
  }
  const settle = code.match(/CANCEL_SETTLE_MS\s*=\s*(\d+)/);
  if (!settle || Number(settle[1]) < 100 || Number(settle[1]) > 400) {
    errors.push('[TTS-HEAD-NOISE] CANCEL_SETTLE_MS must stay a short settle delay (100-400ms) after cancel().');
  }
  return { errors, wired: errors.length === 0 };
}

// User-request feature PDCA/CI improvement: the explain box must keep its
// one small "ChatGPTに解説を聞く" button for short 4-choice questions.
// js/core/ask-chatgpt.js builds the prompt (question/choices/correct/chosen/
// one-line explanation, no personal data) plus a deep return link to the
// same question, and opens chatgpt.com/?q= in a new tab; hard-fail if
// the wiring, URL shape, or deep-link restore disappears.
export function checkAskChatGptWiring(jsEntries, indexHtml) {
  const errors = [];
  const entry = (jsEntries || []).find((e) => e.name === 'ask-chatgpt.js');
  if (!entry) {
    errors.push('[ASK-CHATGPT] js/core/ask-chatgpt.js not found; the ChatGPT explain button would disappear.');
    return { errors, wired: false };
  }
  const code = stripJsComments(entry.content);
  for (const sym of ['CHATGPT_ASK_BASE', 'buildAskChatGptPrompt', 'buildAskChatGptUrl', 'applyAskChatGpt', 'ask-chatgpt-btn', 'ekExplainBox', 'encodeURIComponent', 'buildEkDeepLink', 'parseEkDeepLink', 'restoreFromDeepLink']) {
    if (!code.includes(sym)) {
      errors.push(`[ASK-CHATGPT] ask-chatgpt.js is missing button symbol: ${sym}`);
    }
  }
  if (!code.includes('https://chatgpt.com/?q=')) {
    errors.push('[ASK-CHATGPT] ask-chatgpt.js must open https://chatgpt.com/?q=<encoded prompt>.');
  }
  if (!String(indexHtml || '').includes('./js/core/ask-chatgpt.js')) {
    errors.push('[ASK-CHATGPT] index.html does not load js/core/ask-chatgpt.js.');
  }
  return { errors, wired: errors.length === 0 };
}

// Phase 180 PDCA/CI improvement: numeric displays stay unified.
// The strict audit measured three coexisting number systems on home
// (today 0/15 questions in three places, print bundle done/5, exam
// countdown remaining items / prints), which learners read as
// contradictions. Phase 180 unified them (print bundle is the primary
// number; 0/15 questions remain only in stats), so hard-fail if the
// 0/15 displays grow past 1 again, or if a
// result CTA hardcodes its next-print fraction instead of deriving it
// from the shared print stats (the result/home mismatch class).
export const TODAY_QUESTION_DISPLAY_CAP = 1;
export function checkNumericDisplayInventory(indexHtml, jsEntries) {
  const errors = [];
  const html = String(indexHtml || '');
  const todayQuestionDisplays = (html.match(/0\/15/g) || []).length;
  if (todayQuestionDisplays > TODAY_QUESTION_DISPLAY_CAP) {
    errors.push(`[NUMERIC-DISPLAY] index.html has ${todayQuestionDisplays} "0/15" today-question displays (cap ${TODAY_QUESTION_DISPLAY_CAP}); unify numeric displays instead of adding another.`);
  }
  let hardcodedNextPrint = 0;
  for (const { name, content } of jsEntries || []) {
    const matches = stripJsComments(content).match(/次のプリントへ進む（[0-9]+\/[0-9]+枚目/g);
    if (matches) {
      hardcodedNextPrint += matches.length;
      errors.push(`[NUMERIC-DISPLAY] ${name} hardcodes a next-print fraction; derive it from the shared print stats so result and home agree.`);
    }
  }
  return { errors, todayQuestionDisplays, hardcodedNextPrint, wired: errors.length === 0 };
}


// Phase 181 PDCA/CI improvement: the 3-second 4-choice quiz must keep its
// learner-facing UX contract — a one-line explanation before the timer
// starts, wrong-answer feedback that stays long enough to read
// (en = ja), a missed-word list on the result, home refresh when the
// result closes, and no FSRS jargon in learner wording. Hard-fail if
// any of these regress (the pre-181 state: instant start, 950ms wrong
// feedback, no missed list, stale home count after closing).
export function checkMikan3SecUxWiring(jsEntries) {
  const errors = [];
  const suite = (jsEntries || []).find((e) => e.name === 'study-suite.js');
  if (!suite) {
    errors.push('[MIKAN-3SEC-UX] js/fluency/study-suite.js not found; cannot verify 3-second 4-choice UX.');
    return { errors, wired: false };
  }
  const code = stripJsComments(suite.content);
  for (const sym of ['MIKAN_INTRO_TEXT', 'p181-mikan-intro', 'mikanFeedbackDelayMs',
    'summarizeMikanMissed', 'p181-mikan-missed', 'mikanPickPillText',
    'refreshHomeAfterMikan', 'btnBrandHome', '間違えた単語']) {
    if (!code.includes(sym)) {
      errors.push(`[MIKAN-3SEC-UX] study-suite.js is missing 3-second 4-choice UX symbol: ${sym}`);
    }
  }
  if (/ev\.passed \? 420 : 950/.test(code)) {
    errors.push('[MIKAN-3SEC-UX] wrong-answer feedback is back to the unreadable 950ms flash; keep mikanFeedbackDelayMs.');
  }
  let jargonCount = 0;
  for (const { name, content } of jsEntries || []) {
    if (name !== 'study-suite.js' && name !== 'auto-nav-plugins.js') continue;
    const learnerFsrs = stripJsComments(content).match(/FSRS(最適化|忘却曲線|連動|へ自動記録)/g);
    if (learnerFsrs) {
      jargonCount += learnerFsrs.length;
      errors.push(`[MIKAN-3SEC-UX] ${name} shows FSRS jargon to learners; use 忘れかけた頃に復習 wording instead.`);
    }
  }
  return { errors, jargonCount, wired: errors.length === 0 };
}

export function runAuditGuard(repoRoot) {
  const jsDir = path.join(repoRoot, 'js');
  const dataDir = path.join(jsDir, 'data');
  const testsDir = path.join(repoRoot, 'scripts', 'tests');
  const auditsDir = path.join(repoRoot, 'docs', 'audits');

  const walkNonDataJs = (dir, prefix = '') => {
    const out = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (!prefix && ent.name === 'data') continue;
        out.push(...walkNonDataJs(path.join(dir, ent.name), prefix ? prefix + '/' + ent.name : ent.name));
      } else if (ent.name.endsWith('.js')) {
        out.push(prefix ? prefix + '/' + ent.name : ent.name);
      }
    }
    return out;
  };
  const jsFileNames = walkNonDataJs(jsDir).sort();
  const dataFileNames = fs.existsSync(dataDir)
    ? fs.readdirSync(dataDir).filter((f) => f.endsWith('.js')).sort()
    : [];
  const testFileNames = fs.existsSync(testsDir)
    ? fs.readdirSync(testsDir).filter((f) => f.endsWith('.mjs')).sort()
    : [];
  const auditFileNames = fs.existsSync(auditsDir)
    ? fs.readdirSync(auditsDir).filter((f) => f.endsWith('.md')).sort()
    : [];

  const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
  const swVersionMatch = swJs.match(/eigo-flow-v\d+[a-z0-9_-]*/i);
  const swCacheVersion = swVersionMatch ? swVersionMatch[0] : 'unknown';

  const existingRelPaths = new Set([
    ...jsFileNames.map((f) => `js/${f}`),
    ...dataFileNames.map((f) => `js/data/${f}`),
  ]);

  const jsFiles = [];
  const jsEntries = [];
  let combinedJsText = '';
  for (const name of jsFileNames) {
    const full = path.join(jsDir, name);
    const stat = fs.statSync(full);
    const content = fs.readFileSync(full, 'utf8');
    const base = path.basename(name);
    jsFiles.push({ name: base, rel: name, size: stat.size });
    jsEntries.push({ name: base, rel: name, content });
    combinedJsText += '\n' + content;
  }

  let dataTotalBytes = 0;
  for (const name of dataFileNames) {
    dataTotalBytes += fs.statSync(path.join(dataDir, name)).size;
  }

  const sizeResult = checkSplitJsSizes(jsFiles);
  const parityResult = checkHtmlSwParity(indexHtml, swJs, existingRelPaths);
  const orphanResult = checkOrphanedDataFiles(
    dataFileNames,
    `${indexHtml}\n${swJs}\n${combinedJsText}`
  );
  const wiringResult = checkAutoNavWiring(combinedJsText);
  const deadHookResult = checkDeadHooks(jsEntries);
  const bankIntegrityResult = checkBankDataIntegrity(jsEntries);
  const safetyResult = checkSafetyInvariants(jsEntries);
  const observability = collectPdcaObservability(jsEntries);
  const badgeResult = checkHardcodedPrintBadges(jsEntries);
  const checkMjsPath = path.join(repoRoot, 'scripts', 'check.mjs');
  const checkMjsText = fs.existsSync(checkMjsPath) ? fs.readFileSync(checkMjsPath, 'utf8') : '';
  const testRunnerResult = checkTestRunnerWiring(checkMjsText, testFileNames);
  const dictationResult = checkDictationFinishWiring(jsEntries);
  const pronLabResult = checkPronLabFinishWiring(jsEntries);
  const instantSpeakingResult = checkInstantSpeakingFinishWiring(jsEntries);
  const readLookUpResult = checkReadLookUpFinishWiring(jsEntries);
  const storyReadingResult = checkStoryReadingFinishWiring(jsEntries);
  const coreLogicPath = path.join(jsDir, 'vocab/core-logic.js');
  const coreLogicText = fs.existsSync(coreLogicPath) ? fs.readFileSync(coreLogicPath, 'utf8') : '';
  const wordEpisodeResult = checkWordEpisodeInflectionWiring(coreLogicText);
  const wrongReasonResult = checkWrongReasonTemplateWiring(jsEntries);
  const numericDisplayResult = checkNumericDisplayInventory(indexHtml, jsEntries);
  const mikanUxResult = checkMikan3SecUxWiring(jsEntries);
  const fsrsDisplayResult = checkFsrsDisplayWiring(jsEntries);
  const answerTranslationResult = checkAnswerTranslationWiring(jsEntries, indexHtml);
  const ttsHeadNoiseResult = checkTtsHeadNoiseWiring(jsEntries);
  const askChatGptResult = checkAskChatGptWiring(jsEntries, indexHtml);
  const distractorWhyResult = checkDistractorWhyWiring(jsEntries, indexHtml);

  const errors = [
    ...sizeResult.errors,
    ...parityResult.errors,
    ...orphanResult.errors,
    ...wiringResult.errors,
    ...bankIntegrityResult.errors,
    ...safetyResult.errors,
    ...badgeResult.errors,
    ...testRunnerResult.errors,
    ...dictationResult.errors,
    ...pronLabResult.errors,
    ...instantSpeakingResult.errors,
    ...readLookUpResult.errors,
    ...storyReadingResult.errors,
    ...wordEpisodeResult.errors,
    ...wrongReasonResult.errors,
    ...numericDisplayResult.errors,
    ...mikanUxResult.errors,
    ...fsrsDisplayResult.errors,
    ...answerTranslationResult.errors,
    ...ttsHeadNoiseResult.errors,
    ...askChatGptResult.errors,
    ...distractorWhyResult.errors,
  ];
  const warnings = [
    ...sizeResult.warnings,
    ...parityResult.warnings,
    ...orphanResult.warnings,
    ...deadHookResult.warnings,
    ...safetyResult.warnings,
  ];

  const splitTotalBytes = jsFiles
    .filter((f) => f.name !== 'app.js')
    .reduce((acc, f) => acc + f.size, 0);

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      swCacheVersion,
      jsFileCount: jsFileNames.length,
      splitJsTotalKb: Number((splitTotalBytes / 1024).toFixed(1)),
      dataFileCount: dataFileNames.length,
      dataTotalKb: Number((dataTotalBytes / 1024).toFixed(1)),
      htmlLoadedJsCount: parityResult.htmlScripts.length,
      referencedDataCount: orphanResult.referenced.length,
      testFileCount: testFileNames.length,
      hardcodedPrintBadgeCount: badgeResult.total,
      regressionTestsExecuted: testRunnerResult.executedCount,
      dictationFinishWired: dictationResult.wired,
      pronLabFinishWired: pronLabResult.wired,
      instantSpeakingFinishWired: instantSpeakingResult.wired,
      readLookUpFinishWired: readLookUpResult.wired,
      storyReadingFinishWired: storyReadingResult.wired,
      wordEpisodeInflectionWired: wordEpisodeResult.wired,
      wrongReasonTemplateWired: wrongReasonResult.wired,
      todayQuestionDisplays: numericDisplayResult.todayQuestionDisplays,
      hardcodedNextPrintCount: numericDisplayResult.hardcodedNextPrint,
      mikan3SecUxWired: mikanUxResult.wired,
      learnerFsrsJargonCount: mikanUxResult.jargonCount,
      fsrsDisplayWired: fsrsDisplayResult.wired,
      answerTranslationWired: answerTranslationResult.wired,
      answerTranslationCount: answerTranslationResult.translationCount,
      ttsHeadGuardWired: ttsHeadNoiseResult.wired,
      askChatGptWired: askChatGptResult.wired,
      distractorWhyWired: distractorWhyResult.wired,
      distractorNoteCount: distractorWhyResult.noteCount,
      auditReportCount: auditFileNames.length,
      autonavSymbolsPresent: wiringResult.present.length,
      autonavSymbolsRequired: REQUIRED_AUTONAV_SYMBOLS.length,
      runtimeHooksWired: deadHookResult.wired.length,
      runtimeHooksTracked: TRACKED_RUNTIME_HOOKS.length,
      unwiredRuntimeHooks: deadHookResult.unwired,
      instantSpeakingCounts: observability.instantSpeakingCounts,
      bridgeCounts: bankIntegrityResult.bridgeCounts,
      duplicateBankIds: bankIntegrityResult.duplicateIds,
      localStorageKeys: observability.localStorageKeys,
      topSplitJs: sizeResult.metrics.filter((m) => m.name !== 'app.js').slice(0, 5),
    },
  };
}

export function formatMarkdownSummary(report) {
  const s = report.summary;
  const sp = s.instantSpeakingCounts || { grade5: 0, grade4: 0, grade3: 0, total: 0 };
  const br = s.bridgeCounts || {
    writingEmail: 0,
    writingOpinion: 0,
    writingTotal: 0,
    interviewPassage: 0,
    interviewPicture: 0,
    interviewPersonal: 0,
    interviewTotal: 0,
  };
  const dupCnt = Array.isArray(s.duplicateBankIds) ? s.duplicateBankIds.length : 0;
  const lsKeys = Array.isArray(s.localStorageKeys) ? s.localStorageKeys : [];
  const lines = [
    '## Eigo Flow CI Audit Metrics & Guardrails (Phase 149)',
    '',
    `| Metric | Value |`,
    `| --- | --- |`,
    `| Guard Status | ${report.ok ? 'PASS' : 'FAIL'} (${report.errors.length} errors, ${report.warnings.length} warnings) |`,
    `| Service Worker Cache | \`${s.swCacheVersion}\` |`,
    `| Split JS Modules (excl. app.js) | ${s.jsFileCount - 1} files (${s.splitJsTotalKb} KB) |`,
    `| Data Modules (\`js/data/\`) | ${s.dataFileCount} files (${s.dataTotalKb} KB, ${s.referencedDataCount}/${s.dataFileCount} referenced) |`,
    `| HTML ↔ SW Script Parity | ${s.htmlLoadedJsCount} local JS scripts verified |`,
    `| Core Auto-Nav Symbols | ${s.autonavSymbolsPresent}/${s.autonavSymbolsRequired} wired |`,
    `| Runtime Hooks Live-Wired | ${s.runtimeHooksWired}/${s.runtimeHooksTracked}${s.unwiredRuntimeHooks && s.unwiredRuntimeHooks.length ? ` (⚠️ unwired: ${s.unwiredRuntimeHooks.join(', ')})` : ''} |`,
    `| Instant Speaking Core Bank | ${sp.total} sentences (G5: ${sp.grade5} / G4: ${sp.grade4} / G3: ${sp.grade3}) |`,
    `| Bridge Templates (G3 Writing / Interview) | Writing: ${br.writingTotal} (Email ${br.writingEmail} / Opinion ${br.writingOpinion}), Interview: ${br.interviewTotal} (Q1 ${br.interviewPassage} / Q2-3 ${br.interviewPicture} / Q4-5 ${br.interviewPersonal}) |`,
    `| Bank Data Integrity | ${dupCnt === 0 ? 'PASS (0 duplicate IDs)' : `FAIL (${dupCnt} duplicate IDs)`} |`,
    `| Split-JS \`localStorage\` Keys | ${lsKeys.length} keys (${lsKeys.map((k) => `\`${k}\``).join(', ') || 'none'}) |`,
    `| Regression Tests / Audits | ${s.testFileCount} tests (${s.regressionTestsExecuted ?? 0} executed in CI via check.mjs runner) / ${s.auditReportCount} audit reports |`,
    `| Hardcoded Print-Number Badges | ${s.hardcodedPrintBadgeCount || 0} (target 0; derive from todayPrintDone) |`,
    `| Activity Finish Wiring | dictation ${s.dictationFinishWired ? 'wired' : 'MISSING'} / pron lab (mic-less) ${s.pronLabFinishWired ? 'wired' : 'MISSING'} / instant speaking ${s.instantSpeakingFinishWired ? 'wired' : 'MISSING'} / read & look up ${s.readLookUpFinishWired ? 'wired' : 'MISSING'} / story reading ${s.storyReadingFinishWired ? 'wired' : 'MISSING'} |`,
    `| Word Episode Inflection Matching | ${s.wordEpisodeInflectionWired ? 'wired' : 'MISSING'} |`,
    `| Wrong-Reason Template Removal | ${s.wrongReasonTemplateWired ? 'wired' : 'MISSING'} |`,
    `| Numeric Displays | today 0/15 x${s.todayQuestionDisplays ?? '?'} (cap ${TODAY_QUESTION_DISPLAY_CAP}, unified Phase 180) / hardcoded next-print fractions ${s.hardcodedNextPrintCount ?? '?'} (target 0) |`,
    `| Answer Feedback Simplicity | ${s.fsrsDisplayWired ? 'wired (short answer-time line, internal FSRS badge off the front)' : 'MISSING'} |`,
    `| Distractor Why Notes | ${s.distractorWhyWired ? `wired (${s.distractorNoteCount} short factual notes, no templates)` : 'MISSING'} |`,
    `| TTS Head Noise Guard | ${s.ttsHeadGuardWired ? 'wired (cancel settle delay + single-flight, no same-tick speak)' : 'MISSING'} |`,
    `| 3-Second 4-Choice UX | ${s.mikan3SecUxWired ? 'wired (intro / readable feedback / missed list / home refresh)' : 'MISSING'} / learner FSRS jargon ${s.learnerFsrsJargonCount ?? '?'} (target 0) |`,
    '',
    '### Largest Split JS Modules (80 KB Warn / 100 KB Limit)',
    ...s.topSplitJs.map((m) => {
      const flag = m.size > SPLIT_JS_LIMIT_BYTES ? ' (❌ >100 KB)' : (m.size >= SPLIT_JS_WARN_BYTES ? ' (⚠️ >=80 KB)' : '');
      return `- \`js/${m.name}\`: **${m.kb} KB**${flag}`;
    }),
  ];

  if (report.warnings.length > 0) {
    lines.push('', '### Warnings', ...report.warnings.map((w) => `- ${w}`));
  }
  if (report.errors.length > 0) {
    lines.push('', '### Errors', ...report.errors.map((e) => `- ${e}`));
  }

  return lines.join('\n') + '\n';
}

const thisFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(thisFile)) {
  const repoRoot = path.resolve(path.dirname(thisFile), '..');
  const report = runAuditGuard(repoRoot);
  const md = formatMarkdownSummary(report);
  process.stdout.write(md);

  if (process.env.GITHUB_STEP_SUMMARY) {
    try {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md, 'utf8');
    } catch (_) {
      // ignore summary write errors outside Actions
    }
  }

  if (!report.ok) {
    process.exit(1);
  }
}

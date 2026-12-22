#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(process.cwd());
const recSrc = fs.readFileSync(path.join(root, 'js/eiken/eiken-answer-recorder.js'), 'utf8');

// Verify no nested 「長文「...」」 template remains
assert.ok(!recSrc.includes('`長文「${'), 'Must not wrap passageTitle in nested 長文「...」');
assert.ok(recSrc.includes('_p664PassageOkCount'), 'Must track per-passage correct count for varied praise');

// Extract p643GetTopicLabel & p586PraiseText block and run in VM
const startIdx = recSrc.indexOf('const p643GetTopicLabel = () => {');
const endIdx = recSrc.indexOf('const p586OkSavedNotice =');
assert.ok(startIdx > 0 && endIdx > startIdx, 'Must locate p643GetTopicLabel..p586PraiseText block');
const snippet = recSrc.slice(startIdx, endIdx);

function runPraise(item, ekState, opts = {}) {
  const ctx = {
    app: { EK: ekState, DATA: { settings: {} } },
    item,
    isOk: opts.isOk !== false,
    conqueredNowTotal: opts.conqueredNowTotal || 0,
    p617ScriptAssisted: false,
    ekFindRelatedUnit: null
  };
  vm.runInNewContext(`${snippet}\nthis._out = { lbl: p586ConcreteLabel, praise: p586PraiseText };`, ctx);
  return ctx._out;
}

// 1. Passage title with 【掲示板】 prefix is cleaned without mid-word truncation or nested 「「
const ek = { grade: '3', reviewMode: false, _p586OkStreak: 1 };
const itemBase = { _part: 'reading', passageTitle: '【掲示板】City Library New Rules', opts: ['A'], ans: 0 };

const r1 = runPraise(itemBase, ek);
assert.equal(r1.lbl, 'City Library New Rules', 'Title should strip 【掲示板】 and keep full words intact');
assert.ok(!r1.praise.includes('「長文「'), 'Praise must not have nested 「長文「');
assert.ok(!r1.praise.includes('Ne」'), 'Praise must not truncate mid-word');
assert.ok(r1.praise.includes('City Library New Rules'), 'Praise should include clean passage title');

// 2. Q2 and Q3 on the same passage vary praise text instead of repeating identically
ek._p586OkStreak = 2;
const r2 = runPraise(itemBase, ek);
ek._p586OkStreak = 3;
const r3 = runPraise(itemBase, ek);
assert.notEqual(r1.praise, r2.praise, 'Q1 and Q2 praise on same passage must differ');
assert.notEqual(r2.praise, r3.praise, 'Q2 and Q3 praise on same passage must differ');
assert.notEqual(r1.praise, r3.praise, 'Q1 and Q3 praise on same passage must differ');

// 3. Long passage title trims cleanly at word boundary (no mid-word cut)
const ekLong = { grade: '3', reviewMode: false, _p586OkStreak: 1 };
const rLong = runPraise({ _part: 'reading', passageTitle: '【メール】A Wonderful Summer Trip to Kyoto with My Family', opts: ['A'], ans: 0 }, ekLong);
assert.ok(rLong.lbl.endsWith('…'), 'Long title should end with ellipsis');
assert.ok(rLong.lbl.length <= 29, 'Long title label should stay compact');
assert.ok(!/T…$|Tr…$|Tri…$/.test(rLong.lbl), 'Long title must not cut mid-word');

console.log('PASS phase-664-reading-praise-no-truncation');

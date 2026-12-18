#!/usr/bin/env node
// Phase 184: 数字整理と表示統一 (2026-12-16)
// - 試験日逆算中は5枚基準を出さず逆算目安を主表示。6/5・7枚目連番なし
// - 前進%・残り総枚数は折りたたみ詳細へ。計算コードは残す
// - 残日数はローカル日付0時差で統一。苦手1回正解は「克服1回目」
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const focus = read('js/home/app-focus-home.js');
const promo = read('js/kumon/kumon-roadmap.js') + '\n' + read('js/kumon/kumon-promotion.js');
const roadmap = read('js/kumon/app-story-roadmap.js');
const study = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
const growth = read('js/fluency/app-fluency-growth.js');
const unify = read('js/home/numeric-display-unify.js');

// 1. Reverse-calc mode hides the 5-print baseline on home
assert.ok(focus.includes('computePerfectMasteryPrintPlan'), 'home must read reverse plan');
assert.ok(focus.includes('reverseActive ? null : p116BuildPrintStackBar'), 'print stack bar hidden in reverse mode');
assert.ok(focus.includes('試験日逆算の目安'), 'reverse quota is the main today display');
assert.ok(focus.includes('今日は終了'), 'completed state main button is 今日は終了');
assert.ok(focus.includes('追加で練習する'), 'extra practice folded into details');
assert.ok(!focus.includes('枚目をすすめる'), 'no 7枚目-style serial CTA');
assert.ok(focus.includes('Math.min(p116PrintStats.done, todayGoal)'), 'today count capped at goal (no 6/5)');

// 2. Competing numbers folded, calculation kept
assert.ok(promo.includes('p184-numeric-details'), 'numeric details fold exists');
assert.ok(promo.includes('くわしい数字を見る'), 'fold summary present');
assert.ok(promo.includes('満点合格まで：あと約'), 'remaining-prints calculation text kept in fold');
assert.ok(promo.includes('computePerfectMasteryPrintPlan'), 'plan calculation kept');
assert.ok(!promo.includes('head.appendChild(pctEl)'), '前進% pill not on home front');
assert.ok(!promo.includes('card.appendChild(nextLine)'), 'next-milestone prints not on home front');

// 3. Days-left unified to local-midnight difference
assert.ok(roadmap.includes('Math.round((examMid - todayMid) / 86400000)'), 'roadmap days-left unified');
assert.ok(!roadmap.includes('new Date(2027, 0, 15, 9, 0, 0)'), 'no hardcoded 9am exam date (31日ズレ)');
assert.ok(!roadmap.includes('全範囲100%完了'), 'no 全範囲100% claim');
assert.ok(promo.includes('Math.round((examMid - todayMid) / 86400000)'), 'promo days-left same formula');

// 4. One correct answer is not 完全マスター; compact conquer banner (#588); duplicate banner removed
assert.ok(study.includes('✨ 苦手克服 計'), 'conquer banner is compact (#588)');
assert.ok(!study.includes('完全マスター'), 'eiken-study must not say 完全マスター');
assert.ok(!growth.includes('ek-revenge-banner'), 'duplicate revenge banner removed');
assert.ok(growth.includes('nsRecordOvercome(1)'), 'overcome counting kept');

// 5. Numeric unify caps overflow
assert.ok(unify.includes('今日の目安クリア'), 'overflow pill capped');
assert.ok(!unify.includes("done + '/' + goal + '枚）'"), 'no 6/5 pill text');

console.log('PASS: phase-184-numeric-display-cleanup (逆算目安主表示・5枚基準非表示・競合数字折りたたみ・残日数統一・克服1回目)');

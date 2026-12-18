#!/usr/bin/env node
// Issue #135: 無意味テンプレートNG説明の除去＋不正解時の「正解！」誤表示修正
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
assert.ok(read('index.html').includes('js/core/wrong-reason-fix.js'), 'index loads plugin');
assert.ok(read('sw.js').includes('./js/core/wrong-reason-fix.js'), 'sw precaches plugin');

const sandbox = { console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('js/core/wrong-reason-fix.js'), sandbox);
const api = sandbox.EigoFlowWrongReasonFix;
assert.ok(api, 'api exported');

// 再現: 間接疑問文のテンプレート文
const template = '選んだ『is the station』は文脈・文法に当てはまりません。正解『the station is』を入れて文全体（Could you tell me where the station is?）を音読して定着させよう！';
assert.ok(api.isTemplateWrongReasonText(template), 'template detected');
const parsed = api.parseChosenCorrect(template);
assert.equal(parsed.chosen, 'is the station');
assert.equal(parsed.correct, 'the station is');
const note = api.buildWordOrderExplanation(parsed.chosen, parsed.correct);
assert.ok(note.includes('主語＋動詞'), 'indirect-question word order explained: ' + note);
assert.ok(note.includes('質問の語順'), 'why chosen form is wrong explained');

// 判定できない場合は説明を捏造しない
assert.equal(api.buildWordOrderExplanation('much', 'several'), '');
assert.equal(api.buildWordOrderExplanation('is happy', 'was happy'), '');
// 実説明はテンプレート扱いしない
assert.ok(!api.isTemplateWrongReasonText('疑問詞の後ろは主語＋動詞の語順です。'));

// answer-feedback: 不正解見出し＋比較カードの⭕で正解扱いしない
const fb = read('js/core/answer-feedback.js');
assert.ok(fb.includes('Issue #135'), 'feedback fix present');
assert.ok(!fb.includes("if (/⭕/.test(text)) isOk = true;"), 'old loose ⭕判定 removed');
const fbSandbox = { console };
fbSandbox.window = fbSandbox;
fbSandbox.globalThis = fbSandbox;
vm.createContext(fbSandbox);
vm.runInContext(fb, fbSandbox);
const build = fbSandbox.EigoFlowAnswerFeedback.buildAnswerFeedbackText;
assert.equal(build({ isOk: false, elapsedMs: 15600 }), '⏱️ 15.6秒で回答。次で取り返そう！');
assert.equal(build({ isOk: true, elapsedMs: 15600 }), '⏱️ 15.6秒で正解！');

console.log('PASS: phase-186-issue135-wrong-reason (テンプレート除去・間接疑問の語順説明・不正解表示)');

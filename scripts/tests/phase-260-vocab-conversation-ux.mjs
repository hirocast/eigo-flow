import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const coreJs = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-core.js'), 'utf8');
const runJs = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8');
const fhJs = fs.readFileSync(path.join(root, 'js/home/app-focus-home.js'), 'utf8');
const g5Js = fs.readFileSync(path.join(root, 'js/fluency/app-g5-talk.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const runBytes = fs.statSync(path.join(root, 'js/eiken/app-eiken-run.js')).size;

assert.ok(runBytes < 81920, `app-eiken-run.js must stay < 80KB (got ${runBytes})`);
assert.ok(coreJs.includes("startEikenPart('vocab', null, { batchSize: 10 })"), 'Eiken menu vocab must launch 10-question batch');
assert.ok(coreJs.includes("startEikenPart('order', null, { batchSize: 10 })"), 'Eiken menu order must launch 10-question batch');
assert.ok(coreJs.includes('収録${(d.vocab || []).length}問・練習${mv.length}問'), 'Eiken menu vocab must show both total and playable counts');
assert.ok(coreJs.includes("partKey === 'vocab' && !weakIdsOverride && queue.length >= 3") && coreJs.includes('queue.splice(1, 0, dlgItem)'), 'vocab batch must surface A/B dialogue within first 3 questions');
assert.ok(fhJs.includes('onclick: actions.vocabBatch || actions.vocab') && fhJs.includes('onclick: actions.orderBatch || actions.order'), 'G3 sprint card must launch 10-question batch');
assert.ok(runJs.includes('p260-vocab-idk-btn'), 'vocab stage must include 分からない button');
assert.ok(runJs.includes('🔊 再生中: ${obj.t}'), 'order chip tap must show speaking indicator');
assert.ok(!indexHtml.includes('**4往復の英会話**') && g5Js.includes(".replace(/\\*\\*/g, '')"), 'basic conversation must strip/remove raw ** markdown');

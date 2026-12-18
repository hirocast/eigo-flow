import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const coreJs = (fs.readFileSync(path.join(root, 'js/eiken/app-eiken-core.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/eiken/eiken-svg-scenes.js'), 'utf8'));
const runJs = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8');
const stJs = (fs.readFileSync(path.join(root, 'js/eiken/app-eiken-study.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/eiken/eiken-answer-recorder.js'), 'utf8'));
const kcJs = fs.readFileSync(path.join(root, 'js/kumon/app-kumon-core.js'), 'utf8');
const fhJs = fs.readFileSync(path.join(root, 'js/home/app-focus-home.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const runBytes = fs.statSync(path.join(root, 'js/eiken/app-eiken-run.js')).size;

assert.ok(runBytes < 81920, `app-eiken-run.js must stay < 80KB (got ${runBytes})`);
assert.ok(stJs.includes('ksRev.revengeFixedToday') && coreJs.includes('p261GetRevengeFixedTodayMap'), 'same-day instant-revenge fixed IDs must be tracked and excluded from same-day new sheets');
assert.ok((fhJs.includes('getRevengeFixedTodayMap') || (fhJs.includes('buildWeakRevengeQueue') && coreJs.includes('p261GetRevengeFixedTodayMap'))) && kcJs.includes('_p261RefreshPlan'), 'p116RunNextPrint must refresh plan and exclude revengeFixedToday');
assert.ok(coreJs.includes('即時100点リベンジ') && runJs.includes('🔁 リベンジ ${revIdx}/${revTot}問'), 'revenge progress and result-screen revenge trigger must stay wired');
assert.ok(runJs.includes('window._p259.savePartResume()') && fhJs.includes('p261-home-resume-card') && coreJs.includes('p261ResumePartFromSnapshot'), 'mid-session sheet progress must auto-save and show 1-tap home resume');
assert.ok(coreJs.includes("weakIdsOverride ? `🔥 英検${app.ekGrade}級 苦手リベンジ"), 'weakIdsOverride must preserve 苦手リベンジ title');
assert.ok(indexHtml.includes('id="appBootLoading"'), 'index.html must include boot loading indicator');

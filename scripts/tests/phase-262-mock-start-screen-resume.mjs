import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const erJs = fs.readFileSync(path.join(root, 'js/eiken/app-exam-rehearsal.js'), 'utf8');
const runJs = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/eiken/app-eiken-finish.js'), 'utf8');
const fhJs = fs.readFileSync(path.join(root, 'js/home/app-focus-home.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/home/app-focus-home-cards.js'), 'utf8');
const runBytes = fs.statSync(path.join(root, 'js/eiken/app-eiken-run.js')).size;

assert.ok(runBytes < 81920, `app-eiken-run.js must stay < 80KB (got ${runBytes})`);
assert.ok(erJs.includes('p262-mock-start-card') && erJs.includes('模試をはじめる') && erJs.includes('やめておく'), 'mock start must show confirmation screen before timer starts');
assert.ok(erJs.includes('途中でやめても、続きから再開できます') && erJs.includes('採点は最後にまとめて出ます'), 'mock start screen must explain resume and end-of-test grading');
assert.ok(runJs.includes("sr262.hidden = !!(app.EK.kind === 'mock' && !app.EK.submitted)"), 'mock stage must hide static 0/0 score display before submit');
assert.ok(runJs.includes('window._p242PausedMock = app.EK; stopEikenTimer();'), 'home button during mock must save paused mock state');
assert.ok(fhJs.includes('p262-home-mock-resume') && fhJs.includes('模試の続きがあります'), 'home must show paused mock resume banner');

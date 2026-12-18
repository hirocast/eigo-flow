// Phase 242 (v193) regression guard: #193 mock guide/grade chip, #194 mock leave modal/resume, #191 story direct open & sticky finish
import assert from 'node:assert/strict';
import fs from 'node:fs';

const coreJs = fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8');
const rehJs = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const homeJs = fs.readFileSync('js/home/app-focus-home.js', 'utf8') + '\n' + fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const storyJs = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
const css = fs.readFileSync('css/styles.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

// #193: Mock role guides & Grade 5 no-reading explanation + grade-matched mock chip
assert.ok(coreJs.includes('p242-mock-role'), 'Compact mock role guide must exist');
assert.ok(rehJs.includes('p242-mock-role-full'), 'Full mock role guide must exist');
assert.ok(rehJs.includes('5級は本番規定どおり長文読解なし'), 'Grade 5 full mock must explain no reading section');
assert.ok(homeJs.includes("'data-mock-grade': tg"), 'Home sub-tool mock chip must match current target grade');

// #194: In-app confirmation modal on mock exit + pause/resume (no native confirm/alert)
assert.ok(runJs.includes('dlgConfirmLeaveMock'), 'Mock leave confirmation modal must exist');
assert.ok(runJs.includes('btnMockStay') && runJs.includes('btnMockPauseLeave') && runJs.includes('btnMockDiscardLeave'), 'Leave mock modal must offer stay/pause/discard actions');
assert.ok(coreJs.includes('ekMockResumeBanner'), 'Paused mock resume banner must exist on Eiken menu');
assert.ok(coreJs.includes('p242-mock-note'), 'Mock pause/weak-list note must exist near start button');
assert.ok(!/\b(?:window\.)?(?:confirm|alert)\s*\(/.test(runJs), 'app-eiken-run.js must not use native confirm/alert');

// #191: Direct open next unread story from Home, collapsible tools, sticky finish panel
assert.ok(storyJs.includes('opts && opts.openList'), 'Story modal must open next unread story directly unless openList is true');
assert.ok(homeJs.includes('openStoryLibrary(tg, { openList: true })'), 'Drawer library button must open list explicitly');
assert.ok(storyJs.includes('p242-story-tools') && storyJs.includes('p242StoryTools'), 'Secondary story tools must be collapsed inside details');
assert.ok(css.includes('#p178StoryFinishPanel') && css.includes('position: sticky'), 'Story finish panel must be sticky at bottom');

// Version parity
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 193, 'SW and app.js version must match and be >= v193');

console.log('PASS: phase-242-mock-story-ux.mjs');

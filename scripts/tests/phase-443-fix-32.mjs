import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const story = fs.readFileSync(path.join(root, 'js/kumon/app-story-roadmap.js'), 'utf8');
const typingUi = fs.readFileSync(path.join(root, 'js/core/app-typing-ui.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// #32: Story modal pushes history state and closes cleanly on popstate without exiting app
assert.ok(story.includes("history.pushState({ eigoModal: 'p100StoryModal' }"), 'story modal must push history state on open');
assert.ok(story.includes("window.addEventListener('popstate', onStoryPop)"), 'story modal must listen to popstate');
assert.ok(story.includes("window.removeEventListener('popstate', onStoryPop)"), 'story modal must clean up popstate listener on close');

// #32: Dialogs push history state and global popstate closes open dialog instead of exiting
assert.ok(typingUi.includes('history.pushState({ eigoDlg: id }'), 'openDlg must push history state');
assert.ok(typingUi.includes("document.querySelector('dialog[open]')"), 'popstate must close open dialog first');

// Version parity >= v387
const swM = sw.match(/eigo-flow-v(\d+)/);
const appM = app.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 387, 'sw/app version parity >= v387');

console.log('phase-443-fix-32: PASS');

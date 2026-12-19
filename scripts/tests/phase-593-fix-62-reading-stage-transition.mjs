import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const slashSrc = fs.readFileSync(path.join(repoRoot, 'js/vocab/reading-slash-flow.js'), 'utf8');
const runSrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-run.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');

// 1. Version parity >= v533 & size caps
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 533, 'sw/app version parity >= v533');
assert.ok(Buffer.byteLength(slashSrc, 'utf8') < 81920, 'reading-slash-flow.js must stay < 80 KiB');
assert.ok(Buffer.byteLength(runSrc, 'utf8') < 81920, 'app-eiken-run.js must stay < 80 KiB');

// 2. Behavioral VM test: buildReadingFlowPanels().setSpeedVisible() hides/reveals speed button while keeping slash toggle visible
function makeNode(tag, attrs = {}, kids = []) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    hidden: Boolean(attrs.hidden),
    style: { cssText: attrs.style || '' },
    dataset: {},
    children: [],
    textContent: '',
    addEventListener() {},
    appendChild(c) { if (c != null) this.children.push(c); return c; },
    append(...list) { list.forEach((c) => { if (c != null) this.children.push(c); }); },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (sel.startsWith('#') && n.id === sel.slice(1)) out.push(n);
        (n.children || []).forEach(walk);
      };
      walk(this);
      return out;
    }
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class' || k === 'style') continue;
    node[k] = v;
  }
  kids.flat().forEach((c) => {
    if (typeof c === 'string') node.textContent += c;
    else if (c && typeof c === 'object') node.children.push(c);
  });
  return node;
}

const sb = {
  document: { createElement: (t) => makeNode(t) },
  localStorage: { getItem: () => null, setItem: () => {} },
  Date,
  Math,
  console
};
sb.window = sb;
vm.runInNewContext(slashSrc, sb);

const passageEl = makeNode('DIV');
const panels = sb.EigoFlowReadingSlashFlow.buildReadingFlowPanels(
  { passageId: 'p_593_test', grade: '3', passage: 'Ken goes to school every morning with his sister. They like reading books.' },
  passageEl,
  {
    el: (tag, attrs, ...kids) => makeNode(tag, attrs || {}, kids),
    kmState: () => ({}),
    saveData: () => {},
    sfx: { tap() {} }
  }
);

assert.equal(typeof panels.setSpeedVisible, 'function', 'buildReadingFlowPanels must return setSpeedVisible()');
const slashBtn = panels.slashBar.querySelectorAll('#p657SlashToggleBtn')[0];
const speedBtn = panels.slashBar.querySelectorAll('#p657SpeedBtn')[0];
assert.ok(slashBtn && speedBtn, 'slash toggle and speed button must exist');

panels.setSpeedVisible(false);
assert.equal(speedBtn.hidden, true, 'setSpeedVisible(false) must hide speed-reading button before answering');
assert.equal(panels.speedStatus.hidden, true, 'setSpeedVisible(false) must hide speed status before answering');
assert.equal(slashBtn.hidden, false, 'slash toggle button must stay visible during question stage');

panels.setSpeedVisible(true);
assert.equal(speedBtn.hidden, false, 'setSpeedVisible(true) must reveal speed-reading button after answering');
assert.equal(panels.speedStatus.hidden, false, 'setSpeedVisible(true) must reveal speed status after answering');

// 3. Verify app-eiken-run.js wires 3-stage state transition (#62)
assert.ok(runSrc.includes('p593-reading-step-bar'), 'reading view must render 1-line stage progress bar');
assert.ok(runSrc.includes('p593-reading-finish-stage'), 'reading view must wrap read-aloud tools in post-answer finish stage');
assert.ok(runSrc.includes('readingFinishStage593.hidden = !answered593;'), 'read-aloud finish stage must stay hidden until answered');
assert.ok(runSrc.includes('flowPanels402.setSpeedVisible(answered593);'), 'speed-reading button must stay hidden until answered');
assert.ok(runSrc.includes('if (bridgePanel) bridgePanel.hidden = !hold;'), 'prep bridge panel must only show during prep stage');
assert.ok(runSrc.includes('if (flowPanels402.flowBar) flowPanels402.flowBar.hidden = !hold;'), 'short-slash flowBar must only show during prep stage');

console.log('PASS: phase-593-fix-62-reading-stage-transition');

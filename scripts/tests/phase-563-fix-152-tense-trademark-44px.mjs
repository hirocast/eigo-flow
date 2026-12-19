import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const tenseSrc = fs.readFileSync(path.join(repoRoot, 'js/vocab/app-tense-master.js'), 'utf8');
const slashSrc = fs.readFileSync(path.join(repoRoot, 'js/vocab/reading-slash-flow.js'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 504, 'sw/app versions must match and be >= v504');

function parseMinHeight(styleStr) {
  const m = String(styleStr || '').match(/min-height\s*:\s*(\d+)px/i);
  return m ? Number(m[1]) : 0;
}

function makeNode(tag, attrs = {}, children = []) {
  const n = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    style: { cssText: attrs.style || '' },
    textContent: '',
    dataset: {},
    children: [],
    appendChild(c) { if (c) this.children.push(c); return c; },
    replaceChildren(...items) {
      this.children = [];
      for (const it of items) if (it) this.children.push(it);
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (node) => {
        if (!node || !node.children) return;
        for (const ch of node.children) {
          if (sel === 'summary' && ch.tagName === 'SUMMARY') out.push(ch);
          else if (sel.startsWith('#') && ch.id === sel.slice(1)) out.push(ch);
          else if (sel.startsWith('.') && String(ch.className || '').split(/\s+/).includes(sel.slice(1))) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    }
  };
  for (const ch of children) {
    if (typeof ch === 'string') n.textContent += ch;
    else if (ch) n.children.push(ch);
  }
  return n;
}

// 1. Verify app-tense-master.js: neutral grammar unit list summary & 44px unit button
assert.ok(tenseSrc.includes('`📖 ${g}級 文法単元一覧（${doneUnits}/${units.length}単元クリア・各単元へ入る）`'), 'grammar unit summary uses neutral grade wording');
assert.ok(!/📖\s*英検/.test(tenseSrc), 'app-tense-master must not include trademark in summary');
const unitBtnMatch = tenseSrc.match(/p131-open-unit-btn[\s\S]{0,200}btn\.style\.cssText\s*=\s*'([^']+)'/);
assert.ok(unitBtnMatch && parseMinHeight(unitBtnMatch[1]) >= 44, 'p131-open-unit-btn must have min-height >= 44px');

// 2. Runtime verification for reading-slash-flow.js toolbar buttons (#p657SlashToggleBtn, #p657SpeedBtn)
const sb = {
  document: { createElement: (t) => makeNode(t) },
  localStorage: { getItem: () => null, setItem: () => {} },
  console
};
sb.window = sb;
vm.runInNewContext(slashSrc, sb);
assert.ok(sb.EigoFlowReadingSlashFlow && typeof sb.EigoFlowReadingSlashFlow.buildReadingFlowPanels === 'function', 'EigoFlowReadingSlashFlow.buildReadingFlowPanels must exist');

const passageEl = makeNode('DIV');
const panels = sb.EigoFlowReadingSlashFlow.buildReadingFlowPanels(
  { passageId: 'p_test_1', grade: '3', passage: 'Ken goes to school every morning with his sister.' },
  passageEl,
  {
    el: (tag, attrs, ...kids) => makeNode(tag, attrs || {}, kids),
    kmState: () => ({}),
    saveData: () => {},
    sfx: { tap() {} }
  }
);
assert.ok(panels && panels.slashBar, 'slashBar must be returned');

const slashBtn = panels.slashBar.querySelectorAll('#p657SlashToggleBtn')[0];
const speedBtn = panels.slashBar.querySelectorAll('#p657SpeedBtn')[0];
assert.ok(slashBtn, '#p657SlashToggleBtn must be rendered');
assert.ok(speedBtn, '#p657SpeedBtn must be rendered');
assert.ok(parseMinHeight(slashBtn.style.cssText) >= 44, `#p657SlashToggleBtn min-height must be >= 44px (got ${slashBtn.style.cssText})`);
assert.ok(parseMinHeight(speedBtn.style.cssText) >= 44, `#p657SpeedBtn min-height must be >= 44px (got ${speedBtn.style.cssText})`);

console.log('PASS: phase-563-fix-152-tense-trademark-44px');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const unifySrc = fs.readFileSync(path.join(root, 'js/home/numeric-display-unify.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version sync >= v643
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 643, 'expected version >= 643, got v' + swVer);

// 2. Source guard: every ※ note literal in numeric-display-unify.js must be <= 30 chars
const noteLiterals = [];
for (const m of unifySrc.matchAll(/textContent\s*=\s*([^;\n]+)/g)) {
  const rhs = m[1];
  for (const sm of rhs.matchAll(/'([^']*※[^']*)'/g)) {
    noteLiterals.push(sm[1].trim());
  }
}
assert.ok(noteLiterals.length >= 6, 'expected >= 6 ※ note literals, got ' + noteLiterals.length);
for (const lit of noteLiterals) {
  assert.ok(lit.length <= 30, `※ note must be <= 30 chars (got ${lit.length}): ${lit}`);
}

// 3. Behavioral VM test: injected notes render <= 30 chars each
function makeEl(tag, cls) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: cls || '',
    id: '',
    hidden: false,
    textContent: '',
    style: {},
    dataset: {},
    children: [],
    parentNode: null,
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    insertBefore(c, ref) {
      c.parentNode = this;
      const i = ref ? this.children.indexOf(ref) : -1;
      if (i >= 0) this.children.splice(i, 0, c); else this.children.push(c);
      return c;
    },
    querySelector(sel) {
      const clsName = sel.startsWith('.') ? sel.slice(1) : '';
      return this.children.find((c) => clsName && String(c.className || '').split(/\s+/).includes(clsName)) || null;
    },
    querySelectorAll(sel) {
      if (sel === 'span' || sel === 'button') return this.children.filter((c) => c.tagName === sel.toUpperCase());
      const clsName = sel.startsWith('.') ? sel.slice(1) : '';
      return this.children.filter((c) => clsName && String(c.className || '').split(/\s+/).includes(clsName));
    }
  };
  return node;
}

const vtWrap = makeEl('div', 'wrap');
const vtPill = makeEl('span', 'p67-g-pill');
vtPill.id = 'p360VocabTouchPill';
vtPill.textContent = '⚡ 単語接触 12/100語';
vtWrap.appendChild(vtPill);

const msCard = makeEl('div', 'card');
msCard.id = 'p166MilestoneCard';
msCard.textContent = 'Step 1/5';

const detEl = makeEl('details', 'p196-other-grades-details');
const homeCovNote = makeEl('div', 'p550-pct-diff-note');
homeCovNote.textContent = '※復習込みのため低め表示。';
detEl.appendChild(homeCovNote);

const docMock = {
  getElementById(id) {
    if (id === 'p360VocabTouchPill') return vtPill;
    if (id === 'p166MilestoneCard') return msCard;
    return null;
  },
  querySelector(sel) {
    if (sel === '#viewHome .p196-other-grades-details .p550-pct-diff-note') return homeCovNote;
    return null;
  },
  querySelectorAll(sel) {
    if (sel === '#viewHome .p196-other-grades-details') return [detEl];
    return [];
  },
  createElement: (tag) => makeEl(tag, '')
};

const sb = { window: null, globalThis: null, document: docMock, console };
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(unifySrc, sb);
sb.EigoFlowNumericDisplayUnify.applyNumericDisplayUnify(docMock, () => null, () => null);

const vtNote = vtWrap.querySelector('.p11-vocab-touch-note');
const covNote = detEl.querySelector('.p788-grade-coverage-note');
const stepNote = msCard.querySelector('.p11-step-scale-note');
assert.ok(vtNote && vtNote.textContent.length <= 30, 'vocab-touch note <= 30 chars');
assert.ok(covNote && covNote.textContent.length <= 30, 'grade-coverage note <= 30 chars');
assert.ok(stepNote && stepNote.textContent.length <= 30, 'step-scale note <= 30 chars');

console.log('phase-716-compact-numeric-display-notes: ALL PASS');

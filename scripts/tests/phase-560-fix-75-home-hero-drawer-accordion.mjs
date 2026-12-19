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
const cardsSrc = fs.readFileSync(path.join(repoRoot, 'js/home/app-focus-home-cards.js'), 'utf8');

// 1. Version parity >= v501
const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 501, 'sw/app versions must match and be >= v501');

// 2. Behavioral DOM test for organizeHomeHeroAndDrawer
function makeEl(tag, attrs = {}) {
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    className: attrs.className || '',
    textContent: attrs.textContent || '',
    open: false,
    dataset: {},
    style: { cssText: '' },
    children: [],
    parentNode: null,
    listeners: {},
    get firstChild() { return this.children[0] || null; },
    get nextSibling() {
      if (!this.parentNode) return null;
      const i = this.parentNode.children.indexOf(this);
      return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
    },
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      child.parentNode = null;
      return child;
    },
    insertBefore(newNode, refNode) {
      if (newNode.parentNode) newNode.parentNode.removeChild(newNode);
      const i = refNode ? this.children.indexOf(refNode) : -1;
      newNode.parentNode = this;
      if (i < 0) this.children.push(newNode);
      else this.children.splice(i, 0, newNode);
      return newNode;
    },
    replaceChild(newNode, oldNode) {
      const i = this.children.indexOf(oldNode);
      if (i < 0) return oldNode;
      if (newNode.parentNode) newNode.parentNode.removeChild(newNode);
      newNode.parentNode = this;
      oldNode.parentNode = null;
      this.children[i] = newNode;
      return oldNode;
    },
    addEventListener(ev, fn) {
      if (!this.listeners[ev]) this.listeners[ev] = [];
      this.listeners[ev].push(fn);
    },
    dispatchEvent(ev) {
      (this.listeners[ev] || []).forEach(fn => fn({ type: ev, target: this }));
    },
    matches(sel) {
      if (sel.startsWith('#')) return this.id === sel.slice(1);
      if (sel.startsWith('.')) return String(this.className || '').split(/\s+/).includes(sel.slice(1));
      if (sel.includes('.')) {
        const [t, c] = sel.split('.');
        return this.tagName === t.toUpperCase() && String(this.className || '').split(/\s+/).includes(c);
      }
      return this.tagName === sel.toUpperCase();
    },
    closest(sel) {
      let cur = this;
      while (cur) {
        if (cur.matches(sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const ch of n.children) {
          if (ch.matches(sel)) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    }
  };
  return node;
}

const sb = {
  document: { createElement: (t) => makeEl(t) },
  console
};
sb.window = sb;
vm.runInNewContext(cardsSrc, sb);
assert.equal(typeof sb.EigoFlowFocusHomeCards.organizeHomeHeroAndDrawer, 'function');

// Build mock Home DOM
const host = makeEl('div', { id: 'p50SprintCard' });
const topStrip = makeEl('div', { className: 'p85-top-strip' });
topStrip.appendChild(makeEl('button', { id: 'p280ExamDateChip', textContent: '📅 試験日' }));
const heroCard = makeEl('div', { className: 'p85-hero-card' });
heroCard.appendChild(makeEl('button', { className: 'p85-main-cta', textContent: '▶ はじめる' }));
const det735 = makeEl('details', { id: 'p735HomeMoreDetails' });
const drawer = makeEl('div', { className: 'p85-drawer' });

const sec1 = makeEl('div', { className: 'p85-drawer-sec' });
sec1.appendChild(makeEl('h3', { id: 'p280DrawerPartTitle', className: 'p85-drawer-sec-title', textContent: '🎯 英検5級 パート別メニュー' }));
sec1.appendChild(makeEl('div', { textContent: 'Part buttons' }));

const sec2 = makeEl('div', { className: 'p85-drawer-sec' });
sec2.appendChild(makeEl('h3', { className: 'p85-drawer-sec-title', textContent: '📚 技能別トレーニング（5級〜3級）' }));
sec2.appendChild(makeEl('div', { textContent: 'Skill buttons' }));

const sec3 = makeEl('div', { className: 'p85-drawer-sec' });
sec3.appendChild(makeEl('h3', { className: 'p85-drawer-sec-title', textContent: '📊 記録・診断・同期・設定' }));
const examDet = makeEl('details', { id: 'p522ExamDateSettings' });
sec3.appendChild(examDet);

drawer.appendChild(sec1);
drawer.appendChild(sec2);
drawer.appendChild(sec3);

host.appendChild(topStrip);
host.appendChild(heroCard);
host.appendChild(det735);
host.appendChild(drawer);

sb.EigoFlowFocusHomeCards.organizeHomeHeroAndDrawer(host, { tg: '5', silent: false });

// Verify 1: topStrip folded into closed #p75HomeQuickSettings below #p735HomeMoreDetails
const quickDet = host.querySelector('#p75HomeQuickSettings');
assert.ok(quickDet, 'Pre-CTA topStrip must be folded into #p75HomeQuickSettings');
assert.equal(quickDet.open, false, '#p75HomeQuickSettings must start closed');
assert.ok(quickDet.querySelector('#p280ExamDateChip'), '#p280ExamDateChip must remain accessible inside #p75HomeQuickSettings');
assert.equal(host.children[0], heroCard, 'Hero card must sit at top of host without pre-CTA setting strip above it');

// Verify 2: drawer sections converted to 3 details folds with only section 1 open by default (preserving #p280DrawerPartTitle)
const folds = drawer.querySelectorAll('details.p75-drawer-sec-fold');
assert.equal(folds.length, 3, 'All 3 drawer sections must become collapsible details folds');
assert.equal(folds.filter(f => f.open).length, 1, 'At most 1 drawer section is open initially');
assert.equal(folds[0].open, true, 'First drawer section (current grade parts) opens by default');
assert.equal(folds[1].open, false, 'Second drawer section starts collapsed');
assert.equal(folds[2].open, false, 'Third drawer section starts collapsed');
assert.ok(drawer.querySelector('#p280DrawerPartTitle'), '#p280DrawerPartTitle ID must be preserved');

// Verify 3: Exclusive accordion — opening section 2 closes section 1
folds[1].open = true;
folds[1].dispatchEvent('toggle');
assert.equal(folds[0].open, false, 'Opening section 2 must automatically close section 1');
assert.equal(folds[1].open, true);
assert.equal(folds[2].open, false);

// Verify 4: Opening #p522ExamDateSettings opens its enclosing drawer section fold
examDet.open = true;
examDet.dispatchEvent('toggle');
assert.equal(folds[2].open, true, 'Opening #p522ExamDateSettings must expand enclosing drawer section');

console.log('PASS: phase-560-fix-75-home-hero-drawer-accordion');

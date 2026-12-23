// Phase 750 regression test: picture-vocab modal status bar never collapses/mis-mounts under readonly banner, and pv_present uses close-up gift box photo
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

function makeNode(tag, attrs = {}) {
  const n = {
    tagName: String(tag).toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: attrs.text || '',
    hidden: false,
    attrs: {},
    children: [],
    parentNode: null,
    get firstChild() { return this.children[0] || null; },
    get firstElementChild() { return this.children[0] || null; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; },
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    insertBefore(child, ref) {
      child.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, child);
      else this.children.push(child);
      return child;
    },
    querySelector(sel) {
      const parts = String(sel).split(',').map((s) => s.trim()).filter(Boolean);
      const match = (node, p) => {
        if (p.startsWith('#')) return node.id === p.slice(1);
        if (p.startsWith('.')) return String(node.className || '').split(/\s+/).includes(p.slice(1));
        return false;
      };
      const walk = (node) => {
        for (const c of node.children || []) {
          if (parts.some((p) => match(c, p))) return c;
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this);
    }
  };
  return n;
}

// 1. injectModalPositionBars mounts inside #p226PlayCard (NOT inside .p743-modal-readonly-banner)
{
  const gposOverall = makeNode('span', { id: 'gposOverall', text: '🎯 全体 約27%' });
  const gposToday = makeNode('span', { id: 'gposToday', text: '📚 今日 0/3枚' });
  const gposDays = makeNode('span', { id: 'gposDays', text: '📅 最終目標 3級試験まで 24日' });

  const dlg = makeNode('dialog', { id: 'p226PictureVocabDlg', class: 'dlg ef-fullscreen-sheet' });
  const roBanner = makeNode('div', { class: 'p743-modal-readonly-banner', text: '🔒 確認モード' });
  const playCard = makeNode('div', { id: 'p226PlayCard' });
  const header = makeNode('div', { id: 'hdr', text: '絵を見て英単語 1 / 10' });
  playCard.appendChild(header);
  dlg.appendChild(roBanner);
  dlg.appendChild(playCard);

  const byId = { gposOverall, gposToday, gposDays, p226PictureVocabDlg: dlg, p226PlayCard: playCard };
  const doc = {
    documentElement: { dataset: {} },
    getElementById: (id) => byId[id] || null,
    querySelectorAll: (sel) => sel.includes('p226PictureVocabDlg') ? [dlg] : [],
    createElement: (tag) => makeNode(tag)
  };

  const sandbox = { window: null, document: doc, console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read('js/home/numeric-display-unify.js'), sandbox, { filename: 'js/home/numeric-display-unify.js' });

  const injected = sandbox.EigoFlowNumericDisplayUnify.injectModalPositionBars(doc);
  assert.equal(injected, 1, 'must inject 1 modal position bar');
  assert.equal(roBanner.children.length, 0, 'must NOT inject posbar inside readonly banner');
  assert.equal(playCard.children[0].className, 'p445-modal-posbar', 'posbar must be first child of #p226PlayCard');
  assert.ok(playCard.children[0].textContent.includes('🎯 全体 約27%'), 'posbar text must match global status');
}

// 2. CSS prevents flex collapse & top-clipping of .p445-modal-posbar in #p226PictureVocabDlg
{
  const styles = read('css/styles.css');
  const posBlock = styles.slice(styles.indexOf('.p445-modal-posbar {'), styles.indexOf('.p445-modal-posbar {') + 450);
  assert.ok(posBlock.includes('flex: 0 0 auto;'), '.p445-modal-posbar must set flex: 0 0 auto to avoid vertical squishing');
  assert.ok(/min-height:\s*2\dpx/.test(posBlock), '.p445-modal-posbar must enforce readable min-height');

  const ux = read('css/ux-polish.css');
  assert.ok(
    /#p226PictureVocabDlg\[open\]\s*>\s*:not\(\.p743-modal-readonly-banner\)\s*\{\s*justify-content:\s*flex-start;/.test(ux),
    '#p226PictureVocabDlg card must align flex-start so top status bar never clips above viewport'
  );
}

// 3. pv_present.webp is valid WebP and CREDITS.md points to close-up gift box photo
{
  const buf = fs.readFileSync(path.join(root, 'assets/vocab-img/pv_present.webp'));
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', 'pv_present.webp RIFF header');
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', 'pv_present.webp WEBP header');
  assert.ok(buf.length > 2000 && buf.length < 100 * 1024, `pv_present.webp size ok (${buf.length} B)`);
  const credits = read('assets/vocab-img/CREDITS.md');
  assert.ok(credits.includes('Brown gift box with red ribbon and bow.jpg'), 'CREDITS.md updated to close-up gift box photo');
}

console.log('PASS Phase 750 picture-vocab posbar & present photo');

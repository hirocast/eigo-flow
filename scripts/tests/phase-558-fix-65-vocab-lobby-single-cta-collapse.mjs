import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const hubsSrc = fs.readFileSync(path.join(repoRoot, 'js/home/entry-hubs.js'), 'utf8');
const kfSrc = fs.readFileSync(path.join(repoRoot, 'js/vocab/app-kotoba-flow.js'), 'utf8');

// 1. HTML structure: top #kfNextMainBox, collapsed #kfStageSelectAccordion, hidden #kfGallerySection
assert.ok(indexHtml.includes('id="kfNextMainBox"'), 'index.html has #kfNextMainBox');
assert.ok(indexHtml.includes('<details class="p558-kf-accordion" id="kfStageSelectAccordion">'), 'stage/level picker is collapsed in #kfStageSelectAccordion');
const accStart = indexHtml.indexOf('id="kfStageSelectAccordion"');
const accEnd = indexHtml.indexOf('</details>', accStart);
const accHtml = indexHtml.slice(accStart, accEnd);
assert.ok(accHtml.includes('id="kfCatSelect"') && accHtml.includes('id="kfLevelGrid"'), '#kfCatSelect and #kfLevelGrid live inside collapsed #kfStageSelectAccordion');
assert.ok(indexHtml.includes('<div id="kfGallerySection" hidden'), '#kfGallerySection is hidden by default in lobby');

// 2. entry-hubs.js: mounts 8-button vocab bar inside collapsed #p558VocabOtherFormats <details>
function makeNode(tag, attrs) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    attrs: Object.assign({}, attrs || {}),
    children: [],
    className: (attrs && attrs.class) || '',
    id: (attrs && attrs.id) || '',
    style: {},
    dataset: {},
    hidden: false,
    parentNode: null,
    get firstChild() { return this.children[0] || null; },
    get textContent() { return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); },
    set textContent(v) { this.children = [String(v)]; },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); if (k === 'class') this.className = String(v); },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; },
    appendChild(c) { if (c && typeof c === 'object') c.parentNode = this; this.children.push(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i !== -1) this.children.splice(i, 1); },
    addEventListener() {},
    querySelector(sel) {
      return this.findAll((n) => {
        if (sel.startsWith('#')) return n.id === sel.slice(1);
        if (sel.startsWith('.')) return String(n.className || '').split(/\s+/).includes(sel.slice(1).split('[')[0]);
        return false;
      })[0] || null;
    },
    findAll(pred) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (pred(n)) out.push(n);
        for (const c of n.children || []) walk(c);
      };
      walk(this);
      return out;
    }
  };
  return node;
}

{
  const kfLobby = makeNode('DIV', { id: 'kfLobby' });
  const doc = {
    getElementById: (id) => (id === 'kfLobby' ? kfLobby : null),
    createElement: (tag) => makeNode(tag),
    createTextNode: (t) => String(t)
  };
  const sb = { window: null, document: doc, console };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(hubsSrc, sb);
  sb.EigoFlowEntryHubs.renderHubBars({ vocab: 'stages' });

  const acc = kfLobby.querySelector('#p558VocabOtherFormats');
  assert.ok(acc && acc.tagName === 'DETAILS', '8-button vocab bar is wrapped in #p558VocabOtherFormats <details>');
  assert.ok(!acc.attrs.open, '#p558VocabOtherFormats is collapsed by default');
  assert.ok(acc.textContent.includes('スピード4択') && acc.textContent.includes('ごほうび図鑑'), 'all vocab modes and gallery link remain accessible inside accordion');
}

// 3. app-kotoba-flow.js: renders #btnKfNextMain primary CTA and hides #kfGallerySection on openKotobaFlow
assert.ok(kfSrc.includes("id: 'btnKfNextMain'") && kfSrc.includes("▶ 次はこれ："), 'app-kotoba-flow.js renders top primary ▶ 次はこれ CTA');
assert.ok(kfSrc.includes("if ($('kfGallerySection')) $('kfGallerySection').hidden = true;"), 'openKotobaFlow hides #kfGallerySection so lobby and gallery do not coexist');

console.log('PASS phase-558-fix-65-vocab-lobby-single-cta-collapse');

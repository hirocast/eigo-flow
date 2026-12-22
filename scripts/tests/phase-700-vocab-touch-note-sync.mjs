import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const unifySrc = fs.readFileSync('js/home/numeric-display-unify.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.equal(swVer, appVer, `sw(v${swVer}) and app(v${appVer}) must match`);
assert.ok(swVer >= 628, `expected >= v628, got v${swVer}`);

const box = { window: {}, globalThis: {} };
box.window = box;
box.globalThis = box;
vm.runInNewContext(unifySrc, box);
const api = box.EigoFlowNumericDisplayUnify;
assert.ok(api && typeof api.applyNumericDisplayUnify === 'function' && typeof api.compactHomeLayout === 'function');

function makeNode(tag, className = '', text = '') {
  const node = {
    tagName: tag.toUpperCase(),
    className,
    textContent: text,
    style: { cssText: '', display: '' },
    hidden: false,
    children: [],
    parentNode: null,
    attributes: {},
    classList: {
      contains(c) { return String(node.className || '').split(/\s+/).includes(c); },
      add(c) { if (!this.contains(c)) node.className = (node.className ? node.className + ' ' : '') + c; }
    },
    get firstChild() { return node.children[0] || null; },
    get nextSibling() {
      if (!node.parentNode) return null;
      const i = node.parentNode.children.indexOf(node);
      return i >= 0 ? (node.parentNode.children[i + 1] || null) : null;
    },
    appendChild(child) {
      if (child.parentNode && child.parentNode.removeChild) child.parentNode.removeChild(child);
      child.parentNode = node;
      node.children.push(child);
      return child;
    },
    insertBefore(child, ref) {
      if (child.parentNode && child.parentNode.removeChild) child.parentNode.removeChild(child);
      child.parentNode = node;
      const idx = ref ? node.children.indexOf(ref) : -1;
      if (idx >= 0) node.children.splice(idx, 0, child);
      else node.children.push(child);
      return child;
    },
    removeChild(child) {
      const idx = node.children.indexOf(child);
      if (idx >= 0) node.children.splice(idx, 1);
      child.parentNode = null;
      return child;
    },
    contains(target) {
      let cur = target;
      while (cur) {
        if (cur === node) return true;
        cur = cur.parentNode;
      }
      return false;
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const tagMatch = !cls && !sel.startsWith('#') && !sel.includes(' ') ? sel.toUpperCase() : null;
      const walk = (n) => {
        for (const c of n.children) {
          if (cls && c.classList.contains(cls)) out.push(c);
          else if (tagMatch && c.tagName === tagMatch) out.push(c);
          else if (sel === 'details.p138-home-details' && c.tagName === 'DETAILS' && c.classList.contains('p138-home-details')) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    },
    setAttribute(k, v) { node.attributes[k] = String(v); },
    getAttribute(k) { return node.attributes[k] || null; }
  };
  return node;
}

// Scenario 1: vtPill starts in pills -> note injected -> compactHomeLayout moves vtPill into details body -> note MUST NOT stay orphaned in pills!
const root = makeNode('div');
const viewHome = makeNode('div');
const growthCard = makeNode('div', 'p67-growth-card');
const pills = makeNode('div', 'p67-growth-pills');
const vtPill = makeNode('span', 'p67-g-pill', '⚡ 単語接触 0/100語');
pills.appendChild(vtPill);
growthCard.appendChild(pills);
viewHome.appendChild(growthCard);
root.appendChild(viewHome);

const doc = {
  getElementById(id) {
    if (id === 'viewHome') return viewHome;
    if (id === 'p360VocabTouchPill') return vtPill;
    return null;
  },
  querySelector(sel) {
    if (sel === '#viewHome .p67-growth-card') return growthCard;
    return root.querySelector(sel);
  },
  querySelectorAll(sel) { return root.querySelectorAll(sel); },
  createElement(tag) { return makeNode(tag); }
};

api.applyNumericDisplayUnify(doc, () => null, () => null);
assert.equal(pills.querySelectorAll('.p11-vocab-touch-note').length, 1, 'initial pass attaches note next to visible vtPill');

api.compactHomeLayout(doc);
assert.equal(pills.querySelectorAll('.p11-vocab-touch-note').length, 0, 'orphaned note must be removed from Home pills after vtPill moves to details');
const body = growthCard.querySelector('.p438-home-details-body');
assert.ok(body && body.contains(vtPill), 'vtPill moved into details body');
assert.equal(body.querySelectorAll('.p11-vocab-touch-note').length, 1, 'exactly 1 note paired with visible vtPill inside details body');
assert.equal(root.querySelectorAll('.p11-vocab-touch-note').length, 1, 'total notes across DOM must be 1');

// Scenario 2: When vtPill is hidden (display:none), note MUST disappear completely
vtPill.style.display = 'none';
api.applyNumericDisplayUnify(doc, () => null, () => null);
assert.equal(root.querySelectorAll('.p11-vocab-touch-note').length, 0, 'note must be removed when vtPill is hidden');

// Scenario 3: When vtPill becomes visible again, note reappears once in vtPill.parentNode
vtPill.style.display = '';
api.applyNumericDisplayUnify(doc, () => null, () => null);
assert.equal(body.querySelectorAll('.p11-vocab-touch-note').length, 1, 'note reappears when vtPill is visible again');
assert.equal(root.querySelectorAll('.p11-vocab-touch-note').length, 1, 'no duplicate note on re-show');

console.log('PASS: phase-700-vocab-touch-note-sync');

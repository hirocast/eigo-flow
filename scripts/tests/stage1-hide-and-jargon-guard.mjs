#!/usr/bin/env node
// Stage 1 regression test: ?dev=1 gating unification + zero learner-facing internal jargon
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

const indexHtml = read('index.html');
const appSrc = read('js/app.js');
const appBundleSrc = [
  appSrc,
  ...(function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(path.join(repoRoot, 'js')).filter((n) => /^app-.*\.js$/.test(path.basename(n))).sort().map((n) => read(`js/${n}`))
].join('\n');
const cloudSyncSrc = read('js/core/cloud-sync.js');
const promoSrc = read('js/kumon/kumon-promotion.js');
const swJs = read('sw.js');

// 1. ?dev=1 gating checks (#btnSwitchToClassic removed with #simpleMoreDrawer in Stage 2)
assert.ok(
  !indexHtml.includes('id="btnSwitchToClassic"'),
  'index.html #btnSwitchToClassic must stay removed with #simpleMoreDrawer'
);
for (const marker of ['p85DevOn', "id: 'btnP85GhSync'", "id: 'btnP85ClassicMenu'", "'data-dev-only': '1'", 'hidden: !p85DevOn']) {
  assert.ok(appBundleSrc.includes(marker), `app bundle missing P85 ?dev=1 gating marker: ${marker}`);
}
for (const id of ['btnSwitchToClassic', 'btnP85GhSync', 'btnP85ClassicMenu']) {
  assert.ok(cloudSyncSrc.includes(`'${id}'`), `js/core/cloud-sync.js devIds missing ${id}`);
}
assert.ok(cloudSyncSrc.includes('applyDevAndSharedModeSecurityLocks'), 'js/core/cloud-sync.js must enforce dev locks');

// 2. Grade 2p meta copy contradiction resolved
assert.ok(!indexHtml.includes('準2級は準備中'), 'index.html must not contain 準2級は準備中');
assert.ok(!cloudSyncSrc.includes('準2級は準備中'), 'js/core/cloud-sync.js must not contain 準2級は準備中');

// 3. Learner-facing UI jargon must be 0 across index.html & js/*.js (excl. js/data/)
const UI_JARGON_RE = /忘却曲線|FSRS|コアイメージ|プリント束|A4\s*Anki|リーチ救済|難敵[（(]Leech[）)]|SRS記憶UP|mikan式/;
assert.equal(UI_JARGON_RE.test(indexHtml), false, `index.html still exposes internal jargon: ${indexHtml.match(UI_JARGON_RE)?.[0]}`);

const jsFiles = fs.readdirSync(path.join(repoRoot, 'js'))
  .filter((f) => f.endsWith('.js'))
  .sort();

const leaks = [];
for (const name of jsFiles) {
  const lines = read(path.join('js', name)).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) continue;
    // Allow internal sanitizer regexes / detection rules and private GitHub telemetry payload in cloud-sync.js
    if (name === 'answer-feedback.js' && trimmed.includes('isFsrsBadgeText') === false && /FSRS記憶定着\|忘却曲線で定着/.test(line)) continue;
    if (name === 'kumon-promotion.js' && (
      /P183_JARGON_RE|\.replace\(|本番まであと/.test(line)
    )) continue;
    if (name === 'cloud-sync.js' && i + 1 <= 460) continue; // private GitHub log payload (not learner DOM)
    // Only inspect string/template literals to ignore internal identifiers like EigoFlowFSRS / p104RecordFsrs
    const strings = line.match(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g) || [];
    for (const s of strings) {
      if (UI_JARGON_RE.test(s)) {
        leaks.push(`js/${name}:${i + 1}: ${s.slice(0, 100)}`);
      }
    }
  }
}
assert.equal(leaks.length, 0, `Learner-facing JS strings still contain internal jargon:\n${leaks.join('\n')}`);

// 4. SW version parity & kumon-promotion size cap (< 80 KB)
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
assert.ok(swVer, 'sw.js cache version present');
assert.ok(appSrc.includes(`EIGO_FLOW_VERSION = '${swVer}'`), `js/app.js EIGO_FLOW_VERSION must match sw.js (${swVer})`);
const promoBytes = Buffer.byteLength(promoSrc, 'utf8');
assert.ok(promoBytes < 80 * 1024, `js/kumon/kumon-promotion.js must stay < 80 KiB (got ${promoBytes} bytes)`);

// 5. Runtime test: sanitizeVisibleJargon normalizes all legacy terms and is idempotent
function makeEl(tag, text) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    children: [],
    className: '',
    dataset: {},
    style: {},
    textContent: text || '',
    appendChild(c) { node.children.push(c); return c; },
    querySelectorAll(sel) {
      const tags = String(sel || '').split(',').map((s) => s.trim().toUpperCase());
      const out = [];
      const walk = (cur) => {
        for (const c of (cur.children || [])) {
          if (tags.includes(c.tagName)) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    }
  };
  return node;
}
const rootEl = makeEl('div');
const samples = [
  '🧠 忘却曲線・今日の忘れかけ復習（3問）',
  'FSRS記憶定着（即答マスター）: 次回 6日後 / 安定度 7日',
  '🧠 コアイメージ図鑑（脱丸暗記）',
  '📚 今日のプリント束（2/5枚 完了）',
  '🩹 A4 Anki リーチ救済（何度も間違える3件）',
  '🩸 難敵（Leech）検出：累計3回ミス'
];
for (const s of samples) rootEl.appendChild(makeEl('div', s));
const sandbox = { console, document: { readyState: 'loading', addEventListener() {}, documentElement: { dataset: {} } }, localStorage: { getItem: () => null, setItem: () => {} } };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(promoSrc, sandbox);
const ux = sandbox.EigoFlowHomeUx;
const firstPass = ux.sanitizeVisibleJargon(rootEl);
assert.equal(firstPass, samples.length, `Expected ${samples.length} sanitized nodes, got ${firstPass}`);
for (const child of rootEl.children) {
  assert.equal(UI_JARGON_RE.test(child.textContent), false, `Sanitized node still contains jargon: ${child.textContent}`);
}
assert.equal(ux.sanitizeVisibleJargon(rootEl), 0, 'Second sanitizeVisibleJargon pass must perform 0 mutations');

console.log(`PASS: stage1-hide-and-jargon-guard (dev=1 gating verified, 0 UI jargon leaks, kumon-promotion=${(promoBytes / 1024).toFixed(1)}KB, ${swVer})`);

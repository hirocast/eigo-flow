import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const fsrsSrc = read('js/kumon/fsrs.js');
const autoNavSrc = read('js/home/auto-nav-plugins.js');
const studySuiteSrc = read('js/fluency/study-suite.js');
const studyVocabSrc = read('js/vocab/study-vocab.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// 1. Version & wiring checks
const swVer216 = (swSrc.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer216 = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1];
assert.ok(swVer216 && swVer216 === appVer216 && Number(swVer216) >= 173, `sw.js/app.js version parity >= v173 failed (sw=${swVer216}, app=${appVer216})`);
assert.ok(autoNavSrc.includes('getLeechCards(mergedFsrs, { threshold: 3 })'), 'auto-nav-plugins must pass { threshold: 3 } with merged FSRS map');
assert.ok(studySuiteSrc.includes('mergeFsrsStores') && studyVocabSrc.includes('mergeFsrsStores'), 'study-suite and study-vocab must read merged FSRS stores');

// 2. Load fsrs.js and auto-nav-plugins.js in a clean VM
const registered = [];
const storage = new Map();
const sandbox = {
  window: {},
  globalThis: {},
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k)
  },
  EigoFlowAutoNavHooks: {
    register: (fn) => registered.push(fn)
  },
  console,
  Date,
  Math,
  Number,
  String,
  Array,
  Object,
  JSON,
  Set
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fsrsSrc, sandbox);
vm.runInContext(autoNavSrc, sandbox);

const F = sandbox.EigoFlowFSRS;
assert.equal(typeof F.mergeFsrsStores, 'function', 'EigoFlowFSRS.mergeFsrsStores must be exported');
assert.equal(typeof F.reviewCard, 'function', 'EigoFlowFSRS.reviewCard alias must be exported');

// 3. mergeFsrsStores merges fsrsMap + fsrsCards non-destructively (higher lapses wins)
const merged = F.mergeFsrsStores({
  fsrsCards: {
    a: { lapses: 1, lastAt: 100 },
    b: { lapses: 4, lastAt: 200 }
  },
  fsrsMap: {
    a: { lapses: 3, lastAt: 150 },
    c: { lapses: 5, lastAt: 300 }
  }
});
assert.equal(merged.a.lapses, 3, 'Higher lapses from fsrsMap must win on collision');
assert.equal(merged.b.lapses, 4, 'Legacy fsrsCards-only entry must be preserved');
assert.equal(merged.c.lapses, 5, 'Canonical fsrsMap-only entry must be preserved');

// Helper to evaluate a4_leech_rescue card from registered plugins
function findLeechCard(ks) {
  storage.clear();
  const ctx = {
    tg: '3',
    silent: false,
    getKmState: () => ks,
    actions: { gWeakRevenge: () => {} }
  };
  for (const fn of registered) {
    try {
      const card = fn(ctx);
      if (card && card.id === 'a4_leech_rescue') return card;
    } catch (_) {}
  }
  return null;
}

// 4. Triggers when ONLY ks.fsrsMap has 3 leeches (main-track bug in #160)
const cardMapOnly = findLeechCard({
  fsrsMap: {
    'eiken:ev3_1': { lapses: 3, reps: 4, d: 7 },
    'eiken:ev3_2': { lapses: 4, reps: 5, d: 8 },
    'eiken:ev3_3': { lapses: 5, reps: 6, d: 9 }
  }
});
assert.ok(cardMapOnly, 'a4_leech_rescue must trigger when 3+ leeches exist only in ks.fsrsMap');
assert.ok(cardMapOnly.badge.includes('3件'), 'Badge must show 3 leech items');

// 5. Backward compatibility: triggers when ONLY legacy ks.fsrsCards has 3 leeches
const cardLegacyOnly = findLeechCard({
  fsrsCards: {
    'v1': { lapses: 3, reps: 4 },
    'v2': { lapses: 3, reps: 4 },
    'v3': { lapses: 4, reps: 5 }
  }
});
assert.ok(cardLegacyOnly, 'a4_leech_rescue must trigger for legacy ks.fsrsCards-only users');

// 6. Mixed stores (2 in fsrsMap + 1 in fsrsCards = 3 total)
const cardMixed = findLeechCard({
  fsrsMap: { 'ek:1': { lapses: 3 }, 'ek:2': { lapses: 4 } },
  fsrsCards: { 'v_old': { lapses: 3 } }
});
assert.ok(cardMixed, 'a4_leech_rescue must combine fsrsMap and fsrsCards counts');

// 7. No internal jargon on learner-facing card text
const combinedText = [cardMapOnly.badge, cardMapOnly.title, cardMapOnly.desc, cardMapOnly.cta].join(' ');
for (const jargon of ['FSRS', 'リーチ', 'Leech', 'Anki']) {
  assert.ok(!combinedText.includes(jargon), `Learner card text must not expose internal jargon: ${jargon}`);
}

// 8. reviewCard alias works cleanly
const reviewed = F.reviewCard(null, 1);
assert.ok(reviewed && reviewed.lapses >= 1, 'EigoFlowFSRS.reviewCard must record lapse on rating=1');

console.log('PASS: Phase 216 FSRS store merge & a4_leech_rescue trigger (Issue #160, v173) verified');

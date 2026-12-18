const CACHE_NAME = 'eigo-flow-v424';
const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './css/ux-polish.css',
  './js/grading.js',
  './js/fsrs.js',
  './js/keyboard.js',
  './js/placement-diag.js',
  './js/data/core-banks.js',
  './js/data/core-ui-data.js',
  './js/data/pixel-art.js',
  './js/data/vocab-banks.js',
  './js/data/eiken-extra.js',
  './js/data/g3-master-pack.js',
  './js/data/g3-ultimate-pack.js',
  './js/data/g54-foundation-pack.js',
  './js/data/reading-vocab-bridge.js',
  './js/data/reading-passage-ja.js',
  './js/data/story-readers.js',
  './js/data/fluency-lessons.js',
  './js/data/core-logic-data.js',
  './js/core-logic.js',
  './js/data/word-episodes-ext.js',
  './js/data/word-episodes-g5-a.js',
  './js/data/word-episodes-g5-b.js',
  './js/data/word-episodes-g4.js',
  './js/data/word-episodes-g3-a.js',
  './js/data/word-episodes-g3-b.js',
  './js/study-suite-rlu-dictation.js',
  './js/study-suite.js',
  './js/vocab-sprint.js',
  './js/vocab-time-attack.js',
  './js/reading-grammar-cycle.js',
  './js/reading-slash-flow.js',
  './js/study-bridge.js',
  './js/study-vocab.js',
  './js/data/kumon-drill-data.js',
  './js/kumon-drill-suite.js',
  './js/kumon-roadmap.js',
  './js/kumon-promotion.js',
  './js/study-order.js',
  './js/study-coach.js',
  './js/instant-speaking.js',
  './js/auto-nav-plugins.js',
  './js/mastery-ledger.js',
  './js/grade54-testout.js',
  './js/mock-writing-flow.js',
  './js/exam-phase-controller.js',
  './js/wrong-reason-fix.js',
  './js/g3-speaking-finish.js',
  './js/data/writing-coach-data.js',
  './js/writing-coach.js',
  './js/pron-lab-finish.js',
  './js/story-reading-finish.js',
  './js/numeric-display-unify.js',
  './js/answer-feedback.js',
  './js/data/answer-translation-data.js',
  './js/answer-translation.js',
  './js/distractor-why.js',
  './js/ask-chatgpt.js',
  './js/tts-head-guard.js',
  './js/picture-vocab-game.js',
  './js/entry-hubs.js',
  './js/app-tense-master.js',
  './js/app-ai-coach.js',
  './js/app-play-dojo.js',
  './js/vocab-revenge-stages.js',
  './js/debug-tools.js',
  './js/app-kotoba-flow.js',
  './js/app-shunkan.js',
  './js/app-score-typing.js',
  './js/app-dialogs.js',
  './js/app-audio-speech.js',
  './js/app-typing-ui.js',
  './js/app-kumon-core.js',
  './js/core-logic-modal.js',
  './js/app-core-modals.js',
  './js/app-kumon-run.js',
  './js/app-g5-talk.js',
  './js/app-eiken-aux.js',
  './js/eiken-svg-scenes.js',
  './js/app-eiken-core.js',
  './js/eiken-answer-recorder.js',
  './js/app-eiken-study.js',
  './js/app-eiken-finish.js',
  './js/app-eiken-run.js',
  './js/app-eiken-output.js',
  './js/app-exam-rehearsal.js',
  './js/writing-spell-dojo.js',
  './js/app-writing-accent.js',
  './js/app-story-roadmap.js',
  './js/exam-date-ui.js',
  './js/app-focus-home-cards.js',
  './js/focus-home-plan.js',
  './js/app-focus-home.js',
  './js/app-home-bind.js',
  './js/fluency-weak-box.js',
  './js/app-fluency-growth.js',
  './js/diag-runner.js',
  './js/app-diag-clinic.js',
  './js/app-fluency-rally.js',
  './js/app-pinnacle-drill.js',
  './js/data/app-world-data.js',
  './js/app.js',
  './js/data/grade-2p.js',
  './js/cloud-sync.js',
  './js/firebase-sync.js',
  './js/feedback-report.js',
  './js/relaytown-bridge.js',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Do not cache external API calls (e.g. GitHub sync / Gemini API)
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }))
  );
});

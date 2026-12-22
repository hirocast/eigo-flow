const CACHE_NAME = 'eigo-flow-v604';
const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './css/ux-polish.css',
  './js/core/grading.js',
  './js/step/fsrs.js',
  './js/core/keyboard.js',
  './js/step/placement-diag.js',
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
  './js/vocab/core-logic.js',
  './js/data/word-episodes-ext.js',
  './js/data/word-episodes-g5-a.js',
  './js/data/word-episodes-g5-b.js',
  './js/data/word-episodes-g4.js',
  './js/data/word-episodes-g3-a.js',
  './js/data/word-episodes-g3-b.js',
  './js/fluency/study-suite-rlu-dictation.js',
  './js/fluency/study-suite.js',
  './js/vocab/vocab-sprint.js',
  './js/vocab/vocab-time-attack.js',
  './js/vocab/reading-grammar-cycle.js',
  './js/vocab/reading-slash-flow.js',
  './js/core/study-bridge.js',
  './js/vocab/study-vocab.js',
  './js/data/step-drill-data.js',
  './js/step/step-drill-suite.js',
  './js/step/step-roadmap.js',
  './js/step/step-promotion.js',
  './js/vocab/study-order.js',
  './js/core/study-coach.js',
  './js/fluency/instant-speaking.js',
  './js/home/auto-nav-plugins.js',
  './js/step/mastery-ledger.js',
  './js/eiken/grade54-testout.js',
  './js/eiken/mock-writing-flow.js',
  './js/eiken/exam-phase-controller.js',
  './js/core/wrong-reason-fix.js',
  './js/eiken/g3-speaking-finish.js',
  './js/data/writing-coach-data.js',
  './js/eiken/writing-coach.js',
  './js/fluency/pron-lab-finish.js',
  './js/step/story-reading-finish.js',
  './js/home/numeric-display-unify.js',
  './js/core/answer-feedback.js',
  './js/data/answer-translation-data.js',
  './js/core/answer-translation.js',
  './js/core/distractor-why.js',
  './js/core/ask-chatgpt.js',
  './js/core/tts-head-guard.js',
  './js/vocab/picture-vocab-game.js',
  './js/home/entry-hubs.js',
  './js/vocab/app-tense-master.js',
  './js/core/app-ai-coach.js',
  './js/fluency/app-play-dojo.js',
  './js/vocab/vocab-revenge-stages.js',
  './js/core/debug-tools.js',
  './js/vocab/app-kotoba-flow.js',
  './js/fluency/app-shunkan.js',
  './js/fluency/app-score-typing.js',
  './js/home/app-dialogs.js',
  './js/core/app-audio-speech.js',
  './js/core/stage-reading-guide.js',
  './js/core/app-typing-ui.js',
  './js/step/app-step-core.js',
  './js/home/core-logic-modal.js',
  './js/home/app-core-modals.js',
  './js/step/app-step-run.js',
  './js/fluency/app-g5-talk.js',
  './js/eiken/app-eiken-aux.js',
  './js/eiken/eiken-svg-scenes.js',
  './js/eiken/app-eiken-core.js',
  './js/eiken/eiken-answer-recorder.js',
  './js/eiken/app-eiken-study.js',
  './js/eiken/app-eiken-finish.js',
  './js/eiken/app-eiken-run.js',
  './js/eiken/app-eiken-output.js',
  './js/eiken/app-exam-rehearsal.js',
  './js/eiken/writing-spell-dojo.js',
  './js/eiken/app-writing-accent.js',
  './js/step/app-story-roadmap.js',
  './js/eiken/exam-date-ui.js',
  './js/home/app-focus-home-cards.js',
  './js/home/focus-home-plan.js',
  './js/home/app-focus-home.js',
  './js/home/app-home-bind.js',
  './js/fluency/fluency-weak-box.js',
  './js/fluency/app-fluency-growth.js',
  './js/step/diag-runner.js',
  './js/step/app-diag-clinic.js',
  './js/fluency/app-fluency-rally.js',
  './js/fluency/app-pinnacle-drill.js',
  './js/data/app-world-data.js',
  './js/app.js',
  './js/data/grade-2p.js',
  './js/core/cloud-sync.js',
  './js/core/firebase-sync.js',
  './js/core/feedback-report.js',
  './js/core/relaytown-bridge.js',
  './js/core/auto-update.js',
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

/* ============================================================================
 * Eigo Flow — Phase 178: Story extensive-reading finish wiring
 * - The story library modal (js/app.js p100OpenStoryLibraryModal) recorded
 *   a finished story in storyReadDone, but never advanced today's print
 *   count and never refreshed the home screen, so after 読了 the bundle
 *   showed the same count until a reload (Phase 176 strict audit).
 * - This split plugin (app.js untouched) watches #p100StoryModal for the
 *   completion messages the modal itself shows only right after the quiz /
 *   overlap finish (silent 読了, 音読マスター印). List badges for stories
 *   finished earlier do not match those full phrases, so reopening the
 *   library never re-counts an old story.
 * - On completion it advances today's print count exactly once per story
 *   finish via window.__eigoFlowRecordDailyPrintDone (registered by
 *   study-order.js selectSlotPlan), marks the k10_story_reader auto-nav
 *   card done for today, shows a fact-based line (today's print count)
 *   with one primary CTA: ★ おすすめ本線 ▶ 次のプリントへ進む, and
 *   refreshes home immediately when the modal closes after a finish.
 * - Voice and silent finishes both count. Vanilla JS, offline-safe,
 *   localStorage backward-compatible (existing daily-done key only),
 *   local-date basis, no home buttons added.
 * ============================================================================ */
(function (global) {
  'use strict';

  var LS_DAILY_DONE_KEY = 'eigo_flow_autonav_done_v1';
  var CARD_ID = 'k10_story_reader';
  var PANEL_ID = 'p178StoryFinishPanel';

  // Full completion phrases shown by the story modal only at the moment a
  // story is finished in this session (quiz correct / overlap confirmed).
  var COMPLETION_PHRASES = [
    { kind: 'silent', text: 'サイレント読了として100%完了を記録しました' },
    { kind: 'master', text: '音読マスター印を獲得・ストーリー読了を記録しました' },
    { kind: 'master', text: '音読マスター印を獲得・ストーリー読了を完了しました' }
  ];

  function localDateKey(d) {
    var dt = (d && typeof d.getFullYear === 'function') ? d : new Date();
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }

  function detectCompletionKind(text) {
    var t = String(text || '');
    for (var i = 0; i < COMPLETION_PHRASES.length; i++) {
      if (t.indexOf(COMPLETION_PHRASES[i].text) !== -1) return COMPLETION_PHRASES[i].kind;
    }
    return null;
  }

  // One finish records exactly once: while the same completion message
  // stays on screen, repeat observations are no-ops. When the message
  // disappears (back to the list / next story), the tracker re-arms so a
  // second story finished in the same modal session counts again.
  function createStoryFinishTracker() {
    return { currentKind: null, finishes: 0, printCount: null, pendingHomeRefresh: false };
  }

  function observeStoryModalText(tracker, text, recordPrint) {
    if (!tracker) return { recorded: false, kind: null, printCount: null };
    var kind = detectCompletionKind(text);
    if (!kind) {
      tracker.currentKind = null;
      return { recorded: false, kind: null, printCount: tracker.printCount };
    }
    if (tracker.currentKind === kind) {
      return { recorded: false, kind: kind, printCount: tracker.printCount };
    }
    tracker.currentKind = kind;
    tracker.finishes += 1;
    tracker.pendingHomeRefresh = true;
    tracker.printCount = null;
    if (typeof recordPrint === 'function') {
      try {
        var n = recordPrint();
        if (typeof n === 'number' && isFinite(n)) tracker.printCount = n;
      } catch (_) {}
    }
    return { recorded: true, kind: kind, printCount: tracker.printCount };
  }

  // Same daily-done ledger the auto-nav plugins read, so the cooldown card
  // steps aside for the rest of today once a story is actually finished.
  function markCardDoneToday(storage, id, dateKey) {
    try {
      if (!storage) return false;
      var today = dateKey || localDateKey(new Date());
      var raw = storage.getItem(LS_DAILY_DONE_KEY);
      var p = raw ? JSON.parse(raw) : null;
      if (!p || p.date !== today || !Array.isArray(p.doneIds)) p = { date: today, doneIds: [] };
      if (p.doneIds.indexOf(id) === -1) p.doneIds.push(id);
      storage.setItem(LS_DAILY_DONE_KEY, JSON.stringify(p));
      return true;
    } catch (_) { return false; }
  }

  // --------------------------------------------------------------------------
  // Modal watching (browser only; skipped under test sandboxes)
  // --------------------------------------------------------------------------
  var tracker = createStoryFinishTracker();
  var lastModalEl = null;

  function makeBtn(label, style, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = style;
    b.addEventListener('click', onClick);
    return b;
  }

  function closeModal(modal) {
    try {
      var btns = modal.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        if ((btns[i].textContent || '').trim() === '✕') { btns[i].click(); return; }
      }
    } catch (_) {}
    try { modal.remove(); } catch (_) {}
  }

  function renderPanel(modal, card) {
    var old = card.querySelector('#' + PANEL_ID);
    if (old) old.remove();
    var panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.style.cssText = 'margin-top:12px;padding:12px;border-radius:12px;background:#f0f9ff;border:1px solid #7dd3fc;';
    var facts = document.createElement('div');
    facts.className = 'p178-print-line';
    facts.style.cssText = 'font-size:0.84rem;font-weight:900;color:#0369a1;text-align:center;line-height:1.6;';
    var isRo429 = typeof global !== 'undefined' && !!global.__EIGO_FLOW_READONLY__;
    facts.textContent = isRo429
      ? '🔒 確認モードのため読了・枚数は記録されません'
      : (tracker.printCount !== null
          ? '✅ 今日のプリントは' + tracker.printCount + '枚完了しました'
          : '✅ 読了を記録しました');
    panel.appendChild(facts);
    var nextBtn = makeBtn(
      '★ おすすめ本線 ▶ 次のプリントへ進む',
      'width:100%;min-height:44px;margin-top:10px;padding:11px 14px;border:none;border-radius:10px;background:#0284c7;color:#fff;font-weight:900;font-size:0.92rem;cursor:pointer;',
      function () {
        closeModal(modal);
        if (typeof global.p116RunNextPrint === 'function') global.p116RunNextPrint();
      }
    );
    panel.appendChild(nextBtn);
    card.appendChild(panel);
  }

  function refreshHomeNow() {
    // renderHome() is internal to app.js; the brand-home button is its
    // public route (renderHome + show home), so closing the modal after a
    // finish updates the home counts immediately instead of on reload.
    try {
      var btn = document.getElementById('btnBrandHome');
      if (btn) btn.click();
    } catch (_) {}
  }

  function ensurePanel() {
    if (typeof document === 'undefined') return;
    var modal = document.getElementById('p100StoryModal');
    if (!modal) {
      if (lastModalEl && tracker.pendingHomeRefresh) {
        tracker.pendingHomeRefresh = false;
        tracker.currentKind = null;
        refreshHomeNow();
      }
      lastModalEl = null;
      return;
    }
    if (modal !== lastModalEl) {
      lastModalEl = modal;
      tracker.currentKind = null;
    }
    var card = modal.querySelector('.p35-modal-card');
    if (!card) return;
    var res = observeStoryModalText(tracker, card.textContent || '', function () {
      if (typeof global.__eigoFlowRecordDailyPrintDone === 'function') {
        return global.__eigoFlowRecordDailyPrintDone();
      }
      return null;
    });
    if (res.recorded) {
      try { markCardDoneToday(typeof localStorage !== 'undefined' ? localStorage : null, CARD_ID, localDateKey(new Date())); } catch (_) {}
      renderPanel(modal, card);
    }
  }

  function initObserver() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    var start = function () {
      if (!document.body) return;
      var obs = new MutationObserver(function () { ensurePanel(); });
      obs.observe(document.body, { childList: true, subtree: true });
      ensurePanel();
    };
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start);
  }

  initObserver();

  global.EigoFlowStoryReadingFinish = {
    COMPLETION_PHRASES: COMPLETION_PHRASES,
    localDateKey: localDateKey,
    detectCompletionKind: detectCompletionKind,
    createStoryFinishTracker: createStoryFinishTracker,
    observeStoryModalText: observeStoryModalText,
    markCardDoneToday: markCardDoneToday,
    ensurePanel: ensurePanel
  };
})(typeof window !== 'undefined' ? window : globalThis);

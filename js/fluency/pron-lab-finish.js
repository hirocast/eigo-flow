/* ============================================================================
 * Eigo Flow — Phase 175: Pronunciation Lab finish route (mic-less / silent)
 * - The pron lab modal (js/app.js p102OpenPronLabModal) had no completion
 *   state at all: no result, no print-count advance, only the close button.
 *   In a mic-less environment (no SpeechRecognition, mic permission denied,
 *   or a place where the learner cannot speak aloud) the auto-nav cooldown
 *   print could never be finished, so progress stalled.
 * - This split plugin (app.js untouched) watches for the modal and injects a
 *   finish panel at its foot:
 *     * Silent route: 3 tap-to-check steps (follow the linked sounds with
 *       your eyes / move only your mouth through the sentence / listen to
 *       the model or re-read silently), then complete.
 *     * Mic route: once a diagnosis result (認識率) is shown, complete
 *       directly without the silent steps.
 * - Completion advances today's print count exactly once per modal session
 *   via window.__eigoFlowRecordDailyPrintDone (registered by study-order.js
 *   selectSlotPlan), marks the k14_pron_lab auto-nav card done for today,
 *   and shows a fact-based result (today's print count, cumulative finishes)
 *   with one primary CTA: ★ おすすめ本線 ▶ 次のプリントへ進む.
 * - Vanilla JS, offline-safe, localStorage backward-compatible (new key
 *   only), local-date basis, no home buttons added.
 * ============================================================================ */
(function (global) {
  'use strict';

  var LS_KEY = 'eigo_flow_pron_lab_finish_v1';
  var LS_DAILY_DONE_KEY = 'eigo_flow_autonav_done_v1';
  var CARD_ID = 'k14_pron_lab';
  var PANEL_ID = 'p175PronFinishPanel';

  var SILENT_STEPS = [
    '① 文を目で追い、音がつながる所（‿）を確認した',
    '② 声は出さず、口の形だけ動かして1回通した',
    '③ お手本を聞いた（聞けない所では文をもう一度目で追った）'
  ];

  function localDateKey(d) {
    var dt = (d && typeof d.getFullYear === 'function') ? d : new Date();
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }

  function createSession() {
    return { steps: [false, false, false], completed: false, mode: null, printCount: null };
  }

  function toggleStep(session, idx) {
    if (!session || session.completed) return session;
    if (idx < 0 || idx >= SILENT_STEPS.length) return session;
    session.steps[idx] = !session.steps[idx];
    return session;
  }

  function stepsDoneCount(session) {
    if (!session || !Array.isArray(session.steps)) return 0;
    return session.steps.filter(Boolean).length;
  }

  // Finishable when every silent step is checked, or when a mic diagnosis
  // result is already on screen (voice route needs no extra steps).
  function canComplete(session, hasDiagnosis) {
    if (!session || session.completed) return false;
    if (hasDiagnosis) return true;
    return stepsDoneCount(session) >= SILENT_STEPS.length;
  }

  // Records completion exactly once per session. recordPrint (optional) is
  // the print-count recorder; its return value is today's print count.
  function completeSession(session, opts) {
    var o = opts || {};
    if (!session) return { blocked: true, already: false, printCount: null, mode: null };
    if (session.completed) {
      return { blocked: false, already: true, printCount: session.printCount, mode: session.mode };
    }
    if (!canComplete(session, !!o.hasDiagnosis)) {
      return { blocked: true, already: false, printCount: null, mode: null };
    }
    session.completed = true;
    session.mode = o.hasDiagnosis ? 'mic' : 'silent';
    session.printCount = null;
    if (typeof o.recordPrint === 'function') {
      try {
        var n = o.recordPrint();
        if (typeof n === 'number' && isFinite(n)) session.printCount = n;
      } catch (_) {}
    }
    return { blocked: false, already: false, printCount: session.printCount, mode: session.mode };
  }

  function loadLedger() {
    try {
      if (typeof localStorage === 'undefined') return { total: 0, lastDate: '', lastMode: '' };
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return { total: 0, lastDate: '', lastMode: '' };
      var p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return { total: 0, lastDate: '', lastMode: '' };
      return {
        total: Math.max(0, Number(p.total) || 0),
        lastDate: typeof p.lastDate === 'string' ? p.lastDate : '',
        lastMode: typeof p.lastMode === 'string' ? p.lastMode : ''
      };
    } catch (_) { return { total: 0, lastDate: '', lastMode: '' }; }
  }

  function recordLedgerFinish(mode, dateKey) {
    var led = loadLedger();
    led.total += 1;
    led.lastDate = dateKey || localDateKey(new Date());
    led.lastMode = mode || 'silent';
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(LS_KEY, JSON.stringify(led));
    } catch (_) {}
    return led;
  }

  // Same daily-done ledger the auto-nav plugins read, so the cooldown card
  // steps aside for the rest of today once the lab is actually finished.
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
  // Modal panel injection (browser only; skipped under test sandboxes)
  // --------------------------------------------------------------------------
  var session = createSession();
  var lastModalEl = null;
  var ledgerTotal = null;

  function hasDiagnosisOnScreen(card) {
    try {
      var t = card && card.textContent ? card.textContent : '';
      return t.indexOf('認識率') !== -1;
    } catch (_) { return false; }
  }

  function micUnavailable() {
    try {
      return !(global.SpeechRecognition || global.webkitSpeechRecognition);
    } catch (_) { return true; }
  }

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
    panel.style.cssText = 'margin-top:12px;padding:12px;border-radius:12px;background:#f0fdf4;border:1px solid #86efac;';

    if (session.completed) {
      var title = document.createElement('div');
      title.style.cssText = 'font-weight:900;font-size:0.95rem;color:#065f46;text-align:center;';
      title.textContent = session.mode === 'mic' ? '🎤 発音ラボ完了（マイク診断）' : '🤫 発音ラボ完了（声なし）';
      panel.appendChild(title);
      var facts = document.createElement('div');
      facts.style.cssText = 'font-size:0.82rem;font-weight:800;color:#334155;text-align:center;margin-top:6px;line-height:1.6;';
      var lines = [];
      if (session.printCount !== null) lines.push('今日のプリントは ' + session.printCount + '枚 完了しました');
      if (ledgerTotal !== null) lines.push('発音ラボの完了は累計 ' + ledgerTotal + '回です');
      facts.textContent = lines.length ? lines.join(' ／ ') : '完了を記録しました';
      panel.appendChild(facts);
      var nextBtn = makeBtn(
        '★ おすすめ本線 ▶ 次のプリントへ進む',
        'width:100%;min-height:44px;margin-top:12px;padding:11px 14px;border:none;border-radius:10px;background:#16a34a;color:#fff;font-weight:900;font-size:0.92rem;cursor:pointer;',
        function () {
          closeModal(modal);
          if (typeof global.p116RunNextPrint === 'function') global.p116RunNextPrint();
        }
      );
      panel.appendChild(nextBtn);
      var homeBtn = makeBtn(
        'ホームへ戻る',
        'width:100%;min-height:44px;margin-top:8px;padding:10px 14px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#334155;font-weight:800;font-size:0.86rem;cursor:pointer;',
        function () { closeModal(modal); }
      );
      panel.appendChild(homeBtn);
      card.appendChild(panel);
      return;
    }

    var diagnosed = hasDiagnosisOnScreen(card);
    var head = document.createElement('div');
    head.style.cssText = 'font-weight:900;font-size:0.88rem;color:#065f46;';
    head.textContent = diagnosed
      ? '✅ 診断できました。このまま完了できます'
      : (micUnavailable()
        ? '🤫 マイクが使えない環境でも、声なしで完了できます'
        : '🤫 声が出せない・マイクが使えないときは、声なしで完了できます');
    panel.appendChild(head);

    var sub = document.createElement('div');
    sub.style.cssText = 'font-size:0.76rem;font-weight:700;color:#475569;margin-top:4px;line-height:1.5;';
    sub.textContent = diagnosed
      ? '下のボタンで今日のプリントを1枚完了として記録します。'
      : '下の3つを順にやって、タップでチェックしてください（' + stepsDoneCount(session) + ' / ' + SILENT_STEPS.length + '）。';
    panel.appendChild(sub);

    if (!diagnosed) {
      SILENT_STEPS.forEach(function (label, i) {
        var on = !!session.steps[i];
        var stepBtn = makeBtn(
          (on ? '✅ ' : '⬜ ') + label,
          'display:block;width:100%;min-height:44px;margin-top:8px;padding:10px 12px;text-align:left;border-radius:10px;cursor:pointer;font-weight:800;font-size:0.84rem;line-height:1.5;'
            + (on
              ? 'border:1px solid #16a34a;background:#dcfce7;color:#065f46;'
              : 'border:1px solid #cbd5e1;background:#fff;color:#334155;'),
          function () {
            toggleStep(session, i);
            renderPanel(modal, card);
          }
        );
        stepBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        panel.appendChild(stepBtn);
      });
    }

    var ready = canComplete(session, diagnosed);
    var finishBtn = makeBtn(
      diagnosed ? '★ おすすめ本線 ▶ 完了して次のプリントへ' : '★ おすすめ本線 ▶ 声なしで完了して次のプリントへ',
      'width:100%;min-height:44px;margin-top:12px;padding:11px 14px;border:none;border-radius:10px;font-weight:900;font-size:0.92rem;'
        + (ready
          ? 'background:#16a34a;color:#fff;cursor:pointer;'
          : 'background:#e2e8f0;color:#94a3b8;cursor:not-allowed;'),
      function () {
        var res = completeSession(session, {
          hasDiagnosis: hasDiagnosisOnScreen(card),
          recordPrint: function () {
            if (typeof global.__eigoFlowRecordDailyPrintDone === 'function') {
              return global.__eigoFlowRecordDailyPrintDone();
            }
            return null;
          }
        });
        if (res.blocked) return;
        if (!res.already) {
          ledgerTotal = recordLedgerFinish(res.mode, localDateKey(new Date())).total;
          try { markCardDoneToday(typeof localStorage !== 'undefined' ? localStorage : null, CARD_ID, localDateKey(new Date())); } catch (_) {}
        }
        renderPanel(modal, card);
      }
    );
    finishBtn.disabled = !ready;
    panel.appendChild(finishBtn);
    card.appendChild(panel);
  }

  function ensurePanel() {
    if (typeof document === 'undefined') return;
    var modal = document.getElementById('p102PronModal');
    if (!modal) return;
    if (modal !== lastModalEl) {
      lastModalEl = modal;
      session = createSession();
      ledgerTotal = null;
    }
    var card = modal.querySelector('.p35-modal-card');
    if (!card) return;
    var branch = typeof card.getAttribute === 'function' ? (card.getAttribute('data-pron-branch') || '') : '';
    var existing = card.querySelector('#' + PANEL_ID);
    if (branch === 'choose') {
      if (existing) existing.remove();
      return;
    }
    if (branch === 'voice' && !session.completed && !hasDiagnosisOnScreen(card)) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    renderPanel(modal, card);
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

  global.EigoFlowPronLabFinish = {
    SILENT_STEPS: SILENT_STEPS,
    localDateKey: localDateKey,
    createSession: createSession,
    toggleStep: toggleStep,
    stepsDoneCount: stepsDoneCount,
    canComplete: canComplete,
    completeSession: completeSession,
    loadLedger: loadLedger,
    recordLedgerFinish: recordLedgerFinish,
    markCardDoneToday: markCardDoneToday,
    ensurePanel: ensurePanel
  };
})(typeof window !== 'undefined' ? window : globalThis);

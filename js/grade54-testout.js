/* Eigo Flow — 5/4級テストアウト診断 (2026-12-16 第2弾)
 * 目標級3級のとき、①ウォームアップと②核の理解に5級・4級の未確認項目を出す予約枠。
 * 初見で速く正解した項目は既存の復習記録で長期側へ送られ、誤答・遅い正答は弱点/復習へ回る。
 * ③実戦・④アウトプットは従来どおり3級。未確認が減れば予約枠は自然に消える。
 * study-order.js の順序・完了配線は変更しない（自動ナビ優先度のみ）。
 */
(function (global) {
  'use strict';
  var LS_DAILY_DONE_KEY = 'eigo_flow_autonav_done_v1';
  // 完全理解の母数（5級185・4級220）を未確認量の目安として使う
  var TOTALS = { '5': 185, '4': 220 };
  var DONE_RATIO = 0.9; // 9割確認できたら予約枠を終える

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function doneIdsToday() {
    try {
      var raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_DAILY_DONE_KEY) : '';
      var p = raw ? JSON.parse(raw) : null;
      return (p && p.date === todayKey() && Array.isArray(p.doneIds)) ? p.doneIds : [];
    } catch (_) { return []; }
  }
  function markDoneToday(id) {
    try {
      if (typeof localStorage === 'undefined') return;
      var cur = doneIdsToday();
      if (cur.indexOf(id) < 0) cur.push(id);
      localStorage.setItem(LS_DAILY_DONE_KEY, JSON.stringify({ date: todayKey(), doneIds: cur }));
    } catch (_) {}
  }
  function solvedCount(ks, grade) {
    if (global.EigoFlowMasteryLedger && typeof global.EigoFlowMasteryLedger.getTestoutStats === 'function') {
      return global.EigoFlowMasteryLedger.getTestoutStats(ks, grade).confirmed;
    }
    var sm = (ks && ks.eikenSolved) || {};
    var re = new RegExp('^e[vorlw]' + grade + '_');
    return Object.keys(sm).filter(function (k) { return re.test(k) && sm[k] > 0; }).length;
  }
  function remaining(ks, grade) {
    if (global.EigoFlowMasteryLedger && typeof global.EigoFlowMasteryLedger.getTestoutStats === 'function') {
      return global.EigoFlowMasteryLedger.getTestoutStats(ks, grade).remaining;
    }
    return Math.max(0, TOTALS[grade] - solvedCount(ks, grade));
  }
  function needsCheck(ks, grade) {
    if (global.EigoFlowMasteryLedger && typeof global.EigoFlowMasteryLedger.getTestoutStats === 'function') {
      var st = global.EigoFlowMasteryLedger.getTestoutStats(ks, grade);
      return st.confirmedRatio < DONE_RATIO;
    }
    return solvedCount(ks, grade) < TOTALS[grade] * DONE_RATIO;
  }
  // 級配分の目安 5級20% : 4級25%（残りは3級55%を③④で担保）。
  // 両級とも未確認なら日替わりで 4:5 の比率で振り分ける。
  function pickGrade(ks, dayIdx, slot) {
    var need5 = needsCheck(ks, '5');
    var need4 = needsCheck(ks, '4');
    if (!need5 && !need4) return null;
    if (need5 && !need4) return '5';
    if (need4 && !need5) return '4';
    return ((dayIdx + slot) % 9) < 4 ? '5' : '4';
  }

  function buildCard(ctx) {
    if (!ctx || String(ctx.tg || '') !== '3' || !ctx.actions) return null;
    var done = Math.max(0, Number(ctx.todayPrintDone) || 0);
    var slot = done % 5;
    if (slot !== 0 && slot !== 1) return null; // ①②だけ。③④は3級実戦を並走
    var id = 'grade54_testout_slot' + slot;
    if (doneIdsToday().indexOf(id) >= 0) return null;
    var ks = typeof ctx.getKmState === 'function' ? (ctx.getKmState() || {}) : {};
    var dayIdx = (typeof ctx.dayIndex === 'number' && Number.isFinite(ctx.dayIndex))
      ? ctx.dayIndex
      : (function () { var d = new Date(); return d.getFullYear() * 366 + d.getMonth() * 31 + d.getDate(); })();
    var grade = pickGrade(ks, dayIdx, slot);
    if (!grade) return null;
    var remain = remaining(ks, grade);
    if (slot === 0) {
      if (typeof ctx.actions.gPartBatch !== 'function') return null;
      return {
        id: id,
        slotRole: 'warmup',
        priority: 69,
        urgent: false,
        badge: '🌱 ウォームアップ（' + grade + '級チェック・未確認あと約' + remain + '件）',
        title: grade + '級チェック（10問）',
        desc: '知っている問題はすぐ次へ進みます。間違えた所だけ後で復習します。',
        cta: grade + '級チェックをはじめる',
        run: function () {
          markDoneToday(id);
          ctx.actions.gPartBatch(grade, 'vocab', 10);
        }
      };
    }
    var useDrill = typeof ctx.actions.openPatternDrill === 'function';
    if (!useDrill && typeof ctx.actions.gPartBatch !== 'function') return null;
    return {
      id: id,
      slotRole: 'core_input',
      priority: 69,
      urgent: false,
      badge: '🌱 核の理解（' + grade + '級の型チェック・未確認あと約' + remain + '件）',
      title: grade + '級の型チェック',
      desc: '基本の型が身についているか短く確認します。できていればすぐ3級へ戻ります。',
      cta: grade + '級の型チェックをはじめる',
      run: function () {
        markDoneToday(id);
        if (useDrill) ctx.actions.openPatternDrill(grade);
        else ctx.actions.gPartBatch(grade, 'order', 10);
      }
    };
  }

  if (global.EigoFlowAutoNavHooks && typeof global.EigoFlowAutoNavHooks.register === 'function') {
    global.EigoFlowAutoNavHooks.register(buildCard);
  }
  global.EigoFlowGrade54Testout = {
    TOTALS: TOTALS,
    solvedCount: solvedCount,
    remaining: remaining,
    needsCheck: needsCheck,
    pickGrade: pickGrade,
    buildCard: buildCard
  };
})(typeof window !== 'undefined' ? window : globalThis);

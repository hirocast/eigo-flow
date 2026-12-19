/* Eigo Flow — 第3弾: 母数台帳と定着表示 (Issue #143 / Phase 188)
 * - 級別の母数を固定: 語彙(5級570/4級650/3級778語)・文法単元(各8)・英検4領域(185/220/267)・3級ライティング(16)
 * - 対応教材0件の形式も母数台帳に残し「教材不足」と表示する
 * - 出題カバー率（直接解答した項目/母数）と定着確認率（別日にヒントなしで再正解/母数）を分離
 * - 1回正解で定着と数えない。後から誤答したら要再確認に戻す。保存は増やさず既存ログから導出
 * - テストアウト(grade54-testout.js)の未確認量推定を母数台帳ベースへ精密化
 */
(function (global) {
  'use strict';

  var DAY_MS = 86400000;

  // 実測に基づく級別母数台帳（2026-12-16時点の実データ件数と一致）
  var LEDGER = {
    '5': {
      grade: '5',
      vocabTarget: 570,
      grammarUnits: ['k5_1', 'k5_2', 'k5_3', 'k5_4', 'k5_5', 'k5_6', 'k5_7', 'k5_8'],
      eikenParts: { vocab: 65, order: 30, reading: 38, listening: 60 },
      eikenTotal: 193,
      writingTotal: 0,
      formats: [
        { key: 'vocab', label: '短文・会話の空所', count: 65, required: true, prefix: 'ev5_' },
        { key: 'order', label: '語句整序', count: 30, required: true, prefix: 'eo5_' },
        { key: 'reading', label: '長文読解', count: 38, required: true, prefix: 'er5_' },
        { key: 'listening', label: 'リスニング（第1〜3部）', count: 60, required: true, prefix: 'el5_' }
      ]
    },
    '4': {
      grade: '4',
      vocabTarget: 650,
      grammarUnits: ['k4_1', 'k4_2', 'k4_3', 'k4_4', 'k4_5', 'k4_6', 'k4_7', 'k4_8'],
      eikenParts: { vocab: 70, order: 30, reading: 52, listening: 80 },
      eikenTotal: 232,
      writingTotal: 0,
      formats: [
        { key: 'vocab', label: '短文・会話の空所', count: 70, required: true, prefix: 'ev4_' },
        { key: 'order', label: '語句整序', count: 30, required: true, prefix: 'eo4_' },
        { key: 'reading', label: '長文読解', count: 52, required: true, prefix: 'er4_' },
        { key: 'listening', label: 'リスニング（第1〜3部）', count: 80, required: true, prefix: 'el4_' }
      ]
    },
    '3': {
      grade: '3',
      vocabTarget: 778,
      grammarUnits: ['k3_1', 'k3_2', 'k3_3', 'k3_4', 'k3_5', 'k3_6', 'k3_7', 'k3_8'],
      eikenParts: { vocab: 90, order: 40, reading: 59, listening: 90 },
      eikenTotal: 279,
      writingTotal: 16,
      formats: [
        { key: 'vocab', label: '短文・会話の空所', count: 90, required: true, prefix: 'ev3_' },
        { key: 'order', label: '語句整序', count: 40, required: true, prefix: 'eo3_' },
        { key: 'reading', label: '長文読解', count: 59, required: true, prefix: 'er3_' },
        { key: 'listening', label: 'リスニング（第1〜3部）', count: 90, required: true, prefix: 'el3_' },
        { key: 'writing_email', label: 'ライティング（Eメール）', count: 8, required: true, prefix: 'ew3_email_' },
        { key: 'writing_opinion', label: 'ライティング（意見論述）', count: 8, required: true, prefix: 'ew3_opinion_' }
      ]
    }
  };

  function localDateKey(ms) {
    var d = typeof ms === 'number' && Number.isFinite(ms) ? new Date(ms) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function classifyFormatStatus(count) {
    var n = Math.max(0, Number(count) || 0);
    return n > 0 ? 'ready' : '教材不足';
  }

  function pct(part, total) {
    var t = Math.max(0, Number(total) || 0);
    if (t <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((Math.max(0, Number(part) || 0) / t) * 100)));
  }

  // 単一項目の状態判定: 'unseen' | 'covered' | 'needs_recheck' | 'confirmed'
  // 1回正解で定着と数えない。後から誤答したら要再確認に戻す。
  function classifyItemStatus(solvedCount, weakCount, fsrsCard, attemptMeta) {
    var solved = Math.max(0, Number(solvedCount) || 0);
    var weak = Math.max(0, Number(weakCount) || 0);
    var card = fsrsCard && typeof fsrsCard === 'object' ? fsrsCard : null;
    var meta = attemptMeta && typeof attemptMeta === 'object' ? attemptMeta : null;
    var reps = card ? Math.max(0, Number(card.reps) || 0) : 0;

    if (solved === 0 && weak === 0 && reps === 0) return 'unseen';
    // 後から誤答した項目は必ず要再確認へ戻す
    if (weak > 0) return 'needs_recheck';
    if (card && Number(card.lastGrade) === 1) return 'needs_recheck';
    if (meta && meta.lastResult === 'wrong') return 'needs_recheck';

    // 明示的な試行日ログがある場合: 別日にヒントなしで再正解したか厳密判定
    if (meta && Array.isArray(meta.correctDays)) {
      var uniqDays = {};
      for (var i = 0; i < meta.correctDays.length; i++) {
        if (meta.correctDays[i]) uniqDays[String(meta.correctDays[i])] = 1;
      }
      var dayCount = Object.keys(uniqDays).length;
      if (dayCount >= 2 && !meta.usedHintOnLast) return 'confirmed';
      return 'covered';
    }

    // 既存FSRSログからの導出: reps>=2 かつ 直近がヒントなし正答(Good=3/Easy=4) かつ 間隔1日以上(別日再確認)
    if (card) {
      var g = Number(card.lastGrade) || 0;
      var iv = Number(card.intervalDays) || 0;
      var diffDay = !!(card.firstAt && card.lastAt && localDateKey(card.firstAt) !== localDateKey(card.lastAt));
      if (reps >= 2 && g >= 3 && (diffDay || iv >= 1)) return 'confirmed';
      return 'covered';
    }

    // 既存eikenSolvedのみのログ（後方互換）: 1回正解は出題カバー止まり、2回以上かつ弱点ゼロで定着確認
    if (solved >= 2) return 'confirmed';
    return 'covered';
  }

  function findFsrsCard(fsrsMap, id) {
    if (!fsrsMap || typeof fsrsMap !== 'object' || !id) return null;
    return fsrsMap[id] || fsrsMap['eiken:' + id] || fsrsMap['ek:' + id] || null;
  }

  function computeGradeLedger(ks, grade, opts) {
    var g = String(grade || '3');
    var def = LEDGER[g] || LEDGER['3'];
    var state = ks && typeof ks === 'object' ? ks : {};
    var o = opts && typeof opts === 'object' ? opts : {};
    var sm = state.eikenSolved || {};
    var wm = o.weakMap || state.eikenWeak || {};
    var fMap = (global.EigoFlowFSRS && typeof global.EigoFlowFSRS.mergeFsrsStores === 'function') ? global.EigoFlowFSRS.mergeFsrsStores(state) : Object.assign({}, state.fsrsCards || {}, state.fsrsMap || {});
    var attemptLog = state.attemptLog || {};
    var reGrade = new RegExp('^e[vorl]' + g + '_');
    var reWrite = new RegExp('^ew' + g + '_');

    var seenMap = {};
    Object.keys(sm).forEach(function (k) { if (reGrade.test(k)) seenMap[k] = 1; });
    Object.keys(wm).forEach(function (k) { if (reGrade.test(k)) seenMap[k] = 1; });
    Object.keys(fMap).forEach(function (k) {
      var clean = k.replace(/^(eiken|ek):/, '');
      if (reGrade.test(clean)) seenMap[clean] = 1;
    });

    var eikenCovered = 0;
    var eikenConfirmed = 0;
    var needsRecheck = 0;
    var partStats = { vocab: { c: 0, ok: 0 }, order: { c: 0, ok: 0 }, reading: { c: 0, ok: 0 }, listening: { c: 0, ok: 0 }, writing_email: { c: 0, ok: 0 }, writing_opinion: { c: 0, ok: 0 } };
    var writeSeenMap = {};
    Object.keys(sm).forEach(function (k) { if (reWrite.test(k)) writeSeenMap[k] = 1; });
    Object.keys(wm).forEach(function (k) { if (reWrite.test(k)) writeSeenMap[k] = 1; });
    Object.keys(fMap).forEach(function (k) {
      var clean = k.replace(/^(eiken|ek):/, '');
      if (reWrite.test(clean)) writeSeenMap[clean] = 1;
    });
    var writingCovered = 0;
    var writingConfirmed = 0;
    Object.keys(writeSeenMap).forEach(function (id) {
      var st = classifyItemStatus(sm[id] || 0, wm[id] || 0, findFsrsCard(fMap, id), attemptLog[id]);
      if (st === 'unseen') return;
      writingCovered++;
      if (st === 'confirmed') writingConfirmed++;
      if (st === 'needs_recheck') needsRecheck++;
      var wk = id.indexOf('email') >= 0 ? 'writing_email' : 'writing_opinion';
      partStats[wk].c++;
      if (st === 'confirmed') partStats[wk].ok++;
    });

    Object.keys(seenMap).forEach(function (id) {
      var st = classifyItemStatus(sm[id] || 0, wm[id] || 0, findFsrsCard(fMap, id), attemptLog[id]);
      if (st === 'unseen') return;
      eikenCovered++;
      if (st === 'confirmed') eikenConfirmed++;
      if (st === 'needs_recheck') needsRecheck++;
      var partKey = id.indexOf('ev') === 0 ? 'vocab'
        : id.indexOf('eo') === 0 ? 'order'
        : id.indexOf('er') === 0 ? 'reading'
        : id.indexOf('el') === 0 ? 'listening' : '';
      if (partKey && partStats[partKey]) {
        partStats[partKey].c++;
        if (st === 'confirmed') partStats[partKey].ok++;
      }
    });

    // 語彙バンク（kotobaMastery＋vocabStages/vocabWeak を級別に統合集計：#470）
    var km = state.kotobaMastery || {};
    var vStages = state.vocabStages && typeof state.vocabStages === 'object' ? state.vocabStages : {};
    var vWeak = state.vocabWeak && typeof state.vocabWeak === 'object' ? state.vocabWeak : {};
    var vocabCovered = 0;
    var vocabConfirmed = 0;
    var seenVocabWord = Object.create(null);
    var vocabKeys = Object.keys(km);
    for (var vi = 0; vi < vocabKeys.length; vi++) {
      var vk = vocabKeys[vi];
      var val = km[vk];
      var isGradeKey = vk.indexOf('g' + g + ':') === 0 || vk.indexOf(g + ':') === 0;
      var hasAnyPrefix = /^[g]?[345]:/.test(vk);
      if (hasAnyPrefix && !isGradeKey) continue;
      if (!hasAnyPrefix && g !== '5') continue;
      var bareWord = vk.replace(/^[g]?[345]:/, '').trim().toLowerCase();
      seenVocabWord[bareWord] = true;
      var stRec = vStages[bareWord];
      var isWeakWord = !!(vWeak[bareWord] && Number(vWeak[bareWord].count) > 0);
      if (stRec && typeof stRec === 'object' && String(stRec.grade || g) === g) {
        vocabCovered++;
        if (isWeakWord) needsRecheck++;
        else if (Number(stRec.stage) >= 3) vocabConfirmed++;
      } else if (typeof val === 'number') {
        if (val > 0) vocabCovered++;
        if (isWeakWord) needsRecheck++;
        else if (val >= 2) vocabConfirmed++;
      } else if (val && typeof val === 'object') {
        var vst = classifyItemStatus(val.correct || val.reps || 0, val.weak || 0, val, val);
        if (vst !== 'unseen') vocabCovered++;
        if (isWeakWord || vst === 'needs_recheck') needsRecheck++;
        else if (vst === 'confirmed') vocabConfirmed++;
      }
    }
    var stKeys = Object.keys(vStages);
    for (var si = 0; si < stKeys.length; si++) {
      var sk = stKeys[si];
      if (seenVocabWord[sk]) continue;
      var sr = vStages[sk];
      if (!sr || typeof sr !== 'object' || String(sr.grade || '3') !== g) continue;
      vocabCovered++;
      var isWeakOnly = !!(vWeak[sk] && Number(vWeak[sk].count) > 0);
      if (isWeakOnly) needsRecheck++;
      else if (Number(sr.stage) >= 3) vocabConfirmed++;
    }
    vocabCovered = Math.min(def.vocabTarget, vocabCovered);
    vocabConfirmed = Math.min(vocabCovered, vocabConfirmed);

    // 文法単元（passed ログから導出）
    var passed = state.passed || {};
    var grammarCovered = 0;
    var grammarConfirmed = 0;
    for (var gi = 0; gi < def.grammarUnits.length; gi++) {
      var uid = def.grammarUnits[gi];
      var pVal = passed[uid];
      if (!pVal) continue;
      grammarCovered++;
      if (typeof pVal === 'number' ? pVal >= 2 : (pVal && typeof pVal === 'object' && (Number(pVal.reps) || 0) >= 2)) {
        grammarConfirmed++;
      }
    }

    // 形式別台帳（教材0件の形式も母数枠に残し「教材不足」と明示）
    var extraFormats = Array.isArray(o.extraFormats) ? o.extraFormats : [];
    var allFormats = def.formats.concat(extraFormats).map(function (fmt) {
      var cnt = Math.max(0, Number(fmt.count) || 0);
      var ps = partStats[fmt.key] || { c: 0, ok: 0 };
      var cov = Math.min(cnt, ps.c);
      var conf = Math.min(cov, ps.ok);
      return {
        key: fmt.key,
        label: fmt.label,
        denominator: cnt,
        covered: cov,
        confirmed: conf,
        coveragePct: pct(cov, cnt),
        confirmedPct: pct(conf, cnt),
        materialStatus: classifyFormatStatus(cnt)
      };
    });

    var eikenCap = def.eikenTotal;
    eikenCovered = Math.min(eikenCap, eikenCovered);
    eikenConfirmed = Math.min(eikenCovered, eikenConfirmed);

    var totalDenominator = def.vocabTarget + def.grammarUnits.length + def.eikenTotal + def.writingTotal;
    writingCovered = Math.min(def.writingTotal, writingCovered);
    writingConfirmed = Math.min(writingCovered, writingConfirmed);
    var totalCovered = vocabCovered + grammarCovered + eikenCovered + writingCovered;
    var totalConfirmed = vocabConfirmed + grammarConfirmed + eikenConfirmed + writingConfirmed;

    return {
      grade: g,
      vocabTarget: def.vocabTarget,
      vocabCovered: vocabCovered,
      vocabConfirmed: vocabConfirmed,
      vocabCoveragePct: pct(vocabCovered, def.vocabTarget),
      vocabConfirmedPct: pct(vocabConfirmed, def.vocabTarget),
      grammarTotal: def.grammarUnits.length,
      grammarCovered: grammarCovered,
      grammarConfirmed: grammarConfirmed,
      eikenTotal: eikenCap,
      eikenCovered: eikenCovered,
      eikenConfirmed: eikenConfirmed,
      eikenCoveragePct: pct(eikenCovered, eikenCap),
      eikenConfirmedPct: pct(eikenConfirmed, eikenCap),
      writingTotal: def.writingTotal,
      writingCovered: writingCovered,
      writingConfirmed: writingConfirmed,
      totalDenominator: totalDenominator,
      totalCovered: totalCovered,
      totalConfirmed: totalConfirmed,
      coveragePct: pct(totalCovered, totalDenominator),
      confirmedPct: pct(totalConfirmed, totalDenominator),
      needsRecheckCount: needsRecheck,
      unconfirmedCount: Math.max(0, totalDenominator - totalConfirmed),
      eikenUnconfirmedCount: Math.max(0, eikenCap - eikenConfirmed),
      formats: allFormats
    };
  }

  // テストアウト(grade54-testout.js)向けの精密未確認量推定
  function getTestoutStats(ks, grade) {
    var snap = computeGradeLedger(ks, grade);
    return {
      grade: snap.grade,
      total: snap.eikenTotal,
      covered: snap.eikenCovered,
      confirmed: snap.eikenConfirmed,
      remaining: snap.eikenUnconfirmedCount,
      vocabRemaining: Math.max(0, snap.vocabTarget - snap.vocabConfirmed),
      confirmedRatio: snap.eikenTotal > 0 ? snap.eikenConfirmed / snap.eikenTotal : 1,
      coverageRatio: snap.eikenTotal > 0 ? snap.eikenCovered / snap.eikenTotal : 1
    };
  }

  // ホームの折りたたみ詳細用DOMノード（390px収まり・内部用語ゼロ・事実ベース）
  function buildLedgerDetailsNode(ks, targetGrade) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    var g = String(targetGrade || '3');
    var snap = computeGradeLedger(ks, g);
    var details = document.createElement('details');
    details.className = 'p188-ledger-details';
    details.style.cssText = 'margin-top:6px;padding:6px 9px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.74rem;color:#334155;';

    var sum = document.createElement('summary');
    sum.style.cssText = 'cursor:pointer;font-weight:800;color:#475569;list-style:none;';
    sum.textContent = '▸ ' + g + '級の出題と定着の内訳を見る（本番問題 ' + snap.eikenCoveragePct + '%・' + snap.eikenCovered + '/' + snap.eikenTotal + '問 / 定着 ' + snap.eikenConfirmedPct + '%）';
    details.appendChild(sum);

    var note = document.createElement('div');
    note.style.cssText = 'margin-top:5px;line-height:1.45;color:#475569;';
    note.textContent = '※ここは本番問題' + snap.eikenTotal + '問の進捗です（単語カードの記憶の目安とは別集計）。1回解いた問題＝出題済み、別日にヒントなしで再正解＝定着確認です。';
    details.appendChild(note);

    var rows = [
      '語彙バンク: 出題 ' + snap.vocabCovered + '/' + snap.vocabTarget + '語（' + snap.vocabCoveragePct + '%） / 定着 ' + snap.vocabConfirmed + '語（' + snap.vocabConfirmedPct + '%）',
      '文法単元: 出題 ' + snap.grammarCovered + '/' + snap.grammarTotal + '単元 / 定着 ' + snap.grammarConfirmed + '単元',
      '実戦問題: 出題 ' + snap.eikenCovered + '/' + snap.eikenTotal + '問（' + snap.eikenCoveragePct + '%） / 定着 ' + snap.eikenConfirmed + '問（' + snap.eikenConfirmedPct + '%）'
    ];
    for (var i = 0; i < snap.formats.length; i++) {
      var f = snap.formats[i];
      if (f.materialStatus === '教材不足') {
        rows.push('・' + f.label + ': 教材不足（0問）');
      } else {
        rows.push('・' + f.label + ': 出題 ' + f.covered + '/' + f.denominator + '問 / 定着 ' + f.confirmed + '問');
      }
    }
    if (snap.needsRecheckCount > 0) {
      rows.push('要再確認（誤答あり）: ' + snap.needsRecheckCount + '項目');
    }

    var list = document.createElement('div');
    list.style.cssText = 'margin-top:5px;display:flex;flex-direction:column;gap:3px;line-height:1.4;';
    for (var j = 0; j < rows.length; j++) {
      var line = document.createElement('div');
      line.textContent = rows[j];
      list.appendChild(line);
    }
    details.appendChild(list);

    var allUnits126 = Array.isArray(global.EIGO_FLOW_STUDY_UNITS) ? global.EIGO_FLOW_STUDY_UNITS : (Array.isArray(global.KUMON_UNITS) ? global.KUMON_UNITS : []);
    var gradeUnits126 = allUnits126.filter(function (u) {
      return u && String(u.grade) === g;
    });
    if (gradeUnits126.length > 0) {
      var uDet = document.createElement('details');
      uDet.className = 'p126-grammar-unit-list';
      uDet.style.cssText = 'margin-top:8px;padding:6px 8px;border-radius:9px;background:#ffffff;border:1px solid #cbd5e1;';
      var uSum = document.createElement('summary');
      uSum.style.cssText = 'cursor:pointer;font-weight:800;color:#1e293b;list-style:none;';
      uSum.textContent = '📖 ' + g + '級の文法単元一覧（' + gradeUnits126.length + '単元）を開いて選ぶ';
      uDet.appendChild(uSum);

      var passedMap126 = (ks && ks.passed && typeof ks.passed === 'object') ? ks.passed : {};
      var nextUnitId131 = '';
      for (var ni = 0; ni < gradeUnits126.length; ni++) {
        var nu = gradeUnits126[ni];
        var nd = 0;
        for (var ns = 1; ns <= 4; ns++) { if (passedMap126[nu.id + '_' + ns]) nd++; }
        if (nd < 4) { nextUnitId131 = nu.id; break; }
      }
      var uWrap = document.createElement('div');
      uWrap.style.cssText = 'margin-top:6px;display:flex;flex-direction:column;gap:5px;';
      for (var ui = 0; ui < gradeUnits126.length; ui++) {
        (function (u) {
          var stDone = 0;
          var stNames134 = ['words', 'idioms', 'grammar', 'unit_test'];
          for (var st = 1; st <= 4; st++) {
            if (passedMap126[u.id + '_' + stNames134[st - 1]] || passedMap126[u.id + '_' + st]) stDone++;
          }
          var badgeTxt = stDone >= 4 ? '✅ 定着' : (stDone > 0 ? ('📝 出題済 ' + stDone + '/4') : '未挑戦');
          var row = document.createElement('div');
          row.className = 'p126-grammar-unit-row';
          row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 6px;border-top:1px solid #e2e8f0;';
          var lbl = document.createElement('div');
          lbl.style.cssText = 'min-width:0;flex:1;line-height:1.35;';
          lbl.textContent = (u.id === nextUnitId131 ? '★ 次はこれ｜' : '') + u.title + '（' + badgeTxt + '）';
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn xs soft p126-open-unit-btn';
          if (btn.dataset) btn.dataset.unitId = u.id;
          btn.style.cssText = 'min-height:36px;padding:4px 10px;font-size:0.72rem;font-weight:800;flex-shrink:0;';
          btn.textContent = '▶ 開く';
          btn.onclick = function () {
            if (typeof global.openGrammarUnit === 'function') {
              global.openGrammarUnit(u.id, 1);
            } else if (global.EigoFlowApp && typeof global.EigoFlowApp.startKumonStage === 'function') {
              global.EigoFlowApp.startKumonStage(u, 1);
            }
          };
          row.appendChild(lbl);
          row.appendChild(btn);
          uWrap.appendChild(row);
        })(gradeUnits126[ui]);
      }
      uDet.appendChild(uWrap);
      details.appendChild(uDet);
    }

    return details;
  }

  global.EigoFlowMasteryLedger = {
    LEDGER: LEDGER,
    DAY_MS: DAY_MS,
    localDateKey: localDateKey,
    classifyFormatStatus: classifyFormatStatus,
    classifyItemStatus: classifyItemStatus,
    computeGradeLedger: computeGradeLedger,
    getTestoutStats: getTestoutStats,
    buildLedgerDetailsNode: buildLedgerDetailsNode
  };
})(typeof window !== 'undefined' ? window : globalThis);

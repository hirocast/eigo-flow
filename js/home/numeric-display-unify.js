/* ============================================================================
 * Eigo Flow — Phase 180: numeric display unification (数字表示の一本化)
 * - Phase 179 strict audit measured three coexisting number systems on
 *   home: "今日 0/15問" in three places (header streak pill, hero
 *   motivation pill, stats), the print bundle "◯/5枚", and the exam
 *   countdown. Result CTAs said "次のプリントへ進む（5/5枚目）" while
 *   home said "3/5・次4枚目", so the same progress read as a
 *   contradiction.
 * - This split plugin (app.js untouched except the version line) makes
 *   the print bundle the single primary number: the header pill keeps
 *   only the streak, the hero pill shows today's prints from the shared
 *   p116GetDailyPrintStats, and next-print CTAs are rewritten to
 *   "次は◯枚目・今日◯/5枚完了" so result and home always agree.
 *   The 0/15 question count stays only in the stats area.
 * - No home buttons added, no display added (two pills relabelled),
 *   voice/silent unaffected, localStorage untouched.
 * ============================================================================ */
(function (global) {
  'use strict';

  // Header pill: keep the streak, drop the duplicated today count.
  function unifyHeaderStreak(text) {
    return String(text || '').replace(/\s*\|\s*今日\s*\d+\/\d+.*$/, '');
  }

  // Hero pill: today's prints from the shared stats (single source).
  function todayPrintPillText(stats) {
    if (!stats) return null;
    var done = Math.max(0, Number(stats.done) || 0);
    var goal = Math.max(1, Number(stats.goal) || 5);
    if (done >= goal) return '🎉 今日の目安クリア！';
    return '📚 今日のプリント ' + done + '/' + goal + '枚・次は' + (done + 1) + '枚目';
  }

  // Result/home CTAs: "（5/5枚目）" -> "（次は5枚目・今日4/5枚完了）" so
  // the fraction can never be misread against the home bundle count.
  function unifyNextPrintText(text) {
    var t = String(text || '');
    t = t.replace(/次のプリントへ進む（(\d+)\/(\d+)枚目）/g, function (_, next, goal) {
      if (Number(next) > Number(goal)) return '追加練習へ進む（今日の目安クリア済み）';
      return '次のプリントへ進む（次は' + next + '枚目・今日' + (Number(next) - 1) + '/' + goal + '枚完了）';
    });
    t = t.replace(/(\d+)\/(\d+)枚目を(はじめる|すすめる)：/g, function (_, next, goal, verb) {
      return '次は' + next + '枚目（今日' + (Number(next) - 1) + '/' + goal + '枚完了）を' + verb + '：';
    });
    return t;
  }

  function setTextIfChanged(el, text) {
    if (el && text !== null && el.textContent !== text) el.textContent = text;
  }

  function dedupeHomeProgressAndGoal(doc, pacing) {
    if (!doc || !doc.querySelector) return;
    var pills = doc.querySelector('.p67-growth-pills');
    var msCard = doc.getElementById ? doc.getElementById('p166MilestoneCard') : null;
    if (pills && msCard && String(pills.textContent || '').indexOf('全体の進捗') !== -1) {
      var spList = msCard.querySelectorAll ? Array.prototype.slice.call(msCard.querySelectorAll('span') || []) : [];
      var blkList = msCard.querySelectorAll ? Array.prototype.slice.call(msCard.querySelectorAll('div, strong, p') || []) : [];
      var nodes = spList.concat(blkList);
      for (var s = 0; s < nodes.length; s++) {
        if (nodes[s].children && nodes[s].children.length > 0) continue;
        var st = String(nodes[s].textContent || '').trim();
        if (st.indexOf('全体の進捗') !== -1 && nodes[s].style && nodes[s].style.display !== 'none') {
          nodes[s].style.display = 'none';
        }
      }
    }
    var homeRoot = (doc.getElementById && doc.getElementById('viewHome')) || doc;
    // #504/#517: Keep only 1 visible "全体の進捗" across Home & collapse contradictory milestone print counts
    if (homeRoot && homeRoot.querySelectorAll) {
      var seenOverall = false;
      var allLeaf = homeRoot.querySelectorAll('span, div, strong, p, summary');
      for (var oi = 0; oi < allLeaf.length; oi++) {
        var on = allLeaf[oi];
        if (!on || (on.children && on.children.length > 0)) continue;
        var ot = String(on.textContent || '').trim();
        if (ot.indexOf('全体の進捗') !== -1) {
          if (!seenOverall && (!on.style || on.style.display !== 'none')) {
            seenOverall = true;
          } else if (on.style && on.style.display !== 'none') {
            on.style.display = 'none';
          }
        }
        var msMatch = ot.match(/次の節目「([^」]*（(\d+)%）)」まであと約\s*(\d+)枚（あと約\s*(\d+)枚で\s*(\d+)%へ前進）/);
        if (msMatch) {
          if (msMatch[2] === msMatch[5] || msMatch[3] === msMatch[4]) {
            on.textContent = '次の節目「' + msMatch[1] + '」まであと約 ' + msMatch[4] + '枚';
          }
        }
        if (/追加で練習する（任意・(\d+)枚目）/.test(ot)) {
          on.textContent = ot.replace(/追加で練習する（任意・(\d+)枚目）/, '追加で練習する（任意・次は$1枚目）');
        }
      }
    }
    var hdrStreak = doc.getElementById ? doc.getElementById('hdrStreak') : null;
    var hasHdrStreak = !!(hdrStreak && /連続/.test(String(hdrStreak.textContent || '')));
    var gNodes = [];
    var pushNodes = function (root) {
      if (!root || !root.querySelectorAll) return;
      var list = root.querySelectorAll('div, span, p');
      for (var i = 0; i < list.length; i++) {
        if (gNodes.indexOf(list[i]) === -1) gNodes.push(list[i]);
      }
    };
    pushNodes(msCard);
    if (homeRoot && homeRoot !== msCard) pushNodes(homeRoot);
    if (gNodes.length > 0) {
      var seenGain = false;
      for (var g = 0; g < gNodes.length; g++) {
        var gn = gNodes[g];
        if (!gn || (gn.children && gn.children.length > 0)) continue;
        var gt = String(gn.textContent || '');
        if (hasHdrStreak && /連続\s*\d+日/.test(gt) && gn !== hdrStreak) {
          var cleaned = gt
            .replace(/\s*[・･]\s*連続\s*\d+日/g, '')
            .replace(/連続\s*\d+日\s*[・･]\s*/g, '')
            .replace(/✨\s*積み上げ実績：\s*連続\s*\d+日\s*$/, '');
          if (cleaned !== gt) gn.textContent = cleaned;
          gt = cleaned;
        }
        if (gt.indexOf('✨ 積み上げ実績：') !== -1) {
          if (!seenGain && (!gn.style || gn.style.display !== 'none')) {
            seenGain = true;
          } else if (gn.style && gn.style.display !== 'none') {
            gn.style.display = 'none';
          }
        }
        var examChip526 = doc.getElementById ? doc.getElementById('p280ExamDateChip') : null;
        if (examChip526 && /あと\s*\d+日/.test(String(examChip526.textContent || '')) && gn !== examChip526) {
          if (/本番まであと\s*\d+日/.test(gt)) {
            var noDays526 = gt
              .replace(/🗓️?\s*本番まであと\s*\d+日\s*[｜|]\s*/g, '')
              .replace(/[（(]本番まであと\s*\d+日[）)]/g, '')
              .trim();
            if (noDays526 !== gt) gn.textContent = noDays526;
          }
        }
        if (/^★\s*おすすめ\s+/.test(gt) && !(gn.classList && gn.classList.contains('p85-main-cta'))) {
          gn.textContent = gt.replace(/^★\s*おすすめ\s+/, '');
        }
      }
    }
    var heroTitle = doc.querySelector('.p85-hero-title');
    var heroHasClear = !!(heroTitle && String(heroTitle.textContent || '').indexOf('今日の目標クリア') !== -1);
    if (pills && heroHasClear) {
      var pItems = pills.querySelectorAll ? pills.querySelectorAll('.p67-g-pill') : [];
      for (var p = 0; p < pItems.length; p++) {
        var pt = String(pItems[p].textContent || '');
        if ((pt.indexOf('今日の目安クリア') !== -1 || pt.indexOf('今日の分クリア') !== -1) && pItems[p].style && pItems[p].style.display !== 'none') {
          pItems[p].style.display = 'none';
        }
      }
    }
    if (heroHasClear && homeRoot && homeRoot.querySelectorAll) {
      var gClearNodes = homeRoot.querySelectorAll('span, div, p');
      for (var gc = 0; gc < gClearNodes.length; gc++) {
        var gcn = gClearNodes[gc];
        if (!gcn || gcn === heroTitle || (gcn.children && gcn.children.length > 0)) continue;
        var gct = String(gcn.textContent || '');
        if (gct.indexOf('今日の分クリア') !== -1 && gct.indexOf('｜') !== -1) {
          var trimmedGc = gct.replace(/｜✅\s*今日の分クリア[^｜]*/g, '').trim();
          if (trimmedGc !== gct) gcn.textContent = trimmedGc;
        }
      }
    }
    var gradeBar = doc.querySelector('.p85-grade-bar');
    var growthCard = doc.querySelector('.p67-growth-card');
    if (gradeBar && growthCard && String(gradeBar.textContent || '').indexOf('今やる級') !== -1) {
      var kNodes = growthCard.querySelectorAll ? growthCard.querySelectorAll('span, div, strong') : [];
      for (var k = 0; k < kNodes.length; k++) {
        if (kNodes[k].children && kNodes[k].children.length > 0) continue;
        var kt = String(kNodes[k].textContent || '');
        if (kt.indexOf('今やる級：') !== -1 && kNodes[k].style && kNodes[k].style.display !== 'none') {
          kNodes[k].style.display = 'none';
        }
      }
    }
    var isRec = (pacing && pacing.mode === 'recovery') || !!doc.querySelector('.p117-pacing-banner');
    var qLine = doc.getElementById('p167DailyQuotaLine');
    if (qLine && qLine.style) {
      var wantDisp = isRec ? 'none' : '';
      if (qLine.style.display !== wantDisp) qLine.style.display = wantDisp;
    }
    // #522: Deduplicate 精密レベル診断 button when drawer already provides #btnHomePlacementDiag
    var drawerDiagBtn = doc.getElementById ? doc.getElementById('btnHomePlacementDiag') : null;
    if (drawerDiagBtn && doc.querySelectorAll) {
      var dupDiagBtns = doc.querySelectorAll('.p138-reopen-diag');
      for (var d522 = 0; d522 < dupDiagBtns.length; d522++) {
        if (dupDiagBtns[d522] && dupDiagBtns[d522].style && dupDiagBtns[d522].style.display !== 'none') {
          dupDiagBtns[d522].hidden = true;
          dupDiagBtns[d522].style.display = 'none';
        }
      }
    }
    // #520/#539: Unify cumulative question count & unit (問・全級合計) across Home auto-save card and Growth
    if (doc.querySelectorAll) {
      var canonCum539 = null;
      try {
        if (global.EigoFlowQuestionTotals && typeof global.EigoFlowQuestionTotals.compute === 'function') {
          var appRef539 = global.EigoFlowApp || global.app;
          var data539 = appRef539 && appRef539.DATA ? appRef539.DATA : null;
          var ks539 = data539 && data539.kumon ? data539.kumon : null;
          if (data539 || ks539) {
            var tot539 = global.EigoFlowQuestionTotals.compute(data539, ks539);
            if (tot539 && typeof tot539.cumulativeTotal === 'number') canonCum539 = tot539.cumulativeTotal;
          }
        }
      } catch (_) {}
      var saveCards520 = doc.querySelectorAll('.p166-goal-progress-card, #p166MilestoneCard');
      for (var sc = 0; sc < saveCards520.length; sc++) {
        var leaves520 = saveCards520[sc] && saveCards520[sc].querySelectorAll ? saveCards520[sc].querySelectorAll('div, span, p') : [];
        for (var li = 0; li < leaves520.length; li++) {
          var ln = leaves520[li];
          if (!ln || (ln.children && ln.children.length > 0)) continue;
          var lt = String(ln.textContent || '');
          if (lt.indexOf('自動保存済み') !== -1 && /累計\s*\d+(?:件の記録|問)/.test(lt)) {
            var targetNum = canonCum539 !== null ? String(canonCum539) : '$1';
            var nextLt = lt.replace(/累計\s*(\d+)(?:件の記録|問)(?:・全級合計|（全級合計）)?/, '累計 ' + targetNum + '問（全級合計）');
            if (nextLt !== lt) ln.textContent = nextLt;
          }
        }
      }
    }
    // #598: Deduplicate visible Home metrics (progress %, streak days, days left, today sheets) outside closed <details>
    if (homeRoot && homeRoot.querySelectorAll) {
      var isHiddenOrCollapsed598 = function (node) {
        var cur = node;
        while (cur && cur !== homeRoot) {
          if (cur.hidden || (cur.style && cur.style.display === 'none')) return true;
          if (cur.tagName === 'DETAILS' && !cur.open) return true;
          cur = cur.parentNode;
        }
        return false;
      };
      var seenPct598 = false;
      var seenDays598 = !!(doc.getElementById && doc.getElementById('p280ExamDateChip') && /あと\s*\d+日/.test(String(doc.getElementById('p280ExamDateChip').textContent || '')));
      var seenToday598 = false;
      var leaves598 = homeRoot.querySelectorAll('span, div, strong, p');
      for (var i598 = 0; i598 < leaves598.length; i598++) {
        var n598 = leaves598[i598];
        if (!n598 || (n598.children && n598.children.length > 0)) continue;
        if (isHiddenOrCollapsed598(n598)) continue;
        var t598 = String(n598.textContent || '').trim();
        if (!t598) continue;
        if (hasHdrStreak && n598 !== hdrStreak && /🔥?\s*連続\s*\d+日/.test(t598)) {
          if (/^🔥?\s*連続\s*\d+日$/.test(t598)) { n598.style.display = 'none'; continue; }
          var sClean = t598.replace(/\s*[｜|・･]?\s*🔥?\s*連続\s*\d+日/g, '').trim();
          if (sClean && sClean !== t598) { n598.textContent = sClean; t598 = sClean; }
        }
        if (/進捗\s*約?\d+%/.test(t598)) {
          if (!seenPct598) seenPct598 = true;
          else { n598.style.display = 'none'; continue; }
        }
        var examChipRef = doc.getElementById ? doc.getElementById('p280ExamDateChip') : null;
        if (n598 !== examChipRef && /あと\s*\d+日/.test(t598) && !/復習|節目/.test(t598)) {
          if (!seenDays598) seenDays598 = true;
          else if (/^(?:📅\s*)?(?:\d+\/\d+\s*まで\s*)?あと\s*\d+日$/.test(t598)) { n598.style.display = 'none'; continue; }
        }
        if (/今日\s*\d+(?:\/\d+)?枚/.test(t598)) {
          if (!seenToday598) seenToday598 = true;
          else { n598.style.display = 'none'; continue; }
        }
        // #721: Collapse identical revenge count "今日のリベンジ N問（苦手の残り全体 N問）" -> "今日のリベンジ N問"
        var revEq721 = t598.match(/(今日のリベンジ\s*(\d+)問)（苦手の残り全体\s*(\d+)問）/);
        if (revEq721 && revEq721[2] === revEq721[3]) {
          n598.textContent = t598.replace(revEq721[0], revEq721[1]);
          t598 = n598.textContent;
        }
        // #721: Avoid repeating "目標 G枚＋追加 E枚" in print-stack header when stamp pills already show them
        var stackHdr721 = t598.match(/^(💮\s*今日\s*\d+枚完了！)（目標\s*\d+枚＋追加\s*\d+枚・(次は\s*\d+枚目)）$/);
        if (stackHdr721) {
          n598.textContent = stackHdr721[1] + '（' + stackHdr721[2] + '）';
          t598 = n598.textContent;
        }
      }
      // #721: Strip duplicate "次はN枚目" from optional extra-practice summary when already shown on Home
      var hasVisibleNextSheet721 = false;
      for (var ni721 = 0; ni721 < leaves598.length; ni721++) {
        var nn721 = leaves598[ni721];
        if (!nn721 || (nn721.children && nn721.children.length > 0) || isHiddenOrCollapsed598(nn721)) continue;
        if (/次は\s*\d+枚目/.test(String(nn721.textContent || ''))) { hasVisibleNextSheet721 = true; break; }
      }
      if (hasVisibleNextSheet721) {
        var sumList721 = homeRoot.querySelectorAll('summary');
        for (var si721 = 0; si721 < sumList721.length; si721++) {
          var sm721 = sumList721[si721];
          var smTxt721 = String((sm721 && sm721.textContent) || '');
          if (/追加で練習する（任意・次は\d+枚目）/.test(smTxt721)) {
            sm721.textContent = smTxt721.replace(/追加で練習する（任意・次は\d+枚目）/, '追加で練習する（任意）');
          }
        }
      }
      // #721: Hide duplicate vocab touch pill (0/100語) when a visible Home button already displays it
      var touchPill721 = doc.getElementById ? doc.getElementById('p360VocabTouchPill') : null;
      if (touchPill721 && touchPill721.style && touchPill721.style.display !== 'none') {
        var btnList721 = homeRoot.querySelectorAll('button');
        for (var bi721 = 0; bi721 < btnList721.length; bi721++) {
          var bt721 = btnList721[bi721];
          if (!bt721 || isHiddenOrCollapsed598(bt721)) continue;
          if (/\d+\/\d+語/.test(String(bt721.textContent || ''))) {
            touchPill721.style.display = 'none';
            syncVocabTouchNote700(doc);
            break;
          }
        }
      }
    }
  }

  // Phase 700: Keep .p11-vocab-touch-note strictly paired with a visible #p360VocabTouchPill (never orphaned or shown without its number)
  function isVocabTouchPillVisible700(vtPill) {
    if (!vtPill || !vtPill.parentNode || vtPill.hidden) return false;
    if (vtPill.style && vtPill.style.display === 'none') return false;
    return /単語接触/.test(String(vtPill.textContent || ''));
  }
  function removeNodeSafe700(node) {
    if (!node) return;
    if (node.parentNode && typeof node.parentNode.removeChild === 'function') {
      node.parentNode.removeChild(node);
    } else if (node.style) {
      node.style.display = 'none';
    }
  }
  function syncVocabTouchNote700(doc) {
    if (!doc) return;
    var vtPill = doc.getElementById ? doc.getElementById('p360VocabTouchPill') : null;
    var visible = isVocabTouchPillVisible700(vtPill);
    var allNotes = doc.querySelectorAll ? doc.querySelectorAll('.p11-vocab-touch-note') : [];
    var keptInParent = null;
    for (var ni = 0; ni < allNotes.length; ni++) {
      var n = allNotes[ni];
      if (!n) continue;
      if (!visible || !vtPill || n.parentNode !== vtPill.parentNode || keptInParent) {
        removeNodeSafe700(n);
      } else {
        keptInParent = n;
        if (n.style && n.style.display === 'none') n.style.display = '';
      }
    }
    if (!vtPill || !vtPill.parentNode) return;
    var parentNote = keptInParent || (vtPill.parentNode.querySelector ? vtPill.parentNode.querySelector('.p11-vocab-touch-note') : null);
    if (!visible) {
      if (parentNote) removeNodeSafe700(parentNote);
      return;
    }
    if (!parentNote && typeof doc.createElement === 'function' && typeof vtPill.parentNode.insertBefore === 'function') {
      var vtNote = doc.createElement('div');
      vtNote.className = 'p11-vocab-touch-note';
      vtNote.style.cssText = 'font-size:0.72rem;color:#64748b;margin-top:3px;line-height:1.4;font-weight:700;';
      vtNote.textContent = '※単語練習で今日ふれた語数（問題数とは別）';
      vtPill.parentNode.insertBefore(vtNote, vtPill.nextSibling || null);
    }
  }

    // #598: Move secondary roadmap metric pill inside collapsible result details so initial result shows a single metric
  function collapseResultSecondaryMetrics(doc) {
    if (!doc || !doc.getElementById) return;
    var wraps = ['ekResultWrap', 'kmResultWrap'];
    for (var wi = 0; wi < wraps.length; wi++) {
      var wrap = doc.getElementById(wraps[wi]);
      if (!wrap || wrap.hidden || !wrap.querySelector) continue;
      var pill = wrap.querySelector('.p171-result-roadmap-pill');
      var body = wrap.querySelector('.p141-result-details-body');
      if (pill && global.__EIGO_FLOW_READONLY__) {
        pill.hidden = true;
      }
      if (pill && body && pill.parentNode !== body) {
        body.insertBefore(pill, body.firstChild || null);
      }
    }
  }

  function applyNumericDisplayUnify(doc, getStats, getPacing) {
    if (!doc) return;
    setTextIfChanged(doc.getElementById('hdrStreak'),
      unifyHeaderStreak((doc.getElementById('hdrStreak') || {}).textContent));
    var stats = null;
    try { stats = typeof getStats === 'function' ? getStats() : null; } catch (_) { stats = null; }
    if (stats) setTextIfChanged(doc.getElementById('nsTodayPill'), todayPrintPillText(stats));
    var pacing = null;
    try { pacing = typeof getPacing === 'function' ? getPacing() : null; } catch (_) { pacing = null; }
    dedupeHomeProgressAndGoal(doc, pacing);
    collapseResultSecondaryMetrics(doc);
    // #774 / #788: Ensure Home grade-coverage expansion clearly explains per-grade denominator / history differences
    // and place a short "1回最大5問ずつ" note near the primary revenge CTA (without touching FREEZE app-focus-home.js)
    try {
      var homeCovNote = doc.querySelector && doc.querySelector('#viewHome .p196-other-grades-details .p550-pct-diff-note');
      if (homeCovNote && typeof homeCovNote.textContent === 'string' && homeCovNote.textContent.indexOf('以前ほかの級') === -1) {
        homeCovNote.textContent = homeCovNote.textContent.trim() + ' 以前ほかの級（3級など）を先に解いた履歴があると高め。';
      }
      var covDetailsList = doc.querySelectorAll ? doc.querySelectorAll('#viewHome .p196-other-grades-details') : [];
      for (var cd = 0; cd < covDetailsList.length; cd++) {
        var detEl = covDetailsList[cd];
        if (!detEl || (typeof detEl.querySelector === 'function' && detEl.querySelector('.p788-grade-coverage-note'))) continue;
        if (typeof doc.createElement === 'function' && typeof detEl.appendChild === 'function') {
          var covNote788 = doc.createElement('div');
          covNote788.className = 'p788-grade-coverage-note';
          covNote788.style.cssText = 'font-size:0.74rem;color:#334155;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;margin-top:6px;line-height:1.45;';
          covNote788.textContent = '※級ごとに母数が違うため％は直接比べられません。';
          detEl.appendChild(covNote788);
        }
      }
      var mainRevCtas = doc.querySelectorAll ? doc.querySelectorAll('#viewHome .p85-main-cta') : [];
      for (var rc = 0; rc < mainRevCtas.length; rc++) {
        var ctaBtn = mainRevCtas[rc];
        if (!ctaBtn || !/苦手リベンジ/.test(String(ctaBtn.textContent || ''))) continue;
        var ctaParent = ctaBtn.parentNode;
        if (!ctaParent || (typeof ctaParent.querySelector === 'function' && ctaParent.querySelector('.p788-revenge-cap-note'))) continue;
        if (typeof doc.createElement === 'function' && typeof ctaParent.insertBefore === 'function') {
          var capNote788 = doc.createElement('div');
          capNote788.className = 'p788-revenge-cap-note';
          capNote788.style.cssText = 'font-size:0.74rem;color:#64748b;margin-top:4px;text-align:center;font-weight:700;';
          capNote788.textContent = '※苦手は1回最大5問ずつ出題されます';
          ctaParent.insertBefore(capNote788, ctaBtn.nextSibling || null);
        }
      }
      // #11: Clarify different measurement scales on Home (Step 1-5 vs overall %, and vocab touch count vs Eiken questions)
      var msCard = doc.getElementById && doc.getElementById('p166MilestoneCard');
      if (msCard && /Step\s*\d+\/5/.test(String(msCard.textContent || '')) && !(msCard.querySelector && msCard.querySelector('.p11-step-scale-note'))) {
        if (typeof doc.createElement === 'function' && typeof msCard.appendChild === 'function') {
          var stepNote = doc.createElement('div');
          stepNote.className = 'p11-step-scale-note';
          stepNote.style.cssText = 'font-size:0.72rem;color:#64748b;margin-top:4px;line-height:1.4;font-weight:700;';
          stepNote.textContent = '※Stepは節目、全体進捗%は細かい進み具合。';
          msCard.appendChild(stepNote);
        }
      }
      syncVocabTouchNote700(doc);
    } catch (_) {}
    // #759 & #14: When today's goal is cleared, demote "おすすめ" badge, unify unit, and mark hero/home for visual hierarchy
    var goalMetCtas = doc.querySelectorAll ? doc.querySelectorAll('.p85-main-cta[data-goal-met="1"]') : [];
    for (var g = 0; g < goalMetCtas.length; g++) {
      unifyGoalMetCta(goalMetCtas[g]);
    }
    applyHomeGoalMetHierarchy(doc, goalMetCtas.length > 0);
    enforceResultActionHierarchy(doc);
    var buttons = doc.querySelectorAll ? doc.querySelectorAll('button') : [];
    for (var i = 0; i < buttons.length; i++) {
      var label = buttons[i].textContent || '';
      if (label.indexOf('枚目') === -1) continue;
      setTextIfChanged(buttons[i], unifyNextPrintText(label));
    }
  }

  // #14: Contrast "today's goal met (OK to stop)" vs optional continuation buttons on Home
  function applyHomeGoalMetHierarchy(doc, isGoalMet) {
    if (!doc) return false;
    var val = isGoalMet ? '1' : '0';
    var changed = false;
    var hero = doc.querySelector ? doc.querySelector('#viewHome .p85-hero-card') : null;
    if (hero && typeof hero.getAttribute === 'function' && typeof hero.setAttribute === 'function') {
      if (hero.getAttribute('data-goal-met') !== val) {
        hero.setAttribute('data-goal-met', val);
        changed = true;
      }
    }
    var home = doc.getElementById ? doc.getElementById('viewHome') : null;
    if (home && typeof home.getAttribute === 'function' && typeof home.setAttribute === 'function') {
      if (home.getAttribute('data-goal-met') !== val) {
        home.setAttribute('data-goal-met', val);
        changed = true;
      }
    }
    return changed;
  }

  // #14: Keep at most 1 primary CTA and at most 1 Home button inside result views
  function enforceResultActionHierarchy(doc) {
    if (!doc || !doc.getElementById) return 0;
    var wraps = ['ekResultWrap', 'kmResultBox'];
    var changed = 0;
    for (var w = 0; w < wraps.length; w++) {
      var wrap = doc.getElementById(wraps[w]);
      if (!wrap || wrap.hidden || !wrap.querySelectorAll) continue;
      var allBtns = Array.prototype.slice.call(wrap.querySelectorAll('button'));
      var keptPrimary = false;
      var keptHome = false;
      for (var i = 0; i < allBtns.length; i++) {
        var b = allBtns[i];
        if (!b || b.hidden) continue;
        var txt = String(b.textContent || '').trim();
        if (/🏠\s*ホーム|ホームへ戻る|ホームへ/.test(txt)) {
          if (!keptHome) {
            keptHome = true;
          } else {
            b.hidden = true;
            changed++;
            continue;
          }
        }
        if (b.classList && b.classList.contains('primary')) {
          if (!keptPrimary) {
            keptPrimary = true;
          } else {
            b.classList.remove('primary');
            b.classList.add('soft');
            changed++;
          }
        }
      }
    }
    return changed;
  }

  function unifyGoalMetCta(btn) {
    if (!btn) return false;
    var changed = false;
    if (typeof btn.getAttribute === 'function' && typeof btn.setAttribute === 'function') {
      if (btn.getAttribute('data-rec-badge') !== '任意・追加練習') {
        btn.setAttribute('data-rec-badge', '任意・追加練習');
        changed = true;
      }
    }
    var cur = String(btn.textContent || '');
    var next = cur.replace(/^▶\s*追加でもう1枚（任意）：/, '▶ 追加練習（任意）：');
    if (next !== cur) {
      btn.textContent = next;
      changed = true;
    }
    return changed;
  }

  // #744: Replace non-JIS/tofu-prone UI glyphs (▸, ✕, ↺, ZWJ family emoji) in rendered DOM text nodes with universal JIS/Latin-1 equivalents (▼, ×, text, 👥)
  var TOFU_GLYPH_RE = /[▸✕↺]|👨‍👩‍👧‍👦/;
  function replaceTofuText(str) {
    var s = String(str == null ? '' : str);
    if (!TOFU_GLYPH_RE.test(s)) return s;
    var out = s
      .replace(/👨‍👩‍👧‍👦/g, '👥')
      .replace(/▸/g, '▼')
      .replace(/✕/g, '×');
    if (out.indexOf('↺') !== -1) {
      out = out.trim() === '↺' ? 'リセット' : out.replace(/↺\s*/g, '');
    }
    return out;
  }

  function sanitizeTofuGlyphs(root) {
    if (!root) return 0;
    var changed = 0;
    var skipTags = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1 };
    if (typeof document !== 'undefined' && typeof document.createTreeWalker === 'function' && typeof NodeFilter !== 'undefined' && root.nodeType) {
      try {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var node;
        while ((node = walker.nextNode())) {
          var pTag = node.parentNode && node.parentNode.tagName ? String(node.parentNode.tagName).toUpperCase() : '';
          if (skipTags[pTag]) continue;
          var cur = node.nodeValue || '';
          var next = replaceTofuText(cur);
          if (next !== cur) {
            node.nodeValue = next;
            changed++;
          }
        }
        return changed;
      } catch (_) {}
    }
    // Fallback for lightweight DOM stubs in unit tests
    var walk = function (el) {
      if (!el) return;
      var tag = el.tagName ? String(el.tagName).toUpperCase() : '';
      if (skipTags[tag]) return;
      if (el.nodeType === 3 && typeof el.nodeValue === 'string') {
        var nv = replaceTofuText(el.nodeValue);
        if (nv !== el.nodeValue) { el.nodeValue = nv; changed++; }
        return;
      }
      var kids = el.childNodes || el.children || [];
      if (kids.length) {
        for (var i = 0; i < kids.length; i++) walk(kids[i]);
      } else if (typeof el.textContent === 'string') {
        var nt = replaceTofuText(el.textContent);
        if (nt !== el.textContent) { el.textContent = nt; changed++; }
      }
    };
    walk(root);
    return changed;
  }


  // Phase 438 (#19): Global marathon position bar across all views
  var VIEW_LABELS_438 = {
    viewHome: '🏠 ホーム',
    viewScore: '🏆 スコア',
    viewKumon: '🎓 ステップ合格',
    viewShunkan: '⚡ 瞬間英作文',
    viewG5Talk: '💬 5級トーク',
    viewKotobaFlow: '📚 単語トレーニング',
    viewAiCoach: '🤖 AIコーチ',
    viewEiken: '📘 英検学習',
    viewPlay: '🎯 チャレンジ',
    viewSummary: '📊 結果',
    viewDojo: '🥋 道場',
    viewTenseMaster: '⏱ 時制マスター',
    viewFluencyDojo: '🗣 発信道場',
    viewGrowthHub: '📈 成長ハブ',
    viewPlacementDiag: '🧭 レベル診断'
  };

  function detectActiveViewId(doc) {
    if (!doc) return 'viewHome';
    var ids = Object.keys(VIEW_LABELS_438);
    for (var i = 0; i < ids.length; i++) {
      var el = doc.getElementById ? doc.getElementById(ids[i]) : null;
      if (el && !el.hidden) return ids[i];
    }
    return 'viewHome';
  }

  function computeFallbackDaysLeft(examDateStr) {
    try {
      var raw = String(examDateStr || '2027-01-15').slice(0, 10);
      var m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return null;
      var now = new Date();
      var todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      var examUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      return Math.round((examUtc - todayUtc) / 86400000);
    } catch (_) {
      return null;
    }
  }

  function updateGlobalPosBar(doc, getTodayStats, getPacing) {
    if (!doc || !doc.getElementById) return false;
    var bar = doc.getElementById('globalPosBar');
    if (!bar) return false;
    var stageEl = doc.getElementById('gposStage');
    var overallEl = doc.getElementById('gposOverall');
    var fillEl = doc.getElementById('gposBarFill');
    var todayEl = doc.getElementById('gposToday');
    var daysEl = doc.getElementById('gposDays');

    var activeId = detectActiveViewId(doc);
    if (bar.classList) {
      if (activeId === 'viewHome') bar.classList.add('is-home');
      else bar.classList.remove('is-home');
      if (activeId === 'viewFluencyDojo') bar.classList.add('is-fluency-drill');
      else bar.classList.remove('is-fluency-drill');
    }
    var stageLbl127 = VIEW_LABELS_438[activeId] || '🏠 ホーム';
    if (activeId === 'viewKotobaFlow') {
      var kfV127 = doc.getElementById('viewKotobaFlow');
      if (kfV127 && kfV127.dataset && kfV127.dataset.kfBridgeMode === '1') stageLbl127 = '📖 連動長文 ①単語';
    }
    setTextIfChanged(stageEl, stageLbl127);

    var stats = typeof getTodayStats === 'function' ? getTodayStats() : null;
    var done = stats ? Math.max(0, Number(stats.done) || 0) : 0;
    var goal = stats ? Math.max(1, Number(stats.goal) || 5) : 5;
    var examGoalMatch = null;
    if (doc.querySelector) {
      var homeRoot = doc.getElementById('viewHome');
      var homeTxt = homeRoot ? String(homeRoot.textContent || '') : '';
      examGoalMatch = homeTxt.match(/逆算[^0-9]{0,12}(\d+)\s*\/\s*(\d+)\s*枚/) || homeTxt.match(/目標\s*(\d+)\s*\/\s*(\d+)\s*枚/);
    }
    var examGoal = examGoalMatch ? Number(examGoalMatch[2]) : 0;
    var todayTxt = done >= goal
      ? (examGoal > done
          ? '📚 今日 ' + done + '/' + examGoal + '枚（基本目安クリア）'
          : '✅ 基本目安クリア（今日 ' + done + '枚）')
      : (examGoal > goal
          ? '📚 今日 ' + done + '/' + goal + '枚（基本目標／逆算目安' + examGoal + '枚）'
          : '📚 今日 ' + done + '/' + goal + '枚');
    setTextIfChanged(todayEl, todayTxt);
    if (todayEl && typeof todayEl.setAttribute === 'function') {
      todayEl.setAttribute('title', '1枚＝1セット（約2〜3分）。まずは基本' + goal + '枚でOK' + (examGoal > goal ? '（試験日逆算の目安は' + examGoal + '枚）' : ''));
    }

    var pacing = typeof getPacing === 'function' ? getPacing() : null;
    var pct = null;
    if (pacing && typeof pacing.overallPct === 'number' && isFinite(pacing.overallPct)) {
      pct = Math.max(0, Math.min(100, Math.round(pacing.overallPct)));
    } else if (doc.querySelector) {
      var pill = doc.querySelector('.p67-growth-pills');
      var mPct = pill ? String(pill.textContent || '').match(/全体の進捗\s*約?(\d+)%/) : null;
      if (mPct) pct = Math.max(0, Math.min(100, Number(mPct[1])));
    }
    var pctNum = pct === null ? 0 : pct;
    setTextIfChanged(overallEl, pct === null ? '🎯 全体 確認中…' : '🎯 全体 約' + pctNum + '%');
    if (fillEl && fillEl.style) {
      var w = pctNum + '%';
      if (fillEl.style.width !== w) fillEl.style.width = w;
    }

    var days = null;
    if (pacing && typeof pacing.daysLeft === 'number' && isFinite(pacing.daysLeft)) {
      days = Math.round(pacing.daysLeft);
    } else if (global.DATA && global.DATA.settings) {
      days = computeFallbackDaysLeft(global.DATA.settings.g3ExamDate || global.DATA.settings.examDate);
    } else {
      days = computeFallbackDaysLeft('2027-01-15');
    }
    var examGradeLabel = '3級';
    if (global.DATA && global.DATA.settings && global.DATA.settings.examDate && !global.DATA.settings.g3ExamDate && global.DATA.settings.targetGrade) {
      examGradeLabel = String(global.DATA.settings.targetGrade) + '級';
    }
    var activeStudyGrade529 = '';
    try {
      var st529 = (global.EigoFlowApp && typeof global.EigoFlowApp.kmState === 'function')
        ? global.EigoFlowApp.kmState()
        : (typeof global.kmState === 'function' ? global.kmState() : null);
      if (st529 && st529.targetGrade) activeStudyGrade529 = String(st529.targetGrade);
      if (!activeStudyGrade529 && doc.getElementById) {
        var chip529 = doc.getElementById('p280ExamDateChip');
        var cm529 = chip529 ? String(chip529.textContent || '').match(/いまは([543])級を学習中/) : null;
        if (cm529) activeStudyGrade529 = cm529[1];
      }
    } catch (_) {}
    var examPrefix529 = (examGradeLabel === '3級' && activeStudyGrade529 && activeStudyGrade529 !== '3') ? '最終目標 ' : '';
    var daysTxt = days === null
      ? '📅 ' + examPrefix529 + examGradeLabel + '試験まで --日'
      : (days < 0 ? '📅 ' + examPrefix529 + examGradeLabel + '試験日経過' : (days === 0 ? '📅 今日が' + examPrefix529 + examGradeLabel + '試験日' : '📅 ' + examPrefix529 + examGradeLabel + '試験まで ' + days + '日'));
    setTextIfChanged(daysEl, daysTxt);
    // Phase 524: Deduplicate Home clear & countdown against global position bar
    try {
      var viewHomeEl = doc.getElementById ? doc.getElementById('viewHome') : null;
      if (viewHomeEl && !viewHomeEl.hidden) {
        if (todayTxt.indexOf('クリア') !== -1 && viewHomeEl.querySelector) {
          var heroT = viewHomeEl.querySelector('.p85-hero-title');
          if (heroT && String(heroT.textContent || '').indexOf('今日の目標クリア') !== -1) {
            setTextIfChanged(heroT, '🎉 今日もおつかれさま！');
          }
        }
        if (/試験まで\s*\d+日/.test(daysTxt) && doc.getElementById) {
          var chipEl = doc.getElementById('p280ExamDateChip');
          if (chipEl) {
            var chipTxt = String(chipEl.textContent || '');
            if (/あと\s*\d+日/.test(chipTxt)) {
              var dateM = chipTxt.match(/(\d{1,2}\/\d{1,2})/);
              var nextChip = dateM ? ('📅 試験日 ' + dateM[1]) : chipTxt.replace(/\s*(?:まで\s*)?あと\s*\d+日/, '').trim();
              setTextIfChanged(chipEl, nextChip);
            }
          }
        }
        // Phase 529 (#137) + Phase 537 (#140): Dedupe Home metrics & clarify population / daily-goal relations
        dedupeHomeDetailsNumbers537(doc, viewHomeEl, overallEl, todayEl, daysTxt);
      }
    } catch (_) {}
    return true;
  }


  // Phase 537: Dedupe repeated Home numbers (overall %, today count, exam date) & clarify 39 vs 278 review populations
  function dedupeHomeDetailsNumbers537(doc, viewHomeEl, overallEl, todayEl, daysTxt) {
    if (!viewHomeEl || !viewHomeEl.querySelectorAll) return 0;
    var changes = 0;
    var hasHeaderOverall = !!(overallEl && String(overallEl.textContent || '').indexOf('全体') !== -1);
    var hasHeaderToday = !!(todayEl && String(todayEl.textContent || '').indexOf('今日') !== -1);
    var hasHeaderDays = !!(daysTxt && /試験まで\s*\d+日/.test(String(daysTxt)));

    // 1. Hide duplicate overall% and today-count pills in Home growth strip
    var gPills = viewHomeEl.querySelectorAll('.p67-growth-pills .p67-g-pill');
    for (var pi = 0; pi < gPills.length; pi++) {
      var pNode = gPills[pi];
      if (!pNode || !pNode.style) continue;
      var pTxt = String(pNode.textContent || '');
      var isDupOverall = hasHeaderOverall && (/全体の進捗|全体\s*約?\d+%/.test(pTxt));
      var isDupToday = hasHeaderToday && (/今日のプリント|今日の進み具合|今日\s*\d+\/\d+(?:枚|セット)|今日の目安クリア済み/.test(pTxt));
      if (isDupOverall || isDupToday) {
        pNode.style.display = 'none';
        changes++;
      }
    }

    // 2. Simplify pacing banner & hide duplicate today-stack header when #globalPosBar already shows today's count
    if (hasHeaderToday) {
      var paceBanners = viewHomeEl.querySelectorAll('.p117-pacing-banner');
      for (var bi = 0; bi < paceBanners.length; bi++) {
        var bEl = paceBanners[bi];
        var bTxt = String(bEl.textContent || '');
        if (/今日はかるめ/.test(bTxt) && /\d+枚/.test(bTxt)) {
          setTextIfChanged(bEl, '🛟 今日はかるめペース（無理なく進める日）');
          changes++;
        }
      }
      var stackHeads = viewHomeEl.querySelectorAll('.p116-print-stack');
      for (var si = 0; si < stackHeads.length; si++) {
        var sEl = stackHeads[si];
        var sTxt = String(sEl.textContent || '');
        if (/今日のプリント|今日の進み具合/.test(sTxt) && sEl.style) {
          sEl.style.display = 'none';
          changes++;
        }
      }
    }

    // 3. Clarify expanded-details memory box: remove duplicate exam date & label broader card population (278 vs 39)
    var memBoxes = viewHomeEl.querySelectorAll('.p106-mem-box');
    for (var mi = 0; mi < memBoxes.length; mi++) {
      var box = memBoxes[mi];
      if (!box || !box.querySelectorAll) continue;
      if (hasHeaderDays) {
        var spans = box.querySelectorAll('span');
        for (var xi = 0; xi < spans.length; xi++) {
          var sp = spans[xi];
          var spTxt = String(sp.textContent || '');
          if (/試験日\(\d{4}-\d{2}-\d{2}\)目標/.test(spTxt)) {
            setTextIfChanged(sp, spTxt.replace(/試験日\(\d{4}-\d{2}-\d{2}\)目標/, '本番目標'));
            changes++;
          }
        }
      }
      var btns = box.querySelectorAll('button');
      var hasDueBtn = false;
      for (var ji = 0; ji < btns.length; ji++) {
        var bt = btns[ji];
        var btTxt = String(bt.textContent || '');
        var dm = btTxt.match(/^🧠\s*忘れかけ\((\d+)問\)$/);
        if (dm) {
          setTextIfChanged(bt, '🧠 単語・基礎カード含む忘れかけ(' + dm[1] + '件)');
          hasDueBtn = true;
          changes++;
        } else if (btTxt.indexOf('単語・基礎カード含む忘れかけ(') !== -1) {
          hasDueBtn = true;
        }
      }
      if (hasDueBtn && doc && doc.createElement && box.querySelector && !box.querySelector('.p537-due-relation-note')) {
        var note = doc.createElement('div');
        note.className = 'p537-due-relation-note';
        if (note.style) note.style.cssText = 'margin-top:5px;font-size:0.7rem;color:#475569;line-height:1.45;';
        note.textContent = '※上＝本番問題のみ／ここ＝単語・基礎カードを含む総数';
        if (typeof box.appendChild === 'function') {
          box.appendChild(note);
          changes++;
        }
      }
    }
    return changes;
  }

  // Phase 438 (#18): Fold secondary Home growth blocks into one closed <details> without deleting nodes
  function compactHomeLayout(doc) {
    if (!doc || !doc.querySelector) return 0;
    var card = doc.querySelector('#viewHome .p67-growth-card');
    if (!card || !card.children || !doc.createElement) return 0;
    var details = card.querySelector('details.p138-home-details') || card.querySelector('.p438-home-details');
    var body = details ? details.querySelector('.p438-home-details-body') : null;
    if (details && !body && doc.createElement) {
      body = doc.createElement('div');
      body.className = 'p438-home-details-body';
      var legendEx = doc.createElement('p');
      legendEx.className = 'p438-metric-legend';
      legendEx.textContent = '※全体%＝総合目安／級別%＝本番カバー率';
      body.appendChild(legendEx);
      details.appendChild(body);
    }
    if (!details) {
      details = doc.createElement('details');
      details.className = 'p438-home-details';
      var sum = doc.createElement('summary');
      sum.textContent = '📈 成長を見る（できるようになったこと・級別カバー率・学習ツール）';
      body = doc.createElement('div');
      body.className = 'p438-home-details-body';
      var legend = doc.createElement('p');
      legend.className = 'p438-metric-legend';
      legend.textContent = '※全体%＝総合目安／級別%＝本番カバー率';
      body.appendChild(legend);
      details.appendChild(sum);
      details.appendChild(body);
      card.appendChild(details);
    }
    var moved = 0;
    var kids = Array.prototype.slice.call(card.children);
    for (var i = 0; i < kids.length; i++) {
      var child = kids[i];
      if (!child || child === details) continue;
      if (child.classList && (child.classList.contains('p67-growth-pills') || child.classList.contains('k19-ahead-badge'))) continue;
      body.appendChild(child);
      moved++;
    }
    if (body && !body.querySelector('.p439-open-gallery-btn') && doc.createElement) {
      var galBtn = doc.createElement('button');
      galBtn.type = 'button';
      galBtn.className = 'btn xs soft p439-open-gallery-btn';
      galBtn.style.cssText = 'align-self:flex-start;font-weight:800;';
      var readGalCnt528 = function () {
        var cnt = 0;
        try {
          var st = typeof global.kmState === 'function'
            ? global.kmState()
            : ((global.EigoFlowApp && typeof global.EigoFlowApp.kmState === 'function')
                ? global.EigoFlowApp.kmState()
                : (global.DATA && global.DATA.kumon));
          if (!st && typeof global.localStorage !== 'undefined' && global.localStorage && typeof global.localStorage.getItem === 'function') {
            var rawStore = global.localStorage.getItem('eigo_flow_store_v1');
            if (rawStore) {
              var parsed = JSON.parse(rawStore);
              var ap = parsed && parsed.profiles && parsed.profiles[parsed.activeProfileId];
              if (ap && ap.kumon) st = ap.kumon;
            }
          }
          var doneMap = (st && st.kfArts && typeof st.kfArts === 'object') ? st.kfArts : (st && st.kfArtDone);
          if (Array.isArray(doneMap)) cnt = doneMap.length;
          else if (doneMap && typeof doneMap === 'object') cnt = Object.keys(doneMap).filter(function (k) { return !!doneMap[k]; }).length;
        } catch (_) {}
        return cnt;
      };
      var galCnt = readGalCnt528();
      galBtn.textContent = '🎨 ごほうび図鑑を開く（' + galCnt + '/144種）';
      galBtn.onclick = function () {
        if (global.EigoFlowEntryHubs && typeof global.EigoFlowEntryHubs.openHub === 'function') {
          global.EigoFlowEntryHubs.openHub('vocab', 'gallery');
          return;
        }
        var openFn = doc.getElementById && doc.getElementById('btnOpenKotobaFlow');
        if (openFn && typeof openFn.click === 'function') openFn.click();
      };
      body.appendChild(galBtn);
      moved++;
    } else if (body && body.querySelector) {
      var curGalBtn528 = body.querySelector('.p439-open-gallery-btn');
      if (curGalBtn528) {
        var latestGalCnt528 = 0;
        try {
          var stNow = typeof global.kmState === 'function'
            ? global.kmState()
            : ((global.EigoFlowApp && typeof global.EigoFlowApp.kmState === 'function')
                ? global.EigoFlowApp.kmState()
                : (global.DATA && global.DATA.kumon));
          if (!stNow && typeof global.localStorage !== 'undefined' && global.localStorage && typeof global.localStorage.getItem === 'function') {
            var rawNow = global.localStorage.getItem('eigo_flow_store_v1');
            if (rawNow) {
              var pNow = JSON.parse(rawNow);
              var apNow = pNow && pNow.profiles && pNow.profiles[pNow.activeProfileId];
              if (apNow && apNow.kumon) stNow = apNow.kumon;
            }
          }
          var dmNow = (stNow && stNow.kfArts && typeof stNow.kfArts === 'object') ? stNow.kfArts : (stNow && stNow.kfArtDone);
          if (Array.isArray(dmNow)) latestGalCnt528 = dmNow.length;
          else if (dmNow && typeof dmNow === 'object') latestGalCnt528 = Object.keys(dmNow).filter(function (k) { return !!dmNow[k]; }).length;
        } catch (_) {}
        curGalBtn528.textContent = '🎨 ごほうび図鑑を開く（' + latestGalCnt528 + '/144種）';
      }
    }
    var vtPill = doc.getElementById ? doc.getElementById('p360VocabTouchPill') : null;
    if (vtPill && vtPill.parentNode !== body && card.contains && card.contains(vtPill)) {
      body.insertBefore(vtPill, body.firstChild);
      moved++;
    }
    syncVocabTouchNote700(doc);
    var msCard = doc.getElementById ? doc.getElementById('p166MilestoneCard') : null;
    var home = doc.getElementById ? doc.getElementById('viewHome') : null;
    if (msCard && home && home.contains && home.contains(msCard) && msCard.parentNode !== body) {
      body.appendChild(msCard);
      moved++;
    }
    return moved;
  }


  // Phase 524: Inject 1-line position bar into fullscreen learning modals (picture vocab, grammar zukan, etc.)
  function injectModalPositionBars(doc) {
    if (!doc || !doc.querySelectorAll || !doc.createElement) return 0;
    var readTxt = function (id) {
      var n = doc.getElementById ? doc.getElementById(id) : null;
      return n ? String(n.textContent || '').trim() : '';
    };
    var parts = [readTxt('gposOverall'), readTxt('gposToday'), readTxt('gposDays')].filter(Boolean);
    if (parts.length === 0) return 0;
    var barText = parts.join(' ｜ ');
    var modals = doc.querySelectorAll('dialog.ef-fullscreen-sheet[open], dialog#p226PictureVocabDlg[open], dialog#p107CoreLogicDlg[open]');
    var count = 0;
    for (var i = 0; i < modals.length; i++) {
      var dlg = modals[i];
      if (!dlg || dlg.hidden) continue;
      var host = (dlg.querySelector && (dlg.querySelector('#p226PlayCard, #p226StartScreen, #p226ResultScreen, .dlg-inner, .card, .p107-wrap, .p226-wrap'))) || null;
      if (!host && dlg.children && dlg.children.length) {
        for (var ci = 0; ci < dlg.children.length; ci++) {
          var ch = dlg.children[ci];
          if (ch && !String(ch.className || '').includes('p743-modal-readonly-banner')) { host = ch; break; }
        }
      }
      if (!host) host = (dlg.firstElementChild && !String(dlg.firstElementChild.className || '').includes('p743-modal-readonly-banner')) ? dlg.firstElementChild : dlg;
      var existing = dlg.querySelector ? dlg.querySelector('.p445-modal-posbar') : null;
      if (existing) {
        if (existing.getAttribute && existing.getAttribute('data-p524-auto') === '1') {
          setTextIfChanged(existing, barText);
          count++;
        }
        continue;
      }
      var bar = doc.createElement('div');
      bar.className = 'p445-modal-posbar';
      if (typeof bar.setAttribute === 'function') {
        bar.setAttribute('data-p445-posbar', '1');
        bar.setAttribute('data-p524-auto', '1');
      }
      bar.textContent = barText;
      if (host.firstChild && typeof host.insertBefore === 'function') host.insertBefore(bar, host.firstChild);
      else if (typeof host.appendChild === 'function') host.appendChild(bar);
      count++;
    }
    return count;
  }

  function install() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (document.documentElement.dataset.p180NumericUnify === '1') return;
    document.documentElement.dataset.p180NumericUnify = '1';
    var applying = false;
    var obs = null;
    var obsOpts = { childList: true, subtree: true, characterData: true };
    function apply() {
      if (applying) return;
      applying = true;
      if (obs) obs.disconnect();
      try {
        applyNumericDisplayUnify(document, function () {
          return typeof global.p116GetDailyPrintStats === 'function'
            ? global.p116GetDailyPrintStats() : null;
        }, function () {
          return typeof global.p117GetPacing === 'function'
            ? global.p117GetPacing() : null;
        });
        sanitizeTofuGlyphs(document.body);
        compactHomeLayout(document);
        updateGlobalPosBar(document, function () { return typeof global.p116GetDailyPrintStats === 'function' ? global.p116GetDailyPrintStats() : null; }, function () { return typeof global.p117GetPacing === 'function' ? global.p117GetPacing() : null; });
        injectModalPositionBars(document);
      } finally {
        applying = false;
        if (obs && document.body) obs.observe(document.body, obsOpts);
      }
    }
    apply();
    if (typeof MutationObserver !== 'undefined' && document.body) {
      obs = new MutationObserver(apply);
      obs.observe(document.body, obsOpts);
    }
  }

  global.EigoFlowNumericDisplayUnify = {
    unifyHeaderStreak: unifyHeaderStreak,
    todayPrintPillText: todayPrintPillText,
    unifyNextPrintText: unifyNextPrintText,
    dedupeHomeProgressAndGoal: dedupeHomeProgressAndGoal,
    collapseResultSecondaryMetrics: collapseResultSecondaryMetrics,
    unifyGoalMetCta: unifyGoalMetCta,
    applyHomeGoalMetHierarchy: applyHomeGoalMetHierarchy,
    enforceResultActionHierarchy: enforceResultActionHierarchy,
    applyNumericDisplayUnify: applyNumericDisplayUnify,
    replaceTofuText: replaceTofuText,
    sanitizeTofuGlyphs: sanitizeTofuGlyphs,
    updateGlobalPosBar: updateGlobalPosBar,
    dedupeHomeDetailsNumbers537: dedupeHomeDetailsNumbers537,
    injectModalPositionBars: injectModalPositionBars,
    compactHomeLayout: compactHomeLayout
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', install);
    } else {
      install();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

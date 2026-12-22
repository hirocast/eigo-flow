// Eigo Flow — Kumon Promotion, Home UX, Goal Roadmap, Exam-Date Print Pace
// Vanilla JS standalone module: offline-safe, localStorage backward-compatible.
(function (global) {
  'use strict';

  var LS_LEARNER_GRADE_KEY = 'eigo_flow_learner_grade_v1';

  var _uiData = global.EigoFlowCoreUiData || {};
  var LEARNER_GRADE_OPTIONS = _uiData.KUMON_LEARNER_GRADE_OPTIONS || [];
  var GRADE_LEVELS = _uiData.KUMON_GRADE_LEVELS || [];

  function getLocalDateKey(d) {
    var dt = d || new Date();
    var y = dt.getFullYear();
    var m = String(dt.getMonth() + 1).padStart(2, '0');
    var day = String(dt.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function getSavedLearnerGrade() {
    try {
      if (typeof localStorage !== 'undefined') {
        return String(localStorage.getItem(LS_LEARNER_GRADE_KEY) || '').trim();
      }
    } catch (_) {}
    return '';
  }

  function setSavedLearnerGrade(val) {
    var clean = String(val == null ? '' : val).trim();
    try {
      if (typeof localStorage !== 'undefined') {
        if (!clean) localStorage.removeItem(LS_LEARNER_GRADE_KEY);
        else localStorage.setItem(LS_LEARNER_GRADE_KEY, clean);
      }
    } catch (_) {}
    return clean;
  }

  function getLearnerGradeMeta(val) {
    var v = String(val == null ? '' : val).trim();
    for (var i = 0; i < LEARNER_GRADE_OPTIONS.length; i++) {
      if (LEARNER_GRADE_OPTIONS[i].value === v) return LEARNER_GRADE_OPTIONS[i];
    }
    return LEARNER_GRADE_OPTIONS[0];
  }

  function getTargetSchoolYear(targetGradeKey) {
    var k = String(targetGradeKey || '3');
    for (var i = 0; i < GRADE_LEVELS.length; i++) {
      if (GRADE_LEVELS[i].key === k) return GRADE_LEVELS[i].schoolYear;
    }
    return 9;
  }

  function computeGradeAheadStatus(learnerSchoolYear, masteryByGrade, promotionPassed) {
    var savedVal = getSavedLearnerGrade();
    var savedMeta = getLearnerGradeMeta(savedVal);
    var explicitYear = Number(learnerSchoolYear);
    var baseYear = (savedMeta.schoolYear > 0) ? savedMeta.schoolYear : (explicitYear || 6);
    var mastered = masteryByGrade || {};
    var passed = promotionPassed || {};
    var achievedSchoolYear = baseYear;
    var highestLabel = '基礎スタート段階';
    var nextExam = null;

    for (var i = 0; i < GRADE_LEVELS.length; i++) {
      var lv = GRADE_LEVELS[i];
      var cnt = Number(mastered[lv.key]) || 0;
      var isPassed = !!(passed[lv.key] && passed[lv.key].passed);
      if (isPassed) {
        achievedSchoolYear = Math.max(achievedSchoolYear, lv.schoolYear);
        highestLabel = lv.label;
      } else if (!nextExam) {
        var ready = cnt >= lv.requiredUnits;
        nextExam = {
          grade: lv.key,
          label: lv.label,
          masteredUnits: cnt,
          requiredUnits: lv.requiredUnits,
          readyForExam: ready,
          targetMinutes: lv.targetMinutes,
          passRatePct: Math.round(lv.passRate * 100)
        };
      }
    }

    var yearsAhead = Math.max(0, achievedSchoolYear - baseYear);
    var trophy = '🌱 スタート';
    if (yearsAhead >= 3) trophy = '👑 高進度トロフィー（3学年先突破！）';
    else if (yearsAhead === 2) trophy = '🏆 2学年先ハイペース達成';
    else if (yearsAhead === 1) trophy = '🌟 1学年先リード中';

    return {
      learnerSchoolYear: baseYear,
      learnerGradeRegistered: savedVal !== '',
      learnerGradeValue: savedVal,
      learnerGradeLabel: savedMeta.label,
      achievedSchoolYear: achievedSchoolYear,
      yearsAhead: yearsAhead,
      highestLabel: highestLabel,
      trophy: trophy,
      nextExam: nextExam
    };
  }

  function evaluatePromotionExam(gradeKey, correctCount, totalCount, elapsedSeconds) {
    var lv = null;
    for (var i = 0; i < GRADE_LEVELS.length; i++) {
      if (GRADE_LEVELS[i].key === String(gradeKey)) {
        lv = GRADE_LEVELS[i];
        break;
      }
    }
    if (!lv) lv = GRADE_LEVELS[0];
    var total = Math.max(1, Number(totalCount) || 1);
    var correct = Math.max(0, Math.min(total, Number(correctCount) || 0));
    var rate = correct / total;
    var sec = Math.max(1, Number(elapsedSeconds) || 0);
    var limitSec = lv.targetMinutes * 60;
    var withinTime = sec <= limitSec;
    var passed = rate >= lv.passRate && withinTime;

    var rank = 'D';
    if (passed && sec <= Math.round(limitSec * 0.75)) rank = 'S';
    else if (passed) rank = 'A';
    else if (rate >= lv.passRate && !withinTime) rank = 'B';
    else if (rate >= 0.75) rank = 'C';

    return {
      grade: lv.key,
      label: lv.label,
      scorePct: Math.round(rate * 100),
      elapsedSeconds: sec,
      limitSeconds: limitSec,
      withinTime: withinTime,
      passed: passed,
      rank: rank,
      date: getLocalDateKey(),
      feedback: passed
        ? '💮 進級テスト合格！時間内・高正答率で次のステージへ進めます。'
        : (rate >= lv.passRate
          ? '⏱ 正答率は合格ライン！次は制限時間（' + lv.targetMinutes + '分以内）でのスピード仕上げに挑戦しよう。'
          : '🔁 あと少し！弱点単元を100点リベンジしてから再挑戦しよう。')
    };
  }

  function buildGradeAheadBadgeHtml(status, targetGradeKey) {
    if (!status) return '';
    var savedVal = getSavedLearnerGrade();
    var savedMeta = getLearnerGradeMeta(savedVal);
    var tg = String(targetGradeKey || (status.nextExam && status.nextExam.grade) || '3');
    var targetYear = getTargetSchoolYear(tg);

    var headline = '';
    var actionLabel = '🎓 学年・年齢を設定';
    if (!savedVal) {
      headline = '🎯 到達ステージ：' + status.highestLabel;
      actionLabel = '🎓 学年を設定すると先取り度を表示';
    } else if (savedVal === 'adult' || savedMeta.schoolYear >= 10) {
      headline = '🎯 ' + savedMeta.label.split('（')[0] + ' ｜ 到達：' + status.highestLabel;
      actionLabel = '学年変更';
    } else {
      var shortGrade = savedMeta.label.split('（')[0];
      var actualAhead = Math.max(0, status.achievedSchoolYear - savedMeta.schoolYear);
      var challengeAhead = Math.max(0, targetYear - savedMeta.schoolYear);
      if (actualAhead >= 1) {
        headline = (actualAhead >= 3 ? '👑 ' : actualAhead === 2 ? '🏆 ' : '🌟 ')
          + shortGrade + 'で ＋' + actualAhead + '学年先取り達成！（' + status.highestLabel + '）';
      } else if (challengeAhead >= 1) {
        headline = '🚀 ' + shortGrade + 'で ＋' + challengeAhead + '学年先取りにチャレンジ中！（英検' + tg + '級）';
      } else {
        headline = '🎯 ' + shortGrade + ' ｜ 目標：英検' + tg + '級（' + status.highestLabel + '）';
      }
      actionLabel = '学年変更';
    }

    var nextTxt = status.nextExam
      ? (status.nextExam.readyForExam
        ? '🎯 進級テスト受験OK（' + status.nextExam.label + '）'
        : '次の進級テストまで：' + status.nextExam.masteredUnits + '/' + status.nextExam.requiredUnits + '単元')
      : '🎉 全グレード進級テスト制覇！';

    return '<div class="k19-ahead-badge" data-k19-grade-badge="1" style="padding:10px 12px;border-radius:12px;background:linear-gradient(135deg,#fef3c7,#fde68a);color:#78350f;font-size:13px;font-weight:700;margin-top:8px;">'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">'
      + '<span class="k19-ahead-headline">' + headline + '</span>'
      + '<button type="button" class="k19-grade-edit-btn" data-k19-open-grade="1" style="background:rgba(255,255,255,0.85);border:1px solid #d97706;color:#92400e;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:800;cursor:pointer;">' + actionLabel + '</button>'
      + '</div>'
      + '<div style="font-size:12px;font-weight:600;margin-top:4px;opacity:0.9;">' + nextTxt + '</div>'
      + '</div>';
  }

  // =========================================================================
  // Phase 170 / 171: All-Screen Learner-Facing Jargon Purity Helper
  // =========================================================================
  var P171_ENG_JARGON_RE = /上位\s*5候補照合|Google音声認識と(?:同じ|同様の)仕組み|誤判定を(?:自動)補正済み/;
  var P183_JARGON_RE = /FSRS|忘却曲線|コアイメージ|プリント束|A4\s*Anki|リーチ|難敵[（(]Leech[）)]/;

  function p170ReplaceJargonText(str) {
    if (typeof str !== 'string') return str;
    if (!P183_JARGON_RE.test(str) && !P171_ENG_JARGON_RE.test(str)) return str;
    return str
      .replace(/FSRS記憶定着|忘却曲線で定着/g, '記憶定着')
      .replace(/FSRS忘却復習|FSRS復習|FSRS忘却曲線|忘却曲線復習|忘却曲線|FSRS/g, '忘れかけ復習')
      .replace(/コアイメージ/g, '文法イメージ')
      .replace(/プリント束/g, 'プリント')
      .replace(/A4\s*Anki\s*リーチ救済|難敵[（(]Leech[）)]/g, '何度も間違える問題')
      .replace(/[（(]リーチ[）)]/g, '')
      .replace(/リーチ救済/g, '苦手復習')
      .replace(/[（(][^）)]*(?:上位\s*5候補照合|Google音声認識と(?:同じ|同様の)仕組み|誤判定を(?:自動)補正済み)[^）)]*[）)]/g, '')
      .replace(/上位\s*5候補照合|Google音声認識と(?:同じ|同様の)仕組み|誤判定を(?:自動)補正済み/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function sanitizeVisibleJargon(rootEl) {
    if (!rootEl) return 0;
    var replaced = 0;
    var list = [rootEl];
    if (typeof rootEl.querySelectorAll === 'function') {
      var found = rootEl.querySelectorAll('summary, h1, h2, h3, h4, button, span, div, p, label');
      for (var f = 0; f < found.length; f++) list.push(found[f]);
    } else if (Array.isArray(rootEl.children)) {
      var stack = rootEl.children.slice();
      while (stack.length > 0) {
        var cur = stack.shift();
        if (!cur) continue;
        list.push(cur);
        if (Array.isArray(cur.children)) {
          for (var k = 0; k < cur.children.length; k++) stack.push(cur.children[k]);
        }
      }
    }
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el) continue;
      if (el.childNodes && el.childNodes.length > 0) {
        for (var c = 0; c < el.childNodes.length; c++) {
          var node = el.childNodes[c];
          if (!node || node.nodeType !== 3 || typeof node.nodeValue !== 'string') continue;
          var nextVal = p170ReplaceJargonText(node.nodeValue);
          if (nextVal !== node.nodeValue) {
            node.nodeValue = nextVal;
            replaced++;
          }
        }
      } else if ((!el.children || el.children.length === 0) && typeof el.textContent === 'string') {
        var nextTxt = p170ReplaceJargonText(el.textContent);
        if (nextTxt !== el.textContent) {
          el.textContent = nextTxt;
          replaced++;
        }
      }
    }
    return replaced;
  }

  // =========================================================================
  // Phase 138: Home Screen Declutter & Unified Daily Goal ("今日のプリント5枚")
  // =========================================================================
  function parsePrintStackProgress(sprintCard) {
    if (!sprintCard) return { done: 0, goal: 5, found: false };
    var text = String(sprintCard.textContent || '');
    var m = text.match(/今日のプリント束?[（(]\s*(\d+)\s*\/\s*(\d+)\s*枚/);
    if (m) {
      return { done: Number(m[1]) || 0, goal: Math.max(1, Number(m[2]) || 5), found: true };
    }
    var m2 = text.match(/(\d+)\s*\/\s*(\d+)\s*枚目をはじめる/);
    if (m2) {
      var nextNum = Number(m2[1]) || 1;
      var goal = Math.max(1, Number(m2[2]) || 5);
      return { done: Math.max(0, nextNum - 1), goal: goal, found: true };
    }
    return { done: 0, goal: 5, found: false };
  }

  function detectActiveTargetGrade(sprintCard) {
    try {
      var activeBtn = sprintCard && sprintCard.querySelector('.p85-grade-btn.active, .p85-grade-btn[aria-pressed="true"]');
      if (activeBtn) {
        var m = String(activeBtn.textContent || '').match(/([345])/);
        if (m) return m[1];
      }
    } catch (_) {}
    return '3';
  }

  function bindGradeAheadPicker(badge, sprintCard) {
    if (!badge || badge.dataset.p138PickerBound === '1') return;
    var btn = badge.querySelector('[data-k19-open-grade="1"]');
    if (!btn) return;
    badge.dataset.p138PickerBound = '1';

    btn.addEventListener('click', function () {
      var picker = badge.querySelector('.p138-grade-picker');
      if (picker) {
        picker.hidden = !picker.hidden;
        return;
      }
      picker = document.createElement('div');
      picker.className = 'p138-grade-picker';
      picker.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px dashed rgba(180,83,9,0.35);display:flex;align-items:center;gap:6px;flex-wrap:wrap;';

      var lbl = document.createElement('label');
      lbl.textContent = '今の学年・区分：';
      lbl.style.cssText = 'font-size:12px;font-weight:800;color:#78350f;';

      var sel = document.createElement('select');
      sel.className = 'p138-grade-select';
      sel.setAttribute('aria-label', '今の学年・区分を選択');
      sel.style.cssText = 'font-size:12px;font-weight:700;padding:4px 8px;border-radius:8px;border:1px solid #d97706;background:#fff;color:#78350f;';
      var curVal = getSavedLearnerGrade();
      for (var i = 0; i < LEARNER_GRADE_OPTIONS.length; i++) {
        var opt = LEARNER_GRADE_OPTIONS[i];
        var o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (opt.value === curVal) o.selected = true;
        sel.appendChild(o);
      }

      sel.addEventListener('change', function () {
        setSavedLearnerGrade(sel.value);
        var tg = detectActiveTargetGrade(sprintCard);
        var st = computeGradeAheadStatus(6, {}, {});
        var tmp = document.createElement('div');
        tmp.innerHTML = buildGradeAheadBadgeHtml(st, tg);
        var fresh = tmp.firstElementChild;
        if (fresh && badge.parentNode) {
          badge.parentNode.replaceChild(fresh, badge);
          bindGradeAheadPicker(fresh, sprintCard);
        }
      });

      picker.appendChild(lbl);
      picker.appendChild(sel);
      badge.appendChild(picker);
    });
  }

  function refineHomeScreen() {
    if (typeof document === 'undefined') return;
    var sprintCard = document.getElementById('p50SprintCard');
    if (!sprintCard) return;

    var stackProg = parsePrintStackProgress(sprintCard);
    var masteryBars = sprintCard.querySelector('.p67-mastery-bars');
    var hasStarted = stackProg.done > 0 || /([1-9]\d*%)/.test(String((masteryBars && masteryBars.textContent) || ''));

    var hdrSilent = document.getElementById('hdrSilentBtn');
    var dupModeSeg = sprintCard.querySelector('.p85-top-strip .p70-mode-seg');
    if (hdrSilent && dupModeSeg && !dupModeSeg.hidden) {
      dupModeSeg.hidden = true;
    }

    var welcomeBar = document.getElementById('p9WelcomeBar');
    if (welcomeBar && hasStarted && !welcomeBar.hidden && welcomeBar.dataset.p138UserOpened !== '1') {
      welcomeBar.hidden = true;
    }

    var growthCard = sprintCard.querySelector('.p67-growth-card');
    if (!growthCard) return;
    try { renderGoalProgressAndSaveCard(growthCard); } catch (_) {}

    var pills = growthCard.querySelectorAll('.p67-growth-pills .p67-g-pill');
    for (var i = 0; i < pills.length; i++) {
      var pill = pills[i];
      var txt = String(pill.textContent || '');
      if (/今日の目標|今日\s*\d+\/\d+問/.test(txt)) {
        var unified = stackProg.done >= stackProg.goal
          ? '🎉 今日のプリント ' + stackProg.done + '/' + stackProg.goal + '枚クリア！'
          : '📚 今日のプリント ' + stackProg.done + '/' + stackProg.goal + '枚';
        if (pill.textContent !== unified) pill.textContent = unified;
      }
    }

    var k19Badge = growthCard.querySelector('.k19-ahead-badge');
    if (k19Badge) {
      bindGradeAheadPicker(k19Badge, sprintCard);
    }

    if (growthCard.dataset.p138DetailsFolded !== '1') {
      var toFold = [];
      var children = Array.prototype.slice.call(growthCard.children || []);
      for (var j = 0; j < children.length; j++) {
        var child = children[j];
        if (!child || child.classList.contains('p67-growth-pills') || child.classList.contains('k19-ahead-badge') || child.classList.contains('p67-mastery-bars') || child.classList.contains('p138-home-details') || child.classList.contains('p166-goal-progress-card')) {
          continue;
        }
        var t = String(child.textContent || '');
        if (/本番まであと|FSRS記憶定着|忘却曲線で定着|記憶の定着|ストーリー多読|文法イメージ図鑑|コアイメージ図鑑|高速単語回転|なぜホームのボタン/.test(t)) {
          toFold.push(child);
        }
      }

      if (toFold.length > 0) {
        var details = document.createElement('details');
        details.className = 'p138-home-details';
        details.style.cssText = 'margin-top:10px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,0.75);border:1px solid #cbd5e1;';
        var summary = document.createElement('summary');
        summary.style.cssText = 'cursor:pointer;font-size:0.78rem;font-weight:800;color:#334155;list-style:none;';
        summary.textContent = '📈 成長を見る・くわしい学習データ・個別メニューを見る（復習・多読・図鑑・ペース）';
        details.appendChild(summary);

        var inner = document.createElement('div');
        inner.className = 'p138-home-details-body';
        inner.style.cssText = 'margin-top:8px;';
        var growthLead674 = document.createElement('div');
        growthLead674.className = 'p674-growth-lead';
        growthLead674.style.cssText = 'font-size:0.86rem;font-weight:900;color:#065f46;margin:2px 0 6px;';
        growthLead674.textContent = '📈 あなたの成長（できるようになったこと・積み上げ）';
        inner.appendChild(growthLead674);
        for (var k = 0; k < toFold.length; k++) {
          inner.appendChild(toFold[k]);
        }

        if (welcomeBar) {
          var diagBtn = document.createElement('button');
          diagBtn.type = 'button';
          diagBtn.className = 'btn xs soft p138-reopen-diag';
          diagBtn.style.cssText = 'margin-top:8px;font-weight:800;color:#0f766e;border-color:#99f6e4;background:#f0fdfa;';
          diagBtn.textContent = '🎯 精密レベル診断（12問）を受ける';
          diagBtn.addEventListener('click', function () {
            var startBtn = document.getElementById('btnP9StartDiag');
            if (welcomeBar) {
              welcomeBar.dataset.p138UserOpened = '1';
              welcomeBar.hidden = false;
            }
            if (startBtn) startBtn.click();
          });
          inner.appendChild(diagBtn);
        }

        details.appendChild(inner);
        growthCard.appendChild(details);
        growthCard.dataset.p138DetailsFolded = '1';
      }
    }

    try { sanitizeVisibleJargon(growthCard); } catch (_) {}
  }

  // =========================================================================
  // Phase 140: Writing Screen Declutter & Disable Predictive/Assist Ghost Text
  // =========================================================================
  function disableInputAssist(el) {
    if (!el || typeof el.setAttribute !== 'function') return;
    if (el.dataset && el.dataset.p140NoAssist === '1') return;
    el.setAttribute('autocomplete', 'off');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('spellcheck', 'false');
    el.setAttribute('data-gramm', 'false');
    el.setAttribute('data-gramm_editor', 'false');
    el.setAttribute('data-enable-grammarly', 'false');
    try { el.spellcheck = false; } catch (_) {}
    if (el.dataset) el.dataset.p140NoAssist = '1';
  }

  function refineWritingScreen() {
    if (typeof document === 'undefined') return;
    var body = document.getElementById('ekPlayBody');
    if (!body) return;

    var fields = body.querySelectorAll('textarea, input[type="text"], input:not([type])');
    for (var f = 0; f < fields.length; f++) {
      disableInputAssist(fields[f]);
    }

    var ta = body.querySelector('textarea.ek-write-area');
    if (!ta) return;

    var switchDetails = body.querySelector('#p140SwitchDetails');
    var switchInner = switchDetails ? switchDetails.querySelector('.p140-switch-body') : null;
    var directChildren = Array.prototype.slice.call(body.children || []);
    var toSwitchFold = [];

    for (var i = 0; i < directChildren.length; i++) {
      var ch = directChildren[i];
      if (!ch || ch.id === 'p140SwitchDetails' || ch.id === 'p140HintDetails' || ch.id === 'p136ProbNavBar') continue;
      if (ch.id === 'p136ProbAccordion') {
        toSwitchFold.push(ch);
        continue;
      }
      if (ch.tagName === 'DIV' && ch.classList && ch.classList.contains('row')) {
        var txt = String(ch.textContent || '');
        if ((txt.indexOf('ライティング') !== -1 && txt.indexOf('二次面接') !== -1) ||
            (txt.indexOf('すべて') !== -1 && (txt.indexOf('意見論述') !== -1 || txt.indexOf('Eメール') !== -1))) {
          toSwitchFold.push(ch);
        }
      }
    }

    if (toSwitchFold.length > 0) {
      if (!switchDetails) {
        switchDetails = document.createElement('details');
        switchDetails.id = 'p140SwitchDetails';
        switchDetails.style.cssText = 'margin:0 0 8px;border:1px solid #cbd5e1;border-radius:10px;padding:6px 10px;background:#f8fafc;';
        var sSum = document.createElement('summary');
        sSum.style.cssText = 'cursor:pointer;font-size:0.76rem;font-weight:800;color:#475569;list-style:none;';
        sSum.textContent = '⚙️ 問題・モード切替（面接・Eメール・全30問）';
        switchInner = document.createElement('div');
        switchInner.className = 'p140-switch-body';
        switchInner.style.cssText = 'margin-top:8px;';
        switchDetails.appendChild(sSum);
        switchDetails.appendChild(switchInner);

        var navBar = body.querySelector('#p136ProbNavBar');
        if (navBar && navBar.parentNode === body) {
          body.insertBefore(switchDetails, navBar.nextSibling);
        } else {
          body.insertBefore(switchDetails, body.firstChild);
        }
      }
      for (var s = 0; s < toSwitchFold.length; s++) {
        if (toSwitchFold[s] && switchInner) {
          switchInner.appendChild(toSwitchFold[s]);
        }
      }
    } else if (switchDetails) {
      var navBar2 = body.querySelector('#p136ProbNavBar');
      if (navBar2 && navBar2.parentNode === body && switchDetails.previousSibling !== navBar2) {
        body.insertBefore(switchDetails, navBar2.nextSibling);
      }
    }

    var hintDetails = body.querySelector('#p140HintDetails');
    var hintInner = hintDetails ? hintDetails.querySelector('.p140-hint-body') : null;
    var toolbar = body.querySelector('.ns-write-toolbar');
    var phraseBox = body.querySelector('.ns-phrase-box');
    var checksBar = body.querySelector('.ns-write-checks');
    var p309Hint = body.querySelector('.p309-writing-hint');
    var p168Guide = body.querySelector('#p168FirstWritingGuide');

    var needMoveHint = (toolbar && (!hintInner || toolbar.parentNode !== hintInner)) ||
      (phraseBox && (!hintInner || phraseBox.parentNode !== hintInner)) ||
      (checksBar && (!hintInner || checksBar.parentNode !== hintInner)) ||
      (p309Hint && p309Hint.parentNode === body) ||
      (p168Guide && (!hintInner || p168Guide.parentNode !== hintInner));

    if (needMoveHint) {
      if (!hintDetails) {
        hintDetails = document.createElement('details');
        hintDetails.id = 'p140HintDetails';
        hintDetails.style.cssText = 'margin:8px 0;border:1px solid #cbd5e1;border-radius:10px;padding:7px 10px;background:#f8fafc;';
        var hSum = document.createElement('summary');
        hSum.style.cssText = 'cursor:pointer;font-size:0.78rem;font-weight:800;color:#334155;list-style:none;';
        hSum.textContent = '💡 書き方ヒント・テンプレート・自己チェック（迷ったら開く）';
        hintInner = document.createElement('div');
        hintInner.className = 'p140-hint-body';
        hintInner.style.cssText = 'margin-top:8px;';
        hintDetails.appendChild(hSum);
        hintDetails.appendChild(hintInner);

        var iosTip = document.createElement('div');
        iosTip.className = 'p140-ios-tip';
        iosTip.style.cssText = 'margin-top:8px;font-size:0.72rem;color:#64748b;line-height:1.45;';
        iosTip.textContent = '※ iPhoneで英語入力中に薄い予測文字が出る場合は、設定 ＞ 一般 ＞ キーボード ＞「インライン予測テキスト」をOFFにすると完全に消えます。';
        hintInner.appendChild(iosTip);
      }
      var tipNode = hintInner.querySelector('.p140-ios-tip');
      if (p168Guide && p168Guide.parentNode !== hintInner) hintInner.insertBefore(p168Guide, tipNode);
      if (p309Hint && p309Hint.parentNode === body) {
        var kids309 = Array.prototype.slice.call(p309Hint.children || []);
        for (var k309 = 0; k309 < kids309.length; k309++) {
          var ch309 = kids309[k309];
          if (!ch309 || String(ch309.tagName || '').toUpperCase() === 'SUMMARY') continue;
          hintInner.insertBefore(ch309, tipNode);
        }
        if (typeof p309Hint.remove === 'function') p309Hint.remove();
        else if (p309Hint.parentNode && typeof p309Hint.parentNode.removeChild === 'function') p309Hint.parentNode.removeChild(p309Hint);
      }
      if (toolbar && toolbar.parentNode !== hintInner) hintInner.insertBefore(toolbar, tipNode);
      if (phraseBox && phraseBox.parentNode !== hintInner) hintInner.insertBefore(phraseBox, tipNode);
      if (checksBar && checksBar.parentNode !== hintInner) hintInner.insertBefore(checksBar, tipNode);
    }

    if (hintDetails) {
      var unifiedWrap = body.querySelector('#p136UnifiedWrap');
      if (unifiedWrap && unifiedWrap.parentNode === body) {
        if (hintDetails.parentNode !== body || hintDetails.previousSibling !== unifiedWrap) {
          body.insertBefore(hintDetails, unifiedWrap.nextSibling);
        }
      } else if (hintDetails.parentNode !== body) {
        body.appendChild(hintDetails);
      }
    }
  }

  // =========================================================================
  // Phase 141 / 171: Universal Wizard UX Refiner & Result Growth Roadmap Pill
  // =========================================================================
  function renderResultRoadmapDelta(wrapId, actionsId) {
    if (typeof document === 'undefined') return;
    var wrap = document.getElementById(wrapId);
    if (!wrap || wrap.hidden) return;
    var baseState = p166ReadStoreState();
    var baseStore = baseState && baseState.store ? baseState.store : null;
    var baseProfiles = baseStore && baseStore.profiles ? baseStore.profiles : null;
    var baseActiveId = baseStore && baseStore.activeProfileId ? baseStore.activeProfileId : (baseProfiles ? Object.keys(baseProfiles)[0] : '');
    var baseGrade = String((baseProfiles && baseActiveId && baseProfiles[baseActiveId] && baseProfiles[baseActiveId].kumon && baseProfiles[baseActiveId].kumon.targetGrade) || '3');
    var plan = computePerfectMasteryPrintPlan(baseState, p167ReadDomGradeMastery(baseGrade));
    var snap = computeGoalProgressSnapshot(baseState, p166ReadDomArtCount(), plan);
    var sig = [snap.targetGrade, snap.stepIndex, snap.overallPct, snap.printsToNextPct, plan.totalPrintsRemaining].join('|');

    var badge = wrap.querySelector('.p171-result-roadmap-pill');
    if (badge && badge.dataset.p171Sig === sig) return;
    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'p171-result-roadmap-pill';
      badge.style.cssText = 'margin:8px 0;padding:7px 10px;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:0.75rem;font-weight:800;line-height:1.45;text-align:center;';
      var actions = actionsId ? document.getElementById(actionsId) : null;
      if (actions && actions.parentNode === wrap) {
        wrap.insertBefore(badge, actions);
      } else {
        wrap.appendChild(badge);
      }
    }
    badge.dataset.p171Sig = sig;
    var tail = snap.overallPct < 100 && snap.printsToNextPct > 0
      ? (' ｜ あと約' + snap.printsToNextPct + '枚で ' + snap.nextPctTarget + '%へ前進')
      : ' ｜ 満点合格ライン到達！';
    badge.textContent = '🎯 英検' + snap.targetGrade + '級 合格ロード：Step ' + snap.stepIndex + '/' + snap.stepTotal + '（前進 ' + snap.overallPct + '%' + tail + '）';
  }

  function refineResultContainer(wrapId, actionsId, detailIds) {
    var wrap = document.getElementById(wrapId);
    if (!wrap || wrap.hidden) return;
    var actions = document.getElementById(actionsId);
    if (!actions) return;

    var btns = Array.prototype.slice.call(actions.querySelectorAll('button'));
    if (btns.length === 0) return;

    var primaryBtn = null;
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].classList && btns[i].classList.contains('primary')) {
        primaryBtn = btns[i];
        break;
      }
    }
    if (!primaryBtn) {
      for (var j = 0; j < btns.length; j++) {
        var t = String(btns[j].textContent || '');
        if (/次のプリント|リベンジ|次へ|もう1回/.test(t)) {
          primaryBtn = btns[j];
          break;
        }
      }
    }
    if (!primaryBtn) primaryBtn = btns[0];

    var extraBtns = [];
    for (var k = 0; k < btns.length; k++) {
      if (btns[k] !== primaryBtn) extraBtns.push(btns[k]);
    }

    var detailNodes = [];
    for (var d = 0; d < detailIds.length; d++) {
      var dn = document.getElementById(detailIds[d]);
      if (dn && !dn.hidden && String(dn.textContent || '').trim().length > 0) {
        detailNodes.push(dn);
      }
    }

    if (extraBtns.length === 0 && detailNodes.length === 0) return;

    var resTitleNode528 = (typeof wrap.querySelector === 'function') ? wrap.querySelector('#ekResTitle, #ekResScore, .kumon-score-big, h2, h3') : null;
    var resSig528 = [wrapId, resTitleNode528 ? String(resTitleNode528.textContent || '').trim() : '', btns.map(function (b) { return String(b.textContent || '').trim(); }).join('|')].join('::');
    var details = wrap.querySelector('.p141-result-details');
    var inner = details ? details.querySelector('.p141-result-details-body') : null;
    if (details && details.dataset && details.dataset.p528ResultSig !== resSig528) {
      details.open = false;
      details.dataset.p528ResultSig = resSig528;
    }
    if (!details) {
      details = document.createElement('details');
      details.className = 'p141-result-details';
      details.style.cssText = 'margin-top:12px;padding:8px 10px;border-radius:12px;background:#f8fafc;border:1px solid #cbd5e1;';
      var sum = document.createElement('summary');
      sum.style.cssText = 'cursor:pointer;font-size:0.78rem;font-weight:800;color:#475569;list-style:none;';
      sum.textContent = '📊 くわしい結果・その他の操作を見る';
      inner = document.createElement('div');
      inner.className = 'p141-result-details-body';
      inner.style.cssText = 'margin-top:8px;display:flex;flex-direction:column;gap:8px;';
      if (details.dataset) details.dataset.p528ResultSig = resSig528;
      details.open = false;
      details.appendChild(sum);
      details.appendChild(inner);
      wrap.appendChild(details);
    }

    for (var m = 0; m < detailNodes.length; m++) {
      if (detailNodes[m].parentNode !== inner) {
        inner.appendChild(detailNodes[m]);
      }
    }
    if (extraBtns.length > 0) {
      var extraRow = inner.querySelector('.p141-extra-actions');
      if (!extraRow) {
        extraRow = document.createElement('div');
        extraRow.className = 'row p141-extra-actions';
        extraRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;';
        inner.appendChild(extraRow);
      }
      for (var e = 0; e < extraBtns.length; e++) {
        if (extraBtns[e].parentNode !== extraRow) {
          extraRow.appendChild(extraBtns[e]);
        }
      }
    }
  }

  // User-request fix: never show a meaningless template as the "reason".
  // app.js p13SpecificWrongReason falls back to a template sentence when its
  // fixed map misses; that sentence only restates the correct answer. Strip
  // it here (app.js untouched) and leave the facts plus, when the choices are
  // same-root part-of-speech variants, one concrete contrast sentence. The
  // real one-line explanation (exp) is shown by refineExplainBox below.
  function isMeaninglessWrongReasonText(text) {
    return /文法ルール・文脈には[^。]*当てはまります|文脈や文法の形と合いません|自然な表現になります|は\s*-ing\s*形ですが、この文では|この文の形では[^。]*ではなく\s*-ing\s*形の/.test(String(text || ''));
  }

  function wrongReasonWordStem(word) {
    var w = String(word || '').trim().toLowerCase().replace(/^to\s+/, '');
    w = w.replace(/iness$/, 'y').replace(/ily$/, 'y').replace(/ies$/, 'y');
    w = w.replace(/(ness|tion|sion|ment|ity|ful|ous|ive|ly)$/, '');
    return w;
  }

  function wrongReasonPartOfSpeech(word) {
    var w = String(word || '').trim().toLowerCase();
    if (/^to\s+/.test(w)) return { label: 'to＋動詞の原形', short: 'to＋動詞の原形' };
    if (/ly$/.test(w)) return { label: '副詞（動作の様子を表す形）', short: '副詞' };
    if (/(ness|tion|sion|ment|ity)$/.test(w)) return { label: '名詞（もの・状態の名前）', short: '名詞' };
    if (/(ful|ous|ive)$/.test(w)) return { label: '形容詞（状態・性質を表す形）', short: '形容詞' };
    return { label: '形容詞（状態・性質を表す形）', short: '形容詞' };
  }

  function buildPartOfSpeechContrast(chosen, correct) {
    var c = String(chosen || '').trim();
    var k = String(correct || '').trim();
    if (!c || !k || c.toLowerCase() === k.toLowerCase()) return '';
    if (wrongReasonWordStem(c) !== wrongReasonWordStem(k)) return '';
    var pc = wrongReasonPartOfSpeech(c);
    var pk = wrongReasonPartOfSpeech(k);
    if (pc.short === pk.short) return '';
    return '「' + c + '」は' + pc.label + '、正解の「' + k + '」は' + pk.label + 'です。ここでは' + pk.short + 'の形が必要です。';
  }

  function stripMeaninglessWrongReason(box) {
    if (!box || typeof box.querySelector !== 'function') return false;
    var card = box.querySelector('.ek-compare-card');
    if (!card) return false;
    if (card.dataset && card.dataset.wrongReasonStripped) return false;
    var text = String(card.textContent || '');
    if (!isMeaninglessWrongReasonText(text)) return false;
    var quoted = [];
    var re = /「([^」]+)」/g;
    var m;
    while ((m = re.exec(text)) !== null) quoted.push(m[1]);
    var chosen = quoted[0] || '';
    var correct = quoted.length > 1 ? quoted[quoted.length - 1] : '';
    while (card.children && card.children.length > 0) {
      card.removeChild(card.children[0]);
    }
    if (card.textContent && (!card.children || card.children.length === 0)) {
      card.textContent = '';
    }
    var bad = document.createElement('div');
    bad.textContent = '❌ 選んだ答え：「' + chosen + '」';
    card.appendChild(bad);
    var good = document.createElement('div');
    good.textContent = '⭕ 正解：「' + correct + '」';
    card.appendChild(good);
    var contrast = buildPartOfSpeechContrast(chosen, correct);
    if (contrast) {
      var note = document.createElement('div');
      note.textContent = contrast;
      card.appendChild(note);
    }
    if (card.dataset) card.dataset.wrongReasonStripped = '1';
    return true;
  }

  function isExplainSupplementNode(node) {
    if (!node) return false;
    var cls = String(node.className || '');
    if (cls.indexOf('p108-hidden-core-box') >= 0) return true;
    if (cls.indexOf('p106-leech-box') >= 0) return true;
    if (String(node.tagName || '').toUpperCase() === 'BUTTON') return true;
    return false;
  }

  // User-request fix: fold supplements only. The heading (⭕ 正解！／
  // ❌ おしい！), the answer-time line and the one-line explanation (exp)
  // stay visible for both correct and wrong answers; only the hidden-point /
  // core-image box, the forgetting-curve box and audio buttons are folded.
  function isCorrectFoldableDetailNode(node) {
    if (!node) return false;
    var cls = String(node.className || '');
    if (cls.indexOf('answer-idiom-card') >= 0) return true;
    if (cls.indexOf('answer-reasoning-line') >= 0) return true;
    if (cls.indexOf('distractor-why-line') >= 0) return true;
    return false;
  }

  function isExplainBoxCorrectHeading(box) {
    if (!box) return false;
    var head = (typeof box.querySelector === 'function') ? box.querySelector('.p268-result-heading') : null;
    if (!head && box.children && box.children.length > 0) head = box.children[0];
    var t = head ? String(head.textContent || '') : '';
    return /⭕/.test(t) && !/❌/.test(t);
  }

  function refineExplainBox() {
    var box = document.getElementById('ekExplainBox');
    if (!box || box.hidden) return;
    stripMeaninglessWrongReason(box);
    var isCorrect = isExplainBoxCorrectHeading(box);
    var kids = Array.prototype.slice.call(box.children || []);
    var existingMore = (typeof box.querySelector === 'function') ? box.querySelector('.p141-explain-more') : null;
    if (existingMore) {
      if (!isCorrect) return;
      var lateDetails = kids.filter(isCorrectFoldableDetailNode);
      if (lateDetails.length === 0) return;
      var existingBody = (typeof existingMore.querySelector === 'function') ? existingMore.querySelector('.p141-explain-more-body') : null;
      if (!existingBody) return;
      var firstExisting = (existingBody.children && existingBody.children.length > 0) ? existingBody.children[0] : null;
      for (var li = 0; li < lateDetails.length; li++) {
        if (firstExisting && typeof existingBody.insertBefore === 'function') {
          existingBody.insertBefore(lateDetails[li], firstExisting);
        } else {
          existingBody.appendChild(lateDetails[li]);
        }
      }
      if (existingMore.hidden) existingMore.hidden = false;
      return;
    }

    var supplements = kids.filter(function (node) {
      return isExplainSupplementNode(node) || (isCorrect && isCorrectFoldableDetailNode(node));
    });
    if (supplements.length === 0) return;

    var more = document.createElement('details');
    more.className = 'p141-explain-more';
    more.style.cssText = 'margin-top:8px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,0.65);border:1px solid #cbd5e1;';
    var sum = document.createElement('summary');
    sum.style.cssText = 'cursor:pointer;font-size:0.76rem;font-weight:800;color:#475569;list-style:none;';
    sum.textContent = '📖 もっとくわしい解説・補足を見る';
    var inner = document.createElement('div');
    inner.className = 'p141-explain-more-body';
    inner.style.cssText = 'margin-top:6px;';
    more.appendChild(sum);
    more.appendChild(inner);

    for (var i = 0; i < supplements.length; i++) {
      inner.appendChild(supplements[i]);
    }
    box.appendChild(more);
  }

  function refineAllWizardScreens() {
    if (typeof document === 'undefined') return;

    var allInputs = document.querySelectorAll('#ekPlayBody textarea, #ekPlayBody input[type="text"], #viewKumon input[type="text"], #viewDojo input[type="text"], dialog textarea, dialog input[type="text"], .p116-modal textarea, .p116-modal input[type="text"]');
    for (var a = 0; a < allInputs.length; a++) {
      disableInputAssist(allInputs[a]);
    }

    var noisyIds = ['kmModeBadge', 'kmTestGoalBadge'];
    for (var n = 0; n < noisyIds.length; n++) {
      var el = document.getElementById(noisyIds[n]);
      if (el && !el.hidden) el.hidden = true;
    }

    refineExplainBox();
    refineResultContainer('ekResultWrap', 'ekResActions', ['ekResBreakdown']);
    refineResultContainer('kmResultBox', 'kmResActions', ['kmWeakReviewWrap']);
    try { renderResultRoadmapDelta('ekResultWrap', 'ekResActions'); } catch (_) {}
    try { renderResultRoadmapDelta('kmResultBox', 'kmResActions'); } catch (_) {}

    var jargonIds = ['ekResultWrap', 'kmResultBox', 'ekExplainBox'];
    for (var jg = 0; jg < jargonIds.length; jg++) {
      var jNode = document.getElementById(jargonIds[jg]);
      if (jNode && !jNode.hidden) {
        try { sanitizeVisibleJargon(jNode); } catch (_) {}
      }
    }
    if (typeof document.querySelectorAll === 'function') {
      var modals = document.querySelectorAll('dialog[open], .p116-modal');
      for (var md = 0; md < modals.length; md++) {
        if (modals[md] && !modals[md].hidden) {
          try { sanitizeVisibleJargon(modals[md]); } catch (_) {}
        }
      }
    }
  }

  // =========================================================================
  // Phase 142: Recommended Main-Line Indicator for All Multi-Choice UIs
  // =========================================================================
  function ensureMainlineStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('p142MainlineStyle')) return;
    var st = document.createElement('style');
    st.id = 'p142MainlineStyle';
    st.textContent = ''
      + '.p142-rec-btn{position:relative;box-shadow:0 0 0 2px #f59e0b,0 4px 12px rgba(245,158,11,0.22)!important;}'
      + '.p142-rec-pill{display:inline-block;margin-right:6px;padding:1px 7px;border-radius:999px;background:#fef3c7;color:#92400e;border:1px solid #f59e0b;font-size:0.68rem;font-weight:900;vertical-align:middle;line-height:1.35;}';
    document.head.appendChild(st);
  }

  function isQuizChoiceContainer(node) {
    var cur = node;
    while (cur && cur.tagName) {
      var cls = String(cur.className || '');
      var id = String(cur.id || '');
      if (/(?:ek-opts|km-opts|mc-opts|quiz-opt|choice-grid|dj-opts|sh-opts|k15-pool)/i.test(cls + ' ' + id)) {
        return true;
      }
      cur = cur.parentNode;
    }
    return false;
  }

  function isNonRecommendedUiControl(node) {
    if (!node) return true;
    if (isQuizChoiceContainer(node)) return true;
    var hasAttr = typeof node.hasAttribute === 'function';
    var getAttr = typeof node.getAttribute === 'function';
    if (hasAttr && (node.hasAttribute('data-hist-filter') || node.hasAttribute('data-hist-grade') || node.hasAttribute('data-close'))) {
      return true;
    }
    if (getAttr && (node.getAttribute('role') === 'tab' || node.getAttribute('aria-pressed') != null || node.getAttribute('aria-selected') != null)) {
      return true;
    }
    var cur = node;
    while (cur && cur.tagName) {
      var tag = String(cur.tagName || '').toLowerCase();
      var id = String(cur.id || '');
      var cls = String(cur.className || '');
      if (tag === 'dialog' || /^(?:dlgHistory|dlgAnalytics|dlgAlbum|dlgSettings|dlgAudio|dlgTeacher|dlgBigCode|dlgGoalSetup)$/i.test(id) || /(?:dlg-head|hist-filter|filter-row|tab-bar)/i.test(cls + ' ' + id)) {
        return true;
      }
      cur = cur.parentNode;
    }
    return false;
  }

  function removeRecommendedBadge(btn) {
    if (!btn) return;
    if (btn.classList && typeof btn.classList.remove === 'function') {
      btn.classList.remove('p142-rec-btn');
    } else if (typeof btn.className === 'string' && btn.className.indexOf('p142-rec-btn') !== -1) {
      btn.className = btn.className.replace(/(?:^|\s+)p142-rec-btn(?=\s|$)/g, ' ').trim();
    }
    if (typeof btn.querySelectorAll === 'function') {
      var pills = btn.querySelectorAll('.p142-rec-pill');
      for (var i = 0; i < pills.length; i++) {
        if (pills[i] && pills[i].parentNode && typeof pills[i].parentNode.removeChild === 'function') {
          pills[i].parentNode.removeChild(pills[i]);
        }
      }
    }
    if (btn.dataset && btn.dataset.p142RecTagged) {
      delete btn.dataset.p142RecTagged;
    }
  }

  function applyRecommendedBadge(btn, labelText) {
    if (!btn || btn.hidden || btn.disabled) return;
    if (isNonRecommendedUiControl(btn)) {
      removeRecommendedBadge(btn);
      return;
    }
    if (btn.dataset && btn.dataset.p142RecTagged === '1') return;
    var existingText = String(btn.textContent || '');
    if (existingText.indexOf('おすすめ') !== -1 || existingText.indexOf('本線') !== -1) {
      if (btn.dataset) btn.dataset.p142RecTagged = '1';
      return;
    }
    if (btn.classList && typeof btn.classList.add === 'function') {
      btn.classList.add('p142-rec-btn');
    } else {
      btn.className = (btn.className ? btn.className + ' ' : '') + 'p142-rec-btn';
    }
    var pill = document.createElement('span');
    pill.className = 'p142-rec-pill';
    pill.textContent = labelText || '★ おすすめ';
    if (btn.firstChild) {
      btn.insertBefore(pill, btn.firstChild);
    } else {
      btn.appendChild(pill);
    }
    if (btn.dataset) btn.dataset.p142RecTagged = '1';
  }

  function applyExclusiveRecommendedBadge(btns, rec, labelText) {
    if (!btns || !btns.length) return;
    for (var i = 0; i < btns.length; i++) {
      if (btns[i] !== rec) {
        removeRecommendedBadge(btns[i]);
      }
    }
    if (rec) {
      applyRecommendedBadge(rec, labelText);
    }
  }

  function pickRecommendedButton(btns) {
    if (!btns || !btns.length) return null;
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].classList && btns[i].classList.contains('primary')) return btns[i];
    }
    for (var j = 0; j < btns.length; j++) {
      var t = String(btns[j].textContent || '');
      if (/次のプリント|枚目をはじめる|リベンジ|自動採点|おすすめ|次へ/.test(t)) return btns[j];
    }
    return btns[0];
  }

  function markRecommendedMainline() {
    if (typeof document === 'undefined') return;
    ensureMainlineStyles();

    var resIds = ['ekResActions', 'kmResActions'];
    for (var r = 0; r < resIds.length; r++) {
      var box = document.getElementById(resIds[r]);
      if (!box || box.hidden) continue;
      var rBtns = Array.prototype.slice.call(box.querySelectorAll('button')).filter(function (b) { return !b.hidden && !b.disabled && !isNonRecommendedUiControl(b); });
      if (rBtns.length >= 1) {
        var rb = pickRecommendedButton(rBtns);
        applyExclusiveRecommendedBadge(rBtns, rb, (rb && rb.dataset && rb.dataset.recBadge) || '★ おすすめ本線');
      }
    }

    var sprintCard = document.getElementById('p50SprintCard');
    if (sprintCard) {
      var heroCta = sprintCard.querySelector('.p85-hero-cta, .p85-main-cta, .p85-focus-hero button.primary');
      if (heroCta) {
        applyRecommendedBadge(heroCta, (heroCta.dataset && heroCta.dataset.recBadge) || '★ おすすめ本線');
      }
    }

    var containers = document.querySelectorAll('.p140-switch-body > .row, .p138-home-details-body, .p116-modal .row');
    for (var c = 0; c < containers.length; c++) {
      var cont = containers[c];
      if (!cont || cont.hidden || isNonRecommendedUiControl(cont)) continue;
      var cBtns = Array.prototype.slice.call(cont.querySelectorAll('button')).filter(function (b) { return !b.hidden && !b.disabled && !isNonRecommendedUiControl(b); });
      if (cBtns.length < 2) continue;
      var rec = pickRecommendedButton(cBtns);
      if (rec) {
        applyExclusiveRecommendedBadge(cBtns, rec, '★ おすすめ');
      }
    }
  }


  var LS_WEAKNESS_LOG_KEY = 'eigo_flow_weakness_log_v1';
  var LS_DAILY_DONE_KEY = 'eigo_flow_autonav_done_v1';
  var CORE_LOGIC_CATEGORY_RE = /(前置詞|文法|時制|助動詞|表現|語法|語順|構成|つなぎ|冠詞|代名詞|不定詞|動名詞|比較|受動態|現在完了|動詞|接続詞)/;

  function p139GetTodayKey() {
    try {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    } catch (_) {
      return 'today';
    }
  }

  function p139GetDayIndex() {
    try {
      var d = new Date();
      return d.getFullYear() * 366 + d.getMonth() * 31 + d.getDate();
    } catch (_) {
      return 0;
    }
  }

  function p139GetDoneIdsToday() {
    try {
      if (typeof localStorage === 'undefined') return [];
      var raw = localStorage.getItem(LS_DAILY_DONE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.date !== p139GetTodayKey() || !Array.isArray(parsed.doneIds)) return [];
      return parsed.doneIds;
    } catch (_) {
      return [];
    }
  }

  function p139IsDoneToday(id) {
    return p139GetDoneIdsToday().indexOf(id) !== -1;
  }

  function p139MarkDoneToday(id) {
    try {
      if (typeof localStorage === 'undefined' || !id) return;
      var list = p139GetDoneIdsToday();
      if (list.indexOf(id) === -1) list.push(id);
      localStorage.setItem(LS_DAILY_DONE_KEY, JSON.stringify({ date: p139GetTodayKey(), doneIds: list }));
    } catch (_) {}
  }

  function p139LoadWeaknessLog() {
    try {
      if (typeof localStorage === 'undefined') return [];
      var raw = localStorage.getItem(LS_WEAKNESS_LOG_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }


  // =========================================================================
  // Phase 166 / 169: Tangible Goal Progress Roadmap & Auto-Save Reassurance
  // Unified with Phase 167 full-curriculum print budget (no premature Step 4)
  // =========================================================================
  var _rm = global.EigoFlowKumonRoadmap || {};
  var P166_MILESTONES = _rm.P166_MILESTONES || _uiData.KUMON_MILESTONES || [];
  var P167_CURRICULUM_BY_GRADE = _rm.P167_CURRICULUM_BY_GRADE || _uiData.KUMON_CURRICULUM_BY_GRADE || {};
  var p166ReadStoreState = _rm.p166ReadStoreState || function () { return { store: null, updatedAt: 0 }; };
  var p166FormatSavedTime = _rm.p166FormatSavedTime || function () { return ""; };
  var p166ReadDomArtCount = _rm.p166ReadDomArtCount || function () { return 0; };
  var computeGoalProgressSnapshot = _rm.computeGoalProgressSnapshot || function () { return null; };
  var p167ParseLocalExamDate = _rm.p167ParseLocalExamDate || function () { return new Date(2027, 0, 15, 23, 59, 59); };
  var p167ReadDomGradeMastery = _rm.p167ReadDomGradeMastery || function () { return null; };
  var computePerfectMasteryPrintPlan = _rm.computePerfectMasteryPrintPlan || function () { return null; };
  var renderGoalProgressAndSaveCard = _rm.renderGoalProgressAndSaveCard || function () {};

  var p166LastToastAt = 0;
  var p166ToastTimer = null;
  function showSaveReassuranceToast(ts) {
    if (typeof document === 'undefined' || !document.body) return;
    var now = Date.now();
    if (now - p166LastToastAt < 8000) return;
    p166LastToastAt = now;

    var pill = document.getElementById('p166SaveToast');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'p166SaveToast';
      pill.setAttribute('role', 'status');
      pill.setAttribute('aria-live', 'polite');
      pill.style.cssText = 'position:fixed;right:12px;bottom:14px;z-index:9999;pointer-events:none;background:rgba(6,95,70,0.92);color:#ffffff;font-size:0.72rem;font-weight:800;padding:6px 11px;border-radius:99px;box-shadow:0 4px 12px rgba(0,0,0,0.16);opacity:0;transition:opacity 0.25s ease;';
      document.body.appendChild(pill);
    }
    var timeLabel = p166FormatSavedTime(ts || now);
    pill.textContent = timeLabel ? ('💾 記録を保存しました（' + timeLabel + '）') : '💾 記録を保存しました';
    pill.style.opacity = '1';
    if (p166ToastTimer) clearTimeout(p166ToastTimer);
    p166ToastTimer = setTimeout(function () {
      if (pill) pill.style.opacity = '0';
    }, 1800);
  }

  function installSaveReassuranceHook() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (document.documentElement.dataset.p166SaveHookBound === '1') return;
    document.documentElement.dataset.p166SaveHookBound = '1';

    var prevSync = typeof global.eigoFlowScheduleSaveSync === 'function' ? global.eigoFlowScheduleSaveSync : null;
    global.eigoFlowScheduleSaveSync = function () {
      if (prevSync) {
        try { prevSync.apply(this, arguments); } catch (_) {}
      }
      var st = p166ReadStoreState();
      showSaveReassuranceToast(st && st.updatedAt ? st.updatedAt : Date.now());
      try {
        var sprintCard = document.getElementById('p50SprintCard');
        var growthCard = sprintCard ? sprintCard.querySelector('.p67-growth-card') : null;
        if (growthCard) renderGoalProgressAndSaveCard(growthCard);
      } catch (_) {}
    };
  }
  installSaveReassuranceHook();

  function attachHomeUxObserver() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    var start = function () {
      if (!document.body) return;
      try { refineHomeScreen(); } catch (_) {}
      try { refineWritingScreen(); } catch (_) {}
      try { refineAllWizardScreens(); } catch (_) {}
      try { markRecommendedMainline(); } catch (_) {}
      try { if (global.EigoFlowPhase146 && typeof global.EigoFlowPhase146.runPhase146DomEnhancers === 'function') global.EigoFlowPhase146.runPhase146DomEnhancers(); } catch (_) {}
      try { if (global.EigoFlowPhase148 && typeof global.EigoFlowPhase148.enhanceResultGrowthDelta === 'function') global.EigoFlowPhase148.enhanceResultGrowthDelta(); } catch (_) {}
      var obs = new MutationObserver(function () {
        try { refineHomeScreen(); } catch (_) {}
        try { refineWritingScreen(); } catch (_) {}
        try { refineAllWizardScreens(); } catch (_) {}
        try { markRecommendedMainline(); } catch (_) {}
        try { if (global.EigoFlowPhase146 && typeof global.EigoFlowPhase146.runPhase146DomEnhancers === 'function') global.EigoFlowPhase146.runPhase146DomEnhancers(); } catch (_) {}
        try { if (global.EigoFlowPhase148 && typeof global.EigoFlowPhase148.enhanceResultGrowthDelta === 'function') global.EigoFlowPhase148.enhanceResultGrowthDelta(); } catch (_) {}
      });
      obs.observe(document.body, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
      start();
    }
  }

  global.EigoFlowKumonPromotion = {
    VERSION: 'phase171-k19',
    LS_LEARNER_GRADE_KEY: LS_LEARNER_GRADE_KEY,
    LEARNER_GRADE_OPTIONS: LEARNER_GRADE_OPTIONS,
    GRADE_LEVELS: GRADE_LEVELS,
    getSavedLearnerGrade: getSavedLearnerGrade,
    setSavedLearnerGrade: setSavedLearnerGrade,
    getLearnerGradeMeta: getLearnerGradeMeta,
    computeGradeAheadStatus: computeGradeAheadStatus,
    evaluatePromotionExam: evaluatePromotionExam,
    buildGradeAheadBadgeHtml: buildGradeAheadBadgeHtml,
    _helpers: {
      getLocalDateKey: getLocalDateKey,
      getTodayKey: p139GetTodayKey,
      getDayIndex: p139GetDayIndex,
      getDoneIdsToday: p139GetDoneIdsToday,
      isDoneToday: p139IsDoneToday,
      markDoneToday: p139MarkDoneToday,
      loadWeaknessLog: p139LoadWeaknessLog
    }
  };

  global.EigoFlowHomeUx = {
    parsePrintStackProgress: parsePrintStackProgress,
    refineHomeScreen: refineHomeScreen,
    refineWritingScreen: refineWritingScreen,
    refineAllWizardScreens: refineAllWizardScreens,
    markRecommendedMainline: markRecommendedMainline,
    disableInputAssist: disableInputAssist,
    applyRecommendedBadge: applyRecommendedBadge,
    pickRecommendedButton: pickRecommendedButton,
    computeGoalProgressSnapshot: computeGoalProgressSnapshot,
    renderGoalProgressAndSaveCard: renderGoalProgressAndSaveCard,
    renderResultRoadmapDelta: renderResultRoadmapDelta,
    showSaveReassuranceToast: showSaveReassuranceToast,
    computePerfectMasteryPrintPlan: computePerfectMasteryPrintPlan,
    sanitizeVisibleJargon: sanitizeVisibleJargon,
    refineExplainBox: refineExplainBox,
    stripMeaninglessWrongReason: stripMeaninglessWrongReason,
    isMeaninglessWrongReasonText: isMeaninglessWrongReasonText,
    buildPartOfSpeechContrast: buildPartOfSpeechContrast
  };

  attachHomeUxObserver();
})(typeof window !== 'undefined' ? window : globalThis);

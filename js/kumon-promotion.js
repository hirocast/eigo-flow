// Eigo Flow — Kumon Promotion, Home UX, Goal Roadmap, Exam-Date Print Pace
// Vanilla JS standalone module: offline-safe, localStorage backward-compatible.
(function (global) {
  'use strict';

  var LS_LEARNER_GRADE_KEY = 'eigo_flow_learner_grade_v1';

  var LEARNER_GRADE_OPTIONS = [
    { value: '', label: '未設定（先取り表記なし）', schoolYear: 0 },
    { value: '1', label: '小1（6〜7歳）', schoolYear: 1 },
    { value: '2', label: '小2（7〜8歳）', schoolYear: 2 },
    { value: '3', label: '小3（8〜9歳）', schoolYear: 3 },
    { value: '4', label: '小4（9〜10歳）', schoolYear: 4 },
    { value: '5', label: '小5（10〜11歳）', schoolYear: 5 },
    { value: '6', label: '小6（11〜12歳）', schoolYear: 6 },
    { value: '7', label: '中1（12〜13歳）', schoolYear: 7 },
    { value: '8', label: '中2（13〜14歳）', schoolYear: 8 },
    { value: '9', label: '中3（14〜15歳）', schoolYear: 9 },
    { value: '10', label: '高1（15〜16歳）', schoolYear: 10 },
    { value: '11', label: '高2（16〜17歳）', schoolYear: 11 },
    { value: '12', label: '高3（17〜18歳）', schoolYear: 12 },
    { value: 'adult', label: '大学生・社会人・その他', schoolYear: 0 }
  ];

  var GRADE_LEVELS = [
    { key: '5', label: '英検5級（中1修了相当）', schoolYear: 7, requiredUnits: 8, targetMinutes: 8, passRate: 0.90 },
    { key: '4', label: '英検4級（中2修了相当）', schoolYear: 8, requiredUnits: 8, targetMinutes: 10, passRate: 0.90 },
    { key: '3', label: '英検3級（中3修了相当）', schoolYear: 9, requiredUnits: 8, targetMinutes: 12, passRate: 0.90 },
    { key: '2p', label: '英検準2級（高1〜2相当）', schoolYear: 11, requiredUnits: 6, targetMinutes: 15, passRate: 0.85 }
  ];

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
        summary.textContent = '📊 くわしい学習データ・個別メニューを見る（復習・多読・図鑑・ペース）';
        details.appendChild(summary);

        var inner = document.createElement('div');
        inner.className = 'p138-home-details-body';
        inner.style.cssText = 'margin-top:8px;';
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

    var needMoveHint = (toolbar && (!hintInner || toolbar.parentNode !== hintInner)) ||
      (phraseBox && (!hintInner || phraseBox.parentNode !== hintInner)) ||
      (checksBar && (!hintInner || checksBar.parentNode !== hintInner));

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

    var details = wrap.querySelector('.p141-result-details');
    var inner = details ? details.querySelector('.p141-result-details-body') : null;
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
    return /文法ルール・文脈には[^。]*当てはまります|文脈や文法の形と合いません|自然な表現になります/.test(String(text || ''));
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
  function refineExplainBox() {
    var box = document.getElementById('ekExplainBox');
    if (!box || box.hidden) return;
    stripMeaninglessWrongReason(box);
    if (box.querySelector('.p141-explain-more')) return;
    var kids = Array.prototype.slice.call(box.children || []);
    var supplements = kids.filter(isExplainSupplementNode);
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
  var P166_MILESTONES = [
    { step: 1, name: '基礎スタート', shortName: '開始', minPct: 0 },
    { step: 2, name: '基礎固め', shortName: '基礎', minPct: 20 },
    { step: 3, name: '実力アップ', shortName: '実力', minPct: 40 },
    { step: 4, name: '合格圏内', shortName: '合格圏', minPct: 65 },
    { step: 5, name: '満点合格準備OK', shortName: '準備OK', minPct: 85 }
  ];

  function p166ReadStoreState() {
    try {
      if (typeof global.getEigoFlowStoreState === 'function') {
        var st = global.getEigoFlowStoreState();
        if (st && st.store) return st;
      }
    } catch (_) {}
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem('relay-town-ultimate-v2-multi');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return { store: parsed, updatedAt: Number(parsed.updatedAt) || 0 };
          }
        }
      }
    } catch (_) {}
    return { store: null, updatedAt: 0 };
  }

  function p166FormatSavedTime(ts) {
    var n = Number(ts) || 0;
    if (n <= 0) return '';
    var d = new Date(n);
    if (isNaN(d.getTime())) return '';
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    return hh + ':' + mm;
  }

  function p166ReadDomArtCount() {
    if (typeof document === 'undefined') return 0;
    var ids = ['ultraArtCount', 'kfHomeArtBadge'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      var m = String(el.textContent || '').match(/(\d+)\s*\/\s*\d+/);
      if (m) return Math.max(0, Number(m[1]) || 0);
    }
    return 0;
  }

  function computeGoalProgressSnapshot(storeState, domArtCount, precomputedPlan) {
    var state = storeState || p166ReadStoreState();
    var store = state && state.store ? state.store : null;
    var updatedAt = Math.max(0, Number(state && state.updatedAt) || (store ? Number(store.updatedAt) || 0 : 0));
    var profiles = store && store.profiles && typeof store.profiles === 'object' ? store.profiles : null;
    var activeId = store && store.activeProfileId ? store.activeProfileId : (profiles ? Object.keys(profiles)[0] : '');
    var profile = profiles && activeId ? profiles[activeId] : null;
    var stats = profile && profile.stats && typeof profile.stats === 'object' ? profile.stats : {};
    var kumon = profile && profile.kumon && typeof profile.kumon === 'object' ? profile.kumon : {};

    var rawGrade = String(kumon.targetGrade || '3');
    var targetGrade = (rawGrade === '5' || rawGrade === '4' || rawGrade === '3') ? rawGrade : '3';

    var passedCount = Object.keys(kumon.passed || {}).filter(function (k) { return !!kumon.passed[k]; }).length;
    var gradePassedCount = Object.keys(kumon.gradePassed || {}).filter(function (k) { return !!kumon.gradePassed[k]; }).length;
    var passedUnits = passedCount + gradePassedCount;

    var printHist = kumon.dailyPrintHistory && typeof kumon.dailyPrintHistory === 'object' ? kumon.dailyPrintHistory : {};
    var printsDoneTotal = 0;
    var studyDaysFromPrints = 0;
    Object.keys(printHist).forEach(function (dayKey) {
      var v = Math.max(0, Number(printHist[dayKey]) || 0);
      printsDoneTotal += v;
      if (v > 0) studyDaysFromPrints++;
    });

    var kotobaMap = kumon.kotobaMastery && typeof kumon.kotobaMastery === 'object' ? kumon.kotobaMastery : {};
    var masteredWords = 0;
    Object.keys(kotobaMap).forEach(function (w) {
      if ((Number(kotobaMap[w]) || 0) >= 2) masteredWords++;
    });
    var fsrsCount = kumon.fsrsCards && typeof kumon.fsrsCards === 'object' ? Object.keys(kumon.fsrsCards).length : 0;
    var wordCredit = Math.max(masteredWords, Math.min(180, fsrsCount));

    var kfArtFromStore = 0;
    if (profile && profile.kotobaFlow && profile.kotobaFlow.completed && typeof profile.kotobaFlow.completed === 'object') {
      kfArtFromStore = Object.keys(profile.kotobaFlow.completed).filter(function (k) { return !!profile.kotobaFlow.completed[k]; }).length;
    } else if (Array.isArray(profile && profile.awards)) {
      kfArtFromStore = profile.awards.length;
    }
    var artDone = Math.max(kfArtFromStore, Math.max(0, Number(domArtCount) || 0));

    var todayCount = Math.max(0, Number(stats.todayCount) || 0);
    var streakDays = Math.max(0, Number(stats.streakDays) || 0);
    var studyDays = Math.max(studyDaysFromPrints, streakDays, todayCount > 0 ? 1 : 0);
    var dojoDone = profile && profile.dojo && typeof profile.dojo === 'object' ? Object.keys(profile.dojo).length : 0;

    // Phase 169: Ground overall % and 5-step milestone strictly in the full-curriculum print budget
    var plan = precomputedPlan || computePerfectMasteryPrintPlan(state, p167ReadDomGradeMastery(targetGrade), undefined, typeof domArtCount === 'number' ? domArtCount : undefined);
    var cfg = P167_CURRICULUM_BY_GRADE[targetGrade] || P167_CURRICULUM_BY_GRADE['3'];
    // 全体進捗%は plan の定義をそのまま使う（全画面で同じ値）。
    var totalNewPrints = Math.ceil(cfg.vocabWords / 10) + cfg.kumonPrints + Math.ceil(cfg.eikenItems / 10) + cfg.outputPrints;
    var newPrintsDone = Math.max(0, totalNewPrints - Math.max(0, Number(plan.newPrintsRemaining) || 0));
    var remainingPrints = Math.max(0, Number(plan.totalPrintsRemaining) || 0);
    var completedPrints = typeof plan.completedPrints === 'number'
      ? Math.max(0, plan.completedPrints) : newPrintsDone + Math.max(0, printsDoneTotal - newPrintsDone);
    var totalPrintsBudget = Math.max(1, completedPrints + remainingPrints);

    var overallPct = remainingPrints === 0
      ? 100
      : Math.max(0, Math.min(99, Math.round((completedPrints / totalPrintsBudget) * 100)));

    var curIdx = 0;
    for (var i = 0; i < P166_MILESTONES.length; i++) {
      if (overallPct >= P166_MILESTONES[i].minPct) curIdx = i;
    }
    var curStage = P166_MILESTONES[curIdx];
    var nextStage = curIdx + 1 < P166_MILESTONES.length ? P166_MILESTONES[curIdx + 1] : null;
    var printsToNext = nextStage
      ? Math.max(1, Math.ceil((nextStage.minPct / 100) * totalPrintsBudget) - completedPrints)
      : 0;
    var points = completedPrints * 10;
    var ptToNext = printsToNext * 10;

    var nextPctTarget = overallPct < 100 ? (overallPct + 1) : 100;
    var printsToNextPct = overallPct < 100
      ? Math.max(1, Math.ceil(((overallPct + 0.5) / 100) * totalPrintsBudget) - completedPrints)
      : 0;

    var totalRecords = passedUnits + printsDoneTotal + artDone + wordCredit + dojoDone + (todayCount > 0 ? todayCount : 0);

    return {
      targetGrade: targetGrade,
      points: points,
      completedPrints: completedPrints,
      totalPrintsBudget: totalPrintsBudget,
      overallPct: overallPct,
      stepIndex: curStage.step,
      stepTotal: P166_MILESTONES.length,
      stepName: curStage.name,
      nextStepName: nextStage ? nextStage.name : '',
      nextStepPct: nextStage ? nextStage.minPct : 100,
      ptToNext: ptToNext,
      printsToNext: printsToNext,
      nextPctTarget: nextPctTarget,
      printsToNextPct: printsToNextPct,
      todayCount: todayCount,
      artDone: artDone,
      printsDoneTotal: printsDoneTotal,
      streakDays: streakDays,
      studyDays: studyDays,
      totalRecords: totalRecords,
      updatedAt: updatedAt,
      savedTimeText: p166FormatSavedTime(updatedAt)
    };
  }


  // Phase 167/168: 残り枚数・逆算（新規総数 5級117/4級240/3級395枚）
  var P167_CURRICULUM_BY_GRADE = {
    '5': { grades: ['5'], vocabWords: 578, kumonPrints: 32, eikenItems: 185, outputPrints: 8 },
    '4': { grades: ['5', '4'], vocabWords: 1228, kumonPrints: 64, eikenItems: 405, outputPrints: 12 },
    '3': { grades: ['5', '4', '3'], vocabWords: 2006, kumonPrints: 96, eikenItems: 672, outputPrints: 30 }
  };

  function p167ParseLocalExamDate(dateStr) {
    var s = String(dateStr || '2027-01-15').trim();
    var m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (!m) return new Date(2027, 0, 15, 23, 59, 59);
    var y = Number(m[1]) || 2027;
    var mo = Math.max(1, Math.min(12, Number(m[2]) || 1));
    var d = Math.max(1, Math.min(31, Number(m[3]) || 15));
    return new Date(y, mo - 1, d, 23, 59, 59);
  }

  function p167ReadDomGradeMastery(targetGrade) {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return null;
    var rows = document.querySelectorAll('#p50SprintCard .p67-mastery-bars .p67-m-row');
    var cfg = P167_CURRICULUM_BY_GRADE[String(targetGrade || '3')] || P167_CURRICULUM_BY_GRADE['3'];
    var allowed = cfg.grades;
    var solvedSum = 0;
    var totalSum = 0;
    var matched = 0;
    for (var i = 0; i < rows.length; i++) {
      var txt = String(rows[i].textContent || '');
      var hit = false;
      for (var g = 0; g < allowed.length; g++) {
        if (txt.indexOf(allowed[g] + '級') !== -1) { hit = true; break; }
      }
      if (!hit) continue;
      var m = txt.match(/\(\s*(\d+)\s*\/\s*(\d+)\s*\)/);
      if (m) {
        solvedSum += Math.max(0, Number(m[1]) || 0);
        totalSum += Math.max(1, Number(m[2]) || 1);
        matched++;
      }
    }
    return matched > 0 ? { solved: solvedSum, total: totalSum } : null;
  }

  function computePerfectMasteryPrintPlan(storeState, domMasteryInfo, nowMs, explicitArtCount) {
    var state = storeState || p166ReadStoreState();
    var store = state && state.store ? state.store : null;
    var profiles = store && store.profiles && typeof store.profiles === 'object' ? store.profiles : null;
    var activeId = store && store.activeProfileId ? store.activeProfileId : (profiles ? Object.keys(profiles)[0] : '');
    var profile = profiles && activeId ? profiles[activeId] : null;
    var settings = profile && profile.settings && typeof profile.settings === 'object' ? profile.settings : {};
    var kumon = profile && profile.kumon && typeof profile.kumon === 'object' ? profile.kumon : {};

    var rawGrade = String(kumon.targetGrade || '3');
    var targetGrade = (rawGrade === '5' || rawGrade === '4' || rawGrade === '3') ? rawGrade : '3';
    var cfg = P167_CURRICULUM_BY_GRADE[targetGrade] || P167_CURRICULUM_BY_GRADE['3'];
    var now = typeof nowMs === 'number' && nowMs > 0 ? nowMs : Date.now();

    var examDateStr = String(settings.g3ExamDate || '2027-01-15').trim() || '2027-01-15';
    var examDateObj = p167ParseLocalExamDate(examDateStr);
    var examMs = examDateObj.getTime();
    var examLabel = (examDateObj.getMonth() + 1) + '/' + examDateObj.getDate();
    var nowObj = new Date(now);
    var todayMid = new Date(nowObj.getFullYear(), nowObj.getMonth(), nowObj.getDate()).getTime();
    var examMid = new Date(examDateObj.getFullYear(), examDateObj.getMonth(), examDateObj.getDate()).getTime();
    var daysLeft = Math.max(0, Math.round((examMid - todayMid) / 86400000));

    // 1. Full-curriculum remaining new prints (Vocab + Kumon units + Eiken exams + Output)
    // 1a) Vocab & idioms (10 words = 1 print)
    var vocabPrintsTotal = Math.ceil(cfg.vocabWords / 10);
    var kotobaMap = kumon.kotobaMastery && typeof kumon.kotobaMastery === 'object' ? kumon.kotobaMastery : {};
    var vocabDoneWords = Object.keys(kotobaMap).filter(function (w) { return (Number(kotobaMap[w]) || 0) >= 1; }).length;
    var kfArtsMap = kumon.kfArts && typeof kumon.kfArts === 'object' ? kumon.kfArts : {};
    var kfArtCount = Object.keys(kfArtsMap).filter(function (k) { return !!kfArtsMap[k]; }).length;
    if (profile && profile.kotobaFlow && profile.kotobaFlow.completed && typeof profile.kotobaFlow.completed === 'object') {
      kfArtCount = Math.max(kfArtCount, Object.keys(profile.kotobaFlow.completed).filter(function (k) { return !!profile.kotobaFlow.completed[k]; }).length);
    }
    kfArtCount = Math.max(kfArtCount, typeof explicitArtCount === 'number' ? Math.max(0, explicitArtCount) : p166ReadDomArtCount());
    var vocabDoneFromArts = Math.round((Math.min(144, kfArtCount) / 144) * vocabPrintsTotal);
    var vocabDonePrints = Math.min(vocabPrintsTotal, Math.max(Math.floor(vocabDoneWords / 10), vocabDoneFromArts));
    var vocabRemainingPrints = Math.max(0, vocabPrintsTotal - vocabDonePrints);

    // 1b) Kumon unit prints (8 units x 4 stages per grade)
    var kumonPrintsTotal = cfg.kumonPrints;
    var kumonDonePrints = Math.min(kumonPrintsTotal, Object.keys(kumon.passed || {}).filter(function (k) { return !!kumon.passed[k]; }).length);
    var kumonRemainingPrints = Math.max(0, kumonPrintsTotal - kumonDonePrints);

    // 1c) Eiken practice items (cumulative 5/4/3 grade exam banks, 10 items = 1 print)
    var eikenTotalItems = cfg.eikenItems;
    var eikenSolvedItems = Object.keys(kumon.eikenSolved || {}).filter(function (k) { return (Number(kumon.eikenSolved[k]) || 0) > 0; }).length;
    if (domMasteryInfo && Number(domMasteryInfo.total) > 0) {
      eikenTotalItems = Math.max(cfg.eikenItems, Number(domMasteryInfo.total));
      eikenSolvedItems = Math.max(eikenSolvedItems, Math.min(eikenTotalItems, Number(domMasteryInfo.solved) || 0));
    }
    var eikenRemainingItems = Math.max(0, eikenTotalItems - eikenSolvedItems);
    var eikenRemainingPrints = Math.ceil(eikenRemainingItems / 10);

    // 1d) Output (Writing, Interview, Instant Speaking, Reading)
    var outputPrintsTotal = cfg.outputPrints;
    var dojoCnt = profile && profile.dojo && typeof profile.dojo === 'object' ? Object.keys(profile.dojo).length : 0;
    var audioCnt = Array.isArray(kumon.audioModeSessions) ? kumon.audioModeSessions.length : 0;
    var outputDonePrints = Math.min(outputPrintsTotal, Math.floor((dojoCnt + audioCnt) / 2));
    var outputRemainingPrints = Math.max(0, outputPrintsTotal - outputDonePrints);

    var newPrintsRemaining = vocabRemainingPrints + kumonRemainingPrints + eikenRemainingPrints + outputRemainingPrints;
    var totalItems = cfg.vocabWords + (kumonPrintsTotal * 10) + eikenTotalItems + (outputPrintsTotal * 10);
    var solvedItems = (vocabDonePrints * 10) + (kumonDonePrints * 10) + eikenSolvedItems + (outputDonePrints * 10);
    var remainingItems = Math.max(0, totalItems - solvedItems);

    // 2. Forgetting-curve review workload (existing due/unconsolidated cards + future spaced reviews for new prints)
    var fsrsCandidates = [profile && profile.fsrs, kumon.fsrs, kumon.fsrsMap, kumon.fsrsCards];
    var fsrsMap = {};
    for (var fi = 0; fi < fsrsCandidates.length; fi++) {
      if (fsrsCandidates[fi] && typeof fsrsCandidates[fi] === 'object' && Object.keys(fsrsCandidates[fi]).length > 0) {
        fsrsMap = fsrsCandidates[fi];
        break;
      }
    }
    var F = global.EigoFlowFSRS || null;
    var desiredR = (F && typeof F.computeDynamicRetention === 'function') ? F.computeDynamicRetention(examDateStr, now) : 0.90;
    var existingReviewItems = 0;
    var dueTodayItems = 0;
    var fsrsKeys = Object.keys(fsrsMap);
    for (var i = 0; i < fsrsKeys.length; i++) {
      var card = fsrsMap[fsrsKeys[i]];
      if (!card || typeof card !== 'object') continue;
      var cardDue = false;
      if (F && typeof F.isDue === 'function' && (card.nextDue || card.lastAt)) {
        cardDue = !!F.isDue(card, now, desiredR);
      } else if (Number(card.nextDue || card.dueAt) > 0) {
        cardDue = Number(card.nextDue || card.dueAt) <= now;
      }
      if (cardDue) dueTodayItems++;

      var rAtExam = 0.5;
      if (F && typeof F.retrievability === 'function' && card.lastAt) {
        rAtExam = F.retrievability(card, examMs);
      } else {
        var sDays = Math.max(0.5, Number(card.s) || 1);
        rAtExam = sDays >= Math.max(7, daysLeft) ? 0.92 : 0.72;
      }
      if (cardDue || rAtExam < desiredR) {
        var needReps = (Number(card.lapses) > 0 || (Number(card.s) || 0) < 3) ? 2 : 1;
        existingReviewItems += needReps;
      }
    }
    if (fsrsKeys.length === 0 && solvedItems > 0) {
      existingReviewItems = Math.round(solvedItems * 0.4);
    }

    // Spaced-repetition consolidation for remaining new prints until exam day
    var reviewFactor = daysLeft <= 7 ? 0.6 : (daysLeft <= 14 ? 0.9 : 1.1);
    var futureReviewPrints = Math.round(newPrintsRemaining * reviewFactor);
    var existingReviewPrints = Math.ceil(existingReviewItems / 10);
    var reviewPrintsRemaining = existingReviewPrints + futureReviewPrints;
    var totalPrintsRemaining = newPrintsRemaining + reviewPrintsRemaining;
    var dueTodayPrints = Math.ceil(dueTodayItems / 10);

    // 3. Today's done prints
    var todayKey = getLocalDateKey(new Date(now));
    var printHist = kumon.dailyPrintHistory && typeof kumon.dailyPrintHistory === 'object' ? kumon.dailyPrintHistory : {};
    var todayPrintsDone = Math.max(0, Number(printHist[todayKey]) || 0);

    // 4. Reverse-calculated daily print quota (leave 2 buffer days if >4 days remain)
    var effectiveDays = Math.max(1, daysLeft > 4 ? (daysLeft - 2) : Math.max(1, daysLeft));
    var dailyRecommendedPrints = 0;
    var dailyNewQuota = 0;
    var dailyReviewQuota = 0;
    if (totalPrintsRemaining > 0) {
      var baseDailyNew = newPrintsRemaining > 0 ? Math.max(1, Math.ceil(newPrintsRemaining / effectiveDays)) : 0;
      dailyRecommendedPrints = Math.max(1, Math.ceil(totalPrintsRemaining / effectiveDays));
      if (dueTodayPrints > 0) {
        dailyRecommendedPrints = Math.max(dailyRecommendedPrints, dueTodayPrints + baseDailyNew);
      }
      dailyNewQuota = Math.min(dailyRecommendedPrints, baseDailyNew);
      dailyReviewQuota = Math.max(0, dailyRecommendedPrints - dailyNewQuota);
    }

    // 全体進捗%（復習予測込み）= 完了÷（完了＋残り新規＋予測復習）。逆算と同分母。
    var totalNewPrints = Math.ceil(cfg.vocabWords / 10) + cfg.kumonPrints + Math.ceil(cfg.eikenItems / 10) + cfg.outputPrints;
    var newPrintsDone = Math.max(0, totalNewPrints - newPrintsRemaining);
    var printsDoneTotal = Object.keys(printHist).reduce(function (a, k) { return a + Math.max(0, Number(printHist[k]) || 0); }, 0);
    var reviewPrintsDoneEst = Math.max(0, printsDoneTotal - newPrintsDone);
    var completedPrints = newPrintsDone + reviewPrintsDoneEst;
    var totalPrintsBudget = Math.max(1, completedPrints + totalPrintsRemaining);
    var overallPct = totalPrintsRemaining === 0 ? 100 : Math.min(99, Math.round(completedPrints / totalPrintsBudget * 100));

    return {
      targetGrade: targetGrade,
      examDateStr: examDateStr,
      examLabel: examLabel,
      daysLeft: daysLeft,
      solvedItems: solvedItems,
      totalItems: totalItems,
      remainingItems: remainingItems,
      newPrintsRemaining: newPrintsRemaining,
      reviewPrintsRemaining: reviewPrintsRemaining,
      totalPrintsRemaining: totalPrintsRemaining,
      dueTodayPrints: dueTodayPrints,
      dailyRecommendedPrints: dailyRecommendedPrints,
      dailyNewQuota: dailyNewQuota,
      dailyReviewQuota: dailyReviewQuota,
      todayPrintsDone: todayPrintsDone,
      todayQuotaMet: dailyRecommendedPrints > 0 && todayPrintsDone >= dailyRecommendedPrints,
      totalNewPrints: totalNewPrints, newPrintsDone: newPrintsDone,
      reviewPrintsDoneEst: reviewPrintsDoneEst, completedPrints: completedPrints,
      totalPrintsBudget: totalPrintsBudget, overallPct: overallPct, effectiveDays: effectiveDays,
      breakdown: {
        vocabRemainingPrints: vocabRemainingPrints,
        kumonRemainingPrints: kumonRemainingPrints,
        eikenRemainingPrints: eikenRemainingPrints,
        outputRemainingPrints: outputRemainingPrints
      }
    };
  }

  function renderGoalProgressAndSaveCard(growthCard) {
    if (!growthCard || typeof document === 'undefined') return;
    var baseState = p166ReadStoreState();
    var baseStore = baseState && baseState.store ? baseState.store : null;
    var baseProfiles = baseStore && baseStore.profiles ? baseStore.profiles : null;
    var baseActiveId = baseStore && baseStore.activeProfileId ? baseStore.activeProfileId : (baseProfiles ? Object.keys(baseProfiles)[0] : '');
    var baseGrade = String((baseProfiles && baseActiveId && baseProfiles[baseActiveId] && baseProfiles[baseActiveId].kumon && baseProfiles[baseActiveId].kumon.targetGrade) || '3');
    var plan = computePerfectMasteryPrintPlan(baseState, p167ReadDomGradeMastery(baseGrade));
    var snap = computeGoalProgressSnapshot(baseState, p166ReadDomArtCount(), plan);
    var sig = [
      snap.targetGrade, snap.points, snap.stepIndex, snap.todayCount,
      snap.artDone, snap.streakDays, snap.totalRecords, snap.savedTimeText,
      plan.totalPrintsRemaining, plan.dailyRecommendedPrints, plan.todayPrintsDone, plan.daysLeft
    ].join('|');

    var card = growthCard.querySelector('#p166GoalProgressCard');
    if (card && card.dataset.p166Sig === sig) return;

    if (!card) {
      card = document.createElement('div');
      card.id = 'p166GoalProgressCard';
      card.className = 'p166-goal-progress-card';
      card.style.cssText = 'margin:0 0 10px 0;padding:10px 12px;border-radius:12px;background:#ffffff;border:1.5px solid #a7f3d0;box-sizing:border-box;max-width:100%;overflow:hidden;';
      var masteryBars = growthCard.querySelector('.p67-mastery-bars');
      if (masteryBars && masteryBars.parentNode === growthCard) {
        growthCard.insertBefore(card, masteryBars);
      } else {
        growthCard.prepend(card);
      }
    }
    card.dataset.p166Sig = sig;
    card.innerHTML = '';

    var head = document.createElement('div');
    head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;';
    var titleEl = document.createElement('span');
    titleEl.style.cssText = 'font-size:0.8rem;font-weight:900;color:#065f46;';
    titleEl.textContent = '🎯 英検' + snap.targetGrade + '級 合格ロード：Step ' + snap.stepIndex + '/' + snap.stepTotal + '（' + snap.stepName + '）';
    var pctEl = document.createElement('span');
    pctEl.style.cssText = 'font-size:0.76rem;font-weight:900;color:#047857;background:#ecfdf5;padding:2px 8px;border-radius:99px;';
    pctEl.textContent = '全体の進捗 約' + snap.overallPct + '%（復習の予測込み）';
    head.appendChild(titleEl);
    card.appendChild(head);

    // 2. 5-step milestone bar
    var track = document.createElement('div');
    track.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-bottom:6px;';
    for (var i = 0; i < P166_MILESTONES.length; i++) {
      var ms = P166_MILESTONES[i];
      var isDone = snap.stepIndex > ms.step;
      var isCur = snap.stepIndex === ms.step;
      var cell = document.createElement('div');
      cell.style.cssText = 'text-align:center;';
      var bar = document.createElement('div');
      bar.style.cssText = 'height:7px;border-radius:99px;background:' + (isDone ? '#059669' : (isCur ? '#10b981' : '#e2e8f0')) + ';';
      var lbl = document.createElement('div');
      lbl.style.cssText = 'font-size:0.64rem;margin-top:2px;font-weight:' + (isCur ? '900' : '700') + ';color:' + (isCur ? '#065f46' : (isDone ? '#047857' : '#64748b')) + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      lbl.textContent = ms.shortName;
      cell.appendChild(bar);
      cell.appendChild(lbl);
      track.appendChild(cell);
    }
    card.appendChild(track);

    var nextLine = document.createElement('div');
    nextLine.style.cssText = 'font-size:0.74rem;font-weight:800;color:#1e293b;line-height:1.45;';
    if (snap.nextStepName) {
      var microHint = snap.printsToNextPct > 0 && snap.nextPctTarget <= 100
        ? ('（あと約' + snap.printsToNextPct + '枚で ' + snap.nextPctTarget + '%へ前進）')
        : '';
      nextLine.textContent = '次の節目「' + snap.nextStepName + '（' + snap.nextStepPct + '%）」まであと約 ' + snap.printsToNext + '枚' + microHint;
    } else {
      nextLine.textContent = '🏆 満点合格準備OKライン到達！このまま本番までペースを維持しよう！';
    }

    var gainParts = [];
    if (snap.todayCount > 0) gainParts.push('今日 +' + snap.todayCount + '問');
    if (snap.artDone > 0) gainParts.push('図鑑 ' + snap.artDone + '枚');
    if (snap.streakDays > 0) gainParts.push('連続 ' + snap.streakDays + '日');
    if (gainParts.length > 0) {
      var gainLine = document.createElement('div');
      gainLine.style.cssText = 'font-size:0.7rem;font-weight:700;color:#0f766e;margin-top:2px;';
      gainLine.textContent = '✨ 積み上げ実績：' + gainParts.join(' ・ ');
      card.appendChild(gainLine);
    }

    var paceBox = document.createElement('div');
    paceBox.id = 'p167ExamPaceBox';
    paceBox.style.cssText = 'margin-top:6px;padding:6px 8px;border-radius:8px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:0.72rem;color:#14532d;line-height:1.45;';
    var remLine = document.createElement('div');
    remLine.id = 'p167RemainingPrintsLine';
    remLine.style.cssText = 'font-weight:800;';
    if (plan.totalPrintsRemaining > 0) {
      remLine.textContent = '📄 満点合格まで：あと約 ' + plan.totalPrintsRemaining + '枚（新規 ' + plan.newPrintsRemaining + '枚 ＋ 復習の予測 ' + plan.reviewPrintsRemaining + '枚）';
    } else {
      remLine.textContent = '💮 英検' + plan.targetGrade + '級の満点合格ラインに到達！あとは復習でキープしよう！';
    }
    var dailyLine = document.createElement('div');
    dailyLine.id = 'p167DailyQuotaLine';
    dailyLine.style.cssText = 'font-weight:700;color:#166534;margin-top:2px;';
    if (plan.dailyRecommendedPrints <= 0) {
      dailyLine.textContent = '📅 受験日（' + plan.examLabel + '・あと' + plan.daysLeft + '日）まで総仕上げペース維持中！';
    } else if (plan.todayQuotaMet) {
      dailyLine.textContent = '🎉 受験日（' + plan.examLabel + '）逆算ペース達成！';
    } else {
      var breakdown = plan.dailyNewQuota > 0 && plan.dailyReviewQuota > 0
        ? ('新規' + plan.dailyNewQuota + '＋復習' + plan.dailyReviewQuota + ' ｜ ')
        : '';
      dailyLine.textContent = '📅 受験日（' + plan.examLabel + '・あと' + plan.daysLeft + '日）逆算：今日 ' + plan.dailyRecommendedPrints + '枚が目安（' + breakdown + '今日 ' + plan.todayPrintsDone + '/' + plan.dailyRecommendedPrints + '枚）';
    }
    paceBox.appendChild(pctEl);
    paceBox.appendChild(dailyLine);
    // 節目・残り総枚数は折りたたみ詳細へ
    var fold = document.createElement('details');
    fold.className = 'p184-numeric-details';
    var foldSum = document.createElement('summary');
    foldSum.style.cssText = 'cursor:pointer;font-weight:800;color:#475569;list-style:none;';
    foldSum.textContent = '▸ くわしい数字を見る';
    fold.appendChild(foldSum);
    fold.appendChild(nextLine);
    fold.appendChild(remLine);
    paceBox.appendChild(fold);
    card.appendChild(paceBox);

    // 4. Auto-Save Reassurance Row
    var saveRow = document.createElement('div');
    saveRow.id = 'p166SaveStatusRow';
    saveRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-top:7px;padding-top:6px;border-top:1px dashed #cbd5e1;font-size:0.7rem;color:#475569;';
    var saveTxt = document.createElement('span');
    saveTxt.id = 'p166SaveStatusText';
    saveTxt.style.cssText = 'font-weight:700;';
    if (snap.savedTimeText) {
      saveTxt.textContent = '💾 自動保存済み（最終 ' + snap.savedTimeText + ' ｜ 累計 ' + snap.totalRecords + '件の記録）';
    } else {
      saveTxt.textContent = '💾 学習記録はこの端末に自動保存されます';
    }
    var histBtn = document.createElement('button');
    histBtn.type = 'button';
    histBtn.id = 'btnP166OpenHistory';
    histBtn.className = 'btn xs soft';
    histBtn.style.cssText = 'font-size:0.68rem;padding:2px 8px;font-weight:800;';
    histBtn.textContent = '履歴を見る';
    histBtn.addEventListener('click', function () {
      var openHist = document.getElementById('btnOpenHistory') || document.getElementById('btnHdrHistory') || document.getElementById('btnMoreHistory');
      if (openHist) openHist.click();
    });
    saveRow.appendChild(saveTxt);
    saveRow.appendChild(histBtn);
    card.appendChild(saveRow);
  }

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

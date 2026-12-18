// 役割: 試験日入力の確定前確認UI（日本語日付表示・変更前後ノルマ比較・不正値フォールバック）を担当する
// 公開する関数: window.EigoFlowExamDateUi (formatExamDateJp, validateExamDateInput, previewDailyGoalForExamDate, buildControl)
// 依存先: window.EigoFlowExamDate
(function (global) {
  'use strict';

  const DEFAULT_EXAM_DATE = '2027-01-15';

  function isValidYmd(y, m, d) {
    if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
    if (y < 2020 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function formatExamDateJp(ymd) {
    const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${Number(m[1])}年${Number(m[2])}月${Number(m[3])}日` : String(ymd || '');
  }

  function computeCountdownLocal(ymd, nowDate) {
    if (global.EigoFlowExamDate && typeof global.EigoFlowExamDate.computeExamCountdown === 'function') {
      return global.EigoFlowExamDate.computeExamCountdown(ymd, nowDate);
    }
    const now = nowDate && typeof nowDate.getTime === 'function' && !Number.isNaN(nowDate.getTime()) ? nowDate : new Date();
    const parts = String(ymd || DEFAULT_EXAM_DATE).split('-').map(Number);
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const examUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
    const daysLeft = Math.round((examUtc - todayUtc) / 86400000);
    return {
      examDateStr: ymd,
      daysLeft,
      daysLabel: daysLeft > 0 ? `あと ${daysLeft}日` : (daysLeft === 0 ? '🔥 試験当日！' : '受験お疲れさま！'),
      isPast: daysLeft < 0
    };
  }

  function validateExamDateInput(raw, nowDate) {
    const s = String(raw || '').trim();
    if (!s) {
      return { ok: false, reason: 'empty', examDateStr: DEFAULT_EXAM_DATE, jpLabel: formatExamDateJp(DEFAULT_EXAM_DATE) };
    }
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m || !isValidYmd(Number(m[1]), Number(m[2]), Number(m[3]))) {
      return { ok: false, reason: 'invalid', examDateStr: DEFAULT_EXAM_DATE, jpLabel: formatExamDateJp(DEFAULT_EXAM_DATE) };
    }
    const cd = computeCountdownLocal(s, nowDate);
    if (cd.isPast) {
      return {
        ok: false,
        reason: 'past',
        examDateStr: DEFAULT_EXAM_DATE,
        jpLabel: formatExamDateJp(DEFAULT_EXAM_DATE),
        inputJp: formatExamDateJp(s)
      };
    }
    return {
      ok: true,
      reason: '',
      examDateStr: cd.examDateStr,
      jpLabel: formatExamDateJp(cd.examDateStr),
      daysLeft: cd.daysLeft,
      daysLabel: cd.daysLabel
    };
  }

  function previewDailyGoalForExamDate(candDateStr, currentReversePlan, fallbackGoal, nowDate) {
    const cd = computeCountdownLocal(candDateStr, nowDate);
    if (cd.daysLeft <= 0 || !currentReversePlan) {
      return { dailyGoal: fallbackGoal, reverseActive: false, daysLeft: cd.daysLeft, rawDaily: 0 };
    }
    const totalRem = Number(currentReversePlan.totalPrintsRemaining);
    const newRem = Number(currentReversePlan.newPrintsRemaining);
    const dueP = Math.max(0, Number(currentReversePlan.dueTodayPrints) || 0);
    if (!(totalRem > 0)) {
      return { dailyGoal: fallbackGoal, reverseActive: false, daysLeft: cd.daysLeft, rawDaily: 0 };
    }
    const effDays = Math.max(1, cd.daysLeft > 4 ? (cd.daysLeft - 2) : Math.max(1, cd.daysLeft));
    let daily = Math.max(1, Math.ceil(totalRem / effDays));
    if (dueP > 0) {
      const baseNew = newRem > 0 ? Math.max(1, Math.ceil(newRem / effDays)) : 0;
      daily = Math.max(daily, dueP + baseNew);
    }
    const active = daily > 0 && daily <= 60;
    return {
      dailyGoal: active ? daily : fallbackGoal,
      reverseActive: active,
      daysLeft: cd.daysLeft,
      rawDaily: daily
    };
  }

  function buildControl(opts) {
    const {
      el, sfx, toast, examDateStr, examCountdown, defaultExamDate,
      todayGoal, fallbackGoal, reversePlan,
      inputId, resetBtnId, targetGrade, onApplyDate
    } = opts;
    const defDate = defaultExamDate || DEFAULT_EXAM_DATE;
    const confirmBox = el('div', {
      id: 'p279ExamDateConfirmBox',
      hidden: true,
      style: 'flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 10px;border-radius:10px;border:1px solid #c4b5fd;background:#f5f3ff;color:#1e1b4b;font-size:0.74rem;max-width:100%;box-sizing:border-box;'
    });

    const renderPending = (rawVal) => {
      confirmBox.innerHTML = '';
      const trimmed = String(rawVal || '').trim();
      if (trimmed === examDateStr) {
        confirmBox.hidden = true;
        return;
      }
      const v = validateExamDateInput(trimmed);
      confirmBox.hidden = false;
      if (!v.ok) {
        const reasonMsg = v.reason === 'past'
          ? `過去の日付（${v.inputJp}）は設定できません。`
          : '日付の入力が未完成または無効です。';
        confirmBox.append(
          el('span', { style: 'font-weight:700;color:#b45309;' }, `⚠ ${reasonMsg}`),
          el('button', {
            type: 'button',
            id: 'btnP279ExamDateFallback',
            class: 'btn xs soft',
            style: 'min-height:44px;padding:4px 10px;font-size:0.72rem;',
            onclick: () => {
              if (sfx && sfx.tap) sfx.tap();
              if (typeof onApplyDate === 'function') {
                onApplyDate(defDate, `📅 ${reasonMsg}標準の ${formatExamDateJp(defDate)}（${defDate}）に戻しました`);
              }
            }
          }, `標準日（${formatExamDateJp(defDate)}）に戻す`),
          el('button', {
            type: 'button',
            id: 'btnP279ExamDateCancel',
            class: 'btn xs soft',
            style: 'min-height:44px;padding:4px 10px;font-size:0.72rem;',
            onclick: () => {
              if (sfx && sfx.tap) sfx.tap();
              dateInp.value = examDateStr;
              confirmBox.hidden = true;
            }
          }, 'キャンセル')
        );
        return;
      }
      const prev = previewDailyGoalForExamDate(v.examDateStr, reversePlan, fallbackGoal);
      const capNote = (!prev.reverseActive && prev.rawDaily > 60) ? '（上限超過のため通常目安）' : '';
      const quotaTxt = `今日の目安: ${todayGoal}枚 → ${prev.dailyGoal}枚${capNote}`;
      confirmBox.append(
        el('span', { style: 'font-weight:700;' }, `📅 ${v.jpLabel}（${v.daysLabel}）に変更しますか？｜${quotaTxt}`),
        el('button', {
          type: 'button',
          id: 'btnP279ExamDateApply',
          class: 'btn xs primary',
          style: 'min-height:44px;padding:4px 12px;font-size:0.74rem;font-weight:800;',
          onclick: () => {
            if (sfx && sfx.tap) sfx.tap();
            if (typeof onApplyDate === 'function') {
              onApplyDate(v.examDateStr, `📅 試験日を ${v.jpLabel} に変更しました（今日の目安: ${prev.dailyGoal}枚）`);
            }
          }
        }, 'この日に変更する'),
        el('button', {
          type: 'button',
          id: 'btnP279ExamDateCancel',
          class: 'btn xs soft',
          style: 'min-height:44px;padding:4px 10px;font-size:0.72rem;',
          onclick: () => {
            if (sfx && sfx.tap) sfx.tap();
            dateInp.value = examDateStr;
            confirmBox.hidden = true;
          }
        }, 'キャンセル')
      );
    };

    const dateInp = el('input', {
      type: 'date',
      id: inputId || 'p228ExamDateInput',
      value: examDateStr,
      min: '2020-01-01',
      max: '2100-12-31',
      'aria-label': '英検3級 試験日',
      style: 'font-size:0.78rem;min-height:44px;padding:4px 8px;border-radius:8px;border:1px solid #c4b5fd;background:var(--surface);color:var(--ink);',
      oninput: (e) => renderPending(e.target.value),
      onchange: (e) => renderPending(e.target.value)
    });

    const jpBadge = el('span', {
      id: 'p279ExamDateJpLabel',
      style: 'font-weight:800;color:var(--ink);font-size:0.76rem;'
    }, formatExamDateJp(examDateStr));

    const hintNote = el('span', {
      id: 'p279ExamDateHint',
      style: 'font-size:0.69rem;color:var(--muted);'
    }, '変えると、今日の目安枚数が逆算で変わります');

    const resetBtn = (examDateStr !== defDate || (examCountdown && examCountdown.isPast))
      ? el('button', {
          type: 'button',
          id: resetBtnId || 'btnP228ResetExamDate',
          class: 'btn xs soft',
          style: 'min-height:44px;padding:4px 8px;font-size:0.72rem;',
          onclick: () => {
            if (sfx && sfx.tap) sfx.tap();
            if (typeof onApplyDate === 'function') {
              onApplyDate(defDate, `📅 試験日を標準の ${formatExamDateJp(defDate)}（${defDate}）に戻しました`);
            }
          }
        }, '初期値に戻す')
      : null;

    return el('div', {
      style: 'margin-left:auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.73rem;color:var(--muted);max-width:100%;'
    }, (targetGrade && targetGrade !== '3' ? '3級試験日:' : '試験日:'), jpBadge, dateInp, resetBtn, hintNote, confirmBox);
  }

  global.EigoFlowExamDateUi = {
    DEFAULT_EXAM_DATE,
    formatExamDateJp,
    validateExamDateInput,
    previewDailyGoalForExamDate,
    buildControl
  };
})(window);

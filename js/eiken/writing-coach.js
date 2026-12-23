// Eigo Flow Writing Coach
(function (global) {
  'use strict';

  function getTodayKey() {
    try {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    } catch (_) {
      return 'today';
    }
  }
  const LS_WEAKNESS_LOG_KEY = 'eigo_flow_weakness_log_v1';
  const LS_WRITING_MASTERY_KEY = 'eigo_flow_writing_mastery_v1';
  const WEAKNESS_LOG_MAX = 120;

  function loadWritingMastery() {
    try {
      if (typeof localStorage === 'undefined') return { clearedKeys: [], byDate: {} };
      const raw = localStorage.getItem(LS_WRITING_MASTERY_KEY);
      if (!raw) return { clearedKeys: [], byDate: {} };
      const parsed = JSON.parse(raw);
      return {
        clearedKeys: Array.isArray(parsed && parsed.clearedKeys) ? parsed.clearedKeys : [],
        byDate: (parsed && parsed.byDate && typeof parsed.byDate === 'object') ? parsed.byDate : {}
      };
    } catch (_) {
      return { clearedKeys: [], byDate: {} };
    }
  }

  function saveWritingMastery(data) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(LS_WRITING_MASTERY_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function recordWritingMastery(promptKey, isEmail) {
    const key = String(promptKey || (isEmail ? 'email:default' : 'opinion:default')).trim().slice(0, 100);
    const today = getTodayKey();
    const data = loadWritingMastery();
    if (!data.clearedKeys.includes(key)) {
      data.clearedKeys.push(key);
    }
    const dayList = Array.isArray(data.byDate[today]) ? data.byDate[today] : [];
    if (!dayList.includes(key)) {
      dayList.push(key);
      data.byDate[today] = dayList;
    }
    saveWritingMastery(data);
    return {
      todayCleared: dayList.length,
      totalCleared: data.clearedKeys.length,
      date: today
    };
  }

  function getWritingMasterySummary() {
    const today = getTodayKey();
    const data = loadWritingMastery();
    const dayList = Array.isArray(data.byDate[today]) ? data.byDate[today] : [];
    return {
      todayCleared: dayList.length,
      totalCleared: data.clearedKeys.length,
      date: today
    };
  }

  function loadWeaknessLog() {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(LS_WEAKNESS_LOG_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveWeaknessLog(list) {
    try {
      if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) return;
      if (typeof localStorage === 'undefined') return;
      const trimmed = Array.isArray(list) ? list.slice(0, WEAKNESS_LOG_MAX) : [];
      localStorage.setItem(LS_WEAKNESS_LOG_KEY, JSON.stringify(trimmed));
    } catch (_) {}
  }

  function recordWeaknessEntry(entry) {
    if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) return null;
    if (!entry || typeof entry !== 'object') return null;
    const list = loadWeaknessLog();
    const now = Date.now();
    const item = {
      id: 'wl_' + now + '_' + Math.random().toString(36).slice(2, 7),
      at: now,
      date: getTodayKey(),
      mode: String(entry.mode || 'writing'),
      category: String(entry.category || '文法・表現'),
      question: String(entry.question || '').trim().slice(0, 220),
      userAnswer: String(entry.userAnswer || '').trim().slice(0, 320),
      correction: String(entry.correction || '').trim().slice(0, 240),
      detail: String(entry.detail || '').trim().slice(0, 260)
    };
    const isDup = list.length > 0 && list.slice(0, 8).some((prev) =>
      prev &&
      (now - Number(prev.at || 0)) < 10000 &&
      prev.mode === item.mode &&
      prev.category === item.category &&
      prev.question === item.question &&
      prev.detail === item.detail
    );
    if (isDup) return list[0];
    list.unshift(item);
    saveWeaknessLog(list);
    return item;
  }

  function getWeaknessSummary(maxRecent) {
    const list = loadWeaknessLog();
    const counts = {};
    for (const it of list) {
      const cat = (it && it.category) ? String(it.category) : 'その他';
      counts[cat] = (counts[cat] || 0) + 1;
    }
    const byCategory = Object.keys(counts)
      .map((cat) => ({ category: cat, count: counts[cat] }))
      .sort((a, b) => b.count - a.count);
    const limit = Math.max(1, Number(maxRecent) || 15);
    return {
      total: list.length,
      byCategory,
      recent: list.slice(0, limit)
    };
  }

  function buildWeaknessSharePrompt(maxItems) {
    const sum = getWeaknessSummary(maxItems || 15);
    const lines = [
      'あなたは英検5級〜3級（特に3級満点・二次面接合格）の専属英語コーチです。',
      '以下は私の英語学習アプリ（Eigo Flow）に自動記録された「間違い・弱点履歴」です。',
      '弱点の傾向を分析し、①最優先で直すべき癖トップ3、②すぐ実践できる対策、③ミニ確認問題3問を日本語で分かりやすく教えてください。',
      ''
    ];
    if (!sum.total) {
      lines.push('【記録件数】0件（まだ間違い履歴がありません）');
      return lines.join('\n');
    }
    lines.push('【弱点カテゴリ集計（全' + sum.total + '件）】');
    sum.byCategory.slice(0, 6).forEach((c) => {
      lines.push('- ' + c.category + '：' + c.count + '回');
    });
    lines.push('');
    lines.push('【最近の間違い・添削ログ（最新' + sum.recent.length + '件）】');
    sum.recent.forEach((it, idx) => {
      lines.push(
        (idx + 1) + '. [' + it.date + ' / ' + it.mode + ' / ' + it.category + '] ' +
        (it.question ? '問題: ' + it.question + ' / ' : '') +
        (it.userAnswer ? '自分の解答: ' + it.userAnswer + ' / ' : '') +
        (it.correction ? '修正案: ' + it.correction + ' / ' : '') +
        (it.detail ? '指摘: ' + it.detail : '')
      );
    });
    return lines.join('\n');
  }

  function copyTextSafe(text) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(String(text || '')).catch(() => {});
        return true;
      }
    } catch (_) {}
    try {
      if (typeof document !== 'undefined' && document.body) {
        const tmp = document.createElement('textarea');
        tmp.value = String(text || '');
        tmp.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function showMiniToast(msg) {
    if (typeof global.toast === 'function') {
      try { global.toast(msg); return; } catch (_) {}
    }
    if (typeof document === 'undefined' || !document.body) return;
    let elT = document.getElementById('p136Toast');
    if (!elT) {
      elT = document.createElement('div');
      elT.id = 'p136Toast';
      elT.style.cssText = 'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:99999;background:#0f172a;color:#fff;padding:10px 14px;border-radius:12px;font-size:0.8rem;font-weight:700;max-width:92vw;box-shadow:0 8px 24px rgba(0,0,0,0.22);text-align:center;';
      document.body.appendChild(elT);
    }
    elT.textContent = String(msg || '');
    elT.hidden = false;
    clearTimeout(elT._tid);
    elT._tid = setTimeout(() => { elT.hidden = true; }, 3200);
  }

  async function handoffToExternalAi(target, promptText) {
    const txt = String(promptText || '').trim();
    if (!txt) return { ok: false, method: target };
    copyTextSafe(txt);
    if (target === 'chatgpt') {
      const url = 'https://chatgpt.com/?q=' + encodeURIComponent(txt);
      try { if (typeof global.open === 'function') global.open(url, '_blank', 'noopener'); } catch (_) {}
      showMiniToast('💬 外部AIページを開きました（プロンプトもコピー済みです）');
      return { ok: true, method: 'chatgpt', url };
    }
    if (target === 'gemini') {
      const url = 'https://gemini.google.com/app';
      try { if (typeof global.open === 'function') global.open(url, '_blank', 'noopener'); } catch (_) {}
      showMiniToast('✨ プロンプトをコピーしました！お使いのAIに貼り付けて送信してください');
      return { ok: true, method: 'gemini', url };
    }
    if (target === 'share') {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          await navigator.share({ title: 'Eigo Flow 添削・弱点レポート', text: txt });
          return { ok: true, method: 'share' };
        }
      } catch (_) {}
      showMiniToast('📋 コピーしました！ChatGPTに貼り付けてください');
      return { ok: true, method: 'copy_fallback' };
    }
    showMiniToast('📋 添削プロンプトをコピーしました！手持ちのAIアプリへ貼り付けてください');
    return { ok: true, method: 'copy' };
  }

  function openWeaknessLogModal() {
    if (typeof document === 'undefined' || !document.body) return;
    let dlg = document.getElementById('p136WeaknessLogDlg');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'p136WeaknessLogDlg';
      dlg.className = 'dlg';
      dlg.style.cssText = 'max-width:580px;width:94vw;border-radius:16px;padding:16px;max-height:88vh;overflow-y:auto;';
      document.body.appendChild(dlg);
    }
    const render = () => {
      const sum = getWeaknessSummary(25);
      dlg.innerHTML = '';
      const wrap = document.createElement('div');

      const hdr = document.createElement('div');
      hdr.className = 'between';
      hdr.style.cssText = 'gap:8px;margin-bottom:10px;';
      const hTitle = document.createElement('div');
      hTitle.style.cssText = 'font-weight:900;font-size:0.98rem;color:#0f172a;';
      hTitle.textContent = '📊 自分の弱点・間違い履歴（全' + sum.total + '件）';
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'btn xs soft';
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', () => dlg.close());
      hdr.append(hTitle, closeBtn);
      wrap.appendChild(hdr);

      if (!sum.total) {
        const empty = document.createElement('div');
        empty.style.cssText = 'padding:16px;border-radius:12px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.84rem;color:#475569;text-align:center;';
        empty.textContent = 'まだ履歴なし。演習や採点で自動記録されます';
        wrap.appendChild(empty);
      } else {
        const catCard = document.createElement('div');
        catCard.style.cssText = 'padding:10px 12px;border-radius:12px;background:#f0fdf4;border:1px solid #86efac;margin-bottom:10px;';
        const catHdr = document.createElement('div');
        catHdr.style.cssText = 'font-size:0.8rem;font-weight:900;color:#166534;margin-bottom:6px;';
        catHdr.textContent = '🎯 よくある間違いトップ傾向';
        catCard.appendChild(catHdr);
        const maxCnt = Math.max(1, sum.byCategory[0] ? sum.byCategory[0].count : 1);
        sum.byCategory.slice(0, 6).forEach((c) => {
          const row = document.createElement('div');
          row.style.cssText = 'margin-bottom:5px;font-size:0.76rem;';
          const lbl = document.createElement('div');
          lbl.style.cssText = 'display:flex;justify-content:space-between;font-weight:800;color:#1e293b;margin-bottom:2px;';
          lbl.textContent = c.category + '（' + c.count + '回）';
          const barBg = document.createElement('div');
          barBg.style.cssText = 'height:6px;border-radius:99px;background:#dcfce7;overflow:hidden;';
          const barFill = document.createElement('div');
          barFill.style.cssText = 'height:100%;border-radius:99px;background:#16a34a;width:' + Math.round((c.count / maxCnt) * 100) + '%;';
          barBg.appendChild(barFill);
          row.append(lbl, barBg);
          catCard.appendChild(row);
        });
        wrap.appendChild(catCard);

        const aiCard = document.createElement('div');
        aiCard.style.cssText = 'padding:10px 12px;border-radius:12px;background:#eef2ff;border:1px solid #c7d2fe;margin-bottom:10px;';
        const aiTitle = document.createElement('div');
        aiTitle.style.cssText = 'font-size:0.8rem;font-weight:900;color:#312e81;margin-bottom:6px;';
        aiTitle.textContent = '🤖 この弱点履歴を手持ちのAIに共有して分析してもらう';
        const aiRow = document.createElement('div');
        aiRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
        [
          ['chatgpt', '💬 外部AI（Web）で分析'],
          ['gemini', '✨ 別AIで分析（コピー）'],
          ['share', '📤 端末の共有メニューへ送る'],
          ['copy', '📋 コピー']
        ].forEach(([tgt, label]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn xs ' + (tgt === 'chatgpt' || tgt === 'gemini' ? 'primary' : 'soft');
          b.textContent = label;
          b.addEventListener('click', () => handoffToExternalAi(tgt, buildWeaknessSharePrompt(15)));
          aiRow.appendChild(b);
        });
        aiCard.append(aiTitle, aiRow);
        wrap.appendChild(aiCard);

        const recHdr = document.createElement('div');
        recHdr.style.cssText = 'font-size:0.8rem;font-weight:900;color:#334155;margin:8px 0 6px;';
        recHdr.textContent = '📝 最近の間違い・添削ログ（最新' + sum.recent.length + '件）';
        wrap.appendChild(recHdr);

        sum.recent.forEach((it) => {
          const card = document.createElement('div');
          card.style.cssText = 'padding:8px 10px;border-radius:10px;background:#fff;border:1px solid #e2e8f0;margin-bottom:6px;font-size:0.76rem;line-height:1.5;';
          const meta = document.createElement('div');
          meta.style.cssText = 'font-weight:900;color:#0f172a;';
          meta.textContent = '[' + it.date + '] ' + it.category + '（' + it.mode + '）';
          card.appendChild(meta);
          if (it.question) {
            const qd = document.createElement('div');
            qd.style.color = '#475569';
            qd.textContent = '問題：' + it.question;
            card.appendChild(qd);
          }
          if (it.userAnswer) {
            const ud = document.createElement('div');
            ud.style.color = '#b91c1c';
            ud.textContent = '自分の解答：' + it.userAnswer;
            card.appendChild(ud);
          }
          if (it.detail) {
            const dd = document.createElement('div');
            dd.style.cssText = 'color:#15803d;font-weight:700;';
            dd.textContent = '直しポイント：' + it.detail;
            card.appendChild(dd);
          }
          wrap.appendChild(card);
        });
      }

      dlg.appendChild(wrap);
    };
    render();
    if (!dlg.open && typeof dlg.showModal === 'function') dlg.showModal();
  }

  global.EigoFlowWeaknessLog = {
    STORAGE_KEY: LS_WEAKNESS_LOG_KEY,
    record: recordWeaknessEntry,
    getAll: loadWeaknessLog,
    getSummary: getWeaknessSummary,
    buildSharePrompt: buildWeaknessSharePrompt,
    openModal: openWeaknessLogModal,
    clear: () => {
      try { if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_WEAKNESS_LOG_KEY); } catch (_) {}
    }
  };

  function getOpinionStructureStats(text) {
    const src = String(text || '');
    const words = src.match(/[A-Za-z0-9]+(?:'[A-Za-z]+)?/g) || [];
    const wordCount = words.length;
    const hasClaim = /\b(?:i\s+think|i\s+do\s+not\s+think|i\s+don't\s+think|i\s+agree|i\s+disagree|in\s+my\s+opinion|yes,\s*i|no,\s*i)\b/i.test(src) && !/\bbecause\s*(?:\.{2,}|…)/i.test(src);
    const hasFirstReason = /\b(?:first(?:ly)?|one\s+reason|for\s+one\s+thing)\b[\s,:-]+(?!second(?:ly)?\b|also\b|another\b|\.{2,}|…)[A-Za-z]+/i.test(src);
    const hasSecondReason = /\b(?:second(?:ly)?|also|another\s+reason|in\s+addition)\b[\s,:-]+(?!first(?:ly)?\b|\.{2,}|…)[A-Za-z]+/i.test(src);
    const duplicateMatches = src.match(/\b([A-Za-z]+)\s+\1\b/gi) || [];
    const intensifierCount = (src.match(/\b(?:very|really)\b/gi) || []).length;
    return {
      wordCount,
      inTargetRange: wordCount >= 25 && wordCount <= 35,
      hasClaim,
      hasFirstReason,
      hasSecondReason,
      duplicateCount: duplicateMatches.length,
      intensifierCount
    };
  }

  function buildLiveWritingMeterState(text, isEmail) {
    const src = String(text || '');
    const stats = getOpinionStructureStats(src);
    const gWC = global.EigoFlowGrading && global.EigoFlowGrading.evaluateWritingWordCount;
    const wc = gWC ? gWC(src, !!isEmail).countForEval : stats.wordCount;
    if (isEmail) {
      const qMarks = (src.match(/\?/g) || []).length;
      const minW = 15;
      const maxW = 25;
      const inRange = wc >= minW && wc <= maxW;
      const ready = inRange && qMarks >= 2;
      const wordTag = wc === 0
        ? '0語'
        : (wc < minW ? wc + '語（あと' + (minW - wc) + '語）' : (wc <= maxW ? wc + '語 ✅' : wc + '語（少し長め）'));
      const qTag = qMarks >= 2 ? '逆質問? ' + qMarks + '/2 ✅' : '逆質問? ' + qMarks + '/2';
      return {
        mode: 'email',
        wordCount: wc,
        minWords: minW,
        maxWords: maxW,
        inRange,
        questionCount: qMarks,
        ready,
        text: '📧 ' + wordTag + ' ｜ ' + qTag
      };
    }
    const minW = 25;
    const maxW = 35;
    const inRange = wc >= minW && wc <= maxW;
    const ready = inRange && stats.hasClaim && stats.hasFirstReason && stats.hasSecondReason && stats.duplicateCount === 0;
    const wordTag = wc === 0
      ? '0語'
      : (wc < minW ? wc + '語（あと' + (minW - wc) + '語）' : (wc <= maxW ? wc + '語 ✅' : wc + '語（長め注意）'));
    const claimTag = stats.hasClaim ? '主張✅' : '主張⬜';
    const r1Tag = stats.hasFirstReason ? 'First✅' : 'First…';
    const r2Tag = stats.hasSecondReason ? 'Second✅' : 'Second…';
    return {
      mode: 'opinion',
      wordCount: wc,
      minWords: minW,
      maxWords: maxW,
      inRange,
      hasClaim: stats.hasClaim,
      hasFirstReason: stats.hasFirstReason,
      hasSecondReason: stats.hasSecondReason,
      ready,
      text: '✍️ ' + wordTag + ' ｜ ' + claimTag + '・' + r1Tag + '・' + r2Tag
    };
  }

  const WRITING_EXAM_TIMER_DEFAULT_SEC = 15 * 60;

  function formatWritingTimerDisplay(remainingSec) {
    const clamped = Math.max(0, Math.floor(Number.isFinite(Number(remainingSec)) ? Number(remainingSec) : WRITING_EXAM_TIMER_DEFAULT_SEC));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function buildWritingTimerState(remainingSec, running) {
    const sec = Math.max(0, Math.floor(Number.isFinite(Number(remainingSec)) ? Number(remainingSec) : WRITING_EXAM_TIMER_DEFAULT_SEC));
    const isRunning = !!running && sec > 0;
    const mmss = formatWritingTimerDisplay(sec);
    if (sec === 0) {
      return {
        remainingSec: 0,
        running: false,
        mmss: '00:00',
        phase: 'timeup',
        isWarning: false,
        isTimeUp: true,
        label: '⏱ 00:00 終了'
      };
    }
    if (!isRunning && sec === WRITING_EXAM_TIMER_DEFAULT_SEC) {
      return {
        remainingSec: sec,
        running: false,
        mmss,
        phase: 'idle',
        isWarning: false,
        isTimeUp: false,
        label: '⏱ 15:00'
      };
    }
    const isWarning = sec <= 180;
    return {
      remainingSec: sec,
      running: isRunning,
      mmss,
      phase: isWarning ? 'warning' : 'running',
      isWarning,
      isTimeUp: false,
      label: isRunning
        ? (isWarning ? '⏱ ' + mmss + ' 見直し！' : '⏱ ' + mmss)
        : '⏸ ' + mmss
    };
  }

  const WEAKNESS_CATEGORY_TIPS = (typeof window !== 'undefined' && window.EigoFlowWritingCoachExt && window.EigoFlowWritingCoachExt.WEAKNESS_CATEGORY_TIPS) || {};

  function buildTopWeaknessReminder(isEmail) {
    const list = loadWeaknessLog();
    if (!list.length) return null;
    const preferredMode = isEmail ? 'writing_email' : 'writing_opinion';
    const modeSpecific = list.filter((it) => it && it.mode === preferredMode);
    const writingAny = list.filter((it) => it && typeof it.mode === 'string' && it.mode.startsWith('writing'));
    const pool = modeSpecific.length ? modeSpecific : (writingAny.length ? writingAny : list);
    const modeScope = modeSpecific.length ? preferredMode : (writingAny.length ? 'writing' : 'all');

    const counts = {};
    const latestDetail = {};
    for (const it of pool) {
      const cat = (it && it.category) ? String(it.category) : '文法・表現';
      counts[cat] = (counts[cat] || 0) + 1;
      if (!latestDetail[cat] && it && it.detail) {
        latestDetail[cat] = String(it.detail).slice(0, 48);
      }
    }
    const ranked = Object.keys(counts)
      .map((category) => ({ category, count: counts[category] }))
      .sort((a, b) => b.count - a.count);
    if (!ranked.length) return null;

    const top = ranked[0];
    const rawTip462 = WEAKNESS_CATEGORY_TIPS[top.category] || latestDetail[top.category] || '見直し時に1回確認しよう';
    const tip = localizeLtReasonJa(rawTip462, '', []);
    const cleanCat503 = localizeLtReasonJa(String(top.category || '').replace(/[（(][^）)]*\d+\s*[〜~\-]\s*\d+\s*語[^）)]*[）)]/g, '').trim() || top.category, '', []);
    return {
      category: top.category,
      count: top.count,
      modeScope,
      tip,
      text: '🎯 自分の弱点トップ1（' + top.count + '回）：' + cleanCat503 + ' — ' + tip
    };
  }

  function applyRuleTemplate(tpl, m) {
    if (!tpl) return '';
    return String(tpl).replace(/\$2L/g, (m[2] || '').toLowerCase()).replace(/\$(\d)/g, (_, d) => (m[Number(d)] || ''));
  }

  function analyzeOfflineEiken3Rules(text, isEmail) {
    const src = String(text || '');
    if (!src.trim()) return [];
    const data = global.EigoFlowWritingCoachData || {};
    const rules = Array.isArray(data.SIMPLE_REGEX_RULES) ? data.SIMPLE_REGEX_RULES : [];
    const msg = data.RULE_MESSAGES || {};
    const issues = [];
    const addRegexIssues = (re, builder) => {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(src)) !== null) {
        const built = builder(m);
        if (built && built.length > 0) issues.push(built);
        if (m.index === re.lastIndex) re.lastIndex++;
      }
    };
    const runSimpleRules = (scope) => {
      for (const r of rules) {
        if ((r.scope || 'all') !== scope) continue;
        addRegexIssues(new RegExp(r.pattern, r.flags), (m) => {
          const bad = m[r.badGroup || 0];
          const off = r.offsetAfterGroup ? m.index + (m[r.offsetAfterGroup] ? m[r.offsetAfterGroup].length : 0)
            : (r.offsetInMatchOfGroup ? m.index + m[0].indexOf(bad) : m.index);
          return {
            id: r.idPrefix + m.index,
            category: r.category,
            bad,
            replacement: applyRuleTemplate(r.replacement, m),
            alternatives: Array.isArray(r.alternatives) ? r.alternatives.map((a) => applyRuleTemplate(a, m)) : [],
            reasonJa: applyRuleTemplate(r.reasonJa, m),
            offset: off,
            length: r.lengthFixed || bad.length,
            source: 'eiken3_rule'
          };
        });
      }
    };
    const pushMsg = (id, category, bad, reasonJa) => issues.push({ id, category, bad, replacement: '', alternatives: [], reasonJa, offset: 0, length: 0, source: 'eiken3_rule' });

    runSimpleRules('all');

    addRegexIssues(/\bfeel\s+(many|may|a\s+lot\s+of|new|different|various)\s+things\b/gi, (m) => {
      const qty = m[1].toLowerCase() === 'may' ? 'many' : m[1];
      return { id: 'rule_feel_things_' + m.index, category: msg.feelThingsCat, bad: m[0], replacement: 'experience ' + qty + ' things', alternatives: ['experience ' + qty + ' things', 'learn ' + qty + ' things'], reasonJa: msg.feelThingsJa, offset: m.index, length: m[0].length, source: 'eiken3_rule' };
    });

    addRegexIssues(/\b(he|she|it)\s+(don't|do\s+not)\b/gi, (m) => {
      const neg = /not/i.test(m[2]) ? 'does not' : "doesn't";
      return { id: 'rule_3sg_dont_' + m.index, category: msg.threeSgDontCat, bad: m[0], replacement: m[1] + ' ' + neg, alternatives: [m[1] + " doesn't", m[1] + ' does not'], reasonJa: (msg.threeSgDontJa || '').replace('$1', m[1]), offset: m.index, length: m[0].length, source: 'eiken3_rule' };
    });

    addRegexIssues(/(^|[.!?]\s+)(?:because\s*,?\s*)(fun|exciting|interesting|good|great|useful|easy|happy|important|nice|cool|hard|difficult)\b/gi, (m) => {
      const prefix = m[1] || '';
      const fullBad = m[0].slice(prefix.length);
      const adj = m[2].toLowerCase();
      const lead = !isEmail ? 'First, it is ' : 'It is ';
      return { id: 'rule_because_frag_' + m.index, category: msg.becauseFragCat, bad: fullBad, replacement: lead + adj, alternatives: [lead + adj, 'It is ' + adj], reasonJa: msg.becauseFragJa, offset: m.index + prefix.length, length: fullBad.length, source: 'eiken3_rule' };
    });

    if (!isEmail) {
      let usedFirst = /\bfirst\b/i.test(src);
      let usedSecond = /\bsecond\b/i.test(src);
      addRegexIssues(/(^|[.!?]\s+)(Because\s*,?\s*)/gi, (m) => {
        const prefix = m[1] || '';
        const token = m[2];
        const rep = !usedFirst ? 'First, ' : (!usedSecond ? 'Second, ' : 'Also, ');
        if (rep.startsWith('First')) usedFirst = true;
        else if (rep.startsWith('Second')) usedSecond = true;
        return { id: 'rule_sent_because_' + m.index, category: msg.sentBecauseCat, bad: token.trim(), replacement: rep, alternatives: ['First, ', 'Second, ', 'Also, '], reasonJa: msg.sentBecauseJa, offset: m.index + prefix.length, length: token.length, source: 'eiken3_rule' };
      });
      addRegexIssues(/(^|[.!?]\s+)(And\s*,?\s*)/gi, (m) => {
        const prefix = m[1] || '';
        const token = m[2];
        const rep = !usedSecond ? 'Second, ' : 'Also, ';
        if (rep.startsWith('Second')) usedSecond = true;
        return { id: 'rule_sent_and_' + m.index, category: msg.sentAndCat, bad: token.trim(), replacement: rep, alternatives: ['Second, ', 'Also, '], reasonJa: msg.sentAndJa, offset: m.index + prefix.length, length: token.length, source: 'eiken3_rule' };
      });
    }

    const ext462 = typeof window !== 'undefined' && window.EigoFlowWritingCoachExt;
    if (ext462 && typeof ext462.extraRules === 'function') issues.push(...ext462.extraRules(src));

    addRegexIssues(/(^|[.!?]\s+)([a-z])/g, (m) => ({ id: 'rule_sent_cap_' + m.index, category: msg.sentCapCat, bad: m[2], replacement: m[2].toUpperCase(), alternatives: [m[2].toUpperCase()], reasonJa: msg.sentCapJa, offset: m.index + (m[1] ? m[1].length : 0), length: 1, source: 'eiken3_rule' }));

    if (isEmail) {
      const es = getOpinionStructureStats(src);
      if (es.wordCount > 0 && es.wordCount < 15) {
        pushMsg('rule_email_word_count_short', msg.emailShortCat, (msg.emailShortBad || '').replace('$1', es.wordCount), (msg.emailShortJa || '').replace('$1', 15 - es.wordCount));
      } else if (es.wordCount > 35) {
        pushMsg('rule_email_word_count_long', msg.emailShortCat, (msg.emailLongBad || '').replace('$1', es.wordCount), msg.emailLongJa);
      }
      const qMarks = (src.match(/\?/g) || []).length;
      if (qMarks < 2) {
        pushMsg('rule_email_reverse_q', msg.emailRevQCat, qMarks === 0 ? msg.emailRevQ0Bad : msg.emailRevQ1Bad, qMarks === 0 ? msg.emailRevQ0Ja : msg.emailRevQ1Ja);
      }
      runSimpleRules('email');
    } else {
      const stats = getOpinionStructureStats(src);
      if (stats.wordCount > 0 && stats.wordCount < 25) {
        pushMsg('rule_opinion_word_count_short', msg.opinionWordCat, (msg.opinionShortBad || '').replace('$1', stats.wordCount), (msg.opinionShortJa || '').replace('$1', 25 - stats.wordCount));
      } else if (stats.wordCount > 45) {
        pushMsg('rule_opinion_word_count_long', msg.opinionWordCat, (msg.opinionLongBad || '').replace('$1', stats.wordCount), msg.opinionLongJa);
      }
      if (stats.wordCount >= 5 && !stats.hasClaim) {
        pushMsg('rule_opinion_claim', msg.opinionClaimCat, msg.opinionClaimBad, msg.opinionClaimJa);
      }
      const alreadyFlaggedConnector = issues.some((x) => x && typeof x.id === 'string' && (x.id.startsWith('rule_sent_because_') || x.id.startsWith('rule_sent_and_')));
      if (stats.wordCount >= 8 && !alreadyFlaggedConnector) {
        if (!stats.hasFirstReason && !stats.hasSecondReason) {
          pushMsg('rule_opinion_two_reasons', msg.opinionReasonsCat, msg.opinionTwoReasonsBad, msg.opinionTwoReasonsJa);
        } else if (stats.hasFirstReason && !stats.hasSecondReason) {
          pushMsg('rule_opinion_second_reason', msg.opinionReasonsCat, msg.opinionSecondReasonBad, msg.opinionSecondReasonJa);
        }
      }
      runSimpleRules('opinion');
      if (stats.intensifierCount >= 3) {
        pushMsg('rule_opinion_overuse_intensifier', msg.opinionIntensifierCat, (msg.opinionIntensifierBad || '').replace('$1', stats.intensifierCount), msg.opinionIntensifierJa);
      }
    }
    const g = global.EigoFlowGrading;
    if (g && g.buildOfflineSpellingCoachIssues) g.buildOfflineSpellingCoachIssues(text).forEach(x => issues.push(x));
    return issues;
  }

  function classifyWritingIssues741(arr) {
    if (!Array.isArray(arr)) { const n = Number(arr) || 0; return { spell: 0, grammar: n, total: n }; }
    let spell = 0, grammar = 0;
    arr.forEach((x) => {
      const k = String((x && x.category) || '') + ' ' + String((x && x.id) || '');
      if (/スペル|綴り|語彙|spell|typo/i.test(k)) spell++;
      else if (!/語数|構成|内容|逆質問|word_count|second_reason|opinion_claim|reverse_q/i.test(k)) grammar++;
    });
    return { spell, grammar, total: arr.length };
  }

  function buildWritingCriterionBasis(text, isEmail, issuesOrCount) {
    const s = String(text || '').trim();
    const words = s.match(/[A-Za-z]+(?:[-'][A-Za-z]+)*/g) || [];
    const wcNum = words.length;
    const uniqRatio = wcNum > 0 ? (new Set(words.map((w) => w.toLowerCase())).size / wcNum) : 0;
    const qMarks = (s.match(/\?/g) || []).length;
    const sents = s.split(/[.!?]+/).map((x) => x.trim()).filter(Boolean).length;
    const hasReason = /\b(because|first|second|also|so)\b/i.test(s);
    const hasTwoR = sents >= 3 && /\b(second|also|first|in addition)\b/i.test(s);
    const hasGreet = /\b(thank you|hi|hello|dear)\b/i.test(s);
    const hasOpinion = /\b(i think|i agree|i disagree|i like|i prefer|i want)\b/i.test(s);
    const minW = isEmail ? 15 : 25;
    const maxW = isEmail ? 25 : 35;
    const inRange = wcNum >= minW && wcNum <= maxW;
    const cls = classifyWritingIssues741(issuesOrCount);
    return [
      {
        label: '内容',
        text: isEmail
          ? (qMarks >= 2 ? ('質問への返答と逆質問（' + qMarks + 'つ）が揃っています') : '質問への返答と逆質問を2つ入れよう')
          : (hasOpinion && hasReason && hasTwoR && wcNum >= minW
              ? '自分の立場と理由が明確に書けています'
              : (wcNum < minW ? ('いま' + wcNum + '語（目安' + minW + '〜' + maxW + '語）・理由を2つに増やそう') : '立場（I think...）と理由2つを入れよう'))
      },
      {
        label: '構成',
        text: isEmail
          ? (hasGreet && sents >= 3 ? 'あいさつ→返答→逆質問の流れが自然です' : 'あいさつ・返答・逆質問の順で書こう')
          : (sents >= 3 && hasReason && hasTwoR ? '立場→理由の3文構成で整理されています' : 'First / Second を使って3文でまとめよう')
      },
      {
        label: '語彙',
        text: cls.spell > 0
          ? ('スペルミスが' + cls.spell + '件あります（語彙で減点対象）')
          : (inRange
              ? (wcNum + '語で目安内' + (uniqRatio >= 0.65 ? '・語句の偏りも少なめです' : 'です'))
              : ('スペルミスなし・' + (uniqRatio >= 0.65 ? '語句の偏りも少なめです' : '同じ語句の繰り返しを減らそう')))
      },
      {
        label: '文法',
        text: cls.grammar === 0 ? '文法の誤りは検出されませんでした' : ('文法の修正ポイントが' + cls.grammar + '件あります')
      }
    ];
  }

  function renderRubricBasis717(text, isEmail, issuesOrCount) {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
    const out = document.getElementById('p41RubricOut');
    if (!out || out.hidden) return;
    const cls = classifyWritingIssues741(issuesOrCount);
    if (cls.spell > 0 && typeof out.querySelectorAll === 'function') {
      let sum = 0, chg = false;
      out.querySelectorAll('.p41-rubric-cell').forEach((c) => {
        const sp = c.querySelector && c.querySelector('span'), st = c.querySelector && c.querySelector('strong');
        const m = st && String(st.textContent || '').match(/^(\d+)\s*\/\s*4$/);
        let v = m ? Number(m[1]) : 0;
        if (sp && String(sp.textContent || '').trim() === '語彙' && m && (!c.dataset || !c.dataset.p741SpellSynced)) {
          const nv = Math.max(1, Math.min(3, v - Math.min(2, cls.spell)));
          if (nv < v) { v = nv; st.textContent = v + '/4'; chg = true; }
          if (c.dataset) c.dataset.p741SpellSynced = '1';
        }
        sum += v;
      });
      if (chg && sum > 0) {
        const hs = out.querySelectorAll('strong, div');
        for (let i = 0; i < hs.length; i++) {
          const h = hs[i];
          if (h && /\/\s*16点/.test(String(h.textContent || '')) && (!h.children || !h.children.length)) {
            h.textContent = String(h.textContent).replace(/\d+\s*\/\s*16点/, sum + ' / 16点');
            break;
          }
        }
      }
    }
    const old = typeof out.querySelector === 'function' ? out.querySelector('.p717-rubric-basis') : null;
    if (old && typeof old.remove === 'function') old.remove();
    const box = document.createElement('div');
    box.className = 'p717-rubric-basis';
    box.style.cssText = 'margin-top:6px;padding:7px 9px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;font-size:0.74rem;line-height:1.5;color:#334155;';
    buildWritingCriterionBasis(text, isEmail, issuesOrCount).forEach((b) => {
      const row = document.createElement('div'), strong = document.createElement('strong');
      strong.style.cssText = 'color:#0f172a;margin-right:4px;';
      strong.textContent = b.label + '：';
      row.appendChild(strong);
      row.appendChild(document.createTextNode ? document.createTextNode(b.text) : (() => { const sp = document.createElement('span'); sp.textContent = b.text; return sp; })());
      box.appendChild(row);
    });
    out.appendChild(box);
    if (cls.total === 0 && typeof out.querySelectorAll === 'function') {
      out.querySelectorAll('div').forEach((d) => {
        if (d && d !== box && String(d.textContent || '').includes('公式4観点すべて満点基準クリア')) d.hidden = true;
      });
    }
  }

  function buildWritingGrowthLine(result, prevIssueCount, isEmail, masteryStats) {
    const s0 = (result && result.originalText) || '';
    if (((s0.match(/[A-Za-z]+|\b[AI]\b/g) || []).length < 3) || /\.{2,}|…/.test(s0)) return '✏️ まずは英語の文を完成させてから採点しよう';
    const cnt = (result && Array.isArray(result.issues)) ? result.issues.length : 0;
    const prev = (typeof prevIssueCount === 'number' && Number.isFinite(prevIssueCount) && prevIssueCount >= 0) ? prevIssueCount : null;
    const label = isEmail ? '3級Eメール' : '3級意見論述';
    const masterySuffix = (masteryStats && masteryStats.todayCleared > 0)
      ? '（今日' + masteryStats.todayCleared + '問目・累計' + masteryStats.totalCleared + '問クリア）'
      : '';
    if (cnt === 0) {
      if (prev !== null && prev > 0) {
        return '📈 ' + label + '：指摘' + prev + '件をすべて解消！文法・構成ミス 0件で完全クリア！🔥' + masterySuffix;
      }
      return '📈 ' + label + '：文法・構成ミス 0件！本番満点レベルです！✨' + masterySuffix;
    }
    if (prev !== null && prev > cnt) {
      return '📈 ' + label + '：前回よりミスが' + (prev - cnt) + '件減りました（' + prev + '件 → ' + cnt + '件）！あと少しで0ミス！';
    }
    return '📈 ' + label + '：改善ポイント' + cnt + '件（直して再採点すると0ミス定着！）';
  }

  function classifyLtCategory(msg) {
    const ext = typeof window !== 'undefined' && window.EigoFlowWritingCoachExt;
    if (ext && typeof ext.classifyLtCategory === 'function') return ext.classifyLtCategory(msg);
    const m = String(msg || '').toLowerCase();
    if (/spell|typo|did you mean/.test(m)) return 'スペル';
    if (/subject|agreement|third-person|singular|plural|verb form/.test(m)) return '主語と動詞の一致';
    if (/space|comma|punctuation|whitespace/.test(m)) return '句読点・スペース';
    if (/capital|uppercase/.test(m)) return '大文字・小文字';
    if (/article|determiner/.test(m)) return '冠詞・文法';
    return '文法・表現';
  }

  function localizeLtReasonJa(msg, bad, reps) {
    const ext = typeof window !== 'undefined' && window.EigoFlowWritingCoachExt;
    return (ext && typeof ext.localizeLtReasonJa === 'function') ? ext.localizeLtReasonJa(msg, bad, reps) : String(msg || '文法・スペルを確認しよう');
  }

  function mergeAndCorrectEssay(text, ltMatches, isEmail) {
    const src = String(text || '');
    const ruleIssues = analyzeOfflineEiken3Rules(src, !!isEmail);
    const ltIssues = (Array.isArray(ltMatches) ? ltMatches : [])
      .filter((m) => m && typeof m.offset === 'number' && typeof m.length === 'number' && m.length > 0)
      .map((m, i) => {
        const reps = Array.isArray(m.replacements) ? m.replacements.filter(Boolean).slice(0, 3) : [];
        const bad = typeof m.bad === 'string' ? m.bad : src.slice(m.offset, m.offset + m.length);
        return {
          id: 'lt_' + i + '_' + m.offset,
          category: classifyLtCategory(m.message || m.msg),
          bad,
          replacement: reps[0] || '',
          alternatives: reps,
          reasonJa: localizeLtReasonJa(m.message || m.msg, bad, reps),
          offset: m.offset,
          length: m.length,
          source: 'languagetool'
        };
      });

    const combined = [];
    const overlaps = (a, b) => (a.offset < (b.offset + b.length)) && (b.offset < (a.offset + a.length));
    for (const iss of ruleIssues.concat(ltIssues)) {
      if (!combined.some((ex) => overlaps(ex, iss))) {
        combined.push(iss);
      }
    }
    const deduped = (global.EigoFlowWritingCoachExt && typeof global.EigoFlowWritingCoachExt.dedupeIssues === 'function')
      ? global.EigoFlowWritingCoachExt.dedupeIssues(combined)
      : combined;
    deduped.sort((a, b) => a.offset - b.offset);

    let corrected = src;
    const applicable = deduped.filter((iss) => iss.replacement && iss.replacement !== iss.bad);
    for (let i = applicable.length - 1; i >= 0; i--) {
      const iss = applicable[i];
      corrected = corrected.slice(0, iss.offset) + iss.replacement + corrected.slice(iss.offset + iss.length);
    }
    corrected = corrected.replace(/ {2,}/g, ' ').trim();
    if (corrected && !/[.!?]$/.test(corrected)) {
      corrected += '.';
    }

    return {
      originalText: src,
      correctedText: corrected,
      changed: corrected !== src.trim(),
      issues: deduped,
      ltCount: ltIssues.length,
      ruleCount: ruleIssues.length
    };
  }

  async function runOnlineLanguageToolDetailed(text) {
    try {
      if (typeof fetch !== 'function') return { ok: false, matches: [] };
      const body = new URLSearchParams({ text: String(text || ''), language: 'en-US' });
      const res = await fetch('https://api.languagetool.org/v2/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body
      });
      if (!res.ok) return { ok: false, matches: [] };
      const data = await res.json();
      const matches = (data && Array.isArray(data.matches) ? data.matches : []).slice(0, 8).map((m) => ({
        offset: m.offset,
        length: m.length,
        bad: String(text || '').slice(m.offset, m.offset + m.length),
        message: m.message || '',
        replacements: (m.replacements || []).slice(0, 3).map((r) => r.value).filter(Boolean)
      }));
      return { ok: true, matches };
    } catch (_) {
      return { ok: false, matches: [] };
    }
  }

  function buildExternalAiPrompt(opts) {
    const q = String((opts && opts.question) || '').trim();
    const essay = String((opts && opts.essay) || '').trim();
    const isEmail = !!(opts && opts.isEmail);
    const includeWeak = !!(opts && opts.includeWeaknessHistory);
    const words = essay ? essay.split(/\s+/).filter(Boolean).length : 0;
    const lines = [
      'あなたは英検3級の専属英語コーチです。以下の' + (isEmail ? 'Eメール返信（目安15〜25語）' : '意見論述（目安25〜35語）') + 'を、英検3級の公式4観点（内容・構成・語彙・文法：各4点＝16点満点）で添削してください。',
      '',
      '【問題】',
      q || '（問題文）',
      '',
      '【私の英文（' + words + '語）】',
      essay || '（未入力）',
      '',
      '【お願いしたい出力】',
      '1. 合計スコア（○/16点）と4観点の内訳',
      '2. 私の英文を活かした「Before → After 満点添削版」',
      '3. 直すべきポイント（2〜3個、やさしい日本語で）'
    ];
    if (includeWeak) {
      const sum = getWeaknessSummary(8);
      if (sum.total > 0) {
        lines.push('');
        lines.push('【参考：これまでの私の弱点傾向（全' + sum.total + '件）】');
        sum.byCategory.slice(0, 4).forEach((c) => {
          lines.push('- ' + c.category + '：' + c.count + '回');
        });
        if (sum.recent.length > 0) {
          lines.push('最近の主なミス：' + sum.recent.slice(0, 4).map((r) => r.detail || r.correction).filter(Boolean).join(' ／ '));
        }
      }
    }
    return lines.join('\n');
  }

  global.EigoFlowWritingCoach = {
    analyzeOfflineEiken3Rules,
    buildWritingGrowthLine,
    buildWritingCriterionBasis,
    renderRubricBasis717,
    buildLiveWritingMeterState,
    formatWritingTimerDisplay,
    buildWritingTimerState,
    buildTopWeaknessReminder,
    getOpinionStructureStats,
    recordWritingMastery,
    getWritingMasterySummary,
    mergeAndCorrectEssay,
    runOnlineLanguageToolDetailed,
    buildExternalAiPrompt,
    handoffToExternalAi
  };

  const UI_JARGON_PATTERNS = [
    /上位\d+候補照合/,
    /誤判定を自動補正済み/,
    /Google音声認識と同じ仕組み/
  ];

  function isElementHidden(el) {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      if (cur.hidden) return true;
      if (cur.style && cur.style.display === 'none') return true;
      if (cur.tagName === 'DETAILS' && !cur.open && cur !== el) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  function declutterPronunciationLabModal(root) {
    if (!root || typeof root.querySelectorAll !== 'function' || typeof document === 'undefined') return false;
    const allEls = Array.from(root.querySelectorAll('*'));
    const micBtn = allEls.find((el) =>
      el.tagName === 'BUTTON' && /マイクで発音/.test(el.textContent || '')
    );
    if (!micBtn) return false;

    let card = micBtn.parentNode;
    while (card && card !== root && card !== document.body) {
      const txt = card.textContent || '';
      if (/AI発音診断|発音＆リンキング|発音チェック/.test(txt)) {
        const p = card.parentNode;
        if (!p || p === document.body || card.tagName === 'DIALOG' || /modal|card|dlg/i.test(String(card.className || ''))) {
          break;
        }
      }
      card = card.parentNode;
    }
    if (!card || card === document.body) return false;

    const sig = String(card.textContent || '').replace(/\s+/g, ' ').slice(0, 120);
    if (card.dataset && card.dataset.p162DeclutterSig === sig && card.querySelector('#p162PronunDetails')) {
      return false;
    }

    const cardEls = Array.from(card.querySelectorAll('*'));

    for (const el of cardEls) {
      const t = String(el.textContent || '').trim();
      if (el.children.length === 0 && /AI発音診断＆リンキング/.test(t)) {
        el.textContent = t.replace('AI発音診断＆リンキング', '発音チェック');
      } else if (el.children.length === 0 && /発音＆リンキングラボ/.test(t)) {
        el.hidden = true;
      } else if (el.children.length === 0 && /上位\d+候補照合|誤判定を自動補正済み/.test(t)) {
        el.textContent = '「‿」は音をつなげて読むポイントです';
      } else if (el.children.length === 0 && /Google音声認識と同じ仕組み/.test(t)) {
        el.hidden = true;
      }
    }

    let details = card.querySelector('#p162PronunDetails');
    let detailsBody = card.querySelector('#p162PronunDetailsBody');
    if (!details) {
      details = document.createElement('details');
      details.id = 'p162PronunDetails';
      details.style.cssText = 'margin:8px 0;border:1px solid #e2e8f0;border-radius:10px;padding:7px 10px;background:#f8fafc;';
      const sum = document.createElement('summary');
      sum.style.cssText = 'font-size:0.78rem;font-weight:800;color:#475569;cursor:pointer;';
      sum.textContent = '⚙️ 発音のコツ・くわしい練習オプション';
      detailsBody = document.createElement('div');
      detailsBody.id = 'p162PronunDetailsBody';
      detailsBody.style.cssText = 'margin-top:8px;display:flex;flex-direction:column;gap:8px;';
      details.append(sum, detailsBody);

      const anchor = micBtn.parentNode && micBtn.parentNode !== card ? micBtn.parentNode : micBtn;
      if (anchor.parentNode) {
        anchor.parentNode.insertBefore(details, anchor.nextSibling);
      } else {
        card.appendChild(details);
      }
    }

    const tipBox = cardEls.find((el) =>
      el !== card &&
      !details.contains(el) &&
      !el.contains(micBtn) &&
      /この文の音声変化/.test(el.textContent || '') &&
      el.children.length >= 1 &&
      (el.textContent || '').length < 260
    );
    if (tipBox && detailsBody && !details.contains(tipBox)) {
      detailsBody.appendChild(tipBox);
    }

    let optRow = detailsBody.querySelector('#p162PronunOptRow');
    if (!optRow) {
      optRow = document.createElement('div');
      optRow.id = 'p162PronunOptRow';
      optRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
      detailsBody.appendChild(optRow);
    }
    const secButtons = Array.from(card.querySelectorAll('button, a')).filter((b) =>
      !details.contains(b) &&
      /ゆっくり|続けて言う|YouGlish|録音して聞き比べ/.test(b.textContent || '')
    );
    secButtons.forEach((b) => optRow.appendChild(b));

    if (card.dataset) {
      card.dataset.p162DeclutterSig = String(card.textContent || '').replace(/\s+/g, ' ').slice(0, 120);
    }
    return true;
  }

  function auditElementClutter(container) {
    if (!container || typeof container.querySelectorAll !== 'function') {
      return { ok: true, visibleActionButtons: 0, hiddenInDetailsButtons: 0, jargonHits: [], issues: [] };
    }
    const controls = Array.from(container.querySelectorAll('button, a'));
    const isNavOrClose = (el) => /^(?:×|✕|閉じる|←\s*前の文|次の文\s*→|◀\s*前へ|次へ\s*▶)$/.test(String(el.textContent || '').trim());
    let visibleActionButtons = 0;
    let hiddenInDetailsButtons = 0;
    for (const c of controls) {
      if (isNavOrClose(c)) continue;
      if (isElementHidden(c)) hiddenInDetailsButtons++;
      else visibleActionButtons++;
    }
    const leafTexts = Array.from(container.querySelectorAll('*'))
      .filter((el) => el.children.length === 0 && !isElementHidden(el))
      .map((el) => String(el.textContent || ''));
    const visibleText = leafTexts.join('\n');
    const jargonHits = UI_JARGON_PATTERNS.filter((re) => re.test(visibleText)).map((re) => re.source);
    const issues = [];
    if (visibleActionButtons > 4) issues.push('too_many_visible_buttons:' + visibleActionButtons);
    if (jargonHits.length > 0) issues.push('jargon:' + jargonHits.join(','));
    return {
      ok: issues.length === 0,
      visibleActionButtons,
      hiddenInDetailsButtons,
      jargonHits,
      issues
    };
  }

  global.EigoFlowUiClarity = {
    declutterPronunciationLabModal,
    auditElementClutter
  };

  function enhanceWritingScreen(body) {
    if (!body || typeof document === 'undefined') return;
    const ta = body.querySelector('textarea.ek-write-area');
    if (!ta) return;

    const detectIsMailNow = () => {
      const item = global._p60CurrentWritingItem || null;
      const qEl = body.querySelector('.ek-q-box');
      const qTxt = (item && item.prompt) ? item.prompt : (qEl ? qEl.textContent : '');
      return item ? item.type === 'email' : /E-MAIL|メール/i.test(qTxt);
    };

    let stopExamTimer = () => {};
    let refreshWeakReminder = () => {};
    if (!body.querySelector('#p159LiveMeter') && ta.parentNode) {
      const meterRow = document.createElement('div');
      meterRow.id = 'p159LiveMeterRow';
      meterRow.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 6px;';

      const meter = document.createElement('div');
      meter.id = 'p159LiveMeter';
      meter.setAttribute('aria-live', 'polite');

      const timerBtn = document.createElement('button');
      timerBtn.id = 'p161TimerBtn';
      timerBtn.type = 'button';
      timerBtn.setAttribute('aria-label', '英検3級ライティング本番15分タイマー');

      const timerResetBtn = document.createElement('button');
      timerResetBtn.id = 'p161TimerResetBtn';
      timerResetBtn.type = 'button';
      timerResetBtn.textContent = 'リセット';
      timerResetBtn.title = '15:00にリセット';
      timerResetBtn.hidden = true;
      timerResetBtn.style.cssText = 'flex-shrink:0;padding:4px 7px;border-radius:9px;background:#f1f5f9;border:1px solid #cbd5e1;font-size:0.74rem;font-weight:800;color:#475569;cursor:pointer;';

      let timerRemaining = WRITING_EXAM_TIMER_DEFAULT_SEC;
      let timerRunning = false;
      let timerId = null;

      const renderTimer = () => {
        const st = buildWritingTimerState(timerRemaining, timerRunning);
        timerBtn.textContent = st.label;
        timerBtn.dataset.phase = st.phase;
        if (st.isTimeUp) {
          timerBtn.style.cssText = 'flex-shrink:0;padding:5px 9px;border-radius:9px;background:#fef2f2;border:1px solid #fca5a5;font-size:0.74rem;font-weight:900;color:#b91c1c;cursor:pointer;';
        } else if (st.isWarning) {
          timerBtn.style.cssText = 'flex-shrink:0;padding:5px 9px;border-radius:9px;background:#fffbeb;border:1px solid #fcd34d;font-size:0.74rem;font-weight:900;color:#92400e;cursor:pointer;';
        } else if (st.running) {
          timerBtn.style.cssText = 'flex-shrink:0;padding:5px 9px;border-radius:9px;background:#eef2ff;border:1px solid #a5b4fc;font-size:0.74rem;font-weight:900;color:#3730a3;cursor:pointer;';
        } else {
          timerBtn.style.cssText = 'flex-shrink:0;padding:5px 9px;border-radius:9px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.74rem;font-weight:800;color:#475569;cursor:pointer;';
        }
        timerResetBtn.hidden = !(!st.running && timerRemaining < WRITING_EXAM_TIMER_DEFAULT_SEC);
      };

      stopExamTimer = () => {
        if (timerId !== null && typeof clearInterval === 'function') {
          clearInterval(timerId);
          timerId = null;
        }
        if (timerRunning) {
          timerRunning = false;
          renderTimer();
        }
      };

      timerBtn.addEventListener('click', () => {
        if (timerRemaining <= 0) {
          timerRemaining = WRITING_EXAM_TIMER_DEFAULT_SEC;
        }
        if (timerRunning) {
          stopExamTimer();
          return;
        }
        timerRunning = true;
        renderTimer();
        if (typeof setInterval === 'function') {
          timerId = setInterval(() => {
            if (!timerBtn.isConnected) {
              stopExamTimer();
              return;
            }
            timerRemaining = Math.max(0, timerRemaining - 1);
            if (timerRemaining === 0) {
              stopExamTimer();
              showMiniToast('⏱ 15分終了！書いた英文を「採点＆精密添削」でチェックしよう');
            } else {
              renderTimer();
            }
          }, 1000);
        }
      });

      timerResetBtn.addEventListener('click', () => {
        stopExamTimer();
        timerRemaining = WRITING_EXAM_TIMER_DEFAULT_SEC;
        renderTimer();
      });

      const updateLiveMeter = () => {
        const st = buildLiveWritingMeterState(ta.value, detectIsMailNow());
        meter.textContent = st.text;
        meter.style.cssText = st.ready
          ? 'flex:1;min-width:0;padding:5px 10px;border-radius:9px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:0.75rem;font-weight:800;color:#065f46;'
          : 'flex:1;min-width:0;padding:5px 10px;border-radius:9px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.75rem;font-weight:800;color:#334155;';
      };

      const weakReminderEl = document.createElement('div');
      weakReminderEl.id = 'p161WeakReminder';
      weakReminderEl.style.cssText = 'margin:0 0 6px;padding:4px 10px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;font-size:0.72rem;font-weight:800;color:#92400e;';
      refreshWeakReminder = () => {
        const isRo667 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
        if (isRo667) {
          weakReminderEl.hidden = true;
          weakReminderEl.textContent = '';
          return;
        }
        const rem = buildTopWeaknessReminder(detectIsMailNow());
        if (!rem) {
          weakReminderEl.hidden = true;
          weakReminderEl.textContent = '';
        } else {
          weakReminderEl.hidden = false;
          weakReminderEl.textContent = rem.text;
        }
      };

      meterRow.append(meter, timerBtn, timerResetBtn);
      ta.parentNode.insertBefore(meterRow, ta);
      ta.parentNode.insertBefore(weakReminderEl, ta);
      updateLiveMeter();
      renderTimer();
      refreshWeakReminder();
      ta.addEventListener('input', updateLiveMeter);
    }

    if (!body.querySelector('#p136ProbAccordion')) {
      const rows = Array.from(body.querySelectorAll(':scope > div.row'));
      const probRow = rows.find((r) => {
        const btns = Array.from(r.querySelectorAll('button'));
        return btns.length >= 6 && btns.some((b) => /(?:意見|メール)\d+/.test(b.textContent || ''));
      });
      if (probRow) {
        const probBtns = Array.from(probRow.querySelectorAll('button'));
        const activeIdx = Math.max(0, probBtns.findIndex((b) => b.classList.contains('soft')));
        const activeLabel = (probBtns[activeIdx] && probBtns[activeIdx].textContent) ? probBtns[activeIdx].textContent.trim() : '問題1';

        const navBar = document.createElement('div');
        navBar.id = 'p136ProbNavBar';
        navBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;padding:6px 8px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;';

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'btn xs soft';
        prevBtn.textContent = '◀ 前へ';
        prevBtn.addEventListener('click', () => {
          const target = probBtns[(activeIdx - 1 + probBtns.length) % probBtns.length];
          if (target) target.click();
        });

        const curSpan = document.createElement('span');
        curSpan.style.cssText = 'font-size:0.8rem;font-weight:900;color:#0f172a;';
        curSpan.textContent = activeLabel + '（' + (activeIdx + 1) + ' / ' + probBtns.length + '）';

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'btn xs soft';
        nextBtn.textContent = '次へ ▶';
        nextBtn.addEventListener('click', () => {
          const target = probBtns[(activeIdx + 1) % probBtns.length];
          if (target) target.click();
        });

        navBar.append(prevBtn, curSpan, nextBtn);

        const details = document.createElement('details');
        details.id = 'p136ProbAccordion';
        details.style.cssText = 'margin-bottom:8px;border:1px solid #e2e8f0;border-radius:10px;padding:6px 8px;background:#fff;';
        const summary = document.createElement('summary');
        summary.style.cssText = 'font-size:0.76rem;font-weight:800;color:#475569;cursor:pointer;';
        summary.textContent = '📋 他の問題一覧から選ぶ（全' + probBtns.length + '問）';
        details.appendChild(summary);

        probRow.parentNode.insertBefore(navBar, probRow);
        probRow.parentNode.insertBefore(details, probRow);
        details.appendChild(probRow);
      }
    }

    if (!body.querySelector('#p136UnifiedWrap')) {
      const allBtns = Array.from(body.querySelectorAll('button'));
      const btnInstant = allBtns.find((b) => (b.textContent || '').includes('即時採点'));
      const btnAiApi = allBtns.find((b) => (b.textContent || '').includes('AI先生 16点満点添削'));
      const legacyRow = btnInstant ? btnInstant.closest('div.row') : null;

      if (btnInstant && legacyRow) {
        legacyRow.style.display = 'none';

        const wrap = document.createElement('div');
        wrap.id = 'p136UnifiedWrap';
        wrap.style.cssText = 'margin:8px 0;';

        const unifiedBtn = document.createElement('button');
        unifiedBtn.id = 'p136UnifiedGradeBtn';
        unifiedBtn.type = 'button';
        unifiedBtn.className = 'btn primary';
        unifiedBtn.style.cssText = 'width:100%;padding:12px 14px;font-size:0.95rem;font-weight:900;';
        unifiedBtn.textContent = '🌐 採点＆オンライン精密確認する（入力文を送信・無料）';
        const syncUnifiedBtnReady711 = () => {
          const hasTxt = String(ta.value || '').trim().length > 0;
          unifiedBtn.disabled = !hasTxt;
          if (typeof unifiedBtn.setAttribute === 'function') unifiedBtn.setAttribute('aria-disabled', hasTxt ? 'false' : 'true');
          if (unifiedBtn.classList && typeof unifiedBtn.classList.toggle === 'function') unifiedBtn.classList.toggle('is-empty-disabled', !hasTxt);
        };
        syncUnifiedBtnReady711();
        if (typeof ta.addEventListener === 'function') {
          ta.addEventListener('input', syncUnifiedBtnReady711);
          ta.addEventListener('change', syncUnifiedBtnReady711);
        }

        const sendNote = document.createElement('div');
        sendNote.id = 'p130OnlineSendNote';
        sendNote.style.cssText = 'margin:5px 2px 0;font-size:0.74rem;color:#475569;line-height:1.45;';
        const isRo130 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
        sendNote.textContent = isRo130
          ? '※ 確認モード（記録は保存されません）でも、ボタンを押すと入力文がオンライン精密確認へ送信されます。'
          : '※ ボタンを押すと入力した英文がオンライン精密確認へ送信されます（入力中の自動送信はありません）。';

        const coachBox = document.createElement('div');
        coachBox.id = 'p136CoachBox';
        coachBox.hidden = true;
        coachBox.style.cssText = 'margin-top:10px;padding:12px;border-radius:12px;background:#f0fdf4;border:1.5px solid #86efac;';

        const renderCoachResult = (result, ltStatusText, growthLineText, isPendingOnline) => {
          coachBox.hidden = false;
          coachBox.innerHTML = '';

          const title = document.createElement('div');
          title.style.cssText = 'font-size:0.9rem;font-weight:900;color:#166534;margin-bottom:6px;';
          title.textContent = result.issues.length
            ? '✨ あなたの英文の添削（' + result.issues.length + '件の改善ポイント）'
            : (isPendingOnline
                ? '✨ あなたの英文の添削（オンライン精密チェック確認中…）'
                : '✨ あなたの英文の添削：文法・スペルミスなし！');
          coachBox.appendChild(title);

          const isDupPerfectPraise717 = !isPendingOnline && result.issues.length === 0 && typeof growthLineText === 'string' && growthLineText.includes('本番満点レベルです');
          if (growthLineText && !isDupPerfectPraise717) {
            const gLine = document.createElement('div');
            gLine.className = 'p148-growth-line';
            gLine.style.cssText = 'margin:0 0 6px;padding:6px 10px;border-radius:9px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:0.76rem;font-weight:800;color:#065f46;';
            gLine.textContent = growthLineText;
            coachBox.appendChild(gLine);
          }
          if (!isPendingOnline) {
            const curItem717 = global._p60CurrentWritingItem || null;
            const curIsMail717 = curItem717 ? curItem717.type === 'email' : /E-MAIL|メール/i.test(String(body.textContent || ''));
            renderRubricBasis717(result.originalText || (ta ? ta.value : ''), curIsMail717, result.issues);
          }

          if (ltStatusText) {
            const st = document.createElement('div');
            st.style.cssText = 'font-size:0.72rem;color:#475569;margin-bottom:6px;';
            st.textContent = ltStatusText;
            coachBox.appendChild(st);
          }

          if (result.changed) {
            const diffCard = document.createElement('div');
            diffCard.style.cssText = 'padding:10px;border-radius:10px;background:#ffffff;border:1px solid #bbf7d0;margin-bottom:8px;';
            const lbl = document.createElement('div');
            lbl.style.cssText = 'font-size:0.74rem;font-weight:900;color:#15803d;margin-bottom:4px;';
            const hasUnresolvedDraftGaps = result.issues.some((iss) => !iss.replacement && (String(iss.category || '').includes('語数') || String(iss.category || '').includes('構成')));
            lbl.textContent = hasUnresolvedDraftGaps
              ? '📝 基本ルールを仮修正した下書き（下の残りの指摘も直して仕上げよう）'
              : '📝 あなたの英文の添削版（After）';
            const afterText = document.createElement('div');
            afterText.style.cssText = 'font-size:0.92rem;font-weight:800;color:#0f172a;line-height:1.6;word-break:break-word;';
            afterText.textContent = result.correctedText;
            const applyBtn = document.createElement('button');
            applyBtn.type = 'button';
            applyBtn.className = hasUnresolvedDraftGaps ? 'btn xs soft' : 'btn xs primary';
            applyBtn.style.cssText = 'margin-top:8px;width:100%;font-weight:900;';
            applyBtn.disabled = !!isPendingOnline;
            applyBtn.textContent = isPendingOnline
              ? '⏳ 確認完了後に反映できます…'
              : (hasUnresolvedDraftGaps ? '✨ 仮修正を反映（語数などの残課題あり）' : '✨ この添削を本文へ反映して再採点');
            applyBtn.addEventListener('click', () => {
              ta.value = result.correctedText;
              ta.dispatchEvent(new Event('input', { bubbles: true }));
              unifiedBtn.click();
            });
            diffCard.append(lbl, afterText, applyBtn);
            coachBox.appendChild(diffCard);
          }

          const hasRubricWcWarn111 = !!(typeof document !== 'undefined' && document.querySelector && document.querySelector('#p41RubricOut .p309-writing-warn-head'));
          const hasSpellIssue121 = Array.isArray(result.issues) && result.issues.some((iss) => String(iss.category || '').includes('スペル'));
          if (hasSpellIssue121 && typeof document !== 'undefined' && typeof document.getElementById === 'function') {
            const weakRem121 = document.getElementById('p161WeakReminder');
            if (weakRem121 && String(weakRem121.textContent || '').includes('スペル')) {
              weakRem121.hidden = true;
            }
          }
          result.issues.forEach((iss) => {
            if (hasRubricWcWarn111 && String(iss.category || '').includes('語数')) return;
            const card = document.createElement('div');
            card.style.cssText = 'padding:8px 10px;border-radius:9px;background:#fff;border:1px solid #fecaca;margin-bottom:6px;font-size:0.78rem;line-height:1.5;';
            const head = document.createElement('div');
            head.style.cssText = 'font-weight:900;color:#b91c1c;';
            head.textContent = '[' + iss.category + '] 「' + iss.bad + '」';
            const reason = document.createElement('div');
            reason.style.cssText = 'color:#334155;margin-top:2px;';
            reason.textContent = iss.reasonJa;
            card.append(head, reason);

            if (Array.isArray(iss.alternatives) && iss.alternatives.length > 0) {
              const chips = document.createElement('div');
              chips.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:5px;align-items:center;';
              const chipLbl = document.createElement('span');
              chipLbl.style.cssText = 'font-size:0.72rem;font-weight:800;color:#15803d;';
              chipLbl.textContent = 'タップで修正：';
              chips.appendChild(chipLbl);
              iss.alternatives.forEach((alt) => {
                const cb = document.createElement('button');
                cb.type = 'button';
                cb.className = 'btn xs soft';
                cb.style.cssText = 'background:#ecfdf5;border-color:#86efac;color:#166534;font-weight:800;';
                cb.textContent = alt.trim() || alt;
                cb.addEventListener('click', () => {
                  const curVal = String(ta.value || '');
                  if (curVal.slice(iss.offset, iss.offset + iss.length) === iss.bad) {
                    ta.value = curVal.slice(0, iss.offset) + alt + curVal.slice(iss.offset + iss.length);
                  } else if (iss.bad && curVal.includes(iss.bad)) {
                    ta.value = curVal.replace(iss.bad, alt);
                  }
                  ta.dispatchEvent(new Event('input', { bubbles: true }));
                  showMiniToast('「' + iss.bad + '」→「' + alt.trim() + '」に修正しました');
                });
                chips.appendChild(cb);
              });
              card.appendChild(chips);
            }
            coachBox.appendChild(card);
          });
        };

        const aiDetails = document.createElement('details');
        aiDetails.id = 'p136ExternalAiBox';
        aiDetails.style.cssText = 'margin-top:8px;border:1px solid #c7d2fe;border-radius:10px;padding:8px 10px;background:#eef2ff;';
        const aiSum = document.createElement('summary');
        aiSum.style.cssText = 'font-size:0.8rem;font-weight:900;color:#312e81;cursor:pointer;';
        aiSum.textContent = '🤖 手持ちのAIに詳しく添削してもらう';
        const aiBody = document.createElement('div');
        aiBody.style.cssText = 'margin-top:8px;';

        const weakCheckLabel = document.createElement('label');
        weakCheckLabel.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:0.75rem;font-weight:700;color:#334155;margin-bottom:8px;cursor:pointer;';
        const weakChk = document.createElement('input');
        weakChk.type = 'checkbox';
        weakChk.checked = true;
        weakCheckLabel.append(weakChk, document.createTextNode('これまでの弱点・間違い履歴も一緒にAIへ伝える'));

        const aiBtnRow = document.createElement('div');
        aiBtnRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
        const getPromptNow = () => {
          const item = global._p60CurrentWritingItem || null;
          const qEl = body.querySelector('.ek-q-box');
          const qTxt = (item && item.prompt) ? item.prompt : (qEl ? qEl.textContent : '');
          const isMail = item ? item.type === 'email' : /E-MAIL|メール/i.test(qTxt);
          return buildExternalAiPrompt({
            question: qTxt,
            essay: ta.value,
            isEmail: isMail,
            includeWeaknessHistory: weakChk.checked
          });
        };
        [
          ['chatgpt', '💬 外部AI（Web）で添削'],
          ['gemini', '✨ 別AIで添削（コピー）'],
          ['share', '📤 端末の共有メニューへ送る'],
          ['copy', '📋 プロンプトをコピー']
        ].forEach(([tgt, lbl]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn xs ' + (tgt === 'chatgpt' || tgt === 'gemini' ? 'primary' : 'soft');
          b.textContent = lbl;
          b.addEventListener('click', () => handoffToExternalAi(tgt, getPromptNow()));
          aiBtnRow.appendChild(b);
        });

        const weakBtnRow = document.createElement('div');
        weakBtnRow.style.cssText = 'margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;';
        const weakLogBtn = document.createElement('button');
        weakLogBtn.type = 'button';
        weakLogBtn.className = 'btn xs soft';
        weakLogBtn.style.cssText = 'background:#fff;border-color:#94a3b8;color:#0f172a;font-weight:800;';
        const refreshWeakCount = () => {
          const cnt = loadWeaknessLog().length;
          weakLogBtn.textContent = '📊 自分の弱点・間違い履歴を見る（' + cnt + '件）';
          refreshWeakReminder();
        };
        refreshWeakCount();
        weakLogBtn.addEventListener('click', () => openWeaknessLogModal());
        weakBtnRow.appendChild(weakLogBtn);

        if (btnAiApi) {
          const apiLink = document.createElement('button');
          apiLink.type = 'button';
          apiLink.className = 'btn xs soft';
          apiLink.textContent = '🔑 APIキー版 AI先生';
          apiLink.addEventListener('click', () => btnAiApi.click());
          weakBtnRow.appendChild(apiLink);
        }

        aiBody.append(weakCheckLabel, aiBtnRow, weakBtnRow);
        aiDetails.append(aiSum, aiBody);

        let prevIssueCount = null;
        let prevPromptKey = '';

        unifiedBtn.addEventListener('click', async () => {
          const txt = String(ta.value || '').trim();
          const vF = global.EigoFlowGrading && global.EigoFlowGrading.validateWritingInput;
          const v = vF ? vF(txt) : { ok: !!txt, message: '先に英文を入力してください' };
          if (!v.ok) { showMiniToast(v.message); return; }

          stopExamTimer();
          btnInstant.click();
          const rubricBtn = document.getElementById('p41RubricBtn');
          if (rubricBtn) rubricBtn.click();

          const item = global._p60CurrentWritingItem || null;
          const qEl = body.querySelector('.ek-q-box');
          const qTxt = (item && item.prompt) ? item.prompt : (qEl ? qEl.textContent : '');
          const isMail = item ? item.type === 'email' : /E-MAIL|メール/i.test(qTxt);

          const promptKey = (isMail ? 'email:' : 'opinion:') + String(qTxt || '').slice(0, 80);
          if (promptKey !== prevPromptKey) {
            prevIssueCount = null;
            prevPromptKey = promptKey;
          }

          const g472 = global.EigoFlowGrading && global.EigoFlowGrading.evaluateWritingZkaiChecklist ? global.EigoFlowGrading.evaluateWritingZkaiChecklist(txt, isMail, item) : null;
          const isOffTopic472 = !!(g472 && Array.isArray(g472.checks) && g472.checks.some((c) => (c.id === 'topic' || c.id === 'email_q') && !c.ok));
          if (isOffTopic472) {
            coachBox.hidden = false; coachBox.dataset.offTopic = '1'; coachBox.innerHTML = '';
            const stop503 = new Set(['do','does','did','you','your','yours','like','think','should','would','could','will','can','may','what','which','where','when','why','how','who','better','more','most','many','much','some','any','very','really','about','from','with','that','this','these','those','there','their','they','them','have','has','had','been','being','into','onto','over','under','for','and','but','not','are','was','were','the','question','email','friend','write','reply','answer','opinion','reason','first','second','because','agree','disagree','yes','no','students','people','often','prefer','want','important','favorite','good','bad']);
            const rawQ503 = String(qTxt || '').replace(/[（(][^）)]*[）)]/g, ' ').replace(/QUESTION\s*:/ig, ' ');
            const promptKws503 = [];
            (rawQ503.toLowerCase().match(/[a-z]{3,}/g) || []).forEach((tok) => {
              if (!stop503.has(tok) && promptKws503.indexOf(tok) === -1) promptKws503.push(tok);
            });
            const fallbackKws503 = (item && Array.isArray(item.keywords))
              ? item.keywords.filter((k) => !stop503.has(String(k || '').toLowerCase()))
              : [];
            const kws503List = promptKws503.length ? promptKws503.slice(0, 3) : fallbackKws503.slice(0, 3);
            const kws485 = kws503List.join(' / ');
            const w = document.createElement('div'); w.className = 'p472-offtopic-primary';
            w.style.cssText = 'font-size:0.92rem;font-weight:900;color:#b91c1c;line-height:1.5;';
            w.textContent = kws485
              ? ('⚠️ お題に合っていません。まずお題の言葉（' + kws485 + '）を使って書き直そう')
              : '⚠️ お題に答えていないため採点できません。お題の言葉を使って書き直そう';
            const btnRw = document.createElement('button');
            btnRw.type = 'button'; btnRw.className = 'btn xs primary p485-offtopic-rewrite-btn';
            btnRw.style.cssText = 'margin-top:8px;min-height:40px;';
            btnRw.textContent = '✏️ お題に沿って書き直す';
            btnRw.addEventListener('click', () => { try { ta.focus(); if (typeof ta.scrollIntoView === 'function') ta.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {} });
            coachBox.appendChild(w); coachBox.appendChild(btnRw);
            try {
              const zBox = document.getElementById('p128ZkaiBox'); if (zBox) zBox.remove();
            } catch (_) {}
            return;
          }
          delete coachBox.dataset.offTopic;
          const mergeFn = (global.EigoFlowWritingCoach && typeof global.EigoFlowWritingCoach.mergeAndCorrectEssay === 'function')
            ? global.EigoFlowWritingCoach.mergeAndCorrectEssay
            : mergeAndCorrectEssay;

          const offlineRes = mergeFn(txt, [], isMail);
          renderCoachResult(
            offlineRes,
            '🌐 オンライン精密文法・スペル確認中（無料）...',
            offlineRes.issues.length > 0
              ? buildWritingGrowthLine(offlineRes, prevIssueCount, isMail)
              : '⏳ 基本ルールを確認しました。続けてオンラインでスペル・文法を最終確認しています...',
            true
          );

          const lt = await runOnlineLanguageToolDetailed(txt);
          const merged = mergeFn(txt, lt.matches, isMail);
          const mastery = merged.issues.length === 0 ? recordWritingMastery(promptKey, isMail) : null;
          renderCoachResult(
            merged,
            lt.ok
              ? '🌐 オンライン精密文法・スペルチェック完了（登録不要・無料）'
              : '📴 オフライン英検3級ルールで添削しました（オンライン復帰時に精密チェックも自動実行されます）',
            buildWritingGrowthLine(merged, prevIssueCount, isMail, mastery)
          );
          prevIssueCount = merged.issues.length;

          if (merged.issues.length > 0) {
            merged.issues.forEach((iss) => {
              recordWeaknessEntry({
                mode: isMail ? 'writing_email' : 'writing_opinion',
                category: iss.category,
                question: qTxt,
                userAnswer: txt,
                correction: iss.replacement ? (iss.bad + ' → ' + iss.replacement) : merged.correctedText,
                detail: '「' + iss.bad + '」: ' + iss.reasonJa
              });
            });
            refreshWeakCount();
          }
        });

        wrap.append(unifiedBtn, sendNote, coachBox, aiDetails);
        legacyRow.parentNode.insertBefore(wrap, legacyRow);
      }
    }

    const rubricBtn = document.getElementById('p41RubricBtn');
    if (rubricBtn && body.querySelector('#p136UnifiedGradeBtn')) {
      rubricBtn.style.display = 'none';
    }
  }

  function observeNonWritingMistakes(body) {
    if (!body || typeof document === 'undefined') return;
    const ex = body.querySelector('#ekExplainBox, .ek-explain');
    if (!ex || ex.hidden || body.querySelector('textarea.ek-write-area')) return;
    const txt = String(ex.textContent || '').trim();
    if (!txt || !/(?:❌|不正解|惜しい|ミス)/.test(txt)) return;
    if (ex.dataset.p136LoggedTxt === txt) return;
    ex.dataset.p136LoggedTxt = txt;
    const qEl = body.querySelector('.ek-q-box, .ek-q');
    const qTxt = qEl ? String(qEl.textContent || '').trim() : '';
    recordWeaknessEntry({
      mode: 'eiken_drill',
      category: '問題演習ミス',
      question: qTxt.slice(0, 180),
      userAnswer: '',
      correction: '',
      detail: txt.slice(0, 220)
    });
  }

  function attachPhase136WritingCoachObserver() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const tick = () => {
      try { declutterPronunciationLabModal(document.body); } catch (_) {}
      const body = document.getElementById('ekPlayBody');
      if (!body) return;
      try { enhanceWritingScreen(body); } catch (_) {}
      try { observeNonWritingMistakes(body); } catch (_) {}
    };
    const start = () => {
      if (!document.body) return;
      tick();
      const obs = new MutationObserver(() => tick());
      obs.observe(document.body, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
      start();
    }
  }

  attachPhase136WritingCoachObserver();
})(typeof window !== 'undefined' ? window : globalThis);

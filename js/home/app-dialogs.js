// 役割: 学習履歴モーダル・先生授業コード・街の表現アルバム・統計・セーブ管理テーブルのダイアログを制御する
// 公開する関数: window.EigoFlowDialogs (create, renderHistoryModal, parseLessonCode, launchLessonFromCode, updateTeacherDlg, openAlbumDlg, openAnalyticsDlg, renderProfilesTable, bindDialogEvents)
// 依存先: window.EigoFlowApp
(function (global) {
  'use strict';

  function buildHistoryEmptyMessage(opts) {
    const o = opts || {};
    const f = String(o.histFilter || "learned");
    const learnedCnt = Math.max(0, Number(o.learnedCnt) || 0);
    const ekSolvedCnt = Math.max(0, Number(o.ekSolvedCnt) || 0);
    const todaySolvedCnt = Math.max(0, Number(o.todaySolvedCnt) || 0);
    const hasProgress = learnedCnt > 0 || ekSolvedCnt > 0 || todaySolvedCnt > 0;
    if (f === "due") return "いま復習の時期が来ている基礎カードはありません";
    if (f === "weak") return "現在チェック中の基礎の苦手はありません";
    if (hasProgress) {
      const parts = [];
      if (ekSolvedCnt > 0) parts.push("本番形式 " + ekSolvedCnt + "問");
      if (todaySolvedCnt > 0) parts.push("今日 " + todaySolvedCnt + "問");
      if (learnedCnt > 0) parts.push("基礎カード " + learnedCnt + "語句");
      return "この条件に当てはまる基礎カードは0件です（" + parts.join("・") + "の記録があります）";
    }
    return "まだ記録がありません。1セット解くとここに表示されます";
  }

  function formatProfileProgressSummary(profile, todayKey, ledgerApi) {
    const p = profile && typeof profile === 'object' ? profile : {};
    const km = p.kumon && typeof p.kumon === 'object' ? p.kumon : {};
    const rawG = String(km.targetGrade || '3');
    const activeGrade = (rawG === '5' || rawG === '4' || rawG === '3') ? rawG : '3';
    const pctByGrade = {};
    ['5', '4', '3'].forEach(g => {
      let pct = 0;
      if (ledgerApi && typeof ledgerApi.computeGradeLedger === 'function') {
        try {
          const snap = ledgerApi.computeGradeLedger(km, g);
          if (snap && snap.eikenTotal > 0) {
            pct = Math.min(100, Math.round((snap.eikenCovered / snap.eikenTotal) * 100));
          }
        } catch (_) {}
      }
      pctByGrade[g] = pct;
    });
    const printHist = km.dailyPrintHistory && typeof km.dailyPrintHistory === 'object' ? km.dailyPrintHistory : {};
    const todayPrints = Math.max(0, Number(printHist[todayKey]) || 0);
    const solvedMap = km.eikenSolved && typeof km.eikenSolved === 'object' ? km.eikenSolved : {};
    const cumSolved = Object.keys(solvedMap).filter(k => (Number(solvedMap[k]) || 0) > 0).length;
    const gradePctLine = ['5', '4', '3'].map(g => `${g === activeGrade ? '▶' : ''}${g}級 ${pctByGrade[g]}%`).join(' / ');
    const sharedCountsLine = `今日${todayPrints}枚・累計${cumSolved}問（全級共通）`;
    const coverageLabelLine = `出題カバー率：${gradePctLine}`;
    const clearCountLine = `今日${todayPrints}枚・本番クリア${cumSolved}問（重複除く）`;
    return { activeGrade, pctByGrade, todayPrints, cumSolved, gradePctLine, sharedCountsLine, coverageLabelLine, clearCountLine };
  }

  function create(app) {
    const {
      CONTENT_VER, UNITS, ALL_MISSIONS, MISSION_BY_ID, UNIT_BY_CODE,
      $, cleanEn, getTodayStr, el, syncActiveProfileRef, saveData,
      switchProfile, onProfileChanged, sfx, speakNow, requestSpeak, toast,
      openDlg, closeDlg, armConfirm, renderHeaderProfileSelect,
      applySettingsUI, startPlay, allDojoSentences, KM_MISTAKE_META,
      kmState, kmIsStagePassed, kmAllItems, kmGetDueItems
    } = app;

    let histFilter = 'learned';
    let histGrade = 'all';
    let histMistakeLimit = 100;

    function renderHistoryModal() {
      const ks = kmState();
      const all = kmAllItems();
      const now = Date.now();
      const learnedCnt = all.filter(it => (ks.scanned[it.id] || kmIsStagePassed(it.unitId, it.stage)) && !(ks.weak[it.id] > 0)).length;
      const weakCnt = all.filter(it => (ks.weak[it.id] || 0) > 0).length;
      const dueCnt = kmGetDueItems().length;
      const ekSolvedCnt = Object.keys(ks.eikenSolved || {}).length;

      const mLogs = ks.mistakeLogs || [];
      const mStats = ks.mistakeStats || {};
      const sg = $('histSummaryGrid');
      if (sg) {
        sg.replaceChildren(
          el('div', { class: 'ek-bd-card' }, el('span', null, '💯 基礎カード習得'), el('strong', null, `${learnedCnt} / ${all.length}語句`)),
          el('div', { class: 'ek-bd-card' }, el('span', null, '📝 本番形式クリア（全級・重複除く）'), el('strong', null, `${ekSolvedCnt} 問`)),
          el('div', { class: 'ek-bd-card' }, el('span', null, '📘 基礎カード要復習（本番の苦手とは別）'), el('strong', null, `${weakCnt} 問`)),
          el('div', { class: 'ek-bd-card' }, el('span', null, '🔍 間違いの記録'), el('strong', null, `${mLogs.length} 件`))
        );
      }

      document.querySelectorAll('[data-hist-filter]').forEach(b => b.classList.toggle('primary', b.dataset.histFilter === histFilter));
      document.querySelectorAll('[data-hist-grade]').forEach(b => b.classList.toggle('primary', b.dataset.histGrade === histGrade));

      const mBanner = $('histMistakeBanner');
      const tHead = $('histTblHead');
      if (histFilter === 'mistakes') {
        const fLogs = mLogs.filter(x => histGrade === 'all' || String(x.grade) === histGrade);
        const classifyRec = (rec) => (typeof app.kmClassifyMistakeEntry === 'function')
          ? app.kmClassifyMistakeEntry(rec)
          : { kind: (rec && rec.kind) || 'major', label: (rec && rec.label) || '' };
        const liveCounts = {};
        fLogs.forEach(rec => {
          const c = classifyRec(rec);
          liveCounts[c.kind] = (liveCounts[c.kind] || 0) + 1;
        });
        if (mBanner) {
          mBanner.hidden = false;
          const chips = ['choice', 'idk', 'timeout', 'typo', 'inflection', 'article', 'hint', 'major']
            .filter(k => (liveCounts[k] || 0) > 0 && KM_MISTAKE_META[k])
            .map(k => {
              const meta = KM_MISTAKE_META[k];
              return `${meta.icon} ${meta.name} ${liveCounts[k]}回`;
            }).join(' ・ ') || 'まだ記録がありません';
          const csvBtn = el('button', { type: 'button', class: 'btn xs', id: 'btnHistExportMistakesCsv', style: 'margin-left:8px;' }, `📥 全件CSV書き出し (${mLogs.length}件 / 最大5,000件)`);
          csvBtn.addEventListener('click', () => {
            if (!mLogs.length) { toast('書き出す間違いの記録がまだありません'); return; }
            const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
            const header = ['日時', '級', 'モード', '単元ID', '意味', '正解', 'あなたの入力', 'ミス種別', '詳細'].map(esc).join(',');
            const rows = mLogs.map(r => {
              const rc = classifyRec(r);
              return [
                new Date(r.at || Date.now()).toISOString(),
                `英検${r.grade || '5'}級`,
                r.mode || '',
                r.unitId || '',
                r.ja || '',
                r.target || '',
                r.userAns || '',
                (KM_MISTAKE_META[rc.kind] && KM_MISTAKE_META[rc.kind].name) || rc.kind || '',
                rc.label || r.label || ''
              ].map(esc).join(',');
            });
            const csv = '\uFEFF' + [header, ...rows].join('\r\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `relaytown_mistakes_${getTodayStr().replace(/-/g, '')}.csv`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            toast(`間違いの記録全${mLogs.length}件をCSVで書き出しました`);
          });
          mBanner.replaceChildren(
            el('div', { class: 'between', style: 'gap:6px;flex-wrap:wrap;' },
              el('span', null, `💡 あなたのミスの傾向（${fLogs.length}件）：${chips}`),
              csvBtn
            )
          );
        }
        if (tHead) {
          tHead.replaceChildren(
            el('th', null, '正解 / あなたの入力'),
            el('th', null, '意味'),
            el('th', null, 'モード・日時'),
            el('th', null, '間違い方の分類')
          );
        }
        const tbM = $('histTblBody');
        if (!tbM) return;
        tbM.replaceChildren();
        if (!fLogs.length) {
          tbM.appendChild(el('tr', null, el('td', { colspan: '4', style: 'text-align:center;padding:18px;color:var(--muted);' }, '間違いの記録はまだありません')));
          return;
        }
        fLogs.slice(0, histMistakeLimit).forEach(rec => {
          const rc = classifyRec(rec);
          const meta = KM_MISTAKE_META[rc.kind] || KM_MISTAKE_META.major;
          const d = new Date(rec.at || Date.now());
          const dtStr = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
          const modeLabels = {
            eiken_vocab: '短文・会話4択',
            eiken_order: '語順整序',
            eiken_reading: '長文読解',
            eiken_listening: 'リスニング',
            eiken_writing: '英作文',
            tense_quiz: '時制クイズ',
            kumon: '基礎カード'
          };
          const modeDisp = modeLabels[rec.mode] || rec.mode || '学習';
          const btnSpeak = el('button', { type: 'button', class: 'btn xs', style: 'text-align:left;font-weight:800;' }, `🔊 ${rec.target}`);
          btnSpeak.addEventListener('click', () => requestSpeak(rec.target, 0.9));
          tbM.appendChild(el('tr', null,
            el('td', null,
              btnSpeak,
              el('div', { style: 'color:#b91c1c;font-size:0.8rem;margin-top:3px;' }, `入力: ${rec.userAns}`)
            ),
            el('td', null, rec.ja || '—'),
            el('td', { class: 'p762-hist-mode-cell', style: 'font-size:0.78rem;color:var(--muted);' }, `英検${rec.grade}級・${modeDisp}`, el('br'), dtStr),
            el('td', { style: `font-weight:800;font-size:0.8rem;color:${meta.color};` }, `${meta.icon} ${rc.label || meta.name}`)
          ));
        });
        if (fLogs.length > histMistakeLimit) {
          const moreBtn = el('button', { type: 'button', class: 'btn sm soft', style: 'width:100%;' },
            `さらに表示（残り ${fLogs.length - histMistakeLimit} 件）`);
          moreBtn.addEventListener('click', () => { histMistakeLimit += 200; renderHistoryModal(); });
          tbM.appendChild(el('tr', null, el('td', { colspan: '4', style: 'padding:8px;' }, moreBtn)));
        }
        return;
      } else {
        if (mBanner) mBanner.hidden = true;
        if (tHead) {
          tHead.replaceChildren(
            el('th', null, '英語（タップで音声）'),
            el('th', null, '意味'),
            el('th', null, '級・分類'),
            el('th', null, histFilter === 'due' ? '次回復習の時期' : '覚えた度合い')
          );
        }
      }

      const srsBadges = ['🌱 復習1日', '🌿 定着3日', '🌳 定着7日', '💎 定着14日', '👑 30日定着'];
      const filtered = all.filter(it => {
        if (histGrade !== 'all' && it.grade !== histGrade) return false;
        const isLearned = !!(ks.scanned[it.id] || kmIsStagePassed(it.unitId, it.stage));
        const isWeak = (ks.weak[it.id] || 0) > 0;
        const srsRec = ks.srs[it.id];
        const isDue = !!(srsRec && srsRec.nextDue <= now);
        if (histFilter === 'learned') return isLearned && !isWeak;
        if (histFilter === 'weak') return isWeak;
        if (histFilter === 'due') return isDue;
        return true;
      });

      const tb = $('histTblBody');
      if (!tb) return;
      tb.replaceChildren();
      if (!filtered.length) {
        const todayKey = typeof getTodayStr === 'function' ? getTodayStr() : '';
        const todaySolvedCnt = Math.max(
          Number((app.DATA && app.DATA.stats && app.DATA.stats.todayCount) || 0),
          Number((ks.dailyHistory && todayKey && ks.dailyHistory[todayKey]) || 0),
          Number((ks.todayDone) || 0)
        );
        const emptyMsg = buildHistoryEmptyMessage({ histFilter, learnedCnt, ekSolvedCnt, todaySolvedCnt });
        tb.appendChild(el('tr', null, el('td', { colspan: '4', style: 'text-align:center;padding:18px;color:var(--muted);' }, emptyMsg)));
        return;
      }
      if (histFilter === 'all' && mBanner) {
        mBanner.hidden = false;
        mBanner.replaceChildren(el('span', null, `📚 全${filtered.length}項目中 ${Math.min(200, filtered.length)}件を表示中`));
      }
      const formatDueLabel = (dueMs) => {
        if (!Number.isFinite(dueMs)) return '未設定';
        const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
        const dueDate = new Date(dueMs); dueDate.setHours(0, 0, 0, 0);
        const diffDays = Math.round((dueDate.getTime() - todayStart.getTime()) / 86400000);
        const md = `${dueDate.getMonth() + 1}/${dueDate.getDate()}`;
        if (diffDays < 0) return `今日（${md}予定・復習時期）`;
        if (diffDays === 0) return `今日（${md}）`;
        if (diffDays === 1) return `明日（${md}）`;
        return `${md}（あと${diffDays}日）`;
      };
      filtered.slice(0, 200).forEach(it => {
        const isLearned = !!(ks.scanned[it.id] || kmIsStagePassed(it.unitId, it.stage));
        const wCnt = ks.weak[it.id] || 0;
        const srsRec = ks.srs[it.id];
        let stTxt = '未学習';
        let stColor = 'var(--muted)';
        if (histFilter === 'due') {
          stTxt = srsRec && srsRec.nextDue ? formatDueLabel(srsRec.nextDue) : '今日（復習時期）';
          stColor = wCnt > 0 ? '#dc2626' : '#d97706';
        } else if (wCnt > 0) { stTxt = `🔥 苦手 (ミス${wCnt})`; stColor = '#dc2626'; }
        else if (srsRec && srsRec.nextDue <= now) { stTxt = '🧠 復習タイミング'; stColor = '#d97706'; }
        else if (srsRec) { stTxt = srsBadges[Math.min(4, srsRec.box || 0)]; stColor = '#15803d'; }
        else if (isLearned) { stTxt = '💯 習得済み'; stColor = '#15803d'; }

        const stLabel = it.stage === 'words' ? '単語' : (it.stage === 'idioms' ? '熟語' : '文法');
        tb.appendChild(el('tr', null,
          el('td', null, el('button', { type: 'button', class: 'btn sm', style: 'text-align:left;font-weight:750;', onclick: () => speakNow(it.en) }, `🔊 ${it.en}`)),
          el('td', null, it.ja),
          el('td', { class: 'p762-hist-mode-cell' }, `英検${it.grade}級・${stLabel}`),
          el('td', { class: 'p773-hist-status-cell', style: `font-weight:800;color:${stColor};` }, stTxt)
        ));
      });
    }


    /* =========================================================================
     * 10. TEACHER CODE, ALBUM, ANALYTICS & MULTI-SAVE DIALOGS
     * ========================================================================= */
    function parseLessonCode(raw) {
      const s = String(raw || '').toUpperCase().replace(/\s/g, '');
      const mt = s.match(/^([RLP])(M?)-?(\d{3})$/);
      if (!mt || !UNIT_BY_CODE[mt[3]]) return null;
      const modeMap = { R: 'read', L: 'listen', P: 'pair' };
      return { mode: modeMap[mt[1]], mute: mt[2] === 'M', unit: UNIT_BY_CODE[mt[3]] };
    }

    function launchLessonFromCode(raw, seed) {
      const parsed = parseLessonCode(raw);
      if (!parsed) { toast('授業コードが正しくありません（例: R-501 / L-702 / P-601）'); return false; }
      const u = parsed.unit;
      startPlay({
        missions: u.missions.map(m => MISSION_BY_ID[m.id]),
        mode: parsed.mode, mute: parsed.mute, school: true,
        seed: Number(seed) || 2026,
        label: `授業 ${u.code}｜${u.title}`
      });
      return true;
    }

    let teacherSeed = Math.floor(Math.random() * 89999) + 10000;
    function updateTeacherDlg() {
      const code = $('tUnit').value;
      const st = $('tStyle').value;
      const mute = $('tMute').checked;
      const effStyle = (mute && st === 'L') ? 'R' : st;
      const cStr = `${effStyle}${mute ? 'M' : ''}-${code}`;
      $('tCodeOut').textContent = cStr;
      const base = location.href.split('#')[0];
      const url = `${base}#lesson=${encodeURIComponent(cStr)}&seed=${teacherSeed}&v=${CONTENT_VER}`;
      $('tUrlOut').value = /^https?:/.test(location.protocol) ? url : 'Web公開するとURLが生成されます（コードで試せます）';
      $('btnTCopy').disabled = !/^https?:/.test(location.protocol);
    }

    function openAlbumDlg() {
      const cleared = ALL_MISSIONS.filter(m => app.DATA.missions[m.id] && app.DATA.missions[m.id].cleared).length;
      $('albumMeta').textContent = `[${app.DATA.name}] ${cleared} / ${ALL_MISSIONS.length} シーン達成。🔊でいつでも英語表現を聞き直せます。`;
      const aw = $('albumAwards');
      aw.replaceChildren();
      const awardDefs = [
        ['nohint3', '⛲ 自力3連続クリア'],
        ['all_units', '🏆 リレイタウン全制覇'],
        ['dojo_master', '⌨️ 道場Master 5文達成']
      ];
      awardDefs.forEach(([k, lb]) => {
        aw.appendChild(el('span', { class: 'badge ' + (app.DATA.awards.includes(k) ? 'ok' : 'muted') }, (app.DATA.awards.includes(k) ? '★ ' : '🔒 ') + lb));
      });

      const grid = $('albumGrid');
      grid.replaceChildren();
      ALL_MISSIONS.forEach((m, i) => {
        const rec = app.DATA.missions[m.id];
        const got = rec && rec.cleared;
        const card = el('div', { class: 'album-card' + (got ? ' got' : '') },
          el('div', { class: 'between' },
            el('span', { class: 'badge muted' }, `#${i + 1} ${m.grade}`),
            got ? el('span', { class: 'badge ' + (rec.hintFree ? 'ok' : 'warn') }, rec.hintFree ? '★自力' : '達成') : null
          ),
          el('div', { style: 'font-size:1.8rem;margin:5px 0;' }, got ? m.reward.emoji : '❔'),
          el('strong', null, got ? m.title : '未配達ミッション'),
          el('p', { class: 'sub', style: 'margin:3px 0;font-size:0.8rem;' }, got ? m.reward.scene : `コード ${m.unitCode} で解放`)
        );
        if (got) {
          card.appendChild(el('p', { lang: 'en', style: 'font-size:0.82rem;font-weight:750;margin:4px 0 6px;' }, cleanEn(m.en)));
          card.appendChild(el('button', { type: 'button', class: 'btn xs', style: 'width:100%;', onclick: () => requestSpeak(m.en) }, '🔊 聞く'));
        }
        grid.appendChild(card);
      });
      openDlg('dlgAlbum');
    }

    function openAnalyticsDlg() {
      const body = $('analyticsBody');
      body.replaceChildren();
      const allS = allDojoSentences();
      const masterCnt = allS.filter(s => app.DATA.dojo[s.id] && app.DATA.dojo[s.id].level >= 3).length;
      body.appendChild(el('p', { class: 'sub' }, `👤 セーブ「${app.DATA.name}」｜道場Master ${masterCnt}/${allS.length}文｜累計 ${(app.DATA.stats.totalChars || 0).toLocaleString()}文字｜最高 ${app.DATA.stats.bestWpm || 0} WPM`));

      const weakKeys = Object.entries(app.DATA.keyStats)
        .filter(([, v]) => (v.hit + v.miss) >= 3 && v.miss > 0)
        .map(([k, v]) => ({ k, miss: v.miss, rate: Math.round((v.miss / (v.hit + v.miss)) * 100) }))
        .sort((a, b) => b.rate - a.rate || b.miss - a.miss)
        .slice(0, 8);

      body.appendChild(el('h3', { style: 'margin:10px 0 6px;font-size:0.96rem;' }, '⌨️ 苦手キー診断（ミス率 TOP 8）'));
      if (!weakKeys.length) {
        body.appendChild(el('p', { class: 'sub' }, 'まだ苦手キーの記録はありません。タイピングすると自動診断されます。'));
      } else {
        const r = el('div', { class: 'row', style: 'margin-bottom:12px;' });
        weakKeys.forEach(w => r.appendChild(el('span', { class: 'badge warn' }, `[${w.k}] ミス率 ${w.rate}% (${w.miss}回)`)));
        body.appendChild(r);
      }

      body.appendChild(el('h3', { style: 'margin:12px 0 6px;font-size:0.96rem;' }, '🎯 英検レベル別 タイピング習得状況'));
      const ekTbl = el('table', null, el('tr', null, el('th', null, 'レベル'), el('th', null, '収録文数'), el('th', null, 'Lv.1以上'), el('th', null, 'Master (Lv.3)')));
      [['5', '🟢 英検5級'], ['4', '🔵 英検4級'], ['3', '🟣 英検3級']].forEach(([ek, lbl]) => {
        const sub = allS.filter(s => s.eiken === ek);
        const lv1 = sub.filter(s => app.DATA.dojo[s.id] && app.DATA.dojo[s.id].level >= 1).length;
        const lv3 = sub.filter(s => app.DATA.dojo[s.id] && app.DATA.dojo[s.id].level >= 3).length;
        ekTbl.appendChild(el('tr', null, el('td', null, lbl), el('td', null, `${sub.length}文`), el('td', null, `${lv1}文`), el('td', null, `${lv3}文`)));
      });
      body.appendChild(ekTbl);

      body.appendChild(el('h3', { style: 'margin:12px 0 6px;font-size:0.96rem;' }, '📦 配達ミッション単元別'));
      const tbl = el('table', null, el('tr', null, el('th', null, '単元'), el('th', null, '配達達成'), el('th', null, '自力'), el('th', null, '道場Master')));
      UNITS.forEach(u => {
        const done = u.missions.filter(m => app.DATA.missions[m.id] && app.DATA.missions[m.id].cleared).length;
        const clean = u.missions.filter(m => app.DATA.missions[m.id] && app.DATA.missions[m.id].hintFree).length;
        const dm = u.missions.filter(m => app.DATA.dojo[m.id] && app.DATA.dojo[m.id].level >= 3).length;
        tbl.appendChild(el('tr', null, el('td', null, `${u.grade} ${u.title}`), el('td', null, `${done}/3`), el('td', null, `${clean}/3`), el('td', null, `${dm}/3`)));
      });
      body.appendChild(tbl);
      openDlg('dlgAnalytics');
    }

    function renderProfilesTable() {
      const tb = $('profilesTblBody');
      if (!tb) return;
      tb.replaceChildren();
      const list = Object.values(app.STORE.profiles);
      list.forEach(p => {
        const isCur = p.id === app.STORE.activeProfileId;
        const alb = Object.values(p.missions).filter(x => x.cleared).length;
        const kfArtDone = (p && p.kumon && p.kumon.kfArts && typeof p.kumon.kfArts === 'object')
          ? Object.keys(p.kumon.kfArts).filter(k => !!p.kumon.kfArts[k]).length
          : ((p && p.kotobaFlow && p.kotobaFlow.completed && typeof p.kotobaFlow.completed === 'object')
              ? Object.keys(p.kotobaFlow.completed).filter(k => !!p.kotobaFlow.completed[k]).length
              : (Array.isArray(p && p.awards) ? p.awards.length : 0));
        const dm = Object.values(p.dojo).filter(x => x.level >= 3).length;
        const nameInp = el('input', { type: 'text', value: p.name, maxlength: '20', style: 'width:110px;padding:3px 6px;border-radius:6px;border:1px solid var(--line);background:var(--bg);font-size:0.8rem;font-weight:700;' });
        const actCell = el('td', null,
          el('div', { class: 'row' },
            !isCur ? el('button', { type: 'button', class: 'btn primary xs', onclick: () => switchProfile(p.id) }, '切替') : el('span', { class: 'badge ok' }, '使用中'),
            el('button', { type: 'button', class: 'btn xs', onclick: () => {
              const nv = nameInp.value.trim().slice(0, 20);
              if (!nv) return;
              p.name = nv;
              saveData();
              renderHeaderProfileSelect();
              renderProfilesTable();
              toast(`名前を「${nv}」に変更しました`);
            } }, '名変更'),
            list.length > 1 ? el('button', { type: 'button', class: 'btn danger xs', onclick: (e) => {
              armConfirm(e.currentTarget, '削除確定', () => {
                delete app.STORE.profiles[p.id];
                if (app.STORE.activeProfileId === p.id) app.STORE.activeProfileId = Object.keys(app.STORE.profiles)[0];
                syncActiveProfileRef();
                saveData();
                onProfileChanged();
                toast('セーブデータを削除しました');
              });
            } }, '削除') : null
          )
        );
        const pSum = formatProfileProgressSummary(p, typeof getTodayStr === 'function' ? getTodayStr() : '', window.EigoFlowMasteryLedger);
        tb.appendChild(el('tr', { 'data-profile-grade': pSum.activeGrade },
          el('td', null, nameInp),
          el('td', null,
            el('div', { style: 'font-size:0.75rem;font-weight:800;' }, pSum.coverageLabelLine || pSum.gradePctLine),
            el('div', { style: 'font-size:0.7rem;color:var(--muted);' }, pSum.clearCountLine || pSum.sharedCountsLine),
            el('div', { style: 'font-size:0.65rem;color:#64748b;' }, '※本番出題済み率／本番クリア累計（重複除く）・ホームの復習予測込み進捗とは別指標')
          ),
          el('td', null,
            el('div', { style: 'font-weight:800;white-space:nowrap;' }, 'ごほうび図鑑 ' + `${kfArtDone} / 144種`),
            el('div', { style: 'font-size:0.68rem;color:#64748b;white-space:nowrap;' }, `街の図鑑 ${alb}/${ALL_MISSIONS.length}`),
            el('button', { type: 'button', class: 'btn xs soft', style: 'margin-top:3px;font-size:0.68rem;white-space:nowrap;', onclick: () => { sfx.tap(); if (typeof closeDlg === 'function') closeDlg('dlgSettings'); if (window.EigoFlowEntryHubs && typeof window.EigoFlowEntryHubs.openHub === 'function') { window.EigoFlowEntryHubs.openHub('vocab', 'gallery'); } else if (app && typeof app.openKotobaFlow === 'function') { app.openKotobaFlow(false); } } }, '🎨 図鑑を開く')
          ),
          el('td', null, `${dm}文`),
          el('td', null, `🔥${p.stats.streakDays || 0}日 / ${p.stats.bestWpm || 0}`),
          actCell
        ));
      });
    }


    function bindDialogEvents() {
      $('navAlbum').addEventListener('click', openAlbumDlg);
      $('navAnalytics').addEventListener('click', openAnalyticsDlg);
      $('navTeacher').addEventListener('click', () => { updateTeacherDlg(); openDlg('dlgTeacher'); });
      $('navSettings').addEventListener('click', () => { applySettingsUI(); renderProfilesTable(); openDlg('dlgSettings'); });
      const openHist = () => { sfx.tap(); renderHistoryModal(); openDlg('dlgHistory'); };
      $('btnOpenHistory').addEventListener('click', openHist);
      $('btnOpenHistoryMap').addEventListener('click', openHist);
      document.querySelectorAll('[data-hist-filter]').forEach(b => b.addEventListener('click', () => { histFilter = b.dataset.histFilter; renderHistoryModal(); }));
      document.querySelectorAll('[data-hist-grade]').forEach(b => b.addEventListener('click', () => { histGrade = b.dataset.histGrade; renderHistoryModal(); }));
      // Teacher Dialog Events
      ['tUnit', 'tStyle', 'tMute'].forEach(id => $(id).addEventListener('change', updateTeacherDlg));
      $('btnTCopy').addEventListener('click', async () => {
        const val = $('tUrlOut').value;
        try { await navigator.clipboard.writeText(val); toast('授業URLをコピーしました'); }
        catch (e) { $('tUrlOut').select(); toast('URL欄を選択しました。コピーしてください'); }
      });
      $('btnTBig').addEventListener('click', () => {
        $('bigCodeText').textContent = $('tCodeOut').textContent;
        openDlg('dlgBigCode');
      });
      $('btnTTry').addEventListener('click', () => {
        const code = $('tCodeOut').textContent;
        closeDlg('dlgTeacher');
        launchLessonFromCode(code, teacherSeed);
      });

    }

    return {
      renderHistoryModal,
      parseLessonCode,
      launchLessonFromCode,
      updateTeacherDlg,
      openAlbumDlg,
      openAnalyticsDlg,
      renderProfilesTable,
      bindDialogEvents
    };
  }

  var api = { create: create, buildHistoryEmptyMessage: buildHistoryEmptyMessage, formatProfileProgressSummary: formatProfileProgressSummary };
  global.EigoFlowDialogs = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowDialogs = api;
})(typeof window !== 'undefined' ? window : globalThis);

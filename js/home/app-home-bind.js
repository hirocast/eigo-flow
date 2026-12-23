// 役割: ホーム画面描画・設定UI反映・全DOMイベントバインド（キーボード/保存/復元/ハッシュ起動）を担当する
// 公開する関数: window.EigoFlowHomeBind (create, dueMissions, renderHeaderProfileSelect, applySettingsUI, updateDojoKbVisibilityUI, renderHome, applyHomeFocusMode, bindAll, checkHashLaunch)
// 依存先: window.EigoFlowEntryHubs, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      $, el, todayDay, todayKey, shuffleWith, sfx, saveData, stopSpeech, speakNow, toast, openDlg, closeDlg, armConfirm, showView, getTodayStr, syncActiveProfileRef, addNewProfile, switchProfile, onProfileChanged, renderProfilesTable, startPlay, launchDojoPreset, launchLessonFromCode, updateDojoAudioBanner, updateKumonKbVisibilityUI, applyAiSyncPayload, openAiCoach, getGeminiKey, setGeminiKey, clearGeminiKey, encodeBackup, decodeBackup, sanitizeProfile, migrateStore, createBlankProfile, rawStore, PERSIST_PREF_KEY, SCHEMA, ALL_MISSIONS, MISSION_BY_ID, UNITS, UNIT_EIKEN_MAP, SPEEDS, STEP_META, SCORE_COURSES
    } = app;

    function dueMissions() {
      const td = todayDay();
      return ALL_MISSIONS.filter(m => {
        const r = app.DATA.missions[m.id];
        return r && r.cleared && r.due <= td;
      }).sort((a, b) => app.DATA.missions[a.id].due - app.DATA.missions[b.id].due);
    }

    function renderHeaderProfileSelect() {
      const sel = $('hdrProfileSel');
      if (!sel) return;
      sel.replaceChildren();
      Object.values(app.STORE.profiles).forEach(p => {
        const opt = el('option', { value: p.id }, p.name);
        if (p.id === app.STORE.activeProfileId) opt.selected = true;
        sel.appendChild(opt);
      });
    }

    function applySettingsUI() {
      syncActiveProfileRef();
      const s = app.DATA.settings;
      document.documentElement.setAttribute('data-theme', s.theme);
      document.body.classList.toggle('cud-mode', !!s.cud);
      document.body.classList.toggle('reduce', !!s.reduce);

      $('setSound').textContent = s.sound ? '🔊 音: ON' : '🔇 音: OFF';
      $('setSound').classList.toggle('active', s.sound);
      $('hdrSoundBtn').textContent = s.sound ? '🔊' : '🔇';
      $('hdrSoundBtn').classList.toggle('soft', s.sound);
      document.body.classList.toggle('silent-mode', !!s.silentMode);
      if ($('hdrSilentBtn')) {
        const hb = $('hdrSilentBtn');
        const isSil = !!s.silentMode;
        const isMutedOnly = !isSil && !s.sound;
        hb.classList.toggle('active', isSil || isMutedOnly);
        hb.classList.toggle('is-silent', isSil);
        hb.classList.toggle('is-muted', isMutedOnly);
        hb.classList.toggle('is-voice', !isSil && !isMutedOnly);
        hb.setAttribute('aria-pressed', String(isSil));
        if (isSil) {
          hb.textContent = '🤫 いま：声なし';
          hb.title = 'いまは声なし（無音）です。タップで「声あり」に戻します';
        } else if (isMutedOnly) {
          hb.textContent = '🔇 いま：音OFF';
          hb.title = 'いまは音OFFです。タップで「声なし」または🔊で「声あり」にします';
        } else {
          hb.textContent = '🔊 いま：声あり';
          hb.title = 'いまは声あり（音声ON）です。タップで「声なし」に切り替えます';
        }
      }
      $('setSpeed').textContent = `🗣️ 読み上げ速度: ${SPEEDS[s.speedIdx]}x`;
      $('setCud').textContent = `🎨 色覚サポート: ${s.cud ? 'ON' : 'OFF'}`;
      $('setCud').classList.toggle('active', s.cud);
      $('setReduce').textContent = `🐢 動き軽減: ${s.reduce ? 'ON' : 'OFF'}`;
      $('setReduce').classList.toggle('active', s.reduce);
      $('setTheme').textContent = s.theme === 'dark' ? '🌙 テーマ: ダーク' : '☀️ テーマ: ライト';
      $('setTheme').classList.toggle('active', s.theme === 'dark');
      const isRo15 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
      $('setPersist').checked = isRo15 ? false : !!app.STORE.persist;
      $('setPersist').disabled = isRo15;
      if ($('btnFbSignIn') && isRo15) $('btnFbSignIn').disabled = true;
      $('btnToggleSlash').setAttribute('aria-pressed', String(!!s.slash));
      $('btnKbLayout').textContent = `配列: ${s.kbLayout}`;
      if ($('appVersionDetail')) $('appVersionDetail').textContent = window.EIGO_FLOW_VERSION;
      document.querySelectorAll('.app-ver-label').forEach((elVer) => { elVer.textContent = window.EIGO_FLOW_VERSION; });

      const clearedCnt = Object.values(app.DATA.missions).filter(x => x.cleared).length;
      const goal = s.dailyGoal || 15;
      $('hdrAlbum').textContent = String(clearedCnt);
      $('hdrStreak').textContent = `🔥 連続 ${app.DATA.stats.streakDays || 0}日 | 今日 ${app.DATA.stats.todayCount || 0}/${goal}`;
      $('stStreak').textContent = `${app.DATA.stats.streakDays || 0}日`;
      $('stToday').textContent = `${app.DATA.stats.todayCount || 0}/${goal}`;
      $('stAlbum').textContent = `${clearedCnt}/${ALL_MISSIONS.length}`;
      $('stBestWpm').textContent = String(app.DATA.stats.bestWpm || 0);
      $('homeUnitDoneTxt').textContent = `達成 ${clearedCnt}/${ALL_MISSIONS.length}`;
      $('storageBadge').textContent = (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__)
        ? '🔒 確認モード（保存なし）'
        : (!rawStore.persistent ? 'メモリのみ' : (app.STORE.persist ? '端末内保存 ON' : '保存 OFF'));
      $('tsvCountBadge').textContent = `登録 ${app.STORE.custom.length}問`;

      document.querySelectorAll('[data-sc-step]').forEach(b => {
        b.setAttribute('aria-pressed', String(Number(b.dataset.scStep) === app.homeScoreStep));
      });
      if ($('homeStepDesc')) $('homeStepDesc').textContent = STEP_META[app.homeScoreStep].desc;

      ['e5', 'e4', 'e3'].forEach(cid => {
        const bKey = app.homeScoreStep === 1 ? cid : `${cid}_s${app.homeScoreStep}`;
        const b = (app.DATA.scoreBest && app.DATA.scoreBest[bKey]) || { coins: 0, count: 0 };
        const c = SCORE_COURSES[cid];
        const elB = $('best' + cid.toUpperCase());
        if (elB) {
          if (b.count > 0) {
            const diff = b.coins - c.target;
            elB.textContent = diff >= 0 ? `👑 ${b.count}個 (+${diff.toLocaleString()}お得)` : `ベスト: ${b.count}個 (${b.coins.toLocaleString()}🪙)`;
          } else {
            elB.textContent = 'ベスト: 未挑戦';
          }
        }
      });
      renderHeaderProfileSelect();
      updateDojoKbVisibilityUI();
      app.updateScoreKbVisibilityUI();
      app.updateKumonHomeCard();
      updateKumonKbVisibilityUI();
    }

    function updateDojoKbVisibilityUI() {
      const wrap = $('djKbWrap');
      const btn = $('btnDjKbToggle');
      if (wrap) wrap.hidden = !app.dojoKbVisible;
      if (btn) btn.textContent = `⌨️ 画面キーボード: ${app.dojoKbVisible ? 'ON' : 'OFF'}`;
    }

    function renderHome() {
      if (window.EigoFlowQuestionTotals && typeof window.EigoFlowQuestionTotals.compute === 'function') {
        try { window.EigoFlowQuestionTotals.compute(app.DATA, (app.DATA && app.DATA.kumon), getTodayStr()); } catch (_) {}
      }
      applySettingsUI();
      if (typeof app.updateTodayBestCard === 'function') app.updateTodayBestCard();
      if (typeof app.updateEikenHomeBadge === 'function') app.updateEikenHomeBadge();
      if (typeof app.updateShunkanHomeBadge === 'function') app.updateShunkanHomeBadge();
      if (typeof app.updateG5HomeBadge === 'function') app.updateG5HomeBadge();
      if (typeof app.updateAiHomeBadge === 'function') app.updateAiHomeBadge();
      if (typeof app.updateKfHomeBadge === 'function') app.updateKfHomeBadge();
      if (typeof app.p35SyncStreakShield === 'function') app.p35SyncStreakShield();
      if (typeof app.renderGrade3SprintCard === 'function') app.renderGrade3SprintCard();
      if (window.EigoFlowQuestionTotals && typeof window.EigoFlowQuestionTotals.syncHomeRecordCounts === 'function') {
        setTimeout(() => { try { window.EigoFlowQuestionTotals.syncHomeRecordCounts(app.DATA, (app.DATA && app.DATA.kumon), getTodayStr()); } catch (_) {} }, 0);
      }
      document.querySelectorAll('[data-hmode]').forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.hmode === app.homeMode));
      });
      const grid = $('unitGrid');
      grid.replaceChildren();
      UNITS.forEach(u => {
        const done = u.missions.filter(m => app.DATA.missions[m.id] && app.DATA.missions[m.id].cleared).length;
        const clean = u.missions.filter(m => app.DATA.missions[m.id] && app.DATA.missions[m.id].hintFree).length;
        const ek = UNIT_EIKEN_MAP[u.code] || '5';
        grid.appendChild(el('button', {
          type: 'button', class: 'unit-card',
          onclick: () => {
            sfx.tap();
            startPlay({
              missions: u.missions.map(m => MISSION_BY_ID[m.id]),
              mode: app.homeMode, school: false, mute: false,
              seed: Math.floor(Math.random() * 99999) + 1,
              label: `${u.grade}｜${u.title}`
            });
          }
        },
          el('div', { class: 'between' },
            el('span', { class: 'badge' }, `${u.grade}・英検${ek}級`),
            el('span', { class: 'badge muted' }, `コード ${u.code}`)
          ),
          el('h3', null, u.title),
          el('p', { class: 'sub', style: 'margin:0;font-size:0.8rem;' }, u.goal),
          el('div', { class: 'unit-foot' },
            el('span', { style: 'color:var(--ok);' }, `達成 ${done}/3` + (clean === 3 ? ' ★自力制覇' : '')),
            el('span', { style: 'color:var(--primary);' }, 'はじめる →')
          )
        ));
      });
    }

    function applyHomeFocusMode(simpleMode) {
      const vh = $('viewHome');
      if (!vh) return;
      vh.classList.toggle('home-extra-hidden', !!simpleMode);
      if ($('btnHomeModeSimple')) $('btnHomeModeSimple').classList.toggle('primary', !!simpleMode);
      if ($('btnHomeModeAll')) $('btnHomeModeAll').classList.toggle('primary', !simpleMode);
    }

    // =========================================================================
    // AI COACH & FRONTEND HUB delegated to js/app-ai-coach.js

    function bindAll() {
      document.querySelectorAll('[data-close]').forEach(b => {
        b.addEventListener('click', () => closeDlg(b.dataset.close));
      });

      // Header Navigation & Profile Switcher
      $('btnBrandHome').addEventListener('click', () => { renderHome(); showView('viewHome'); });
      function toggleSilentMode(forceVal) {
        const next = typeof forceVal === 'boolean' ? forceVal : !(app.DATA.settings.silentMode || !app.DATA.settings.sound);
        app.DATA.settings.silentMode = next;
        if (next) {
          app.DATA.settings.sound = false;
          stopSpeech();
        } else {
          app.DATA.settings.sound = true;
          app.DATA.settings.audioConsent = true;
        }
        saveData(); applySettingsUI(); updateDojoAudioBanner();
        if (typeof app.renderGrade3SprintCard === 'function') app.renderGrade3SprintCard();
        if ($('viewKumon') && !$('viewKumon').hidden && $('kmMapWrap') && !$('kmMapWrap').hidden && typeof app.renderKumonMap === 'function') app.renderKumonMap();
        toast(next ? '🤫「声なし（無音）」に切り替えました（音は出ません）' : '🔊「声あり」に切り替えました（英語音声ON）');
      }
      window.toggleEigoFlowSilentMode = toggleSilentMode;
      $('hdrSoundBtn').addEventListener('click', () => {
        app.DATA.settings.sound = !app.DATA.settings.sound;
        if (app.DATA.settings.sound) {
          app.DATA.settings.audioConsent = true;
          app.DATA.settings.silentMode = false;
        } else {
          stopSpeech();
        }
        saveData(); applySettingsUI(); updateDojoAudioBanner();
        if (typeof app.renderGrade3SprintCard === 'function') app.renderGrade3SprintCard();
        if ($('viewKumon') && !$('viewKumon').hidden && $('kmMapWrap') && !$('kmMapWrap').hidden && typeof app.renderKumonMap === 'function') app.renderKumonMap();
        toast(app.DATA.settings.sound ? '🔊 英語音声・効果音 ON' : '🔇 ミュートにしました');
      });
      if ($('hdrSilentBtn')) {
        $('hdrSilentBtn').addEventListener('click', () => toggleSilentMode());
      }
      app.bindDialogEvents();

      $('hdrProfileSel').addEventListener('change', e => switchProfile(e.target.value));
      $('btnQuickAddProf').addEventListener('click', () => {
        $('quickAddPop').hidden = false;
        $('quickAddInput').value = '';
        $('quickAddInput').focus();
      });
      $('btnQuickAddCancel').addEventListener('click', () => { $('quickAddPop').hidden = true; });
      $('btnQuickAddOk').addEventListener('click', () => {
        addNewProfile($('quickAddInput').value);
        $('quickAddPop').hidden = true;
      });
      $('quickAddInput').addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); $('btnQuickAddOk').click(); }
        if (e.key === 'Escape') { $('quickAddPop').hidden = true; }
      });

      app.bindScoreEvents();
      app.bindKumonRunEvents();
      if ($('setGeminiKey')) {
        $('setGeminiKey').value = getGeminiKey();
        $('btnSaveGeminiKey').addEventListener('click', () => {
          const v = $('setGeminiKey').value.trim();
          if (v) {
            const ok = setGeminiKey(v);
            toast(ok ? 'Gemini APIキーを保存しました' : 'この環境ではAPIキーを保存できませんでした');
          }
        });
        $('btnClearGeminiKey').addEventListener('click', () => {
          clearGeminiKey();
          $('setGeminiKey').value = '';
          toast('Gemini APIキーを削除しました');
        });
      }
      app.bindEikenEvents();
      app.bindShunkanEvents();
      app.bindG5TalkEvents();
      // Secondary Full-Sentence Dojo Launchers
      document.querySelectorAll('[data-quick-eiken]').forEach(btn => {
        btn.addEventListener('click', () => {
          sfx.tap();
          launchDojoPreset(btn.dataset.quickEiken, '5', 'auto');
        });
      });
      $('btnHomeDojoSmart').addEventListener('click', () => {
        sfx.tap();
        launchDojoPreset('smart', '5', 'auto');
      });

      document.querySelectorAll('[data-hmode]').forEach(b => b.addEventListener('click', () => {
        app.homeMode = b.dataset.hmode;
        renderHome();
      }));

      $('btnDailyFive').addEventListener('click', () => {
        sfx.tap();
        const due = dueMissions().slice(0, 2);
        const fresh = ALL_MISSIONS.filter(m => !(app.DATA.missions[m.id] && app.DATA.missions[m.id].cleared));
        const mix = [...due, ...fresh.slice(0, 3 - due.length)];
        const queue = mix.length ? mix : shuffleWith(ALL_MISSIONS).slice(0, 3);
        startPlay({
          missions: queue, mode: app.homeMode, school: false, mute: false,
          seed: Math.floor(Math.random() * 99999) + 1, label: 'きょうの5分ミッション'
        });
      });

      $('btnHomeCodeGo').addEventListener('click', () => launchLessonFromCode($('homeCodeInput').value));
      $('homeCodeInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnHomeCodeGo').click(); });

      app.bindPlayDojoEvents();
      $('btnKbLayout').addEventListener('click', () => {
        app.DATA.settings.kbLayout = app.DATA.settings.kbLayout === 'JIS' ? 'US' : 'JIS';
        saveData(); applySettingsUI();
        app.rebuildDojoKeyboards();
        app.rebuildScoreKb();
      });

      // TSV Importer
      $('btnTsvSample').addEventListener('click', () => {
        $('tsvArea').value = [
          'She practices the flute every day.\t彼女は毎日フルートを練習します。\tpractices,every\tpractice:練習する / flute:フルート\tevery day:毎日\t主語がSheなので三単現のsをつける。',
          'Did you enjoy the music festival last weekend?\t先週末の音楽祭を楽しみましたか。\tDid,enjoy,last\tenjoy:楽しむ / festival:祭り\tlast weekend:先週末\t過去の疑問文は Did + 主語 + 動詞の原形。'
        ].join('\n');
      });

      $('btnTsvImport').addEventListener('click', () => {
        const raw = $('tsvArea').value.trim();
        if (!raw) { toast('TSVテキストを入力してください'); return; }
        let added = 0;
        raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach((line, i) => {
          const cols = line.split('\t').map(c => c.trim());
          if (cols.length < 2 || !cols[0] || !cols[1]) return;
          const [en, ja, fRaw, vocab, idiom, grammar] = cols;
          const focus = fRaw
            ? fRaw.split(',').map(x => x.trim()).filter(Boolean)
            : (en.match(/[a-zA-Z0-9'-]+/g) || []).filter(w => w.length >= 3).slice(0, 3);
          app.STORE.custom.push({
            id: `c_${Date.now()}_${i}`, unit: 'CUSTOM', eiken: '5', en, ja, focus,
            vocab: vocab || '-', idiom: idiom || '-', grammar: grammar || 'カスタム登録文'
          });
          added++;
        });
        saveData();
        applySettingsUI();
        $('tsvArea').value = '';
        toast(`${added}件のカスタム問題を追加しました`);
      });

      $('btnTsvClear').addEventListener('click', e => {
        armConfirm(e.currentTarget, 'もう一度押してカスタム削除', () => {
          app.STORE.custom = [];
          saveData();
          applySettingsUI();
          toast('カスタム問題をすべて削除しました');
        });
      });

      // Settings, Multi-Save & JSON Restore Events
      $('setSound').addEventListener('click', () => { app.DATA.settings.sound = !app.DATA.settings.sound; saveData(); applySettingsUI(); updateDojoAudioBanner(); });
      $('setSpeed').addEventListener('click', () => { app.DATA.settings.speedIdx = (app.DATA.settings.speedIdx + 1) % SPEEDS.length; saveData(); applySettingsUI(); });
      $('setCud').addEventListener('click', () => {
        app.DATA.settings.cud = !app.DATA.settings.cud;
        saveData(); applySettingsUI();
        app.redrawTownIfVisible();
      });
      $('setReduce').addEventListener('click', () => { app.DATA.settings.reduce = !app.DATA.settings.reduce; saveData(); applySettingsUI(); });
      $('setTheme').addEventListener('click', () => { app.DATA.settings.theme = app.DATA.settings.theme === 'dark' ? 'light' : 'dark'; saveData(); applySettingsUI(); });
      $('setPersist').addEventListener('change', e => {
        app.STORE.persist = e.target.checked;
        rawStore.set(app.STORE.persist ? 'on' : 'off', PERSIST_PREF_KEY);
        if (app.STORE.persist) {
          saveData();
          toast('端末への自動保存をONにしました');
        } else {
          toast('自動保存をOFFにしました（既存データは下の「消去」ボタンから削除できます）');
        }
        applySettingsUI();
      });

      $('btnAddProfDlg').addEventListener('click', () => {
        addNewProfile($('newProfNameInput').value);
        $('newProfNameInput').value = '';
      });

      const showTransferStatus = (msg, isError) => {
        const st = $('transferInlineStatus');
        if (!st) return;
        st.textContent = msg;
        st.classList.toggle('is-error', !!isError);
        st.classList.toggle('is-ok', !isError);
        st.hidden = false;
      };

      $('btnExportCode').addEventListener('click', () => {
        const box = $('backupArea');
        box.value = encodeBackup({
          schema: SCHEMA, name: app.DATA.name, stats: app.DATA.stats,
          missions: app.DATA.missions, dojo: app.DATA.dojo, keyStats: app.DATA.keyStats, awards: app.DATA.awards,
          scoreBest: app.DATA.scoreBest, kumon: app.DATA.kumon, custom: app.STORE.custom
        });
        box.select();
        showTransferStatus('✅ 引き継ぎコードを作成しました。コピーして受け取る端末の②に貼り付けてください。', false);
        toast('引き継ぎコードを作成しました（合格ロード・スコア・瞬間英作文も収録）');
      });

      $('btnImportCode').addEventListener('click', () => {
        const rawCode = ($('backupArea') && $('backupArea').value || '').trim();
        if (!rawCode) {
          showTransferStatus('⚠️ 引き継ぎコードが空欄です。送る端末で作成したコード（RTU1.〜）を上の欄に貼り付けてから押してください。', true);
          try { $('backupArea').focus(); } catch (_) {}
          return;
        }
        try {
          const parsed = decodeBackup(rawCode);
          if (!parsed || typeof parsed !== 'object') throw new Error('invalid');
          const curId = app.STORE.activeProfileId;
          const keepSet = app.DATA.settings;
          const merged = Object.assign({}, parsed, { id: curId, settings: keepSet });
          let keptOldNotice = false;
          if (!parsed.kumon) { merged.kumon = app.DATA.kumon; keptOldNotice = true; }
          if (!parsed.scoreBest) { merged.scoreBest = app.DATA.scoreBest; keptOldNotice = true; }
          app.STORE.profiles[curId] = sanitizeProfile(merged, curId, app.DATA.name);
          if (Array.isArray(parsed.custom) && parsed.custom.length) app.STORE.custom = parsed.custom;
          syncActiveProfileRef();
          saveData();
          onProfileChanged();
          const okMsg = keptOldNotice
            ? '✅ 旧形式コードを読み込みました（合格ロード・スコア記録は上書きせず保持しました）'
            : '✅ 引き継ぎコードを読み込みました（この端末の記録を置き換えました）';
          showTransferStatus(okMsg, false);
          toast(okMsg);
        } catch (e) {
          showTransferStatus('⚠️ コードの形式が正しくありません。先頭の「RTU1.」から末尾まで途切れず貼り付けてください。', true);
          toast('コードの形式が正しくありません');
        }
      });

      $('btnExportJson').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(app.STORE, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = el('a', { href: url, download: `relay-town-v2-backup-${getTodayStr()}.json` });
        a.click();
        URL.revokeObjectURL(url);
        toast('JSONファイルを保存しました');
      });

      $('btnImportJson').addEventListener('click', () => $('importJsonInput').click());
      $('importJsonInput').addEventListener('change', e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ''));
            if (!parsed || typeof parsed !== 'object') throw new Error('invalid');
            const keepPersist = app.STORE.persist;
            app.STORE = migrateStore(parsed);
            app.STORE.persist = keepPersist;
            syncActiveProfileRef();
            saveData();
            onProfileChanged();
            toast('📂 JSONファイルからデータを復元しました！');
          } catch (err) {
            toast('⚠️ JSONファイルの読み込みに失敗しました');
          } finally {
            e.target.value = '';
          }
        };
        reader.readAsText(file, 'utf-8');
      });

      window.forceEigoFlowUpdate = async () => {
        toast('🔄 最新版を確認・更新しています...');
        try {
          if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) await reg.update();
          }
        } catch (_) {}
        try {
          if (typeof caches !== 'undefined' && caches.keys) {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          }
        } catch (_) {}
        setTimeout(() => { try { location.reload(); } catch (_) {} }, 250);
      };
      if ($('btnAppForceUpdate')) {
        $('btnAppForceUpdate').addEventListener('click', () => window.forceEigoFlowUpdate());
      }

      $('btnResetAll').addEventListener('click', () => {
        const keepName = (app.DATA && app.DATA.name) || '現在のセーブ';
        const desc = $('confirmResetDesc');
        if (desc) {
          desc.textContent = `「${keepName}」の学習履歴・連続日数・進捗が消去されます。他のセーブデータと設定は残ります。この操作は元に戻せません。`;
        }
        openDlg('dlgConfirmReset');
      });
      if ($('btnCancelResetAll')) {
        $('btnCancelResetAll').addEventListener('click', () => closeDlg('dlgConfirmReset'));
      }
      if ($('btnDoResetAll')) {
        $('btnDoResetAll').addEventListener('click', () => {
          const curId = app.STORE.activeProfileId;
          const keepName = app.DATA.name;
          const keepSet = { ...app.DATA.settings };
          app.STORE.profiles[curId] = createBlankProfile(curId, keepName);
          app.STORE.profiles[curId].settings = keepSet;
          syncActiveProfileRef();
          saveData();
          closeDlg('dlgConfirmReset');
          onProfileChanged();
          toast(`「${keepName}」の学習記録を消去しました`);
        });
      }

      // Audio Consent Dialog
      $('btnAudioOk').addEventListener('click', () => {
        app.DATA.settings.audioConsent = true;
        saveData();
        closeDlg('dlgAudio');
        updateDojoAudioBanner();
        if (app.pendingSpeak) {
          speakNow(app.pendingSpeak.texts, app.pendingSpeak.rateOverride);
          app.pendingSpeak = null;
        }
      });
      $('btnAudioNo').addEventListener('click', () => {
        app.DATA.settings.sound = false;
        app.pendingSpeak = null;
        saveData();
        applySettingsUI();
        updateDojoAudioBanner();
        closeDlg('dlgAudio');
        toast('音なしモードに設定しました（文字で全問遊べます）');
      });

      // Global Keyboard Shortcuts (Conflict-Free with Touch Input Bridges!)
      window.addEventListener('keydown', e => {
        const ae = document.activeElement;
        const tag = ae ? ae.tagName : '';
        const aid = ae ? ae.id : '';
        const isTypingBridge = aid === 'djTouchInput' || aid === 'prodTouchInput' || aid === 'miniTouchInput' || aid === 'scTouchInput' || aid === 'kmTouchInput' || aid === 'kmAnswerInput';
        const inOtherField = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') && !isTypingBridge;
        if (inOtherField) return;

        if (app.handleScoreKeydown(e, isTypingBridge)) return;
        if (app.handleKumonKeydown(e, aid, isTypingBridge)) return;
        if (app.handlePlayDojoKeydown(e, isTypingBridge)) return;
      });



      // Home Simple/All Toggle & Kotoba Flow
      $('btnHomeModeSimple').addEventListener('click', () => { sfx.tap(); applyHomeFocusMode(true); });
      $('btnHomeModeAll').addEventListener('click', () => { sfx.tap(); applyHomeFocusMode(false); });
      app.bindKotobaFlowEvents();

      app.bindAiCoachEvents();

      document.addEventListener('visibilitychange', () => { if (document.hidden) stopSpeech(); });
      window.addEventListener('pagehide', stopSpeech);
      window.addEventListener('hashchange', checkHashLaunch);
    }

    function checkHashLaunch() {
      if (location.hash.startsWith('#ai_sync=')) {
        const p = new URLSearchParams(location.hash.slice(1));
        const syncCode = p.get('ai_sync');
        if (syncCode && typeof applyAiSyncPayload === 'function') {
          renderHome();
          openAiCoach('bridge');
          const res = applyAiSyncPayload(syncCode);
          $('aiBridgeImportStatus').textContent = res.message;
          try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
          return true;
        }
      }
      if (window.EigoFlowEntryHubs && typeof window.EigoFlowEntryHubs.handleHashRoute === 'function') {
        if (window.EigoFlowEntryHubs.handleHashRoute(location.hash)) return true;
      }
      if (!location.hash.startsWith('#lesson=')) return false;
      const p = new URLSearchParams(location.hash.slice(1));
      const code = p.get('lesson');
      const seed = p.get('seed');
      if (code) return launchLessonFromCode(code, seed);
      return false;
    }


    return {
      dueMissions,
      renderHeaderProfileSelect,
      applySettingsUI,
      updateDojoKbVisibilityUI,
      renderHome,
      applyHomeFocusMode,
      bindAll,
      checkHashLaunch
    };
  }

  global.EigoFlowHomeBind = { create };
})(window);

// 役割: 単語5段階練習（Kotoba Flow）とドット絵144種ごほうび図鑑のロジック・UIを制御する
// 公開する関数: window.EigoFlowKotobaFlow (create, updateKfHomeBadge, renderKfGallery, renderKfLobby, openKotobaFlow, startKotobaFlowStage, loadKotobaFlowQuestion, redrawKfTiles, submitKfTyping, isKfActive, bindKotobaFlowEvents)
// 依存先: window.EIGO_FLOW_PIXEL_ART, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      KUMON_UNITS, $, el, saveData, recordStudyActivity, sfx,
      stopSpeech, requestSpeak, showView, renderHome, kfGetCategories,
      kmNormalizeForEval, kmAnalyzeAnswerDiff, kmRecordMistakeLog,
      kmState, kmSyllabifyWord, p104RecordFsrs, p109RenderKfStockTip
    } = app;

    // KOTOBA FLOW ENGINE (5-STEP SMALL-STEP VOCAB + 16x16 PIXEL ART REWARD)
    // =========================================================================
    const KF_LEVELS = [
      { lv: 1, name: 'Lv.1 覚える（英→日 4択）', desc: '時間無制限で意味と音を確認しよう！', badge: '🌱 段階1/5：覚える' },
      { lv: 2, name: 'Lv.2 無制限で確認（日→英 4択）', desc: '時間無制限で正しい英単語を選ぶ', badge: '🌿 段階2/5：無制限確認' },
      { lv: 3, name: 'Lv.3 即答・文字タイル', desc: 'テンポよく並べてスペルと即答力を定着', badge: '⚡ 段階3/5：即答定着' },
      { lv: 4, name: 'Lv.4 文の中で使う（ヒント入力）', desc: '例文（対応語）と頭文字ヒントで入力', badge: '📝 段階4/5：文で使う' },
      { lv: 5, name: 'Lv.5 期限復習・完全定着', desc: 'ノーヒント自力スペル＆復習サイクル仕上げ', badge: '👑 段階5/5：完全定着' }
    ];

    // 8 charming 12x12 pixel-art patterns (compact palette strings)
    // =========================================================================
    // ANTFLOW RASTER.JS + ARTS.JS PIXEL ART ENGINE (144 VECTOR-TO-PIXEL ARTS)
    // =========================================================================
    const EMPTY_KF_RASTER = { total: 0, list: [], byId: {}, themes: ['すべて'], HEX: [], getArt: () => null };
    function getKfRaster() {
      const r = (typeof window !== 'undefined' && window.EIGO_FLOW_PIXEL_ART) || (typeof globalThis !== 'undefined' && globalThis.EIGO_FLOW_PIXEL_ART);
      return (r && Array.isArray(r.list) && r.list.length > 0) ? r : EMPTY_KF_RASTER;
    }
    const KF_RASTER = getKfRaster();
    let KF = null;
    let kfGalleryTheme = 'すべて';
    let kfGalleryPage = 0;
    const KF_GAL_PAGE_SIZE = 24;

    function kfUnlockedCount(ks) {
      const raster = getKfRaster();
      const map = (ks && ks.kfArts) || {};
      let c = 0;
      for (let i = 0; i < raster.list.length; i++) {
        if (map[raster.list[i].id]) c++;
      }
      return c;
    }


    function kfPickStageArt(cat, level) {
      const raster = getKfRaster();
      if (!raster.list.length || !raster.total) {
        return { id: 'fallback_art', artId: 0, orderIdx: 0, name: 'ドット絵', theme: '' };
      }
      const ks = kmState();
      const map = ks.kfArts || {};
      const baseIdx = ((cat.catIdx || 0) * 5 + Math.max(0, (level || 1) - 1)) % raster.total;
      const primary = raster.list[baseIdx] || raster.list[0];
      if (!map[primary.id]) return primary;
      // If already unlocked, offer the next still-locked raster.js art so every clear expands the gallery!
      const nextLocked = raster.list.find(a => !map[a.id]);
      return nextLocked || primary;
    }

    function kfDrawPixelArt(canvas, artMeta, revealRatio) {
      const raster = getKfRaster();
      if (!canvas || !artMeta || !artMeta.artId) return;
      const art = raster.getArt(artMeta.artId);
      if (!art) return;
      if (canvas.width !== art.W) canvas.width = art.W;
      if (canvas.height !== art.H) canvas.height = art.H;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, art.W, art.H);

      const pixels = [];
      for (let y = 0; y < art.H; y++) {
        const rowOff = y * art.W;
        for (let x = 0; x < art.W; x++) {
          const c = art.grid[rowOff + x];
          if (c >= 0) pixels.push(x, y, c);
        }
      }
      const totalPx = pixels.length / 3;
      const ratio = Math.max(0, Math.min(1, revealRatio));
      const showCnt = Math.round(totalPx * ratio);

      // Silhouette for unrevealed pixels
      if (showCnt < totalPx) {
        ctx.fillStyle = ratio === 0 ? '#cbd5e1' : '#e2e8f0';
        for (let i = showCnt * 3; i < pixels.length; i += 3) {
          ctx.fillRect(pixels[i], pixels[i + 1], 1, 1);
        }
      }
      // Revealed colored pixels
      for (let i = 0; i < showCnt * 3; i += 3) {
        ctx.fillStyle = KF_RASTER.HEX[pixels[i + 2]] || '#94a3b8';
        ctx.fillRect(pixels[i], pixels[i + 1], 1, 1);
      }
    }

    function kfOpenArtPreview(artMeta) {
      const modal = $('kfArtPreviewModal');
      if (!modal || !artMeta) return;
      const art = KF_RASTER.getArt(artMeta.artId);
      if ($('kfPrevTheme')) $('kfPrevTheme').textContent = artMeta.theme;
      if ($('kfPrevTitle')) $('kfPrevTitle').textContent = `No.${artMeta.orderIdx + 1} ${artMeta.name}`;
      if ($('kfPrevSize') && art) $('kfPrevSize').textContent = `${art.W}×${art.H} ドット`;
      kfDrawPixelArt($('kfPrevCanvas'), artMeta, 1);
      modal.hidden = false;
    }

    function updateKfHomeBadge() {
      const ks = kmState();
      const cnt = kfUnlockedCount(ks);
      if ($('kfHomeArtBadge')) $('kfHomeArtBadge').textContent = `🎨 ドット絵 ${cnt} / ${KF_RASTER.total} 完成`;
      if ($('kfArtBadge')) $('kfArtBadge').textContent = `🎨 ${cnt} / ${KF_RASTER.total} 完成`;
    }

    function renderKfGallery() {
      const ks = kmState();
      const map = ks.kfArts || {};
      const unlockedCnt = kfUnlockedCount(ks);

      // Theme filter chips
      const bar = $('kfArtFilterBar');
      if (bar) {
        bar.replaceChildren();
        KF_RASTER.themes.forEach(th => {
          let cnt = KF_RASTER.total;
          if (th === '解放済み') cnt = unlockedCnt;
          else if (th !== 'すべて') cnt = KF_RASTER.list.filter(a => a.theme === th).length;
          const b = el('button', {
            type: 'button',
            class: 'kf-art-chip' + (kfGalleryTheme === th ? ' active' : '')
          }, `${th} (${cnt})`);
          b.addEventListener('click', () => {
            kfGalleryTheme = th;
            kfGalleryPage = 0;
            renderKfGallery();
          });
          bar.appendChild(b);
        });
      }

      const raster = getKfRaster();
      const totalArts = raster.total || raster.list.length || 0;
      // Filter list
      let filtered = raster.list;
      if (kfGalleryTheme === '解放済み') {
        filtered = raster.list.filter(a => !!map[a.id]);
      } else if (kfGalleryTheme !== 'すべて') {
        filtered = raster.list.filter(a => a.theme === kfGalleryTheme);
      }

      const totalPages = Math.max(1, Math.ceil(filtered.length / KF_GAL_PAGE_SIZE));
      if (kfGalleryPage >= totalPages) kfGalleryPage = totalPages - 1;
      if (kfGalleryPage < 0) kfGalleryPage = 0;

      const slice = filtered.slice(kfGalleryPage * KF_GAL_PAGE_SIZE, (kfGalleryPage + 1) * KF_GAL_PAGE_SIZE);
      if ($('kfGalleryCountText')) {
        $('kfGalleryCountText').textContent = totalArts > 0
          ? `ごほうび図鑑 解放済み ${unlockedCnt} / ${totalArts} 種`
          : 'ごほうび図鑑（データ読み込み中）';
      }
      if ($('kfNextUnlockHint')) {
        const rem = Math.max(0, totalArts - unlockedCnt);
        if (totalArts <= 0) {
          $('kfNextUnlockHint').textContent = '🎨 図鑑データを読み込み中です（再読み込みすると144種が表示されます）';
        } else if (rem > 0) {
          $('kfNextUnlockHint').textContent = `🎁 あと1ステージで解放（残り ${rem} 種）`;
        } else {
          $('kfNextUnlockHint').textContent = `👑 全${totalArts}種コンプリート達成！すごい！`;
        }
      }

      const gal = $('kfArtGallery');
      if (gal) {
        gal.replaceChildren();
        if (slice.length === 0) {
          gal.appendChild(el('div', { class: 'sub', style: 'grid-column:1/-1;padding:16px;text-align:center;' },
            'まだ解放されたドット絵はありません。ステージを1つクリアすると最初の1枚が完成します！'));
        } else {
          slice.forEach(artMeta => {
            const unlocked = !!map[artMeta.id];
            const cv = document.createElement('canvas');
            cv.className = 'kf-pixel-canvas kf-art-thumb';
            kfDrawPixelArt(cv, artMeta, unlocked ? 1 : 0);
            const item = el('div', { class: 'kf-art-item' + (unlocked ? ' unlocked' : '') },
              cv,
              el('div', { style: 'margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' },
                unlocked ? artMeta.name : `❓ No.${artMeta.orderIdx + 1}`)
            );
            if (unlocked) {
              item.title = `${artMeta.name}（${artMeta.theme}）をタップして拡大`;
              item.addEventListener('click', () => kfOpenArtPreview(artMeta));
            }
            gal.appendChild(item);
          });
        }
      }

      const pager = $('kfArtPager');
      if (pager) {
        pager.hidden = totalPages <= 1;
        if ($('kfGalPageInfo')) $('kfGalPageInfo').textContent = `${kfGalleryPage + 1} / ${totalPages} ページ`;
        if ($('btnKfGalPrev')) $('btnKfGalPrev').disabled = kfGalleryPage <= 0;
        if ($('btnKfGalNext')) $('btnKfGalNext').disabled = kfGalleryPage >= totalPages - 1;
      }
    }

    let kfLastAutoGrade = '';
    const kfManualByGrade = {};

    function getKfTargetGrade(ks) {
      return String((ks && ks.targetGrade) || (app.DATA && app.DATA.settings && app.DATA.settings.homeTargetGrade) || '5');
    }

    function pickDefaultKfCat(cats, targetG) {
      const savedId = kfManualByGrade[targetG];
      if (savedId) {
        const hit = cats.find(c => c.id === savedId);
        if (hit) return hit;
      }
      return cats.find(c => String(c.grade) === targetG) || cats[0] || null;
    }

    function renderKfLobby() {
      const ks = kmState();
      const cats = kfGetCategories();
      const sel = $('kfCatSelect');
      const targetG = getKfTargetGrade(ks);
      let needAutoPick = kfLastAutoGrade !== targetG;
      if (sel && sel.options.length !== cats.length) {
        sel.replaceChildren();
        cats.forEach(c => sel.appendChild(el('option', { value: c.id }, c.name)));
        needAutoPick = true;
      }
      if (sel && needAutoPick && cats.length) {
        const defCat = pickDefaultKfCat(cats, targetG);
        if (defCat) sel.value = defCat.id;
        kfLastAutoGrade = targetG;
      }
      const curCat = cats.find(c => c.id === (sel ? sel.value : '')) || pickDefaultKfCat(cats, targetG);
      if (!curCat) return;

      const clearedLvs = [1, 2, 3, 4, 5].filter(lv => !!ks.kfCleared[`${curCat.id}_lv${lv}`]);
      const recLv = [1, 2, 3, 4, 5].find(lv => !ks.kfCleared[`${curCat.id}_lv${lv}`]) || 5;
      const recInfo = KF_LEVELS[recLv - 1] || KF_LEVELS[0];

      // Phase 558 (#65): ロビー最上部に「▶ 次はこれ」主ボタン1本＋進捗のみを配置
      const kfNextBox = $('kfNextMainBox');
      if (kfNextBox) {
        kfNextBox.replaceChildren(
          el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;margin-bottom:8px;' },
            el('strong', { style: 'font-size:0.86rem;color:#065f46;' }, `⭐ いまのステージ：${curCat.name}`),
            el('span', { class: 'badge ok', style: 'font-size:0.76rem;' }, `達成 ${clearedLvs.length} / 5 レベル（全${curCat.items.length}語）`)
          ),
          el('button', {
            type: 'button',
            id: 'btnKfNextMain',
            class: 'btn primary',
            style: 'width:100%;min-height:48px;font-weight:900;font-size:0.96rem;',
            onclick: () => startKotobaFlowStage(curCat, recLv)
          }, `▶ 次はこれ：${curCat.name}（${recInfo.name}）`),
          el('div', { style: 'font-size:0.76rem;color:#475569;margin-top:6px;' }, recInfo.desc || '1セットからそのまま練習を始められます')
        );
      }
      if ($('kfCatProgressText')) {
        const vrMix = global.EigoFlowVocabRevenge;
        const covPct = Math.round((clearedLvs.length / 5) * 100);
        const mix = (vrMix && typeof vrMix.computeLevelMixProfile === 'function')
          ? vrMix.computeLevelMixProfile(covPct)
          : null;
        const mixNote = mix ? ` ｜ ${mix.label}（Lv.1〜2 ${Math.round(mix.lv12Ratio * 100)}%）` : '';
        $('kfCatProgressText').textContent = `このステージの達成：${clearedLvs.length} / 5 レベル（収録 ${curCat.items.length}語）${mixNote}`;
        // #692: Always show full two-phase policy (pass-fast -> full-score mastery) + current stage
        const policyInfo = (vrMix && typeof vrMix.getStudyPrioritySteps === 'function')
          ? vrMix.getStudyPrioritySteps(covPct)
          : { phase: covPct >= 70 ? 'mastery' : 'pass_fast' };
        const phaseStageLabel = policyInfo.phase === 'mastery'
          ? '満点仕上げ段階（Lv.3〜5強化）'
          : '合格点狙い段階（Lv.1〜2重点）';
        let policyBanner = $('kfStudyPolicyBanner');
        if (!policyBanner && $('kfCatProgressText').parentNode && typeof document !== 'undefined') {
          policyBanner = el('div', {
            id: 'kfStudyPolicyBanner',
            class: 'p692-study-policy-banner',
            style: 'margin-top:6px;padding:6px 10px;border-radius:10px;background:#f0f9ff;border:1px solid #bae6fd;color:#0c4a6e;font-size:0.78rem;font-weight:700;line-height:1.45;'
          });
          $('kfCatProgressText').parentNode.insertBefore(policyBanner, $('kfCatProgressText').nextSibling);
        }
        if (policyBanner) {
          policyBanner.textContent = `🧭 学習の方針：まず合格点を最速で。届いたら満点を目指して仕上げます（いま：${phaseStageLabel}）`;
        }
      }

      const grid = $('kfLevelGrid');
      if (grid) {
        grid.replaceChildren();
        KF_LEVELS.forEach(info => {
          const isDone = !!ks.kfCleared[`${curCat.id}_lv${info.lv}`];
          const isRec = info.lv === recLv && !isDone;
          const isAhead = !isDone && info.lv > recLv;
          const aheadNoteEl = isAhead ? el('div', { class: 'p487-ahead-note', style: 'font-size:0.74rem;color:#b45309;font-weight:700;margin-top:4px;display:none;' }, '⚠️ 先取り（まだ覚えていない単語が出ます）— もう1回タップで開始') : null;
          const card = el('button', {
            type: 'button',
            class: 'kf-lv-card' + (isDone ? ' done' : (isRec ? ' rec' : (isAhead ? ' p487-ahead' : ''))),
            style: isAhead ? 'opacity:0.78;' : ''
          },
            el('div', { class: 'between', style: 'margin-bottom:4px;' },
              el('strong', { style: 'font-size:0.95rem;' }, info.name),
              el('span', { class: 'badge ' + (isDone ? 'ok' : (isRec ? 'warn' : '')) }, isDone ? '✅ クリア' : (isRec ? '▶ 次はこれ' : (isAhead ? '🔒 先取り' : info.badge)))
            ),
            el('div', { class: 'sub', style: 'font-size:0.78rem;' }, info.desc),
            aheadNoteEl
          );
          card.addEventListener('click', () => {
            if (isAhead && card.dataset.aheadConfirm !== '1') {
              card.dataset.aheadConfirm = '1';
              card.style.opacity = '1';
              if (aheadNoteEl) aheadNoteEl.style.display = 'block';
              return;
            }
            startKotobaFlowStage(curCat, info.lv);
          });
          grid.appendChild(card);
        });
        // Phase 403 (#666): 1-Minute Vocab Time Attack (20-word batch, <=2s sort animation, 3-round loop)
        if (global.EigoFlowVocabTimeAttack && typeof global.EigoFlowVocabTimeAttack.openTimeAttackModal === 'function' && grid.parentNode) {
          let taBtn = $('btnOpenVocabTimeAttack');
          const bestTa = (ks.vocabTimeAttackBest && ks.vocabTimeAttackBest[curCat.id]) ? Number(ks.vocabTimeAttackBest[curCat.id]) : 0;
          if (!taBtn) {
            taBtn = el('button', {
              id: 'btnOpenVocabTimeAttack',
              type: 'button',
              class: 'btn soft',
              style: 'width:100%;min-height:48px;margin-top:10px;border:2px solid #fb923c;background:#fff7ed;color:#9a3412;font-weight:900;font-size:0.9rem;'
            });
            grid.parentNode.insertBefore(taBtn, grid.nextSibling);
          }
          taBtn.textContent = bestTa > 0
            ? `⚡ 1分間単語タイムアタック（20問・仕訳＆特訓3周｜ベスト ${bestTa}点）`
            : '⚡ 1分間単語タイムアタック（20問・2秒仕訳＆特訓3周）';
          taBtn.onclick = () => {
            const gradePool = cats.filter(c => c.grade === curCat.grade).flatMap(c => c.items || []);
            global.EigoFlowVocabTimeAttack.openTimeAttackModal({
              category: curCat,
              allPool: gradePool.length ? gradePool : (curCat.items || []),
              soundAllowed: () => !(app.DATA && app.DATA.settings && app.DATA.settings.silentMode),
              speakNow: requestSpeak,
              sfx,
              kmState,
              saveData
            });
          };
        }
      }

      renderKfGallery();
      updateKfHomeBadge();
    }

    function syncKfBridgeHeader127(isBridge) {
      const viewEl = (typeof document !== 'undefined' && typeof document.getElementById === 'function') ? document.getElementById('viewKotobaFlow') : $('viewKotobaFlow');
      if (!viewEl) return;
      if (viewEl.dataset) viewEl.dataset.kfBridgeMode = isBridge ? '1' : '0';
      const h2 = (typeof viewEl.querySelector === 'function') ? viewEl.querySelector('h2') : null;
      if (h2) h2.textContent = isBridge ? '📖 連動長文 ①単語（次：②構文解説 → ⑤長文）' : '📚 単語トレーニング（5段階練習・全単語帳）';
    }

    function openKotobaFlow(autoStartLv1) {
      syncKfBridgeHeader127(false);
      showView('viewKotobaFlow');
      $('kfLobby').hidden = false;
      $('kfPlay').hidden = true;
      $('kfClear').hidden = true;
      if ($('kfStagesSection')) $('kfStagesSection').hidden = false;
      if ($('kfGallerySection')) $('kfGallerySection').hidden = true;
      renderKfLobby();
      if (autoStartLv1) {
        const cats = kfGetCategories();
        const sel = $('kfCatSelect');
        const chosen = cats.find(c => c.id === (sel ? sel.value : '')) || pickDefaultKfCat(cats, getKfTargetGrade(kmState()));
        if (chosen) startKotobaFlowStage(chosen, 1);
      }
    }

    function kfBuildMiniKb() {
      const box = $('kfMiniKb');
      if (!box || box.children.length > 0) return;
      ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].forEach(rowStr => {
        const r = el('div', { class: 'row', style: 'gap:4px;justify-content:center;' });
        [...rowStr].forEach(ch => {
          const b = el('button', { type: 'button', class: 'btn xs', style: 'min-width:28px;padding:6px 4px;font-weight:800;' }, ch);
          b.addEventListener('click', () => {
            const inp = $('kfTypeInput');
            if (inp && !inp.disabled) { inp.value += ch; inp.focus(); }
          });
          r.appendChild(b);
        });
        box.appendChild(r);
      });
      const rLast = el('div', { class: 'row', style: 'gap:6px;justify-content:center;' });
      const sp = el('button', { type: 'button', class: 'btn xs', style: 'min-width:90px;' }, 'Space');
      sp.addEventListener('click', () => { const inp = $('kfTypeInput'); if (inp && !inp.disabled) inp.value += ' '; });
      const bs = el('button', { type: 'button', class: 'btn xs' }, '⌫ 消す');
      bs.addEventListener('click', () => { const inp = $('kfTypeInput'); if (inp && !inp.disabled) inp.value = inp.value.slice(0, -1); });
      rLast.appendChild(sp); rLast.appendChild(bs);
      box.appendChild(rLast);
    }

    function p487ShowRevengeNotice(msg) {
      if (typeof document === 'undefined') return;
      ['kfLobby', 'kfPlay'].forEach(hostId => {
        const host = $(hostId);
        if (!host) return;
        let banner = host.querySelector('.p487-revenge-notice');
        if (!msg) { if (banner) banner.remove(); return; }
        if (!banner) {
          banner = el('div', { class: 'p487-revenge-notice', style: 'margin:0 0 8px;padding:7px 10px;border-radius:10px;background:#f0f9ff;border:1px solid #7dd3fc;color:#0c4a6e;font-size:0.8rem;font-weight:800;' });
          host.insertBefore(banner, host.firstChild);
        }
        banner.textContent = msg;
      });
    }

    function startKotobaFlowRevenge(grade) {
      const vr = global.EigoFlowVocabRevenge;
      const ks = kmState();
      const g = String(grade || '3');
      const built = vr && typeof vr.getVocabWeakQueue === 'function' ? vr.getVocabWeakQueue(ks, g, { batchSize: 6 }) : { queue: [] };
      if (!built.queue || !built.queue.length) {
        p487ShowRevengeNotice('✨ 単語の苦手は今ありません。通常の単語練習に進みます');
        return false;
      }
      const totalWeak = Number(built.totalWeak || built.queue.length);
      p487ShowRevengeNotice('🔥 単語リベンジ（' + totalWeak + '語）— 苦手な単語から先に出題します');
      const avgStage = built.queue.reduce((acc, w) => acc + (Number(w._stage) || 1), 0) / built.queue.length;
      const lv = Math.max(1, Math.min(3, Math.round(avgStage)));
      const revCat = { id: 'vocab_revenge_' + g, grade: g, name: '🔥 ' + g + '級 単語リベンジ（' + totalWeak + '語）', items: built.queue, _isRevenge: true };
      startKotobaFlowStage(revCat, lv);
      return true;
    }

    function startKotobaFlowStage(cat, level) {
      // #631: Preserve canonical category learning order (unmastered first in bank order, then mastered)
      const ksOrder = (typeof kmState === 'function' ? kmState() : {}) || {};
      const kmMap = (ksOrder.kotobaMastery && typeof ksOrder.kotobaMastery === 'object') ? ksOrder.kotobaMastery : {};
      const unmasteredOrdered = [];
      const masteredOrdered = [];
      const rawItems = Array.isArray(cat.items) ? cat.items : [];
      for (let i = 0; i < rawItems.length; i++) {
        const w = rawItems[i];
        const key = String((w && w.en) || '').trim().toLowerCase();
        const curLv = Number(kmMap[key]) || 0;
        if (curLv >= level) masteredOrdered.push(w);
        else unmasteredOrdered.push(w);
      }
      const orderedPool = unmasteredOrdered.concat(masteredOrdered);
      // #646 / #124: Regular rounds stay 12 words; reading-bridge Lv.1 allows up to 30 words to cover passage vocabulary
      const isBridgeLv1_604 = !!(cat && String(cat.id || '').startsWith('bridge_') && Number(level) === 1);
      const sessionWords = orderedPool.slice(0, isBridgeLv1_604 ? Math.min(30, orderedPool.length) : Math.min(12, orderedPool.length));
      const art = kfPickStageArt(cat, level);
      const initField = level === 1 ? 'ja' : 'en';
      KF = {
        cat, level, art,
        allPool: cat.items,
        queue: sessionWords.map(w => ({ ...w, _isRetry: false })),
        totalOrig: sessionWords.length,
        solvedCnt: 0,
        firstTryOk: 0,
        missedWords: {},
        recentCorrectValues: [],
        seenCorrectSet: new Set(),
        distractorUseCount: Object.create(null),
        sessionTargetSet: new Set(sessionWords.map(w => w[initField]).filter(Boolean)),
        idx: 0,
        combo: 0,
        maxCombo: 0,
        answered: false,
        isRevenge: !!(cat && cat._isRevenge),
        qStartAt: Date.now(),
        tileChars: [],
        tilePicked: [],
        autoTimer: null
      };
      $('kfLobby').hidden = true;
      $('kfClear').hidden = true;
      $('kfPlay').hidden = false;
      const isBridge127 = !!(cat && String(cat.id || '').startsWith('bridge_'));
      syncKfBridgeHeader127(isBridge127);
      $('kfPlayLevelBadge').textContent = `${isBridge127 ? '📖 連動長文 ①単語｜' : '🎨 絵あわせ単語｜'}${KF_LEVELS[level - 1].name}`;
      if (typeof window !== 'undefined' && window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.renderForView === 'function') {
        const sub496 = (cat && String(cat.id || '').startsWith('bridge_')) ? 'kotoba_bridge' : (Number(level) === 1 ? 'kotoba_lv1' : 'kotoba_lv2');
        try { window.EigoFlowStageReadingGuide.renderForView('viewKotobaFlow', { subStage: sub496 }); } catch (_) {}
      }
      kfBuildMiniKb();
      loadKotobaFlowQuestion();
    }

    function isKfWordKnown113(ks, q) {
      if (!ks || !q || !q.en) return false;
      const key = String(q.en).trim().toLowerCase();
      if (!key) return false;
      if (ks.kotobaMastery && Number(ks.kotobaMastery[key]) >= 1) return true;
      if (ks.g5VocabDone && ks.g5VocabDone[key]) return true;
      const fc = ks.fsrsMap && ks.fsrsMap['wf:' + key];
      if (fc && Number(fc.reps) >= 1 && (Number(fc.reps) - (Number(fc.lapses) || 0)) >= 1) return true;
      return false;
    }

    function isKfSentenceExampleValid125(sentEn, sentJa) {
      const en = String(sentEn || '').trim();
      const ja = String(sentJa || '').trim();
      if (!en || !ja) return false;
      if (/\s\/\s/.test(en) || /\s\/\s/.test(ja)) return false;
      if (/^We try to\s+(?:a|an|the|my|your|our|his|her|their|this|that|these|those|some|any|many|much|bad|good|new|old|big|small|high|low|heavy|hard|easy|fast|slow|in|on|at|to|for|with|by|from|of|about|after|before|during|under|over|very|too|so|more|most|be)\b/i.test(en)) return false;
      if (/[^うくすつぬふむゆるぐずぶぷ]ようにしている/.test(ja)) return false;
      const inner128 = ja.replace(/^今日は/, ''); if (/(?:[。、！？!?A-Za-z]|[はが]|(?:です|ます|だ|た|ない|しい|上手|やさしい|優しい))[^。]{0,40}について話した/.test(inner128)) return false;
      if (/^We talked about\s+/i.test(en) && !/^We talked about\s+(?:a|an|the|my|your|our|his|her|their|this|that|these|those|some|many)\b/i.test(en) && !/\b(?:[a-z]{2,}s|people|children|men|women|music|water|money|time|weather|English|Japanese|math|science|history|soccer|tennis|baseball)\s+today\.$/i.test(en)) return false;
      return /^[A-Z"']/.test(en) && /[.!?]$/.test(en) && en.split(/\s+/).length >= 3;
    }

    const KF_NATURAL_SENTENCE_MAP_128 = {
      family: { en: 'I love my family very much.', ja: '私は家族がとても大好きです。' },
      father: { en: 'My father cooks dinner on Sundays.', ja: '私の父は日曜日に夕食を作ります。' },
      mother: { en: 'My mother likes to read mystery books.', ja: '私の母はミステリー小説を読むのが好きです。' },
      parent: { en: 'My parents live in Tokyo.', ja: '私の両親は東京に住んでいます。' },
      sister: { en: 'My older sister plays the piano well.', ja: '私の姉はピアノを上手に弾きます。' },
      brother: { en: 'My little brother likes soccer.', ja: '私の弟はサッカーが好きです。' },
      grandfather: { en: 'My grandfather walks in the park every morning.', ja: '私の祖父は毎朝公園を散歩します。' },
      grandmother: { en: 'My grandmother makes delicious curry.', ja: '私の祖母はおいしいカレーを作ります。' },
      uncle: { en: 'My uncle lives near the station.', ja: '私のおじは駅の近くに住んでいます。' },
      aunt: { en: 'My aunt teaches English at school.', ja: '私のおばは学校で英語を教えています。' },
      cousin: { en: 'My cousin came to our house yesterday.', ja: '私のいとこが昨日家に来ました。' },
      baby: { en: 'The baby is sleeping in the room.', ja: 'その赤ちゃんは部屋で眠っています。' },
      friend: { en: 'I went to the park with my friend.', ja: '私は友だちと公園へ行きました。' }
    };

    function buildKfSentenceExample113(q) {
      const enWord = String((q && q.en) || '').trim();
      const jaWord = String((q && q.ja) || '').trim();
      const fallback = {
        en: '',
        ja: ''
      };
      const rawEx = String((q && (q.ex || q.example || q.sentence)) || '').trim();
      const rawExJa = String((q && (q.exJa || q.exampleJa)) || '').trim();
      const exApi = (typeof window !== 'undefined' && window.EigoFlowVocabExample && typeof window.EigoFlowVocabExample.getExample === 'function')
        ? window.EigoFlowVocabExample
        : null;
      const exObj = exApi ? exApi.getExample(enWord, jaWord) : null;
      const lowWord128 = enWord.toLowerCase();
      const curated128 = KF_NATURAL_SENTENCE_MAP_128[lowWord128] || null;
      const note128 = (!rawExJa && exObj && exObj.jaIsNote && exObj.ja) ? String(exObj.ja).trim() : '';
      const rawObjJa128 = (exObj && exObj.ja && !exObj.jaIsNote) ? String(exObj.ja).trim() : '';
      let sentEn = rawEx || (exObj && exObj.hasExample !== false && exObj.en ? String(exObj.en).trim() : '');
      let sentJa = rawExJa || rawObjJa128;
      const looksLikeSentence = (s) => /^[A-Z"']/.test(s) && /[.!?]$/.test(s) && s.split(/\s+/).length >= 3;
      const hasSlashFrag = (s) => /\s\/\s/.test(String(s || ''));
      const isCleanJaNoun128 = (j) => !!j && j.length <= 14 && !/[。、！？!?（）()「」『』：:→←A-Za-z0-9はが]/.test(j) && !/(?:です|ます|だ|た|ない|しい|いる|ある|する|なる|できる|上手|得意|苦手|やさしい|優しい)$/.test(j);
      const isCleanEnNoun128 = (e) => /^(?:a|an|the|my|your|our|his|her|their|this|that|these|those|some|many)\b/i.test(e) || /(?:[a-z]{2,}s|people|children|men|women|music|water|money|time|weather|English|Japanese|math|science|history|soccer|tennis|baseball)$/i.test(e);

      if (sentEn && (!looksLikeSentence(sentEn) || hasSlashFrag(sentEn) || (exObj && exObj.isCollocation && !rawEx))) {
        const enParts = sentEn.split(/\s*\/\s*/).map((s) => s.replace(/[.!?]+$/, '').trim()).filter(Boolean);
        const jaParts = sentJa.split(/\s*\/\s*/).map((s) => s.replace(/。$/, '').trim()).filter(Boolean);
        let pickedIdx = enParts.findIndex((p) => !/\b[AB]\b|[〜~]/.test(p));
        if (pickedIdx < 0) pickedIdx = 0;
        const phraseEn = enParts[pickedIdx] || '';
        const phraseJa = jaParts[pickedIdx] || jaParts[0] || '';
        const lowerPhrase = phraseEn ? (/^(?:Japanese|English|Japan|America|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|I\b)/.test(phraseEn) ? phraseEn : (phraseEn.charAt(0).toLowerCase() + phraseEn.slice(1))) : '';
        const hasPlaceholder = !phraseEn || /\b[AB]\b|[〜~\/]/.test(phraseEn) || /[〜~\/]/.test(phraseJa);
        const pos = (exApi && typeof exApi.detectPos === 'function') ? exApi.detectPos(enWord, jaWord) : '';
        const nonVerbHead = /^(?:a|an|the|my|your|our|his|her|their|this|that|these|those|some|any|many|much|bad|good|new|old|big|small|high|low|heavy|hard|easy|fast|slow|in|on|at|to|for|with|by|from|of|about|after|before|during|under|over|very|too|so|more|most|be)\b/i;
        const detHead = /^(?:a|an|the|my|your|our|his|her|their)\b/i;
        const prepHead = /^(?:in|on|at|to|for|with|by|from|of|about|after|before|during|under|over|very|too|so|more|most)\b/i;
        const isJaVerb = !!phraseJa && phraseJa.length <= 18 && !/[。、！？!?A-Za-z0-9]/.test(phraseJa) && /[うくすつぬふむゆるぐずぶぷ]$/.test(phraseJa) && !/(?:だ|です)$/.test(phraseJa) && !/[・]/.test(phraseJa);
        const isVerbLike = !hasPlaceholder && !nonVerbHead.test(lowerPhrase) && isJaVerb && phraseEn.split(/\s+/).length >= 2 && (pos === 'verb' || !pos);
        const isNounLike = !hasPlaceholder && isCleanJaNoun128(phraseJa) && !prepHead.test(lowerPhrase) && isCleanEnNoun128(lowerPhrase) && (detHead.test(lowerPhrase) || pos === 'noun');

        if (isVerbLike) {
          sentEn = `We try to ${lowerPhrase}.`;
          sentJa = `私たちは${phraseJa}ようにしている。`;
        } else if (isNounLike) {
          sentEn = `We talked about ${lowerPhrase} today.`;
          sentJa = `今日は${phraseJa}について話した。`;
        } else if (curated128) {
          sentEn = curated128.en;
          sentJa = curated128.ja;
        } else if (!hasPlaceholder && isCleanJaNoun128(phraseJa)) {
          sentEn = phraseEn;
          sentJa = phraseJa;
        } else {
          sentEn = fallback.en;
          sentJa = fallback.ja;
        }
      }
      if (!sentEn) {
        sentEn = curated128 ? curated128.en : fallback.en;
        sentJa = curated128 ? curated128.ja : fallback.ja;
      }
      if (sentEn && !sentJa) {
        sentJa = `（「${enWord}」＝${jaWord} を使った例文）`;
      }
      if (!sentEn) {
        return { en: '', ja: '', note: note128 };
      }
      if (!isKfSentenceExampleValid125(sentEn, sentJa)) {
        return curated128 ? { en: curated128.en, ja: curated128.ja, note: note128 } : { en: '', ja: '', note: note128 };
      }
      return { en: sentEn, ja: sentJa, note: note128 };
    }

    function hideKfLv1Preview113() {
      const box = $('kfLv1PreviewBox');
      if (box) box.hidden = true;
    }

    function renderKfWrongExample725(q) {
      const fb = $('kfFeedback');
      let box = $('kfExampleBox');
      if (!q) {
        if (box) { box.hidden = true; box.textContent = ''; }
        return false;
      }
      const ex725 = buildKfSentenceExample113(q);
      if (!ex725 || !ex725.en) {
        if (box) { box.hidden = true; box.textContent = ''; }
        return false;
      }
      if (!box && fb && fb.parentNode && typeof fb.parentNode.insertBefore === 'function' && typeof document !== 'undefined' && typeof document.createElement === 'function') {
        box = document.createElement('div');
        box.id = 'kfExampleBox';
        box.className = 'p725-kf-example';
        fb.parentNode.insertBefore(box, fb.nextSibling || null);
      }
      if (!box) return false;
      box.hidden = false;
      box.textContent = ex725.ja ? `💬 例文：${ex725.en}（${ex725.ja}）` : `💬 例文：${ex725.en}`;
      return true;
    }

    function renderKfLv1Preview113(q, retryPrefix, stagePrefix) {
      const grid = $('kfChoiceGrid');
      if (grid) grid.hidden = true;
      if ($('btnKfIdk')) $('btnKfIdk').hidden = true;
      $('kfPromptLabel').textContent = retryPrefix + stagePrefix + '👀 まずは意味と例文を覚えよう！';
      $('kfPromptMain').textContent = q.en;
      $('kfSyllableHint').textContent = (typeof kmSyllabifyWord === 'function') ? kmSyllabifyWord(q.en) : '';
      requestSpeak(q.en, 0.9);
      const ex113 = buildKfSentenceExample113(q);
      let box = $('kfLv1PreviewBox');
      if (!box && grid && grid.parentNode) {
        box = el('div', {
          id: 'kfLv1PreviewBox',
          class: 'p495-lv1-preview-box',
          style: 'margin-top:10px;padding:14px;border-radius:14px;background:#f0f9ff;border:1.5px solid #7dd3fc;text-align:center;'
        });
        grid.parentNode.insertBefore(box, grid);
      }
      if (!box) {
        q._lv1Previewed113 = true;
        renderKfChoices(q, 'ja');
        return;
      }
      box.hidden = false;
      const btnConfirm = el('button', {
        id: 'btnKfLv1Confirm',
        type: 'button',
        class: 'btn primary',
        style: 'width:100%;min-height:48px;margin-top:12px;font-weight:900;font-size:0.95rem;'
      }, '✅ 覚えた → 意味を確認する');
      btnConfirm.addEventListener('click', () => {
        if (!KF) return;
        sfx.tap();
        q._lv1Previewed113 = true;
        KF.qStartAt = Date.now();
        box.hidden = true;
        $('kfPromptLabel').textContent = retryPrefix + stagePrefix + 'この英語の意味を選ぼう！';
        renderKfChoices(q, 'ja');
      });
      const exBox172 = (ex113.en || ex113.note)
        ? el('div', { class: 'p495-preview-ex', style: 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#ffffff;border:1px solid #bae6fd;text-align:left;' },
            ex113.en ? el('div', { class: 'p495-preview-ex-en', style: 'font-size:0.86rem;font-weight:800;color:#0f172a;line-height:1.45;' }, `💬 例文：${ex113.en}`) : null,
            (ex113.en && ex113.ja) ? el('div', { class: 'p495-preview-ex-ja', style: 'font-size:0.78rem;font-weight:700;color:#475569;margin-top:3px;line-height:1.4;' }, ex113.ja) : null,
            ex113.note ? el('div', { class: 'p503-preview-note', style: ex113.en ? 'font-size:0.74rem;font-weight:700;color:#0369a1;margin-top:6px;padding-top:5px;border-top:1px dashed #cbd5e1;line-height:1.4;' : 'font-size:0.74rem;font-weight:700;color:#0369a1;line-height:1.4;' }, `💡 ポイント：${ex113.note}`) : null
          )
        : null;
      box.replaceChildren(
        el('div', { class: 'p495-preview-meaning', style: 'font-size:1.15rem;font-weight:900;color:#0f766e;' }, `📖 意味：${q.ja}`),
        exBox172,
        btnConfirm
      );
    }

    function loadKotobaFlowQuestion() {
      if (!KF) return;
      if (KF.autoTimer) { clearTimeout(KF.autoTimer); KF.autoTimer = null; }
      if (KF.idx >= KF.queue.length) { finishKotobaFlowStage(); return; }

      const q = KF.queue[KF.idx];
      KF.answered = false;
      KF.needFixChoice = false;
      KF.qStartAt = Date.now();
      hideKfLv1Preview113();
      const oldSkipFix = $('btnKfSkipFix');
      if (oldSkipFix && typeof oldSkipFix.remove === 'function') oldSkipFix.remove();
      if ($('kfPlay') && $('kfPlay').classList && typeof $('kfPlay').classList.remove === 'function') $('kfPlay').classList.remove('kf-answered');
      const ratio = KF.solvedCnt / Math.max(1, KF.totalOrig);
      kfDrawPixelArt($('kfArtCanvas'), KF.art, ratio);
      $('kfArtTitle').textContent = `${(KF.art && KF.art.name) || 'ドット絵'}（${Math.round(ratio * 100)}%）`;
      const remWords = Math.max(0, KF.totalOrig - KF.solvedCnt);
      const isRo720 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
      $('kfProgText').textContent = isRo720
        ? `🔒 確認モード ${KF.solvedCnt} / ${KF.totalOrig} 語（記録は保存されません）`
        : (q._isRetry
          ? `習得 ${KF.solvedCnt} / ${KF.totalOrig} 語（あと${remWords}語・再出題）`
          : `習得 ${KF.solvedCnt} / ${KF.totalOrig} 語（あと${remWords}語）`);
      if ($('kfComboBadge')) {
        $('kfComboBadge').textContent = KF.combo >= 2 ? `🔥 ${KF.combo}連続正解` : '';
        $('kfComboBadge').hidden = KF.combo < 2;
      }
      $('kfLiveCombo').textContent = KF.combo >= 2 ? `🔥 ${KF.combo} 連続正解！` : '';
      $('kfFeedback').textContent = '';
      renderKfWrongExample725(null);
      if (typeof p109RenderKfStockTip === 'function') p109RenderKfStockTip('');
      $('btnKfNext').hidden = true;
      $('btnKfNext').disabled = false;

      $('kfChoiceGrid').hidden = true;
      if ($('btnKfIdk')) { $('btnKfIdk').hidden = true; $('btnKfIdk').disabled = false; }
      $('kfTileWrap').hidden = true;
      $('kfTypeWrap').hidden = true;

      const lv = KF.level;
      const hideAudioBeforeAns638 = (lv === 2);
      if ($('btnKfSpeak')) $('btnKfSpeak').hidden = hideAudioBeforeAns638;
      if ($('btnKfSlow')) $('btnKfSlow').hidden = hideAudioBeforeAns638;
      const retryPrefix = q._isRetry ? '🔁 もう一度（さっきの単語）｜' : '';
      const vr470 = global.EigoFlowVocabRevenge;
      const stNum470 = (vr470 && typeof vr470.getWordStage === 'function') ? vr470.getWordStage(kmState(), q) : lv;
      const stMeta470 = (vr470 && typeof vr470.getStageMeta === 'function') ? vr470.getStageMeta(stNum470) : null;
      const stagePrefix470 = (KF.isRevenge ? '🔥 単語リベンジ｜' : '') + (stMeta470 ? (stMeta470.badge + '｜') : '');
      const ctxPrompt470 = (lv >= 3 && vr470 && typeof vr470.buildContextBlankPrompt === 'function') ? vr470.buildContextBlankPrompt(q) : '';
      if (lv === 1) {
        const needsPreview113 = !q._isRetry && !KF.isRevenge && !q._lv1Previewed113 && !isKfWordKnown113(kmState(), q);
        if (needsPreview113) {
          renderKfLv1Preview113(q, retryPrefix, stagePrefix470);
        } else {
          $('kfPromptLabel').textContent = retryPrefix + stagePrefix470 + 'この英語の意味を選ぼう！';
          $('kfPromptMain').textContent = q.en;
          $('kfSyllableHint').textContent = (typeof kmSyllabifyWord === 'function') ? kmSyllabifyWord(q.en) : '';
          requestSpeak(q.en, 0.9);
          renderKfChoices(q, 'ja');
        }
      } else if (lv === 2) {
        $('kfPromptLabel').textContent = retryPrefix + 'Lv.2：この意味の英単語を選ぼう！';
        $('kfPromptMain').textContent = q.ja;
        $('kfSyllableHint').textContent = '';
        renderKfChoices(q, 'en');
      } else if (lv === 3) {
        $('kfPromptLabel').textContent = retryPrefix + 'Lv.3：文字タイルをタップしてスペルを組み立てよう！';
        $('kfPromptMain').textContent = q.ja;
        $('kfSyllableHint').textContent = `${q.en.replace(/\s+/g, '').length}文字`;
        requestSpeak(q.en, 0.9);
        renderKfTiles(q);
      } else {
        $('kfPromptLabel').textContent = retryPrefix + (lv === 4 ? 'Lv.4：ヒントを見て英単語を打とう！' : 'Lv.5：ノーヒントで英単語を打とう！');
        $('kfPromptMain').textContent = q.ja;
        let lv4CtxLine = ctxPrompt470 || '';
        if (lv === 4 && !lv4CtxLine && typeof window !== 'undefined' && window.EigoFlowVocabExample && typeof window.EigoFlowVocabExample.getExample === 'function') {
          const ex699 = window.EigoFlowVocabExample.getExample(q.en, q.ja || '');
          const esc699 = String(q.en || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          if (ex699 && ex699.hasExample !== false && ex699.en && esc699 && new RegExp('\\b' + esc699 + '\\b', 'i').test(ex699.en)) {
            const masked699 = ex699.en.replace(new RegExp('\\b' + esc699 + '\\b', 'i'), '_____');
            lv4CtxLine = ex699.isCollocation ? `表現例: ${masked699}` : `例文: ${masked699}`;
          }
        }
        const sylHint699 = (lv === 4 && typeof kmSyllabifyWord === 'function') ? `発音リズム: ${kmSyllabifyWord(q.en)}` : '';
        $('kfSyllableHint').textContent = lv === 4
          ? [lv4CtxLine, sylHint699].filter(Boolean).join(' ／ ')
          : '';
        if (lv === 4) requestSpeak(q.en, 0.9);
        $('kfTypeWrap').hidden = false;
        const cleanTarget = q.en.trim();
        $('kfTypeHint').textContent = lv === 4
          ? [...cleanTarget].map((ch, idx) => (ch === ' ' ? '  ' : (idx === 0 || idx === cleanTarget.length - 1 ? ch : '_'))).join(' ')
          : `${cleanTarget.length}文字（見本なし）`;
        const inp = $('kfTypeInput');
        inp.disabled = false;
        inp.value = '';
        $('btnKfTypeSubmit').disabled = false;
        setTimeout(() => { try { inp.focus(); } catch (_) {} }, 40);
      }
    }

    function p265Shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function p265PickKfDistractors(allPool, q, field, kfState) {
      const recent2 = new Set(((kfState && kfState.recentCorrectValues) || []).slice(-2));
      const seenCorrect = (kfState && kfState.seenCorrectSet) || new Set();
      const sessionTargets = (kfState && kfState.sessionTargetSet) || new Set();
      const useCount = (kfState && kfState.distractorUseCount) || Object.create(null);

      const seenVal = new Set([q[field]]);
      const uniquePool = [];
      for (const item of (allPool || [])) {
        if (!item || item.en === q.en || !item[field] || seenVal.has(item[field])) continue;
        seenVal.add(item[field]);
        uniquePool.push(item);
      }

      const nonRecent = uniquePool.filter(x => !recent2.has(x[field]));
      const tier1 = p265Shuffle(nonRecent.filter(x => !seenCorrect.has(x[field]) && !sessionTargets.has(x[field]) && (useCount[x[field]] || 0) === 0));
      const tier2 = p265Shuffle(nonRecent.filter(x => !seenCorrect.has(x[field]) && (useCount[x[field]] || 0) === 0));
      const tier3 = p265Shuffle(nonRecent.filter(x => (useCount[x[field]] || 0) < 1));
      const tier4 = nonRecent.slice().sort((a, b) => (useCount[a[field]] || 0) - (useCount[b[field]] || 0));
      const tier5 = p265Shuffle(uniquePool.filter(x => recent2.has(x[field])));

      const picked = [];
      const pickedVals = new Set();
      for (const list of [tier1, tier2, tier3, tier4, tier5]) {
        for (const item of list) {
          if (picked.length >= 3) break;
          if (pickedVals.has(item[field])) continue;
          pickedVals.add(item[field]);
          picked.push(item);
        }
        if (picked.length >= 3) break;
      }
      if (kfState && kfState.distractorUseCount) {
        for (const item of picked) {
          const val = item[field];
          kfState.distractorUseCount[val] = (kfState.distractorUseCount[val] || 0) + 1;
        }
      }
      return picked;
    }

    function renderKfChoices(q, field) {
      const grid = $('kfChoiceGrid');
      grid.hidden = false;
      grid.replaceChildren();
      const distractors = p265PickKfDistractors(KF.allPool, q, field, KF);
      const opts = p265Shuffle([q, ...distractors]);
      const idkBtn = $('btnKfIdk');
      opts.forEach(opt => {
        const btn = el('button', { type: 'button', class: 'kf-choice-btn' }, opt[field]);
        btn.addEventListener('click', () => {
          if (KF.answered) {
            if (KF.needFixChoice && opt.en === q.en) {
              KF.needFixChoice = false;
              sfx.ok();
              requestSpeak(q.en, 0.92);
              $('kfFeedback').style.color = '#15803d';
              $('kfFeedback').textContent = `✨ やり直しOK！${q.en} ＝ ${q.ja}｜次へ進もう！`;
              const remKf = Math.max(0, KF.totalOrig - KF.solvedCnt);
              $('btnKfNext').disabled = false;
              $('btnKfNext').textContent = `次の問題へ（${KF.solvedCnt}/${KF.totalOrig}語・あと${remKf}語）→`;
              const skipBtn = $('btnKfSkipFix');
              if (skipBtn && typeof skipBtn.remove === 'function') skipBtn.remove();
            }
            return;
          }
          const ok = (opt.en === q.en);
          btn.classList.add(ok ? 'ok' : 'ng');
          if (!ok) {
            Array.from(grid.children).forEach(b => { if (b.textContent === q[field]) b.classList.add('ok'); });
          }
          if (idkBtn) idkBtn.disabled = true;
          handleKotobaFlowResult(ok, opt[field], ok ? undefined : { chosenOpt: opt });
        });
        grid.appendChild(btn);
      });
      if (idkBtn) {
        idkBtn.hidden = false;
        idkBtn.disabled = false;
        idkBtn.onclick = () => {
          if (KF.answered) return;
          idkBtn.disabled = true;
          Array.from(grid.children).forEach(b => { if (b.textContent === q[field]) b.classList.add('ok'); });
          handleKotobaFlowResult(false, '分からない', { isIdk: true });
        };
      }
    }

    function renderKfTiles(q) {
      $('kfTileWrap').hidden = false;
      const letters = [...q.en.trim().toLowerCase()].filter(ch => ch !== ' ');
      const shuffled = letters.map((ch, idx) => ({ ch, idx }));
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      KF.tileTarget = letters.join('');
      KF.tileChars = shuffled;
      KF.tilePicked = [];
      redrawKfTiles();
    }

    function redrawKfTiles() {
      if (!KF) return;
      const slots = $('kfTileSlots');
      const pool = $('kfTilePool');
      const undoBtn = $('btnKfTileUndo');
      const subBtn = $('btnKfTileSubmit');
      slots.replaceChildren();
      pool.replaceChildren();
      const total = KF.tileTarget.length;
      const allFilled = KF.tilePicked.length === total;
      const builtNow = allFilled ? KF.tilePicked.map(p => p.ch).join('') : '';
      if (undoBtn) {
        undoBtn.hidden = KF.answered || KF.tilePicked.length === 0;
      }
      if (subBtn) {
        subBtn.hidden = KF.answered || !allFilled;
        subBtn.onclick = () => {
          if (KF.answered || KF.tilePicked.length !== total) return;
          const built = KF.tilePicked.map(p => p.ch).join('');
          handleKotobaFlowResult(built === KF.tileTarget, built);
        };
      }
      for (let i = 0; i < total; i++) {
        const pickedObj = KF.tilePicked[i];
        const s = el('button', { type: 'button', class: 'kf-slot' + (pickedObj ? ' filled' : '') }, pickedObj ? pickedObj.ch : '');
        if (pickedObj && !KF.answered) {
          s.addEventListener('click', () => {
            KF.tilePicked.splice(i, 1);
            sfx.tap();
            if ($('kfFeedback')) $('kfFeedback').textContent = '';
            redrawKfTiles();
          });
        }
        slots.appendChild(s);
      }
      const usedSet = new Set(KF.tilePicked.map(p => p.idx));
      KF.tileChars.forEach(item => {
        const b = el('button', { type: 'button', class: 'kf-tile', disabled: usedSet.has(item.idx) || KF.answered }, item.ch);
        b.addEventListener('click', () => {
          if (KF.answered || usedSet.has(item.idx)) return;
          sfx.tap();
          KF.tilePicked.push(item);
          redrawKfTiles();
        });
        pool.appendChild(b);
      });
    }

    function submitKfTyping() {
      if (!KF || KF.answered) return;
      const inp = $('kfTypeInput');
      const val = (inp ? inp.value : '').trim();
      if (!val) return;
      const q = KF.queue[KF.idx];
      const ok = kmNormalizeForEval(val) === kmNormalizeForEval(q.en);
      inp.disabled = true;
      $('btnKfTypeSubmit').disabled = true;
      handleKotobaFlowResult(ok, val);
    }

    function handleKotobaFlowResult(ok, userAns, opts) {
      if (!KF || KF.answered) return;
      KF.answered = true;
      const q = KF.queue[KF.idx];
      const trackField = KF.level === 1 ? 'ja' : 'en';
      if ($('btnKfSpeak')) $('btnKfSpeak').hidden = false;
      if ($('btnKfSlow')) $('btnKfSlow').hidden = false;
      if (q && q[trackField]) {
        if (Array.isArray(KF.recentCorrectValues)) KF.recentCorrectValues.push(q[trackField]);
        if (KF.seenCorrectSet) KF.seenCorrectSet.add(q[trackField]);
      }
      const ks = kmState();
      if (ok) {
        KF.combo++;
        KF.maxCombo = Math.max(KF.maxCombo, KF.combo);
        KF.solvedCnt++;
        if (!q._isRetry) KF.firstTryOk = (Number(KF.firstTryOk) || 0) + 1;
        sfx.ok();
        requestSpeak(q.en, 0.92);
        const ratio = KF.solvedCnt / Math.max(1, KF.totalOrig);
        kfDrawPixelArt($('kfArtCanvas'), KF.art, ratio);
        $('kfArtTitle').textContent = `${KF.art.name}（${Math.round(ratio * 100)}%）`;
        const remAfter = Math.max(0, KF.totalOrig - KF.solvedCnt);
        const isRo720Ok = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
        $('kfProgText').textContent = isRo720Ok
          ? `🔒 確認モード ${KF.solvedCnt} / ${KF.totalOrig} 語（記録は保存されません）`
          : `習得 ${KF.solvedCnt} / ${KF.totalOrig} 語（あと${remAfter}語）`;
        if ($('kfComboBadge')) {
          $('kfComboBadge').textContent = KF.combo >= 2 ? `🔥 ${KF.combo}連続正解` : '';
          $('kfComboBadge').hidden = KF.combo < 2;
        }
        $('kfLiveCombo').textContent = KF.combo >= 2 ? `🔥 ${KF.combo} 連続正解！` : '✨ ナイス！';
        $('kfFeedback').style.color = '#15803d';
        $('kfFeedback').textContent = `⭕ 正解！ ${q.en} ＝ ${q.ja}`;
        renderKfWrongExample725(null);
        if ($('kfPlay') && $('kfPlay').classList && typeof $('kfPlay').classList.add === 'function') $('kfPlay').classList.add('kf-answered');
        if ($('btnKfIdk')) $('btnKfIdk').hidden = true;
        if (typeof p109RenderKfStockTip === 'function') p109RenderKfStockTip(q.en);
        if (!isRo720Ok && KF.level >= 3 && q.grade === '5') {
          ks.g5VocabDone[q.en.toLowerCase()] = true;
        }
        const elapsed470 = Math.max(0, Date.now() - (Number(KF.qStartAt) || Date.now()));
        if (!isRo720Ok) {
          if (global.EigoFlowVocabRevenge && typeof global.EigoFlowVocabRevenge.recordVocabHit === 'function') {
            global.EigoFlowVocabRevenge.recordVocabHit(ks, q, { level: KF.level, isFirstTry: !q._isRetry, isRevenge: !!KF.isRevenge, timed: KF.level >= 2 && elapsed470 <= 5000, elapsedMs: elapsed470, inContext: KF.level >= 4, isReview: KF.level >= 5 });
          }
          p104RecordFsrs('wf:' + q.en.toLowerCase(), true, elapsed470, 5000, { domain: 'vocab', grade: q.grade || '5', label: q.en, siblingKey: 'word:' + q.en.toLowerCase() });
          recordStudyActivity(q.en.length, 0);
          saveData();
        }
        KF.autoTimer = setTimeout(() => {
          if (KF && KF.answered) { KF.idx++; loadKotobaFlowQuestion(); }
        }, 780);
      } else {
        KF.combo = 0;
        sfx.nudge();
        requestSpeak(q.en, 0.8);
        if ($('kfComboBadge')) {
          $('kfComboBadge').textContent = '';
          $('kfComboBadge').hidden = true;
        }
        $('kfLiveCombo').textContent = '';
        $('kfFeedback').style.color = '#b91c1c';
        const hasExBox725 = renderKfWrongExample725(q);
        const exText = q.ex || q.example || '';
        const exPart = (!hasExBox725 && exText) ? `（例: ${exText}）` : '';
        const chosenOpt616 = opts && opts.chosenOpt;
        const chosenDiff616 = (!opts || !opts.isIdk) && chosenOpt616 && chosenOpt616.en && chosenOpt616.ja
          ? (KF.level === 2
              ? `（選んだ「${chosenOpt616.en}」＝${chosenOpt616.ja}）`
              : `（選んだ「${chosenOpt616.ja}」＝${chosenOpt616.en}）`)
          : '';
        $('kfFeedback').textContent = (opts && opts.isIdk)
          ? `📖 ${q.en} ＝ ${q.ja}${exPart}｜まちがえた単語はあとでもう一度出るよ`
          : `💡 おしい！${q.en} ＝ ${q.ja}${chosenDiff616}${exPart}｜まちがえた単語はあとでもう一度出るよ`;
        if ($('kfPlay') && $('kfPlay').classList && typeof $('kfPlay').classList.add === 'function') $('kfPlay').classList.add('kf-answered');
        if ($('btnKfIdk')) $('btnKfIdk').hidden = true;
        if (typeof p109RenderKfStockTip === 'function') p109RenderKfStockTip(q.en);
        // Requeue at the end so learner always completes the pixel art!
        if (!q._isRetry && KF.missedWords) KF.missedWords[q.en] = true;
        if (global.EigoFlowVocabRevenge && typeof global.EigoFlowVocabRevenge.recordVocabMiss === 'function') {
          global.EigoFlowVocabRevenge.recordVocabMiss(ks, q, { level: KF.level, catId: KF.cat && KF.cat.id, isIdk: !!(opts && opts.isIdk) });
        }
        p104RecordFsrs('wf:' + q.en.toLowerCase(), false, 0, 0, { domain: 'vocab', grade: q.grade || '5', label: q.en, siblingKey: 'word:' + q.en.toLowerCase() });
        if (KF.queue.length < KF.totalOrig * 3) KF.queue.push({ ...q, _isRetry: true });
        if (typeof kmRecordMistakeLog === 'function' && KF.level >= 3) {
          kmRecordMistakeLog({
            mode: `コトバフロー Lv.${KF.level}`,
            unitId: KF.cat.id,
            grade: q.grade || '5',
            ja: q.ja,
            target: q.en,
            userAns: userAns || '(誤答)',
            analysis: kmAnalyzeAnswerDiff(userAns || '', q.en),
            usedHint: false
          });
          saveData();
        }
        const remKf507 = Math.max(0, KF.totalOrig - KF.solvedCnt);
        const normalNextLabel = `次の問題へ（${KF.solvedCnt}/${KF.totalOrig}語・あと${remKf507}語）→`;
        $('btnKfNext').hidden = false;
        if (KF.level <= 2) {
          KF.needFixChoice = true;
          $('btnKfNext').disabled = true;
          $('btnKfNext').textContent = '👆 緑の正解を選び直す（右でスキップ可）';
          const oldSkip = $('btnKfSkipFix');
          if (oldSkip && typeof oldSkip.remove === 'function') oldSkip.remove();
          if ($('btnKfNext') && $('btnKfNext').parentNode && typeof document !== 'undefined' && typeof document.createElement === 'function') {
            const skipBtn = document.createElement('button');
            skipBtn.type = 'button';
            skipBtn.id = 'btnKfSkipFix';
            skipBtn.className = 'btn xs soft p654-skip-fix-btn';
            skipBtn.style.cssText = 'font-weight:700;color:#475569;flex:0 0 auto;white-space:nowrap;';
            skipBtn.textContent = 'スキップして次へ（苦手に残す）';
            if (typeof skipBtn.setAttribute === 'function') skipBtn.setAttribute('title', '選び直さずに次へ進む（苦手単語に残ります）');
            skipBtn.onclick = () => {
              if (!KF) return;
              KF.needFixChoice = false;
              $('btnKfNext').disabled = false;
              $('btnKfNext').textContent = normalNextLabel;
              skipBtn.remove();
              KF.idx++;
              loadKotobaFlowQuestion();
            };
            $('btnKfNext').parentNode.appendChild(skipBtn);
          }
        } else {
          $('btnKfNext').disabled = false;
          $('btnKfNext').textContent = normalNextLabel;
        }
      }
    }

    function finishKotobaFlowStage() {
      if (!KF) return;
      const ks = kmState();
      if (!KF.isRevenge) ks.kfCleared[`${KF.cat.id}_lv${KF.level}`] = true;
      ks.kfArts[KF.art.id] = true;
      saveData();
      updateKfHomeBadge();
      if (typeof sfx.fanfare === 'function') sfx.fanfare(); else sfx.ok();

      $('kfPlay').hidden = true;
      $('kfClear').hidden = false;
      kfDrawPixelArt($('kfClearCanvas'), KF.art, 1.0);
      $('kfClearTitle').textContent = `🎉 ${KF_LEVELS[KF.level - 1].name} クリア！「${KF.art.name}」が完成したよ！`;
      const firstOk = Math.min(KF.totalOrig, Math.max(0, Number(KF.firstTryOk) || 0));
      const missWordCnt = KF.missedWords ? Object.keys(KF.missedWords).length : 0;
      const accPrefix = `初回 ${firstOk}/${KF.totalOrig}問正解${missWordCnt > 0 ? `（まちがえた${missWordCnt}語も復習クリア）` : ''}！`;
      $('kfClearMsg').textContent = `${accPrefix}最大コンボ ${KF.maxCombo} 連続！${KF.level < 5 ? `次は Lv.${KF.level + 1}（${KF_LEVELS[KF.level].name}）へステップアップしよう！` : 'Lv.5（ノーヒント入力）まで完全制覇！すごい！'}`;
      const oldBridgeBtn = $('btnKfBridgeContinue');
      if (oldBridgeBtn) oldBridgeBtn.remove();
      const rgcApi = window.EigoFlowReadingGrammarCycle;
      const chain361 = (rgcApi && typeof rgcApi.peekBridgeChain === 'function') ? rgcApi.peekBridgeChain(KF.cat.id) : null;
      if (chain361 && typeof chain361.onAfterVocab === 'function') {
        const contBtn = document.createElement('button');
        contBtn.type = 'button';
        contBtn.id = 'btnKfBridgeContinue';
        contBtn.className = 'btn primary';
        contBtn.style.cssText = 'width:100%;min-height:48px;margin:8px 0;font-weight:900;';
        contBtn.textContent = chain361.grammarLabel
          ? `🔑 そのまま Step 2「${chain361.grammarLabel}」→ 長文へ進む！`
          : '📖 そのまま連動長文へ進む！';
        contBtn.onclick = () => {
          sfx.tap();
          const activeChain = (typeof rgcApi.peekBridgeChain === 'function' ? rgcApi.peekBridgeChain(KF.cat.id) : rgcApi.consumeBridgeChain(KF.cat.id)) || chain361;
          if (activeChain && typeof activeChain.onAfterVocab === 'function') activeChain.onAfterVocab();
        };
        const kfClearEl715 = $('kfClear');
        const outerRow715 = kfClearEl715 && typeof kfClearEl715.querySelector === 'function' ? kfClearEl715.querySelector('.row') : null;
        const nextBtnRef = $('btnKfNextLevel');
        if (outerRow715 && typeof outerRow715.prepend === 'function') {
          outerRow715.prepend(contBtn);
        } else if (nextBtnRef && nextBtnRef.parentNode) {
          nextBtnRef.parentNode.insertBefore(contBtn, nextBtnRef);
        }
      }
      $('btnKfNextLevel').hidden = KF.level >= 5;
      if (KF.level < 5) $('btnKfNextLevel').textContent = `▶ ${KF_LEVELS[KF.level].name} へ進む！`;
    }


    function isKfActive() {
      return !!(KF && !KF.finished);
    }

    function bindKotobaFlowEvents() {
      $('btnOpenKotobaFlow').addEventListener('click', () => { sfx.tap(); openKotobaFlow(false); });
      $('btnOpenKfLv1').addEventListener('click', () => { sfx.tap(); openKotobaFlow(true); });
      $('btnKfBackHome').addEventListener('click', () => { stopSpeech(); renderHome(); showView('viewHome'); });
    if ($('btnKfGalPrev')) $('btnKfGalPrev').addEventListener('click', () => { if (kfGalleryPage > 0) { kfGalleryPage--; renderKfGallery(); } });
    if ($('btnKfGalNext')) $('btnKfGalNext').addEventListener('click', () => { kfGalleryPage++; renderKfGallery(); });
    if ($('btnKfPrevClose')) $('btnKfPrevClose').addEventListener('click', () => { if ($('kfArtPreviewModal')) $('kfArtPreviewModal').hidden = true; });
    if ($('kfArtPreviewModal')) $('kfArtPreviewModal').addEventListener('click', (e) => { if (e.target === $('kfArtPreviewModal')) $('kfArtPreviewModal').hidden = true; });
      $('btnKfBackLobby').addEventListener('click', () => { stopSpeech(); $('kfPlay').hidden = true; $('kfClear').hidden = true; $('kfLobby').hidden = false; renderKfLobby(); });
      $('btnKfClearToLobby').addEventListener('click', () => { $('kfClear').hidden = true; $('kfLobby').hidden = false; renderKfLobby(); });
      $('kfCatSelect').addEventListener('change', () => {
        const sel = $('kfCatSelect');
        const g = getKfTargetGrade(kmState());
        if (sel && sel.value) kfManualByGrade[g] = sel.value;
        kfLastAutoGrade = g;
        renderKfLobby();
      });
      let kfActiveSpeakBtn = null;
      let kfSpeakResetTimer = null;
      const resetKfSpeakBtns = () => {
        if (kfSpeakResetTimer) { clearTimeout(kfSpeakResetTimer); kfSpeakResetTimer = null; }
        ['btnKfSpeak', 'btnKfSlow'].forEach(id => {
          const b = $(id);
          if (!b) return;
          if (b.dataset.idleLabel) b.textContent = b.dataset.idleLabel;
          b.dataset.playing = '0';
          b.classList.remove('is-speaking');
        });
        kfActiveSpeakBtn = null;
      };
      const toggleKfSpeakBtn = (btn, rate) => {
        if (!btn || !KF || !KF.queue[KF.idx]) return;
        if (KF.level === 2 && !KF.answered) return;
        if (btn.dataset.playing === '1') {
          stopSpeech();
          resetKfSpeakBtns();
          return;
        }
        resetKfSpeakBtns();
        if (!btn.dataset.idleLabel) btn.dataset.idleLabel = btn.textContent || '🔊 発音';
        const txt = KF.queue[KF.idx].en;
        btn.dataset.playing = '1';
        btn.classList.add('is-speaking');
        btn.textContent = '■ 止める';
        kfActiveSpeakBtn = btn;
        const estMs = Math.min(10000, Math.max(1800, String(txt || '').length * 140));
        kfSpeakResetTimer = setTimeout(resetKfSpeakBtns, estMs);
        requestSpeak(txt, rate, () => { if (kfActiveSpeakBtn === btn) resetKfSpeakBtns(); });
      };
      $('btnKfSpeak').addEventListener('click', () => toggleKfSpeakBtn($('btnKfSpeak'), 0.9));
      $('btnKfSlow').addEventListener('click', () => toggleKfSpeakBtn($('btnKfSlow'), 0.68));
      $('btnKfTileUndo').addEventListener('click', () => { if (KF && !KF.answered && KF.tilePicked.length) { KF.tilePicked.pop(); sfx.tap(); redrawKfTiles(); } });
      $('btnKfTileReset').addEventListener('click', () => { if (KF && !KF.answered) { KF.tilePicked = []; sfx.tap(); redrawKfTiles(); } });
      $('btnKfTypeSubmit').addEventListener('click', submitKfTyping);
      $('kfTypeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitKfTyping(); } });
      $('btnKfToggleMiniKb').addEventListener('click', () => { $('kfMiniKb').hidden = !$('kfMiniKb').hidden; });
      $('btnKfNext').addEventListener('click', () => { if (KF && !KF.needFixChoice && !$('btnKfNext').disabled) { KF.idx++; loadKotobaFlowQuestion(); } });
      $('btnKfNextLevel').addEventListener('click', () => { if (KF && KF.level < 5) startKotobaFlowStage(KF.cat, KF.level + 1); });
    }

    return {
      p265PickKfDistractors,
      updateKfHomeBadge,
      renderKfGallery,
      renderKfLobby,
      openKotobaFlow,
      startKotobaFlowStage,
      startKotobaFlowRevenge,
      loadKotobaFlowQuestion,
      redrawKfTiles,
      submitKfTyping,
      isKfActive,
      bindKotobaFlowEvents
    };
  }

  var api = { create: create };
  global.EigoFlowKotobaFlow = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowKotobaFlow = api;
})(typeof window !== 'undefined' ? window : globalThis);

// 役割: 配達ミッション（#viewPlay）と英文道場（#viewDojo）の学習エンジン・タウンSVG・入力制御を担当する
// 公開する関数: window.EigoFlowPlayDojo (create, startPlay, stopSprintTimer, allDojoSentences, updateDojoAudioBanner, launchDojoPreset, startDojo, rebuildKeyboards, redrawTownIfVisible, isSchoolPlayActive, isMutePlayActive, resetPlay, bindPlayDojoEvents, handlePlayDojoKeydown)
// 依存先: window.EigoFlowApp, window.EigoFlowKeyboard
(function (global) {
  'use strict';

  function create(app) {
    const {
      SRS_DAYS, WORLD, UNIT_NAMES, BASE_SENTENCES, EIKEN3_SENTENCES, UNIT_EIKEN_MAP, ALL_MISSIONS,
      $, cleanEn, normEn, todayDay, el, svgEl, makeRng, shuffleWith,
      matchRule, omitKeys, saveData, recordStudyActivity, HAS_TTS, soundAllowed,
      sfx, stopSpeech, speakNow, enableAudioAndSpeak, requestSpeak, toast,
      showView, appendFormattedEn, createTypingController, applySettingsUI,
      updateDojoKbVisibilityUI, renderHome
    } = app;

    /* =========================================================================
     * 8. PLAY ENGINE (Delivery + Ask Back + Interrupt + Unified Produce + Mini-Typing)
     * ========================================================================= */
    let PLAY = null;

    const prodTyper = createTypingController({
      compact: true,
      boxEl: () => $('prodTypingBox'),
      inputEl: () => $('prodTouchInput'),
      imeEl: () => $('prodImeAlert'),
      wpmEl: () => $('prodWpm'),
      accEl: () => $('prodAcc'),
      fingerEl: () => $('prodFingerHint'),
      kbEl: () => $('prodKb'),
      onHint: () => {
        if (PLAY && PLAY.task) PLAY.task.hint = Math.max(PLAY.task.hint, 1);
      },
      onComplete: ({ wpm, acc, chars }) => {
        if (PLAY && PLAY.task && !PLAY.task.done) {
          recordStudyActivity(chars, wpm);
          saveData();
          applySettingsUI();
          $('prodTypeFeedback').textContent = `✨ 入力完了 (${wpm} WPM / 正確率 ${acc}%)！配達に出発します！`;
          executeDelivery(true);
        }
      }
    });

    const miniTyper = createTypingController({
      compact: true,
      boxEl: () => $('miniTypingBox'),
      inputEl: () => $('miniTouchInput'),
      imeEl: () => $('miniImeAlert'),
      wpmEl: () => $('miniWpm'),
      accEl: () => $('miniAcc'),
      fingerEl: () => $('miniFingerHint'),
      kbEl: () => null,
      onComplete: ({ wpm, acc, chars }) => {
        if (!PLAY || !PLAY.task) return;
        const m = PLAY.task.m;
        PLAY.task.miniDone = true;
        sfx.ok();
        $('miniFeedback').textContent = `🎉 定着クリア！ (${wpm} WPM / 正確率 ${acc}%) Enter で次へ進めます！`;
        if (!PLAY.school) {
          const r = getDojoRec(m.id);
          if (wpm > r.bestWpm) r.bestWpm = wpm;
          if (r.level < 1 && acc >= 85) r.level = 1;
          r.due = todayDay() + SRS_DAYS[Math.min(SRS_DAYS.length - 1, r.level)];
          recordStudyActivity(chars, wpm);
          saveData();
          applySettingsUI();
        }
        if (soundAllowed() && app.DATA.settings.audioConsent) speakNow(m.en);
      }
    });

    function startPlay(cfg) {
      if (app.validErrors.length) { toast('教材チェックエラーのため開始できません'); return; }
      const effectiveMode = (cfg.mode === 'listen' && (!HAS_TTS || cfg.mute || !app.DATA.settings.sound)) ? 'read' : cfg.mode;
      PLAY = {
        missions: cfg.missions,
        mode: effectiveMode,
        school: !!cfg.school,
        mute: !!cfg.mute,
        seed: cfg.seed || 1,
        label: cfg.label || '配達ミッション',
        idx: 0,
        results: [],
        task: null
      };
      showView('viewPlay');
      loadMission();
    }

    function loadMission() {
      stopSpeech();
      const m = PLAY.missions[PLAY.idx];
      const rng = makeRng(PLAY.seed + PLAY.idx * 131);

      const groups = {};
      m.people.forEach(p => { (groups[p.place] = groups[p.place] || []).push(p); });
      const pos = {};
      Object.entries(groups).forEach(([plKey, list]) => {
        const pl = WORLD.places[plKey];
        const shuffled = shuffleWith(list, rng);
        const count = shuffled.length;
        shuffled.forEach((p, i) => {
          pos[p.id] = { x: pl.x + pl.w * (i + 1) / (count + 1), y: pl.y + 168 };
        });
      });

      const known = m.type === 'ask' ? omitKeys(m.solve, m.ask || []) : { ...m.solve };
      const prodPool = m.type === 'produce'
        ? shuffleWith([...m.chunks, ...(m.distractors || [])], rng)
        : [];

      const task = {
        m, pos, known,
        selectedItem: m.type === 'produce' ? m.correctItem : null,
        selectedNpc: null,
        hint: 0, wrong: 0, asked: new Set(),
        updateRead: !m.interrupt || PLAY.mode === 'pair',
        log: [], done: false, busy: false,
        pairPhase: PLAY.mode === 'pair' ? 'ready' : null,
        pairReviewed: false,
        prodInput: 'chunk',
        prodGuideOn: false,
        prodPool, prodPlaced: [],
        miniDone: false, miniSkipped: false,
        undo: [], combo: 0
      };

      if (m.type !== 'produce') {
        task.log.push({ who: 'client', en: m.en, ja: m.ja, keys: m.keys || [] });
      }
      PLAY.task = task;

      if (m.type === 'produce') {
        prodTyper.rebuildKb();
        prodTyper.load(cleanEn(m.en), m.focus || [], 3);
      }

      renderPlayProgress();
      drawTownSvg();
      renderMissionUI();

      if (PLAY.mode === 'listen' && m.type !== 'produce' && soundAllowed()) {
        requestSpeak(m.en);
      }
    }

    function renderPlayProgress() {
      const tr = $('playProg');
      tr.replaceChildren();
      PLAY.missions.forEach((_, i) => {
        const cls = i < PLAY.idx || (i === PLAY.idx && PLAY.task.done) ? 'done' : (i === PLAY.idx ? 'cur' : '');
        tr.appendChild(el('div', { class: 'prog-seg ' + cls }));
      });
      $('playUnitTag').textContent = `${PLAY.label} (${PLAY.idx + 1}/${PLAY.missions.length})`;
      $('playModeTag').textContent = PLAY.mode === 'pair' ? '👥 ペア' : (PLAY.mode === 'listen' ? '🎧 聞く' : '📖 読む');
      $('playClassTag').hidden = !PLAY.school;
    }

    function buildPersonSvg(p, cx, cy, isProduceTarget) {
      const adult = p.kind === 'man' || p.kind === 'woman';
      const sc = adult ? 1.08 : 0.94;
      const cap = WORLD.colors[p.cap];
      const shirt = WORLD.colors[p.shirt];
      const hold = p.holding ? WORLD.holdings[p.holding] : null;
      const pl = WORLD.places[p.place];
      const aria = `${pl.ja}の${p.kind === 'girl' ? '女の子' : p.kind === 'boy' ? '男の子' : p.kind === 'woman' ? '女性' : '男性'}、${cap.ja}い帽子${cap.mark}、${shirt.ja}い服` +
        (p.glasses ? '、めがね' : '') + (hold ? `、${hold.ja}` : '');

      const g = svgEl('g', {
        class: 'npc' + (isProduceTarget ? ' target-glow' : ''),
        'data-pid': p.id,
        transform: `translate(${cx.toFixed(1)},${cy.toFixed(1)}) scale(${sc})`,
        role: 'button', tabindex: '0', 'aria-label': aria
      });
      g.appendChild(svgEl('rect', { class: 'ring', x: -34, y: -96, width: 68, height: 118, rx: 16 }));
      g.appendChild(svgEl('ellipse', { cx: 0, cy: 14, rx: 18, ry: 5, fill: 'rgba(20,40,35,0.16)' }));
      // Legs
      g.appendChild(svgEl('rect', { x: -10, y: -14, width: 8, height: 26, rx: 3, fill: '#3f4f59' }));
      g.appendChild(svgEl('rect', { x: 2, y: -14, width: 8, height: 26, rx: 3, fill: '#3f4f59' }));
      // Distinct hair / silhouette (non-color dependent!)
      if (p.kind === 'woman') {
        g.appendChild(svgEl('rect', { x: -20, y: -76, width: 40, height: 36, rx: 16, fill: '#4e3524' }));
      } else if (p.kind === 'girl') {
        g.appendChild(svgEl('circle', { cx: -20, cy: -58, r: 7, fill: '#4e3524' }));
        g.appendChild(svgEl('circle', { cx: 20, cy: -58, r: 7, fill: '#4e3524' }));
      }
      // Body / Shirt
      g.appendChild(svgEl('rect', { x: -16, y: -44, width: 32, height: 34, rx: 9, fill: shirt.hex, stroke: '#1e293b', 'stroke-width': 2 }));
      // Adult collar / tie distinction for man & woman
      if (p.kind === 'man') {
        g.appendChild(svgEl('polygon', { points: '-5,-44 5,-44 0,-30', fill: '#ffffff', stroke: '#1e293b', 'stroke-width': 1.2 }));
      } else if (p.kind === 'woman') {
        g.appendChild(svgEl('path', { d: 'M-10,-44 Q0,-35 10,-44', fill: 'none', stroke: '#ffffff', 'stroke-width': 2.5 }));
      }
      // Head
      g.appendChild(svgEl('circle', { cx: 0, cy: -60, r: 16, fill: '#f7cfa5', stroke: '#1e293b', 'stroke-width': 2 }));
      g.appendChild(svgEl('circle', { cx: -5.5, cy: -59, r: 2.1, fill: '#1e293b' }));
      g.appendChild(svgEl('circle', { cx: 5.5, cy: -59, r: 2.1, fill: '#1e293b' }));
      g.appendChild(svgEl('path', { d: 'M-5,-52 Q0,-48 5,-52', fill: 'none', stroke: '#7c4a2d', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      // Glasses
      if (p.glasses) {
        g.appendChild(svgEl('circle', { cx: -6, cy: -59, r: 5.2, fill: 'none', stroke: '#111', 'stroke-width': 1.8 }));
        g.appendChild(svgEl('circle', { cx: 6, cy: -59, r: 5.2, fill: 'none', stroke: '#111', 'stroke-width': 1.8 }));
        g.appendChild(svgEl('line', { x1: -0.8, y1: -59, x2: 0.8, y2: -59, stroke: '#111', 'stroke-width': 1.8 }));
      }
      // Cap with permanent CUD symbol
      g.appendChild(svgEl('path', { d: 'M-17,-65 A17,17 0 0 1 17,-65 Z', fill: cap.hex, stroke: '#1e293b', 'stroke-width': 1.8 }));
      g.appendChild(svgEl('rect', { x: 2, y: -68, width: 22, height: 6, rx: 3, fill: cap.hex, stroke: '#1e293b', 'stroke-width': 1.6 }));
      const cm = svgEl('text', { x: -1, y: -69, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 900, fill: '#fff' });
      cm.textContent = cap.mark;
      g.appendChild(cm);
      // Holding badge (compact circle to prevent overlap)
      if (hold) {
        g.appendChild(svgEl('circle', { cx: 21, cy: -22, r: 13, fill: '#fffdf5', stroke: '#64748b', 'stroke-width': 1.6 }));
        const ht = svgEl('text', { x: 21, y: -17, 'text-anchor': 'middle', 'font-size': 16 });
        ht.textContent = hold.emoji;
        g.appendChild(ht);
      }
      // CUD text label when enabled
      if (app.DATA.settings.cud) {
        g.appendChild(svgEl('rect', { x: -29, y: 12, width: 58, height: 15, rx: 4, fill: '#111827' }));
        const ct = svgEl('text', { x: 0, y: 23, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 800, fill: '#fff' });
        ct.textContent = `${cap.ja}${cap.mark}`;
        g.appendChild(ct);
      }
      return g;
    }

    function drawTownSvg() {
      const svg = $('townMap');
      svg.replaceChildren();
      const t = PLAY.task;
      const m = t.m;

      // Ground, River & Roads
      svg.appendChild(svgEl('rect', { width: 960, height: 600, fill: '#e6f0dc' }));
      svg.appendChild(svgEl('path', { d: 'M0 572 Q260 554 520 576 T960 568 L960 600 L0 600 Z', fill: '#a9d8eb' }));
      // Road network (horizontal at y=266 & y=540, vertical spine at x=480)
      const roadPath = 'M 30 266 H 930 M 30 540 H 930 M 480 240 V 560';
      svg.appendChild(svgEl('path', { d: roadPath, fill: 'none', stroke: '#cfc7b0', 'stroke-width': 32, 'stroke-linecap': 'round' }));
      svg.appendChild(svgEl('path', { d: roadPath, fill: 'none', stroke: '#fbf5e2', 'stroke-width': 24, 'stroke-linecap': 'round' }));
      svg.appendChild(svgEl('path', { d: roadPath, fill: 'none', stroke: '#dfd4b2', 'stroke-width': 2, 'stroke-dasharray': '8 8' }));

      // 6 Places
      Object.values(WORLD.places).forEach(pl => {
        svg.appendChild(svgEl('rect', { x: pl.x, y: pl.y, width: pl.w, height: pl.h, rx: 20, fill: pl.fill, stroke: '#b9c8bc', 'stroke-width': 2 }));
        svg.appendChild(svgEl('rect', { x: pl.x + 12, y: pl.y + 10, width: 174, height: 32, rx: 10, fill: 'rgba(255,255,255,0.88)' }));
        const lb = svgEl('text', { x: pl.x + 22, y: pl.y + 32, 'font-size': 17, 'font-weight': 800, fill: '#223f39' });
        lb.textContent = `${pl.icon} ${pl.en} · ${pl.ja}`;
        svg.appendChild(lb);
      });

      // Post Office
      svg.appendChild(svgEl('rect', { x: 406, y: 552, width: 148, height: 32, rx: 10, fill: '#fff5d6', stroke: '#d6bc76', 'stroke-width': 2 }));
      const po = svgEl('text', { x: 480, y: 573, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: '#755317' });
      po.textContent = '📮 POST OFFICE';
      svg.appendChild(po);

      // Delivery Route Path
      svg.appendChild(svgEl('path', { id: 'routePath', d: '', fill: 'none', stroke: '#146357', 'stroke-width': 5, 'stroke-dasharray': '9 7', opacity: 0.8 }));

      // People Layer
      const pLayer = svgEl('g', { id: 'peopleLayer' });
      m.people.forEach(p => {
        const pt = t.pos[p.id];
        pLayer.appendChild(buildPersonSvg(p, pt.x, pt.y, m.type === 'produce' && p.id === m.answer));
      });
      svg.appendChild(pLayer);

      // Speech Bubble Layer
      svg.appendChild(svgEl('g', { id: 'mapBubbleLayer', 'aria-hidden': 'true' }));

      // Courier Ant (Ru)
      const cG = svgEl('g', { id: 'courierRu', transform: 'translate(480,540)', 'aria-hidden': 'true' });
      cG.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 20, fill: '#fff', stroke: '#146357', 'stroke-width': 3 }));
      const ant = svgEl('text', { x: 0, y: 7, 'text-anchor': 'middle', 'font-size': 22 });
      ant.textContent = '🐜';
      cG.appendChild(ant);
      const badgeG = svgEl('g', { id: 'ruItem', transform: 'translate(16,-14)' });
      badgeG.style.display = t.selectedItem ? 'block' : 'none';
      badgeG.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 12, fill: '#fff5d6', stroke: '#d97706', 'stroke-width': 2 }));
      const bi = svgEl('text', { id: 'ruItemTxt', x: 0, y: 5, 'text-anchor': 'middle', 'font-size': 13 });
      bi.textContent = t.selectedItem ? WORLD.items[t.selectedItem].emoji : '';
      badgeG.appendChild(bi);
      cG.appendChild(badgeG);
      svg.appendChild(cG);
    }

    function updateNpcSelectionVisuals() {
      const t = PLAY.task;
      document.querySelectorAll('#peopleLayer .npc').forEach(node => {
        const pid = node.getAttribute('data-pid');
        node.classList.toggle('selected', pid === t.selectedNpc);
        node.classList.toggle('delivered', t.done && pid === t.m.answer);
      });
      const selP = t.m.people.find(x => x.id === t.selectedNpc);
      const selIt = t.selectedItem ? WORLD.items[t.selectedItem] : null;
      if (t.m.type === 'produce') {
        $('deliverBar').hidden = true;
      } else {
        $('deliverBar').hidden = false;
        if (selP && selIt) {
          $('selSummary').textContent = `${selIt.emoji} ${selIt.en} を ${WORLD.places[selP.place].en} の人に届けます`;
        } else if (selIt) {
          $('selSummary').textContent = `${selIt.emoji} ${selIt.en} を選択中 → 地図の人をタップ`;
        } else if (selP) {
          $('selSummary').textContent = `${WORLD.places[selP.place].en} の人を選択中 → 右のトレイで荷物を選んでね`;
        } else {
          $('selSummary').textContent = '① 荷物を選び、② 地図の人をタップしてください。';
        }
        $('btnConfirmDeliver').disabled = !selP || !selIt || t.busy || t.done || (PLAY.mode === 'pair' && t.pairPhase !== 'map');
      }
    }

    function showMapBubble(p, en, ja) {
      const layer = $('mapBubbleLayer');
      layer.replaceChildren();
      const pt = PLAY.task.pos[p.id];
      const g = svgEl('g');
      const t1 = svgEl('text', { x: 0, y: 0, 'font-size': 18, 'font-weight': 800, fill: '#1b3430' });
      t1.textContent = en;
      const t2 = svgEl('text', { x: 0, y: 20, 'font-size': 13, fill: '#536b66' });
      t2.textContent = ja;
      g.appendChild(t1); g.appendChild(t2);
      layer.appendChild(g);
      const bb = g.getBBox();
      const pad = 10, bw = bb.width + pad * 2, bh = bb.height + pad * 2;
      const bx = Math.max(8, Math.min(952 - bw, pt.x - bw / 2));
      const by = Math.max(8, Math.min(580 - bh, pt.y - 115 - bh));
      g.insertBefore(svgEl('rect', { x: bb.x - pad, y: bb.y - pad, width: bw, height: bh, rx: 12, fill: '#fff', stroke: '#146357', 'stroke-width': 2 }), t1);
      g.setAttribute('transform', `translate(${bx - bb.x + pad},${by - bb.y + pad})`);
    }

    function animateCourierAlongRoad(targetPerson) {
      return new Promise(resolve => {
        const route = $('routePath');
        const ru = $('courierRu');
        const pt = PLAY.task.pos[targetPerson.id];
        const pl = WORLD.places[targetPerson.place];
        const pathD = `M 480 540 L 480 ${pl.roadY} L ${pt.x.toFixed(1)} ${pl.roadY} L ${pt.x.toFixed(1)} ${(pt.y + 22).toFixed(1)}`;
        route.setAttribute('d', pathD);

        const reduce = app.DATA.settings.reduce || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (reduce) {
          ru.setAttribute('transform', `translate(${pt.x.toFixed(1)},${(pt.y + 22).toFixed(1)})`);
          resolve(true); return;
        }
        let len = 0;
        try { len = route.getTotalLength(); } catch (e) { resolve(true); return; }
        const t0 = performance.now(), dur = 760, curTask = PLAY.task;
        function step(now) {
          if (!PLAY || PLAY.task !== curTask) { resolve(false); return; }
          const k = Math.min(1, (now - t0) / dur);
          const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const p = route.getPointAtLength(len * ease);
          ru.setAttribute('transform', `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);
          if (k < 1) requestAnimationFrame(step); else resolve(true);
        }
        requestAnimationFrame(step);
      });
    }


    function setFeedback(text, kind) {
      const f = $('playFeedback');
      f.textContent = text;
      f.className = 'feedback' + (kind ? ' ' + kind : '');
    }

    function renderProduceSafeHint() {
      const t = PLAY.task;
      const m = t.m;
      const hb = $('prodHintBox');
      const btn = $('btnProdHintStep');
      const labels = ['💡 ヒント (1/3: 語順の型)', '💡 ヒント (2/3: 最初の語句)', '💡 ヒント (3/3: 日本語＋2塊)'];
      btn.disabled = t.done || t.hint >= 3;
      btn.textContent = t.hint < 3 ? labels[t.hint] : 'ヒントはここまで';
      if (t.hint === 0) {
        hb.hidden = true;
        return;
      }
      hb.hidden = false;
      hb.replaceChildren();
      hb.appendChild(el('span', { class: 'who' }, `💡 段階ヒント (${t.hint}/3)`));
      hb.appendChild(el('div', null, `① 語順の型： ${m.grammar || '動詞 → もの → だれに → 場所/理由'}`));
      if (t.hint >= 2) {
        hb.appendChild(el('div', { style: 'margin-top:3px;font-weight:750;' }, `② 最初のチャンク： 「${m.chunks[0]}」`));
      }
      if (t.hint >= 3) {
        hb.appendChild(el('div', { style: 'margin-top:3px;' }, `③ 伝えたい内容： ${m.ja}`));
        if (m.chunks.length >= 2) {
          hb.appendChild(el('div', { style: 'margin-top:2px;font-weight:750;' }, `　 出だし： 「${m.chunks[0]} ${m.chunks[1]} ...」`));
        }
      }
    }

    function speakProduceSafe(rateOverride) {
      if (!PLAY || !PLAY.task) return;
      const t = PLAY.task;
      const m = t.m;
      if (t.done) {
        requestSpeak(m.en, rateOverride);
        return;
      }
      if (t.prodInput === 'chunk') {
        if (t.prodPlaced.length) {
          requestSpeak(t.prodPlaced.map(i => t.prodPool[i]).join(' '), rateOverride);
        } else {
          const itObj = WORLD.items[m.correctItem];
          const targetP = m.people.find(x => x.id === m.answer);
          requestSpeak(`${itObj.en}, ${WORLD.places[targetP.place].en}`, rateOverride);
          toast('チャンクを並べると組んだ英語を読み上げます（今は荷物と場所を発音）');
        }
      } else {
        const typedSoFar = prodTyper.st.en.slice(0, prodTyper.st.ci).trim();
        if (typedSoFar.length >= 3) {
          requestSpeak(typedSoFar, rateOverride);
        } else {
          const itObj = WORLD.items[m.correctItem];
          const targetP = m.people.find(x => x.id === m.answer);
          requestSpeak(`${itObj.en}, ${WORLD.places[targetP.place].en}`, rateOverride);
          toast('タイプした途中までの英語を発音できます（今は荷物と場所を発音）');
        }
      }
    }

    function renderMissionUI() {
      const t = PLAY.task;
      const m = t.m;
      const isPair = PLAY.mode === 'pair';
      const isListen = PLAY.mode === 'listen';
      const revealed = t.done || t.hint >= 1 || !isListen;
      const showJa = t.done || t.hint >= 3;

      $('mNum').textContent = `${m.grade} ｜ ミッション ${PLAY.idx + 1}/${PLAY.missions.length}`;
      $('mTitle').textContent = m.title;
      $('playNextWrap').hidden = !t.done;
      $('btnPlayNext').textContent = PLAY.idx + 1 >= PLAY.missions.length ? '📊 結果を見る →' : 'つぎのミッションへ →';

      // Pair mode handling
      $('pairBox').hidden = !isPair;
      $('soloBox').hidden = isPair && t.pairPhase !== 'map';
      $('townMap').style.opacity = (isPair && t.pairPhase !== 'map') ? '0.18' : '1';
      $('townMap').style.pointerEvents = (isPair && t.pairPhase !== 'map') ? 'none' : 'auto';

      if (isPair) {
        const spk = PLAY.idx % 2 === 0 ? 'Aさん' : 'Bさん';
        const lst = PLAY.idx % 2 === 0 ? 'Bさん' : 'Aさん';
        $('pairWho').textContent = `👥 ${spk}が英語で伝え、${lst}が操作しよう`;
        const sec = $('pairSecret');
        sec.replaceChildren();
        sec.hidden = t.pairPhase !== 'brief';
        $('btnPairSpeak').hidden = t.pairPhase !== 'brief' || !soundAllowed();

        if (m.type === 'produce') {
          $('pairGuide').textContent = `${spk}と${lst}で相談して、点滅している人へ届ける英語を組み立てよう！`;
          t.pairPhase = 'map';
          $('soloBox').hidden = false;
          $('townMap').style.opacity = '1';
          $('townMap').style.pointerEvents = 'auto';
          $('btnPairStep').hidden = true;
        } else {
          $('btnPairStep').hidden = false;
          if (t.pairPhase === 'ready') {
            $('pairGuide').textContent = `${lst}は画面を見ないでね。準備ができたら${spk}だけ依頼を見よう。`;
            $('btnPairStep').textContent = `👀 ${spk}だけ依頼カードを見る`;
          } else if (t.pairPhase === 'brief') {
            $('pairGuide').textContent = `${spk}は下の内容を英語で${lst}に伝えよう。聞かれたら答えも英語で伝えてね。`;
            sec.appendChild(el('p', { lang: 'en', style: 'font-weight:800;font-size:1.05rem;margin:0 0 5px;' }, cleanEn(m.en)));
            if (m.interrupt) {
              sec.appendChild(el('p', { lang: 'en', style: 'font-weight:800;color:var(--amber);margin:0 0 5px;' }, '📩 ' + cleanEn(m.interrupt.en)));
            }
            if (m.questions) {
              sec.appendChild(el('b', { style: 'font-size:0.82rem;' }, '聞かれたときの返事：'));
              m.questions.forEach(q => sec.appendChild(el('div', { lang: 'en', style: 'font-size:0.86rem;' }, `Q: ${q.en} → A: ${q.answer.en}`)));
            }
            const det = el('details', { style: 'margin-top:5px;' }, el('summary', { class: 'sub' }, '日本語を確認（説明する人用）'), el('p', { class: 'sub', style: 'margin:4px 0 0;' }, m.ja + (m.interrupt ? ' ／ ' + m.interrupt.ja : '')));
            sec.appendChild(det);
            $('btnPairStep').textContent = `🙈 隠して${lst}に交代（地図へ）`;
          } else {
            $('pairGuide').textContent = `${lst}は${spk}の英語を聞いて荷物と人を選ぼう。わからなければ英語で質問してOK！`;
            $('btnPairStep').textContent = `👀 ${spk}だけもう一度カードを見る`;
          }
        }
      }

      // Audio Toolbar for Non-Produce
      $('audioToolbar').hidden = m.type === 'produce' || isPair;
      $('btnSwitchRead').hidden = !isListen || revealed;
      const hintLabels = [
        isListen ? '💡 英文を見る (1/3)' : '💡 決め手を光らせる (1/3)',
        '🐢 ゆっくり聞く (2/3)',
        '🗾 日本語訳を見る (3/3)'
      ];
      $('btnHintStep').disabled = t.done || t.hint >= 3;
      $('btnHintStep').textContent = t.hint < 3 ? hintLabels[t.hint] : 'ヒントはここまで';

      // Message Log
      const logBox = $('msgLog');
      logBox.replaceChildren();
      if (!isPair || m.type === 'produce') {
        t.log.forEach(b => {
          const card = el('div', { class: 'bubble' + (b.who === 'me' ? ' me' : '') + (b.isUpdate ? ' update' : '') });
          card.appendChild(el('span', { class: 'who' }, b.label || (b.who === 'me' ? 'あなた' : '📱 依頼人')));
          if (!revealed && b.who !== 'me') {
            card.appendChild(el('button', { type: 'button', class: 'btn soft sm', onclick: () => requestSpeak(b.en) }, '🔊 タップして音声を聞く'));
          } else {
            const enSpan = el('span', { class: 'en', lang: 'en' });
            appendFormattedEn(enSpan, b.en, (t.done || t.hint >= 1) ? b.keys : [], app.DATA.settings.slash);
            card.appendChild(enSpan);
            if (showJa && b.ja) card.appendChild(el('span', { class: 'ja' }, b.ja));
          }
          logBox.appendChild(card);
        });
      }

      $('updateAlert').hidden = isPair || !m.interrupt || t.updateRead || t.done;

      const isProd = m.type === 'produce';
      $('itemTrayBox').hidden = isProd;
      $('prodBox').hidden = !isProd;
      $('qaBox').hidden = isProd || !m.questions || isPair;

      if (!isProd) {
        const tray = $('itemTray');
        tray.replaceChildren();
        (m.itemChoices || [m.correctItem]).forEach(id => {
          const it = WORLD.items[id];
          tray.appendChild(el('button', {
            type: 'button',
            class: 'item-btn' + (t.selectedItem === id ? ' selected' : ''),
            disabled: t.busy || t.done,
            onclick: () => {
              sfx.tap();
              t.undo.push({ kind: 'item', prev: t.selectedItem });
              t.selectedItem = id;
              const ruIt = $('ruItem'), ruTxt = $('ruItemTxt');
              if (ruIt && ruTxt) { ruIt.style.display = 'block'; ruTxt.textContent = it.emoji; }
              renderMissionUI();
            }
          },
            el('span', { style: 'font-size:1.35rem;', 'aria-hidden': 'true' }, it.emoji),
            el('span', null,
              el('span', { style: 'display:block;font-size:0.86rem;' }, it.en),
              el('span', { class: 'sub', style: 'font-size:0.72rem;' }, it.badge)
            )
          ));
        });
      }

      if (!isProd && m.questions && !isPair) {
        const ql = $('qaList');
        ql.replaceChildren();
        m.questions.forEach((q, i) => {
          ql.appendChild(el('button', {
            type: 'button', class: 'qa-btn', lang: 'en',
            disabled: t.asked.has(i) || t.done || t.busy,
            onclick: () => askQuestion(i)
          }, (t.asked.has(i) ? '✓ ' : '❓ ') + q.en));
        });
      }

      // Produce Box
      if (isProd) {
        const targetP = m.people.find(x => x.id === m.answer);
        const itObj = WORLD.items[m.correctItem];
        $('prodGoalHint').textContent = `目標：点滅している ${WORLD.places[targetP.place].ja}（${WORLD.places[targetP.place].en}）の相手に ${itObj.emoji} ${itObj.en} を届ける英語を組み立てよう！`;
        $('btnProdChunk').setAttribute('aria-pressed', String(t.prodInput === 'chunk'));
        $('btnProdType').setAttribute('aria-pressed', String(t.prodInput === 'type'));
        $('prodChunkArea').hidden = t.prodInput !== 'chunk';
        $('prodTypeArea').hidden = t.prodInput !== 'type';
        $('btnProdGuideToggle').textContent = `ガイド: ${t.prodGuideOn ? 'ON' : 'OFF'}`;
        renderProduceSafeHint();

        const slots = $('prodSlots');
        slots.replaceChildren();
        if (!t.prodPlaced.length) {
          slots.appendChild(el('span', { class: 'sub', style: 'font-size:0.82rem;' }, '下のチャンクを左→右の語順でタップして並べよう'));
        } else {
          t.prodPlaced.forEach((poolIdx, posIdx) => {
            slots.appendChild(el('button', {
              type: 'button', class: 'tile placed', disabled: t.done || t.busy,
              onclick: () => {
                sfx.tap();
                t.prodPlaced.splice(posIdx, 1);
                renderMissionUI();
              }
            }, t.prodPool[poolIdx]));
          });
        }

        const pool = $('prodPool');
        pool.replaceChildren();
        t.prodPool.forEach((txt, idx) => {
          const used = t.prodPlaced.includes(idx);
          pool.appendChild(el('button', {
            type: 'button', class: 'tile', disabled: used || t.done || t.busy,
            onclick: () => pickProdChunk(idx)
          }, el('span', { class: 'knum' }, String(idx + 1)), txt));
        });

        $('prodWordBank').textContent = '語句ヒント： ' + shuffleWith(m.chunks.map(c => c.replace(/[.,]/g, '')), makeRng(PLAY.seed + PLAY.idx + 7)).join(' / ');
        $('btnProdSubmitChunk').disabled = t.done || t.busy;
      }

      // Post-clear Review Card + Mini Typing Bridge
      const rev = $('clearReview');
      const revC = $('clearReviewContent');
      revC.replaceChildren();
      rev.hidden = !t.done;
      if (t.done) {
        revC.appendChild(el('b', null, '✨ 今回の決め手英文＆ポイント'));
        const addRevLine = (en, ja, keys) => {
          const p = el('p', { lang: 'en', style: 'margin:5px 0 0;font-weight:750;font-size:0.95rem;' });
          appendFormattedEn(p, en, keys || [], app.DATA.settings.slash);
          revC.appendChild(p);
          revC.appendChild(el('p', { class: 'sub', style: 'margin:0;font-size:0.8rem;' }, ja));
        };
        addRevLine(m.en, m.ja, m.keys);
        if (m.interrupt) addRevLine('📩 ' + m.interrupt.en, m.interrupt.ja, m.interrupt.keys);
        if (m.questions) {
          m.questions.forEach(q => {
            if (q.reveals) addRevLine(`Q: ${q.en} → A: ${q.answer.en}`, `${q.ja} → ${q.answer.ja}`, q.answer.keys);
          });
        }
        revC.appendChild(el('p', { class: 'sub', style: 'margin:6px 0 0;border-top:1px solid var(--line);padding-top:5px;font-size:0.8rem;' }, `💡 文法：${m.grammar} ／ 🔗 ${m.idiom}`));

        // Show 1-shot mini typing unless skipped or already typed in produce mode
        const showMini = !t.miniSkipped && !(m.type === 'produce' && t.prodInput === 'type');
        $('miniTypeWrap').hidden = !showMini;
      }

      updateNpcSelectionVisuals();
    }

    function pickProdChunk(idx) {
      const t = PLAY.task;
      if (!t || t.done || t.busy || t.prodPlaced.includes(idx)) return;
      t.undo.push({ kind: 'chunk' });
      t.prodPlaced.push(idx);
      t.combo++;
      sfx.pop(t.combo);
      if (soundAllowed() && app.DATA.settings.audioConsent) speakNow(t.prodPool[idx]);
      renderMissionUI();
    }

    function askQuestion(i) {
      const t = PLAY.task;
      if (!t || t.busy || t.done || t.asked.has(i)) return;
      const q = t.m.questions[i];
      t.asked.add(i);
      sfx.msg();
      t.log.push({ who: 'me', en: q.en, ja: q.ja, keys: [] });
      t.log.push({ who: 'client', en: q.answer.en, ja: q.answer.ja, keys: q.answer.keys || [], label: '📱 依頼人の返事' });
      if (q.reveals) t.known[q.reveals] = t.m.solve[q.reveals];
      const rem = matchRule(t.m.people, t.known);
      setFeedback(rem.length === 1
        ? '手がかりがそろって1人に絞れました！荷物と人を選んで届けよう。'
        : 'まだ候補が複数います。別の質問で違いを確かめてみよう。', rem.length === 1 ? 'ok' : '');
      renderMissionUI();
      if (soundAllowed()) requestSpeak([q.en, q.answer.en]);
    }

    async function executeDelivery(typedSelf) {
      const t = PLAY.task;
      const m = t.m;
      if (!t || t.busy || t.done) return;
      const isPair = PLAY.mode === 'pair';

      if (m.type !== 'produce') {
        if (!isPair && m.interrupt && !t.updateRead) {
          sfx.nudge();
          setFeedback('📩 出発する前に、新しく届いた変更連絡を確認しましょう！', 'warn');
          $('btnOpenUpdate').focus();
          return;
        }
        if (!isPair && m.ask && matchRule(m.people, t.known).length > 1) {
          sfx.nudge();
          setFeedback('❓ まだ条件に合う人が複数います。違いが分かる英語の質問をして1人に絞ろう！', 'warn');
          return;
        }
      }

      const targetNpc = m.type === 'produce'
        ? m.people.find(x => x.id === m.answer)
        : m.people.find(x => x.id === t.selectedNpc);
      if (!targetNpc) return;

      t.busy = true;
      setFeedback('🐜 配達員ルゥが道路を走ってお届け中…', '');
      updateNpcSelectionVisuals();

      const okWalk = await animateCourierAlongRoad(targetNpc);
      if (!okWalk || !PLAY || PLAY.task !== t) return;
      t.busy = false;

      if (m.type !== 'produce' && (targetNpc.id !== m.answer || t.selectedItem !== m.correctItem)) {
        t.wrong++;
        sfx.nudge();
        let line;
        if (targetNpc.id === m.answer && t.selectedItem !== m.correctItem) {
          line = { en: "I'm waiting for something else!", ja: '相手は合っているよ！届ける荷物が違うみたい。' };
        } else {
          line = targetNpc.say || { en: "Sorry, it's not for me.", ja: 'ごめんね、わたしあてじゃないよ。' };
        }
        showMapBubble(targetNpc, line.en, line.ja);
        if (soundAllowed() && app.DATA.settings.audioConsent) speakNow(line.en);
        setFeedback(`↩ 「${line.en}」（${line.ja}）もう一度確かめよう。`, 'warn');
        updateNpcSelectionVisuals();
        return;
      }

      // SUCCESS!
      t.done = true;
      sfx.ok();
      showMapBubble(targetNpc, m.thanks.en, m.thanks.ja);
      if (soundAllowed() && app.DATA.settings.audioConsent) speakNow(m.thanks.en);
      setFeedback(`🎉 配達成功！ ${m.reward.emoji} ${m.reward.scene}`, 'ok');

      const hintFree = t.wrong === 0 && t.hint === 0 && !t.pairReviewed && !isPair;
      PLAY.results.push({
        id: m.id, title: m.title, en: cleanEn(m.en),
        hintFree, wrong: t.wrong, hint: t.hint, asked: t.asked.size,
        mode: PLAY.mode, typedSelf: !!typedSelf
      });

      if (!PLAY.school) {
        const prev = app.DATA.missions[m.id] || { cleared: false, hintFree: false, listenFree: false, typedFree: false, box: 0, due: 0 };
        const nextBox = hintFree ? Math.min(SRS_DAYS.length - 1, prev.cleared ? prev.box + 1 : 0) : Math.max(0, prev.box - 1);
        app.DATA.missions[m.id] = {
          cleared: true,
          hintFree: prev.hintFree || hintFree,
          listenFree: prev.listenFree || (hintFree && PLAY.mode === 'listen'),
          typedFree: prev.typedFree || !!typedSelf,
          box: nextBox,
          due: todayDay() + (hintFree ? SRS_DAYS[nextBox] : 0)
        };
        recordStudyActivity(0, 0);
        if (PLAY.results.length >= 3 && PLAY.results.slice(-3).every(x => x.hintFree) && !app.DATA.awards.includes('nohint3')) {
          app.DATA.awards.push('nohint3');
        }
        if (ALL_MISSIONS.every(x => app.DATA.missions[x.id] && app.DATA.missions[x.id].cleared) && !app.DATA.awards.includes('all_units')) {
          app.DATA.awards.push('all_units');
        }
        saveData();
        applySettingsUI();
      }

      // Prepare post-delivery 1-shot mini typing
      if (!(m.type === 'produce' && t.prodInput === 'type')) {
        miniTyper.load(cleanEn(m.en), m.focus || [], 1);
        $('miniFeedback').textContent = '1回タイプすると道場の定着記録にも反映されます！（スキップ可）';
      }

      renderPlayProgress();
      renderMissionUI();
    }

    function submitProduceChunk() {
      const t = PLAY.task;
      const m = t.m;
      if (!t || t.busy || t.done) return;
      const input = t.prodPlaced.map(i => t.prodPool[i]).join(' ');
      if (!input) { sfx.nudge(); setFeedback('英語を組み立ててから配達ボタンを押してね！', 'warn'); return; }
      const accepted = [m.en, ...(m.altAnswers || [])].map(normEn);
      if (accepted.includes(normEn(input))) {
        executeDelivery(false);
      } else {
        t.wrong++;
        t.combo = 0;
        sfx.nudge();
        setFeedback('💡 おしい！語順（動詞 → もの → だれに → 場所/理由）をもう一度確認しよう。', 'warn');
      }
    }

    function renderSummary() {
      showView('viewSummary');
      const r = PLAY.results;
      const clean = r.filter(x => x.hintFree).length;
      const asked = r.reduce((s, x) => s + x.asked, 0);
      $('sumBadge').textContent = PLAY.school ? '🏫 授業ミッション完了' : '🎉 ミッション完了';
      $('sumDesc').textContent = `${PLAY.label}（${r.length}問）`;
      $('sumCount').textContent = String(r.length);
      $('sumClean').textContent = String(clean);
      $('sumAsked').textContent = PLAY.mode === 'pair' ? 'ペア' : String(asked);

      const list = $('sumList');
      list.replaceChildren();
      r.forEach((x, i) => {
        list.appendChild(el('div', { class: 'between', style: 'padding:8px 0;border-bottom:1px solid var(--line);' },
          el('div', null,
            el('strong', null, `${i + 1}. ${x.title}`),
            el('div', { class: 'sub', lang: 'en' }, x.en)
          ),
          el('div', { class: 'row' },
            el('span', { class: 'badge ' + (x.hintFree ? 'ok' : 'warn') }, x.mode === 'pair' ? '👥 ペア' : (x.hintFree ? '★ 自力クリア' : `ヒント${x.hint}・再挑戦${x.wrong}`)),
            x.typedSelf ? el('span', { class: 'badge' }, '⌨️ 自力タイピング') : null
          )
        ));
      });

      $('sumReflect').textContent = PLAY.mode === 'pair'
        ? 'どの英語のフレーズが相手に一番よく伝わったか、2人で1つ言い合ってみよう！'
        : '相手を1人に決めるときの「決め手になった英語」を声に出して1回読んでみよう！';

      $('sumClassStop').hidden = !PLAY.school;
      const acts = $('sumActions');
      acts.replaceChildren();
      if (PLAY.school) {
        acts.appendChild(el('button', { type: 'button', class: 'btn primary', onclick: () => startPlay({ ...PLAY, idx: 0 }) }, '🔄 もう一度はじめから'));
        acts.appendChild(el('button', { type: 'button', class: 'btn', onclick: () => { try { history.replaceState(null, '', location.href.split('#')[0]); } catch (_) {} renderHome(); showView('viewHome'); } }, 'ホームへ'));
      } else {
        acts.appendChild(el('button', { type: 'button', class: 'btn primary', onclick: () => { renderHome(); showView('viewHome'); } }, '🏠 ホームへ'));
        acts.appendChild(el('button', { type: 'button', class: 'btn', onclick: () => startPlay({ ...PLAY, seed: PLAY.seed + 137 }) }, '🎲 違う配置で再挑戦'));
        acts.appendChild(el('button', { type: 'button', class: 'btn soft', onclick: () => { showView('viewDojo'); startDojo(); } }, '⌨️ タイピング道場へ'));
      }
    }

    /* =========================================================================
     * 9. DOJO ENGINE (96 Built-In Eiken 5-3 Sentences + Sprint + Set Result)
     * ========================================================================= */
    let DOJO = null;
    let sprintTimerId = null;

    function stopSprintTimer() {
      if (sprintTimerId) { clearInterval(sprintTimerId); sprintTimerId = null; }
      const tm = $('djSprintTimer');
      if (tm) tm.hidden = true;
    }

    function allDojoSentences() {
      const fromMissions = ALL_MISSIONS.map(m => ({
        id: m.id, unit: m.unitCode, eiken: m.eiken || UNIT_EIKEN_MAP[m.unitCode] || '5',
        en: cleanEn(m.en), ja: m.ja,
        focus: m.focus || [], vocab: m.vocab, idiom: m.idiom, grammar: m.grammar
      }));
      const fromFlow = BASE_SENTENCES.map(s => ({
        ...s, eiken: UNIT_EIKEN_MAP[s.unit] || '5'
      }));
      const fromCustom = app.STORE.custom.map(s => ({ ...s, eiken: '5' }));
      return [...fromMissions, ...fromFlow, ...EIKEN3_SENTENCES, ...fromCustom];
    }

    function getDojoRec(id) {
      if (!app.DATA.dojo[id]) app.DATA.dojo[id] = { level: 0, bestWpm: 0, miss: 0, hints: 0, due: 0 };
      return app.DATA.dojo[id];
    }

    const dojoTyper = createTypingController({
      compact: false,
      boxEl: () => $('djTypingBox'),
      inputEl: () => $('djTouchInput'),
      imeEl: () => $('dojoImeAlert'),
      wpmEl: () => $('djWpm'),
      accEl: () => $('djAcc'),
      fingerEl: () => $('djFingerHint'),
      kbEl: () => $('djKb'),
      onHit: (c) => {
        const elC = $('djCombo');
        if (!elC) return;
        if (c >= 5) { elC.hidden = false; elC.textContent = `🔥 ${c}コンボ！`; }
      },
      onMiss: () => { const elC = $('djCombo'); if (elC) elC.hidden = true; },
      onHint: () => {
        if (DOJO && DOJO.item && soundAllowed() && app.DATA.settings.audioConsent) speakNow(DOJO.item.en);
      },
      onComplete: ({ wpm, acc, chars, miss, hints }) => {
        if (!DOJO || !DOJO.item) return;
        DOJO.done = true;
        sfx.ok();
        $('djJa').classList.remove('ja-blur');
        $('btnDjNext').hidden = false;
        $('btnDjNext').textContent = (DOJO.isSprint || DOJO.idx + 1 < DOJO.queue.length) ? '次の文へ (Enter) →' : '結果を見る (Enter) →';

        const r = getDojoRec(DOJO.item.id);
        r.miss += miss; r.hints += hints;
        if (wpm > r.bestWpm) r.bestWpm = wpm;
        let promo = '';
        if (hints === 0 && acc >= 90 && DOJO.step > r.level) {
          r.level = Math.min(3, DOJO.step);
          promo = ` 🎖️ Lv.${r.level} 昇格！`;
          DOJO.stats.leveledUp++;
        } else if (hints === 0 && acc >= 90 && DOJO.step === 4 && r.level < 3) {
          r.level = 3;
          promo = ' 🎖️ Lv.3 Master昇格！';
          DOJO.stats.leveledUp++;
        }
        r.due = todayDay() + (hints > 0 || acc < 85 ? 0 : SRS_DAYS[Math.min(SRS_DAYS.length - 1, r.level)]);

        DOJO.stats.totalChars += chars;
        DOJO.stats.totalMiss += miss;
        DOJO.stats.wpmSum += wpm;
        DOJO.stats.count++;

        recordStudyActivity(chars, wpm);
        if (Object.values(app.DATA.dojo).filter(x => x.level >= 3).length >= 5 && !app.DATA.awards.includes('dojo_master')) {
          app.DATA.awards.push('dojo_master');
        }
        saveData();
        applySettingsUI();
        renderDojoInfo();

        $('djFeedback').textContent = `✨ Clear! (${wpm} WPM / 正確率 ${acc}%)${promo} Enterで次へ / Spaceで音声`;
        if (soundAllowed() && app.DATA.settings.audioConsent) speakNow(DOJO.item.en);
        if (DOJO.isSprint && DOJO.sprintLeft > 0) {
          setTimeout(() => {
            if (DOJO && DOJO.isSprint && DOJO.done && !DOJO.setFinished) advanceDojoNext();
          }, 420);
        }
      }
    });

    function updateDojoAudioBanner() {
      const b = $('djAudioBanner');
      if (!b) return;
      const needConsent = HAS_TTS && app.DATA.settings.sound && !app.DATA.settings.audioConsent;
      b.hidden = !needConsent;
      if (needConsent && DOJO && DOJO.step === 4) {
        $('djAudioBannerText').textContent = '🎧 Lv.4 ディクテーションは音声を使います！下のボタンをタップして音声をONにしてください。';
      } else if (needConsent) {
        $('djAudioBannerText').textContent = '🔊 英語音声がまだOFFです。タップすると音声を聞きながら練習できます！';
      }
    }

    function launchDojoPreset(scopeVal, setSizeVal, levelVal) {
      if (scopeVal) $('dojoScope').value = scopeVal;
      if (setSizeVal) $('dojoSetSize').value = setSizeVal;
      if (levelVal) $('dojoLevel').value = levelVal;
      showView('viewDojo');
      startDojo();
    }

    function startDojo() {
      stopSprintTimer();
      const scope = $('dojoScope').value;
      const sizeVal = $('dojoSetSize').value;
      const isSprint = sizeVal === 'sprint';
      const setSize = isSprint ? 30 : parseInt(sizeVal, 10) || 5;

      const all = allDojoSentences();
      const td = todayDay();
      let pool;
      if (scope === 'smart') pool = all;
      else if (scope === 'weak') pool = all.filter(s => { const r = getDojoRec(s.id); return r.miss > 0 || r.hints > 0 || (r.level > 0 && r.due <= td); });
      else if (scope === 'EIKEN5') pool = all.filter(s => s.eiken === '5');
      else if (scope === 'EIKEN4') pool = all.filter(s => s.eiken === '4');
      else if (scope === 'EIKEN3') pool = all.filter(s => s.eiken === '3');
      else pool = all.filter(s => s.unit === scope);
      if (!pool.length) pool = all;

      const scored = pool.map(s => {
        const r = getDojoRec(s.id);
        let p = (r.level > 0 && r.due <= td) ? 100 + r.miss * 2 : (r.level === 1 || r.level === 2 ? 70 : (r.level === 0 ? 50 : 10));
        return { s, p: p + Math.random() * 14 };
      }).sort((a, b) => b.p - a.p).slice(0, Math.min(setSize, pool.length)).map(x => x.s);

      DOJO = {
        queue: scored, idx: 0, item: null, step: 1, done: false, setFinished: false,
        isSprint, sprintLeft: 60,
        stats: { totalChars: 0, totalMiss: 0, wpmSum: 0, count: 0, leveledUp: 0 }
      };

      $('djResultCard').hidden = true;
      $('djStageWrap').hidden = false;
      dojoTyper.rebuildKb();
      updateDojoKbVisibilityUI();

      if (isSprint) {
        const tm = $('djSprintTimer');
        tm.hidden = false;
        tm.textContent = '⏱ 60s';
        sprintTimerId = setInterval(() => {
          if (!DOJO || DOJO.setFinished) { stopSprintTimer(); return; }
          DOJO.sprintLeft--;
          tm.textContent = `⏱ ${Math.max(0, DOJO.sprintLeft)}s`;
          if (DOJO.sprintLeft <= 0) {
            stopSprintTimer();
            finishDojoSet();
          }
        }, 1000);
      }

      loadDojoItem();
    }

    function loadDojoItem() {
      const item = DOJO.queue[DOJO.idx];
      const rec = getDojoRec(item.id);
      const lvSel = $('dojoLevel').value;
      DOJO.item = item;
      DOJO.step = DOJO.isSprint ? 1 : (lvSel === 'auto' ? Math.min(3, rec.level + 1) : parseInt(lvSel, 10));
      DOJO.done = false;

      $('btnDjNext').hidden = true;
      if ($('djCombo')) $('djCombo').hidden = true;
      const stepNames = { 1: 'Lv.1 ガイド入力', 2: 'Lv.2 重要語穴埋め', 3: 'Lv.3 自力英作文', 4: 'Lv.4 ディクテーション' };
      const unitLabel = UNIT_NAMES[item.unit] ? item.unit : (item.unit === 'E3' ? '英検3級' : `単元 ${item.unit}`);
      $('djUnitBadge').textContent = `${unitLabel}・英検${item.eiken || '5'}級`;
      $('djStepBadge').textContent = DOJO.isSprint ? '⚡ 1分スプリント' : stepNames[DOJO.step];
      $('djMasteryBadge').textContent = `習熟 Lv.${rec.level}`;
      $('djProgBadge').textContent = DOJO.isSprint ? `${DOJO.stats.count}文クリア` : `${DOJO.idx + 1} / ${DOJO.queue.length} 問`;
      $('djWords').textContent = `${item.en.split(/\s+/).length} words`;
      $('djJa').textContent = item.ja;
      $('djJa').classList.toggle('ja-blur', DOJO.step === 4);
      $('djJaSub').textContent = DOJO.step === 4 ? '🎧 音声を聞いてタイプしよう（日本語をタップで意味確認）' : '';
      $('djFeedback').textContent = '半角英数でタイプ！ Tab: 1文字ヒント / Shift+Space: 音声 / Esc: やり直し';

      dojoTyper.load(item.en, item.focus || [], DOJO.step);
      renderDojoInfo();
      updateDojoAudioBanner();

      if (soundAllowed() && app.DATA.settings.audioConsent) {
        speakNow(item.en);
      }
    }

    function renderDojoInfo() {
      const it = DOJO.item;
      if (DOJO.step === 1 || DOJO.done) {
        $('djVocab').textContent = it.vocab || '-';
        $('djIdiom').textContent = it.idiom || '-';
        $('djGrammar').textContent = it.grammar || '-';
      } else if (DOJO.step === 2) {
        $('djVocab').textContent = '（クリア後に表示）';
        $('djIdiom').textContent = '（チャンクを思い出して入力）';
        $('djGrammar').textContent = it.grammar || '-';
      } else {
        $('djVocab').textContent = '（自力想起中）';
        $('djIdiom').textContent = '（完了後に表示）';
        $('djGrammar').textContent = '語順・時制・三単現に注意！';
      }
    }

    function advanceDojoNext() {
      if (!DOJO) return;
      if (DOJO.setFinished) { startDojo(); return; }
      if (DOJO.idx + 1 < DOJO.queue.length) {
        DOJO.idx++;
        loadDojoItem();
      } else if (DOJO.isSprint && DOJO.sprintLeft > 0) {
        DOJO.idx = 0;
        loadDojoItem();
      } else {
        finishDojoSet();
      }
    }

    function finishDojoSet() {
      stopSprintTimer();
      DOJO.setFinished = true;
      sfx.ok();
      $('djStageWrap').hidden = true;
      $('djResultCard').hidden = false;
      const st = DOJO.stats;
      const avgWpm = st.count > 0 ? Math.round(st.wpmSum / st.count) : 0;
      const totAtt = st.totalChars + st.totalMiss;
      const avgAcc = totAtt > 0 ? Math.round((st.totalChars / totAtt) * 100) : 100;
      $('djResTitle').textContent = DOJO.isSprint
        ? `⚡ 1分スプリント完了！（${st.count}文クリア）`
        : `🎉 [${app.DATA.name}] ${st.count}問セット完了！`;
      $('djResWpm').textContent = String(avgWpm);
      $('djResAcc').textContent = `${avgAcc}%`;
      $('djResPromo').textContent = String(st.leveledUp);
      $('djResChars').textContent = String(st.totalChars);
    }



    function bindPlayDojoEvents() {
      // Play View Events
      $('btnQuitPlay').addEventListener('click', () => { renderHome(); showView('viewHome'); });
      $('btnToggleSlash').addEventListener('click', () => {
        app.DATA.settings.slash = !app.DATA.settings.slash;
        saveData(); applySettingsUI();
        if (PLAY && PLAY.task) renderMissionUI();
      });

      $('btnPlayUndo').addEventListener('click', () => {
        if (!PLAY || !PLAY.task || PLAY.task.done || PLAY.task.busy) return;
        const t = PLAY.task;
        const last = t.undo.pop();
        if (!last) { toast('戻せる操作がありません'); return; }
        sfx.tap();
        if (last.kind === 'item') {
          t.selectedItem = last.prev;
          const ruIt = $('ruItem'), ruTxt = $('ruItemTxt');
          if (ruIt && ruTxt) {
            ruIt.style.display = t.selectedItem ? 'block' : 'none';
            ruTxt.textContent = t.selectedItem ? WORLD.items[t.selectedItem].emoji : '';
          }
        } else if (last.kind === 'npc') {
          t.selectedNpc = last.prev;
        } else if (last.kind === 'chunk') {
          t.prodPlaced.pop();
        }
        renderMissionUI();
      });

      $('townMap').addEventListener('click', e => {
        const g = e.target.closest('.npc');
        if (!g || !PLAY || !PLAY.task || PLAY.task.busy || PLAY.task.done || PLAY.task.m.type === 'produce') return;
        const pid = g.getAttribute('data-pid');
        sfx.tap();
        PLAY.task.undo.push({ kind: 'npc', prev: PLAY.task.selectedNpc });
        PLAY.task.selectedNpc = pid;
        updateNpcSelectionVisuals();
      });

      $('townMap').addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const g = e.target.closest('.npc');
        if (!g || !PLAY || !PLAY.task || PLAY.task.busy || PLAY.task.done || PLAY.task.m.type === 'produce') return;
        e.preventDefault();
        const pid = g.getAttribute('data-pid');
        sfx.tap();
        PLAY.task.undo.push({ kind: 'npc', prev: PLAY.task.selectedNpc });
        PLAY.task.selectedNpc = pid;
        updateNpcSelectionVisuals();
        if (!$('btnConfirmDeliver').disabled) $('btnConfirmDeliver').focus();
      });

      $('btnConfirmDeliver').addEventListener('click', () => executeDelivery(false));
      $('btnPlayNext').addEventListener('click', () => {
        if (PLAY.idx + 1 < PLAY.missions.length) { PLAY.idx++; loadMission(); }
        else renderSummary();
      });

      $('btnSpeakMain').addEventListener('click', () => {
        if (PLAY && PLAY.task) requestSpeak(PLAY.task.log.filter(b => b.who === 'client').map(b => b.en));
      });
      $('btnSpeakSlow').addEventListener('click', () => {
        if (PLAY && PLAY.task) requestSpeak(PLAY.task.log.filter(b => b.who === 'client').map(b => b.en), 0.7);
      });
      $('btnHintStep').addEventListener('click', () => {
        const t = PLAY && PLAY.task;
        if (!t || t.done || t.hint >= 3) return;
        t.hint++;
        sfx.tap();
        if (t.hint === 2) requestSpeak(t.log.filter(b => b.who === 'client').map(b => b.en), 0.7);
        renderMissionUI();
      });
      $('btnSwitchRead').addEventListener('click', () => {
        if (!PLAY || !PLAY.task) return;
        PLAY.mode = 'read';
        PLAY.task.hint = Math.max(PLAY.task.hint, 1);
        renderPlayProgress(); renderMissionUI();
      });

      $('btnOpenUpdate').addEventListener('click', () => {
        const t = PLAY && PLAY.task;
        if (!t || t.updateRead) return;
        t.updateRead = true;
        sfx.msg();
        t.log.push({ who: 'client', en: t.m.interrupt.en, ja: t.m.interrupt.ja, keys: t.m.interrupt.keys || [], label: '📩 新しい連絡！', isUpdate: true });
        setFeedback('新しい連絡を確認しました！変更後の届け先を選ぼう。', '');
        renderMissionUI();
        if (PLAY.mode === 'listen') requestSpeak(t.m.interrupt.en);
      });

      // Pair Button
      $('btnPairStep').addEventListener('click', () => {
        const t = PLAY && PLAY.task;
        if (!t || t.done || t.busy) return;
        sfx.tap();
        if (t.pairPhase === 'ready') t.pairPhase = 'brief';
        else if (t.pairPhase === 'brief') { t.pairPhase = 'map'; stopSpeech(); }
        else { t.pairReviewed = true; t.pairPhase = 'brief'; }
        renderMissionUI();
      });
      $('btnPairSpeak').addEventListener('click', () => {
        const m = PLAY && PLAY.task && PLAY.task.m;
        if (m) requestSpeak([m.en, m.interrupt ? m.interrupt.en : '']);
      });

      // Produce Controls (Chunk + Unified Real-Time Typing + Safe Hints & Audio)
      $('btnProdChunk').addEventListener('click', () => { if (PLAY && PLAY.task) { PLAY.task.prodInput = 'chunk'; renderMissionUI(); } });
      $('btnProdType').addEventListener('click', () => {
        if (!PLAY || !PLAY.task) return;
        PLAY.task.prodInput = 'type';
        renderMissionUI();
        $('prodTouchInput').focus();
      });
      $('btnProdClear').addEventListener('click', () => { if (PLAY && PLAY.task) { PLAY.task.prodPlaced = []; renderMissionUI(); } });
      $('btnProdSubmitChunk').addEventListener('click', submitProduceChunk);
      $('btnProdSpeak').addEventListener('click', () => speakProduceSafe());
      $('btnProdSlow').addEventListener('click', () => speakProduceSafe(0.7));
      $('btnProdHintStep').addEventListener('click', () => {
        const t = PLAY && PLAY.task;
        if (!t || t.done || t.hint >= 3) return;
        t.hint++;
        sfx.tap();
        renderProduceSafeHint();
      });
      $('btnProdCharHint').addEventListener('click', () => prodTyper.hintOneChar());
      $('btnProdGuideToggle').addEventListener('click', () => {
        if (!PLAY || !PLAY.task) return;
        PLAY.task.prodGuideOn = !PLAY.task.prodGuideOn;
        if (PLAY.task.prodGuideOn) PLAY.task.hint = Math.max(PLAY.task.hint, 1);
        prodTyper.load(cleanEn(PLAY.task.m.en), PLAY.task.m.focus || [], PLAY.task.prodGuideOn ? 1 : 3);
        renderMissionUI();
      });
      $('btnProdKbToggle').addEventListener('click', () => {
        const w = $('prodKbWrap');
        w.hidden = !w.hidden;
        if (!w.hidden) prodTyper.rebuildKb();
      });
      prodTyper.bindBridge();

      // Post-delivery Mini-Typing Controls
      $('btnMiniSpeak').addEventListener('click', () => { if (PLAY && PLAY.task) requestSpeak(PLAY.task.m.en); });
      $('btnMiniSkip').addEventListener('click', () => {
        if (!PLAY || !PLAY.task) return;
        PLAY.task.miniSkipped = true;
        $('miniTypeWrap').hidden = true;
        $('btnPlayNext').click();
      });
      miniTyper.bindBridge();

      // Dojo Controls
      $('btnDojoHome').addEventListener('click', () => { renderHome(); showView('viewHome'); });
      $('btnDjResHome').addEventListener('click', () => { renderHome(); showView('viewHome'); });
      $('btnDojoStart').addEventListener('click', startDojo);
      $('btnDjAgain').addEventListener('click', startDojo);
      $('dojoScope').addEventListener('change', startDojo);
      $('dojoLevel').addEventListener('change', startDojo);
      $('dojoSetSize').addEventListener('change', startDojo);
      $('btnDjSpeak').addEventListener('click', () => {
        if (!DOJO || !DOJO.item) return;
        if (!app.DATA.settings.audioConsent && app.DATA.settings.sound) enableAudioAndSpeak(DOJO.item.en);
        else requestSpeak(DOJO.item.en);
      });
      $('btnDjSlow').addEventListener('click', () => {
        if (!DOJO || !DOJO.item) return;
        if (!app.DATA.settings.audioConsent && app.DATA.settings.sound) enableAudioAndSpeak(DOJO.item.en, 0.7);
        else requestSpeak(DOJO.item.en, 0.7);
      });
      $('btnDjEnableAudio').addEventListener('click', () => {
        enableAudioAndSpeak(DOJO && DOJO.item ? DOJO.item.en : null);
        toast('🔊 英語音声をONにしました！');
      });
      $('djJa').addEventListener('click', () => $('djJa').classList.remove('ja-blur'));
      $('btnDjHint').addEventListener('click', () => dojoTyper.hintOneChar());
      $('btnDjNext').addEventListener('click', advanceDojoNext);
      $('btnDjKbToggle').addEventListener('click', () => {
        app.dojoKbVisible = !app.dojoKbVisible;
        updateDojoKbVisibilityUI();
      });
      dojoTyper.bindBridge();
    }

    function handlePlayDojoKeydown(e, isTypingBridge) {
        // 1) DOJO VIEW
        if (!$('viewDojo').hidden && DOJO) {
          if (DOJO.setFinished) {
            if (e.key === 'Enter') { e.preventDefault(); startDojo(); }
            return true;
          }
          if (!DOJO.item) return true;

          if (e.isComposing || e.key === 'Process' || /^[ぁ-んァ-ヶ一-龠Ａ-Ｚａ-ｚ０-９]$/.test(e.key)) {
            $('dojoImeAlert').hidden = false;
            return true;
          } else if (e.key.length === 1 && !isTypingBridge) {
            $('dojoImeAlert').hidden = true;
          }

          if (DOJO.done) {
            if (e.key === 'Enter') { e.preventDefault(); advanceDojoNext(); return true; }
            if (e.key === ' ') { e.preventDefault(); $('btnDjSpeak').click(); return true; }
            return true;
          }
          if (e.key === 'Escape') { e.preventDefault(); loadDojoItem(); return true; }
          if (e.key === 'Tab') { e.preventDefault(); dojoTyper.hintOneChar(); return true; }
          if (e.key === ' ' && e.shiftKey) { e.preventDefault(); $('btnDjSpeak').click(); return true; }

          if (!isTypingBridge) {
            if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return true;
            e.preventDefault();
            dojoTyper.handleChar(e.key);
          }
          return true;
        }

        // 2) PLAY VIEW (Delivery + Produce Typing + Post-Delivery Mini-Typing)
        if (!$('viewPlay').hidden && PLAY && PLAY.task) {
          const t = PLAY.task;

          // 2a) Post-delivery Mini-Typing active
          if (t.done && !$('miniTypeWrap').hidden && !t.miniDone) {
            if (e.isComposing || e.key === 'Process' || /^[ぁ-んァ-ヶ一-龠Ａ-Ｚａ-ｚ０-９]$/.test(e.key)) {
              $('miniImeAlert').hidden = false; return true;
            }
            if (e.key === 'Escape') { e.preventDefault(); miniTyper.load(cleanEn(t.m.en), t.m.focus || [], 1); return true; }
            if (e.key === 'Tab') { e.preventDefault(); miniTyper.hintOneChar(); return true; }
            if (e.key === ' ' && e.shiftKey) { e.preventDefault(); requestSpeak(t.m.en); return true; }
            if (e.key === 'Enter' && !isTypingBridge) { e.preventDefault(); $('btnPlayNext').click(); return true; }
            if (!isTypingBridge && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
              e.preventDefault();
              miniTyper.handleChar(e.key);
            }
            return true;
          }

          if (t.done && e.key === 'Enter') { e.preventDefault(); $('btnPlayNext').click(); return true; }

          // 2b) Produce Unified Typing Mode
          if (t.m.type === 'produce' && t.prodInput === 'type' && !t.done && !t.busy) {
            if (e.isComposing || e.key === 'Process' || /^[ぁ-んァ-ヶ一-龠Ａ-Ｚａ-ｚ０-９]$/.test(e.key)) {
              $('prodImeAlert').hidden = false; return true;
            }
            if (e.key === 'Escape') { e.preventDefault(); prodTyper.load(cleanEn(t.m.en), t.m.focus || [], t.prodGuideOn ? 1 : 3); return true; }
            if (e.key === 'Tab') { e.preventDefault(); prodTyper.hintOneChar(); return true; }
            if (e.key === ' ' && e.shiftKey) { e.preventDefault(); speakProduceSafe(); return true; }
            if (!isTypingBridge && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
              e.preventDefault();
              prodTyper.handleChar(e.key);
            }
            return true;
          }

          // 2c) Produce Chunk Mode
          if (t.m.type === 'produce' && t.prodInput === 'chunk' && !t.done && !t.busy && !isTypingBridge) {
            if (e.key >= '1' && e.key <= '7') {
              const idx = parseInt(e.key, 10) - 1;
              if (idx < t.prodPool.length) { e.preventDefault(); pickProdChunk(idx); }
            } else if (e.key === 'Backspace') {
              e.preventDefault(); $('btnPlayUndo').click();
            }
          }
        }
      if (!$('viewDojo').hidden && DOJO) return true;
      if (!$('viewPlay').hidden && PLAY && PLAY.task) return true;
      return false;
    }

    function rebuildKeyboards() {
      dojoTyper.rebuildKb();
      prodTyper.rebuildKb();
    }

    function redrawTownIfVisible() {
      if (PLAY && PLAY.task && !$('viewPlay').hidden) {
        drawTownSvg();
        updateNpcSelectionVisuals();
      }
    }

    function isSchoolPlayActive() {
      return !!(PLAY && PLAY.school && !$('viewPlay').hidden);
    }

    function isMutePlayActive() {
      return !!(PLAY && PLAY.mute && !$('viewPlay').hidden);
    }

    function resetPlay() {
      PLAY = null;
    }

    return {
      startPlay,
      stopSprintTimer,
      allDojoSentences,
      updateDojoAudioBanner,
      launchDojoPreset,
      startDojo,
      rebuildKeyboards,
      redrawTownIfVisible,
      isSchoolPlayActive,
      isMutePlayActive,
      resetPlay,
      bindPlayDojoEvents,
      handlePlayDojoKeydown
    };
  }

  var api = { create: create };
  global.EigoFlowPlayDojo = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowPlayDojo = api;
})(typeof window !== 'undefined' ? window : globalThis);

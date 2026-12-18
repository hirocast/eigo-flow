/* ============================================================================
 * Eigo Flow — Phase 58: Mobile Keyboard UI Controller
 * Manages #kmFlowKb (Kotoba-Flow QWERTY), Shift uppercase state, XL keys (64px),
 * native OS keyboard toggle, enter-button sync, and iPad physical KB auto-collapse.
 * ============================================================================ */
(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);

  let shiftOn = false;
  let bound = false;
  let physBound = false;
  let deps = {
    getKM: () => null,
    getKumonTyper: () => null,
    advanceKumonNext: () => {},
    sfxTap: () => {},
    toast: () => {}
  };

  function isMobileViewport() {
    try {
      return !!(window.matchMedia && window.matchMedia('(max-width: 767px)').matches);
    } catch (_) {
      return false;
    }
  }

  function syncEnterBtn() {
    const btn = byId('btnKmFlowEnter');
    const nextBtn = byId('btnKmNext');
    if (!btn) return;
    const readyNext = !!(nextBtn && !nextBtn.hidden);
    const ansWrap = byId('kmAnswerWrap');
    const isAnswerMode = !!(ansWrap && !ansWrap.hidden);
    btn.classList.toggle('ready-next', readyNext);
    if (readyNext) {
      const raw = (nextBtn.textContent || '').replace(/\s*\(Enter\)/g, '').trim();
      btn.textContent = raw || '次の問題へ →';
    } else if (isAnswerMode) {
      btn.textContent = '✔ 答え合わせ';
    } else {
      btn.textContent = '決定（次へ）';
    }
  }

  function setShift(on) {
    shiftOn = !!on;
    const kb = byId('kmFlowKb');
    const sBtn = byId('btnKmFlowShift');
    if (kb) {
      kb.classList.toggle('shift-active', shiftOn);
      kb.querySelectorAll('.km-flow-key[data-fk]').forEach((kEl) => {
        const fk = kEl.dataset.fk || '';
        if (fk.length === 1 && /^[a-z]$/i.test(fk)) {
          kEl.textContent = shiftOn ? fk.toUpperCase() : fk.toLowerCase();
        }
      });
    }
    if (sBtn) {
      sBtn.classList.toggle('shift-on', shiftOn);
      sBtn.setAttribute('aria-pressed', shiftOn ? 'true' : 'false');
    }
  }

  function applyInputModeForMobile(useOsKb) {
    if (!isMobileViewport()) return;
    const kmInpEl = byId('kmTouchInput');
    const ansInpEl = byId('kmAnswerInput');
    if (kmInpEl) {
      if (useOsKb) {
        kmInpEl.removeAttribute('inputmode');
        kmInpEl.removeAttribute('readonly');
      } else {
        kmInpEl.setAttribute('inputmode', 'none');
        kmInpEl.setAttribute('readonly', 'readonly');
      }
    }
    if (ansInpEl) {
      if (useOsKb) ansInpEl.removeAttribute('inputmode');
      else ansInpEl.setAttribute('inputmode', 'none');
    }
  }

  function syncForItem() {
    const KM = deps.getKM();
    if (!KM || !KM.queue || !KM.queue[KM.idx]) return;
    const it = KM.queue[KM.idx];
    const en = (it && it.en) ? String(it.en) : '';
    const hasSpaceOrPunct = /[\s'.,?!-]/.test(en);
    const extraRow = byId('kmFlowExtraRow');
    if (extraRow) extraRow.hidden = !hasSpaceOrPunct;
    const lenInfo = byId('kmFlowLenInfo');
    if (lenInfo) {
      const words = en.trim().split(/\s+/).filter(Boolean);
      lenInfo.textContent = words.length <= 1
        ? `${en.length}文字の英単語`
        : `${words.length}語のフレーズ`;
    }
    const useOsKb = document.body.classList.contains('kb-os-mode');
    applyInputModeForMobile(useOsKb);
    setShift(false);
    syncEnterBtn();
  }

  function applyPrefs() {
    let isXl = true;
    let isOs = false;
    try {
      isXl = localStorage.getItem('eigo_flow_kb_xl') !== '0';
      isOs = localStorage.getItem('eigo_flow_kb_os') === '1';
    } catch (_) {}
    document.body.classList.toggle('kb-xl-mode', isXl);
    document.body.classList.toggle('kb-os-mode', isOs);
    const xlBtn = byId('btnKmKbXl');
    if (xlBtn) {
      xlBtn.classList.toggle('active', isXl);
      xlBtn.setAttribute('aria-pressed', isXl ? 'true' : 'false');
      xlBtn.textContent = isXl ? '🔍 キー特大ON' : '🔍 キー特大';
    }
    const osBtn = byId('btnKmKbOs');
    if (osBtn) {
      osBtn.classList.toggle('active', isOs);
      osBtn.setAttribute('aria-pressed', isOs ? 'true' : 'false');
      osBtn.textContent = isOs ? '⌨️ アプリKBに戻す' : '📱 標準KB';
    }
    applyInputModeForMobile(isOs);
  }

  function setupPhysKbAutoCollapse() {
    if (physBound) return;
    physBound = true;
    let physDetected = false;
    const ensureBars = () => {
      document.querySelectorAll('.km-flow-kb').forEach((kb) => {
        if (kb.nextElementSibling && kb.nextElementSibling.classList.contains('p48-phys-kb-bar')) return;
        const bar = document.createElement('div');
        bar.className = 'p48-phys-kb-bar';
        const span = document.createElement('span');
        span.textContent = '⌨️ 物理キーボード入力中（画面広々モード）';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn xs soft';
        btn.textContent = '📱 内蔵QWERTYを表示';
        btn.addEventListener('click', () => {
          document.body.classList.remove('phys-kb-compact');
          physDetected = false;
        });
        bar.appendChild(span);
        bar.appendChild(btn);
        if (kb.parentNode) kb.parentNode.insertBefore(bar, kb.nextSibling);
      });
    };
    ensureBars();
    document.addEventListener('keydown', (ev) => {
      if (ev.isComposing || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (/^[a-zA-Z]$/.test(ev.key) || ev.key === 'Backspace' || ev.key === 'Enter') {
        if (!physDetected && window.innerWidth >= 700) {
          physDetected = true;
          ensureBars();
          document.body.classList.add('phys-kb-compact');
        }
      }
    }, true);
    document.addEventListener('touchstart', () => {
      if (physDetected) {
        physDetected = false;
        document.body.classList.remove('phys-kb-compact');
      }
    }, { passive: true });
  }

  let popEl = null;
  let activeTouchId = null;
  let activeKeyBtn = null;
  let lastTouchHandledAt = 0;

  function ensurePopEl(kb) {
    if (popEl && popEl.parentNode === kb) return popEl;
    popEl = document.createElement('div');
    popEl.className = 'km-kb-pop';
    popEl.hidden = true;
    popEl.setAttribute('aria-hidden', 'true');
    kb.appendChild(popEl);
    return popEl;
  }

  function hideKeyPreview() {
    if (activeKeyBtn) {
      activeKeyBtn.classList.remove('is-pressed');
      activeKeyBtn = null;
    }
    if (popEl) popEl.hidden = true;
  }

  function findKeyAtPoint(kb, clientX, clientY) {
    const direct = document.elementFromPoint(clientX, clientY);
    const directBtn = direct && direct.closest ? direct.closest('.km-flow-key') : null;
    if (directBtn && kb.contains(directBtn)) return directBtn;

    // Gap-snap: find closest visible key within 18px (prevents missed taps in 3px gaps)
    const keys = kb.querySelectorAll('.km-flow-key');
    let best = null;
    let bestDist = 18 * 18;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!k.offsetParent) continue;
      const r = k.getBoundingClientRect();
      const dx = clientX < r.left ? r.left - clientX : (clientX > r.right ? clientX - r.right : 0);
      const dy = clientY < r.top ? r.top - clientY : (clientY > r.bottom ? clientY - r.bottom : 0);
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        best = k;
      }
    }
    return best;
  }

  function showKeyPreview(kb, btn) {
    if (activeKeyBtn && activeKeyBtn !== btn) {
      activeKeyBtn.classList.remove('is-pressed');
    }
    activeKeyBtn = btn;
    if (!btn) {
      if (popEl) popEl.hidden = true;
      return;
    }
    btn.classList.add('is-pressed');
    const fk = btn.dataset.fk || '';
    const isLetterOrPunct = (fk.length === 1 && fk !== ' ') || btn.dataset.action === 'shift' || fk === 'BACKSPACE';
    const pop = ensurePopEl(kb);
    if (!isLetterOrPunct) {
      pop.hidden = true;
      return;
    }
    const label = (fk.length === 1 && /^[a-z]$/i.test(fk))
      ? (shiftOn ? fk.toUpperCase() : fk.toLowerCase())
      : (btn.textContent || fk).trim();
    const kbRect = kb.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    pop.textContent = label;
    pop.style.left = `${Math.round(btnRect.left - kbRect.left + btnRect.width / 2)}px`;
    pop.style.top = `${Math.round(btnRect.top - kbRect.top - 8)}px`;
    pop.hidden = false;
  }

  function triggerHaptic() {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(10);
      }
    } catch (_) {}
  }

  function processKeyButton(btn) {
    const KM = deps.getKM();
    if (!btn || !KM || KM.finished) return;
    const key = btn.dataset.fk;
    const ansWrap = byId('kmAnswerWrap');
    const isAnswerMode = !!(ansWrap && !ansWrap.hidden);

    if (btn.dataset.action === 'shift' || key === 'SHIFT') {
      triggerHaptic();
      deps.sfxTap();
      setShift(!shiftOn);
      return;
    }
    if (!key) return;

    if (key === 'ENTER') {
      triggerHaptic();
      setShift(false);
      const nextBtn = byId('btnKmNext');
      if (nextBtn && !nextBtn.hidden) {
        deps.advanceKumonNext();
        return;
      }
      const submitBtn = byId('btnKmSubmit');
      if (isAnswerMode && submitBtn) {
        submitBtn.click();
      }
      return;
    }

    const isLetter = key.length === 1 && /^[a-z]$/i.test(key);
    const outCh = isLetter ? (shiftOn ? key.toUpperCase() : key.toLowerCase()) : key;
    if (isLetter && shiftOn) setShift(false);

    if (isAnswerMode) {
      const inp = byId('kmAnswerInput');
      if (!inp || inp.disabled) return;
      triggerHaptic();
      deps.sfxTap();
      if (key === 'BACKSPACE') {
        inp.value = inp.value.slice(0, -1);
      } else {
        inp.value += outCh;
      }
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    // Real-time Kumon typing mode — strict case check (no lowercase auto-pass for uppercase!)
    triggerHaptic();
    if (key === 'BACKSPACE') {
      deps.sfxTap();
      return;
    }
    const kumonTyper = deps.getKumonTyper();
    const exp = (kumonTyper && kumonTyper.st && kumonTyper.st.en)
      ? kumonTyper.st.en[kumonTyper.st.ci]
      : '';
    if (exp && outCh && outCh.length === 1 && outCh !== exp && outCh.toLowerCase() === exp.toLowerCase()) {
      deps.toast(exp === exp.toUpperCase()
        ? `⇧ 大文字で打とう！（Shiftを押して「${exp}」）`
        : `小文字の「${exp}」で打とう！`);
    }
    if (kumonTyper && typeof kumonTyper.handleChar === 'function') {
      kumonTyper.handleChar(outCh);
    }
  }

  let touchStartY = 0;

  function bind(customDeps) {
    if (customDeps && typeof customDeps === 'object') {
      deps = Object.assign({}, deps, customDeps);
    }
    if (bound) {
      applyPrefs();
      syncEnterBtn();
      return;
    }
    const kb = byId('kmFlowKb');
    if (!kb) return;
    bound = true;

    kb.addEventListener('pointerdown', (e) => {
      const hit = findKeyAtPoint(kb, e.clientX, e.clientY);
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        activeTouchId = e.pointerId;
        touchStartY = e.clientY;
        showKeyPreview(kb, hit);
      } else if (hit) {
        e.preventDefault();
      }
    });

    kb.addEventListener('pointermove', (e) => {
      if ((e.pointerType === 'touch' || e.pointerType === 'pen') && e.pointerId === activeTouchId) {
        if (Math.abs(e.clientY - touchStartY) > 18) {
          activeTouchId = null;
          hideKeyPreview();
          return;
        }
        const hit = findKeyAtPoint(kb, e.clientX, e.clientY);
        showKeyPreview(kb, hit);
      }
    });

    kb.addEventListener('pointerup', (e) => {
      if ((e.pointerType === 'touch' || e.pointerType === 'pen') && e.pointerId === activeTouchId) {
        const targetBtn = findKeyAtPoint(kb, e.clientX, e.clientY) || activeKeyBtn;
        activeTouchId = null;
        hideKeyPreview();
        lastTouchHandledAt = Date.now();
        if (targetBtn) {
          e.preventDefault();
          processKeyButton(targetBtn);
        }
      }
    });

    kb.addEventListener('pointercancel', () => {
      activeTouchId = null;
      hideKeyPreview();
    });

    kb.addEventListener('click', (e) => {
      if (Date.now() - lastTouchHandledAt < 450) return;
      const btn = e.target.closest('.km-flow-key');
      processKeyButton(btn);
    });

    const hintBtn = byId('btnKmFlowHint');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        const ansWrap = byId('kmAnswerWrap');
        const isAnswerMode = !!(ansWrap && !ansWrap.hidden);
        const charHintBtn = byId('btnKmCharHint');
        const kumonTyper = deps.getKumonTyper();
        if (isAnswerMode && charHintBtn) charHintBtn.click();
        else if (kumonTyper && typeof kumonTyper.hintOneChar === 'function') kumonTyper.hintOneChar();
      });
    }

    applyPrefs();

    const xlBtn = byId('btnKmKbXl');
    if (xlBtn) {
      xlBtn.addEventListener('click', () => {
        const next = !document.body.classList.contains('kb-xl-mode');
        try { localStorage.setItem('eigo_flow_kb_xl', next ? '1' : '0'); } catch (_) {}
        applyPrefs();
        deps.toast(next ? '🔍 キーボードを特大サイズにしました' : 'キーボードを標準（大）サイズにしました');
      });
    }

    const osBtn = byId('btnKmKbOs');
    if (osBtn) {
      osBtn.addEventListener('click', () => {
        const next = !document.body.classList.contains('kb-os-mode');
        try { localStorage.setItem('eigo_flow_kb_os', next ? '1' : '0'); } catch (_) {}
        applyPrefs();
        if (next) {
          const ansWrap = byId('kmAnswerWrap');
          const targetInp = (ansWrap && !ansWrap.hidden) ? byId('kmAnswerInput') : byId('kmTouchInput');
          setTimeout(() => { try { if (targetInp) targetInp.focus(); } catch (_) {} }, 60);
          deps.toast('📱 スマホ標準キーボードに切り替えました');
        } else {
          deps.toast('⌨️ アプリ内英語キーボードに戻しました');
        }
      });
    }

    const kmAns = byId('kmAnswerInput');
    if (kmAns && isMobileViewport() && !document.body.classList.contains('kb-os-mode')) {
      kmAns.setAttribute('inputmode', 'none');
    }

    const nextBtn = byId('btnKmNext');
    if (nextBtn && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(syncEnterBtn);
      obs.observe(nextBtn, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
    }
    syncEnterBtn();
    setupPhysKbAutoCollapse();
  }

  const api = {
    bind,
    syncEnterBtn,
    syncForItem,
    setShift,
    isShiftOn: () => shiftOn,
    applyPrefs,
    setupPhysKbAutoCollapse
  };

  if (typeof window !== 'undefined') window.EigoFlowKeyboard = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowKeyboard = api;
})();

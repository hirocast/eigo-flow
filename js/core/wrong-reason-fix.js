/* Eigo Flow — Issue #135: 無意味テンプレート説明の除去 (2026-12-16)
 * 「選んだ『X』は文脈・文法に当てはまりません。正解『Y』を入れて文全体を
 * 音読して定着させよう！」型のテンプレートは理由になっていないため表示しない。
 * 代わりに事実だけを示し、語順の入れ替え（間接疑問など）と判定できる場合のみ
 * 具体的な説明を1行添える。判定できない場合は説明を捏造しない。
 */
(function (global) {
  'use strict';

  function isTemplateWrongReasonText(text) {
    var t = String(text || '');
    return /文脈・文法に当てはまりません/.test(t)
      || /音読して定着させよう/.test(t)
      || /文法ルール・文脈には[^。]*当てはまります/.test(t)
      || /文脈や文法の形と合いません/.test(t)
      || /なぜ「[^」]*」はNG/.test(t)
      || /語形変化のひっかけ/.test(t)
      || /同じ単語の別活用です/.test(t)
      || /という意味・働きなのでこの文に合いません/.test(t)
      || /（分からない）/.test(t)
      || /この文脈のイメージと不一致/.test(t)
      || /選択肢を絞る練習を続けましょう/.test(t)
      || /本番でも同じくらい聞き取れるよう/.test(t)
      || /は\s*-ing\s*形ですが、この文では/.test(t)
      || /この文の形では[^。]*ではなく\s*-ing\s*形の/.test(t);
  }

  function parseChosenCorrect(text) {
    var quoted = [];
    var re = /[「『]([^」』]+)[」』]/g;
    var m;
    while ((m = re.exec(String(text || ''))) !== null) quoted.push(m[1]);
    return {
      chosen: quoted[0] || '',
      correct: quoted.length > 1 ? quoted[quoted.length - 1] : ''
    };
  }

  var AUX = { is: 1, are: 1, was: 1, were: 1, do: 1, does: 1, did: 1, can: 1, could: 1, will: 1, would: 1, has: 1, have: 1, should: 1 };

  // 「is the station」→「the station is」のような主語と動詞の入れ替えを検出。
  // 間接疑問（Could you tell me where ...?）では疑問詞の後ろは普通の文の語順。
  function buildWordOrderExplanation(chosen, correct) {
    var c = String(chosen || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    var k = String(correct || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (c.length < 2 || c.length !== k.length) return '';
    if (!AUX[c[0]]) return ''; // 選んだ答えが動詞始まり（質問の語順）
    if (AUX[k[0]]) return ''; // 正解も動詞始まりなら入れ替えではない
    var sameWords = c.slice().sort().join(' ') === k.slice().sort().join(' ');
    if (!sameWords) return '';
    return '疑問詞の後ろは「主語＋動詞」の普通の文の語順です。『' + chosen + '』は質問の語順なので、ここでは使えません。';
  }

  function stripTemplateWrongReason(box) {
    if (!box || typeof box.querySelector !== 'function') return false;
    var card = box.querySelector('.ek-compare-card');
    if (!card) return false;
    if (card.dataset && card.dataset.templateReasonStripped) return false;
    var text = String(card.textContent || '');
    if (!isTemplateWrongReasonText(text)) return false;
    var parsed = parseChosenCorrect(text);
    while (card.children && card.children.length > 0) {
      card.removeChild(card.children[0]);
    }
    if (card.textContent && (!card.children || card.children.length === 0)) {
      card.textContent = '';
    }
    var bad = document.createElement('div');
    bad.textContent = '❌ 選んだ答え：「' + parsed.chosen + '」';
    card.appendChild(bad);
    var good = document.createElement('div');
    good.textContent = '⭕ 正解：「' + parsed.correct + '」';
    card.appendChild(good);
    var note = buildWordOrderExplanation(parsed.chosen, parsed.correct);
    if (note) {
      var noteEl = document.createElement('div');
      noteEl.textContent = note;
      card.appendChild(noteEl);
    }
    if (card.dataset) card.dataset.templateReasonStripped = '1';
    return true;
  }

  function attachObserver() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    var target = document.body || document.documentElement;
    if (!target) return;
    var scheduled = false;
    var obs = new MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      setTimeout(function () {
        scheduled = false;
        try {
          var box = document.getElementById('ekExplainBox');
          if (box && !box.hidden) stripTemplateWrongReason(box);
        } catch (_) {}
      }, 0);
    });
    obs.observe(target, { childList: true, subtree: true });
  }

  global.EigoFlowWrongReasonFix = {
    isTemplateWrongReasonText: isTemplateWrongReasonText,
    parseChosenCorrect: parseChosenCorrect,
    buildWordOrderExplanation: buildWordOrderExplanation,
    stripTemplateWrongReason: stripTemplateWrongReason
  };

  attachObserver();
})(typeof window !== 'undefined' ? window : globalThis);

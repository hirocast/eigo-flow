import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const kumonCoreSrc = read('js/kumon/app-kumon-core.js');
const numericUnifySrc = read('js/home/numeric-display-unify.js');
const focusHomeSrc = read('js/home/focus-home-plan.js') + '\n' + read('js/home/app-focus-home.js');
const eikenCoreSrc = (read('js/eiken/app-eiken-core.js') + '\n' + read('js/eiken/eiken-svg-scenes.js'));
const eikenStudySrc = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));

// 1. #482: Kumon extra-sheets pill omits duplicate （計N枚）
assert.ok(
  kumonCoreSrc.includes('✨追加 +${st.done - st.goal}枚'),
  'extra-sheets pill should show ✨追加 +N枚 without duplicate （計N枚）'
);
assert.ok(
  !kumonCoreSrc.includes('✨追加 +${st.done - st.goal}枚（計${st.done}枚）'),
  'extra-sheets pill must not duplicate total sheet count'
);

// 2. #482: Home dedupe hides emoji-prefixed 全体の進捗 and strips duplicate 連続N日 in #p166MilestoneCard
{
  const makeNode = (text, tagName = 'DIV', children = []) => ({
    tagName,
    textContent: text,
    children,
    style: { display: '' },
    hidden: false,
    querySelectorAll(sel) {
      const tags = sel.split(',').map((s) => s.trim().toUpperCase());
      const out = [];
      const walk = (arr) => {
        for (const c of arr) {
          if (tags.includes('*') || tags.includes(c.tagName)) out.push(c);
          if (c.children && c.children.length) walk(c.children);
        }
      };
      walk(this.children);
      return out;
    },
  });

  const progressLead = makeNode('📊 全体の進捗: 100/200', 'SPAN');
  const streakLine = makeNode('今日 5枚・連続3日', 'DIV');
  const milestoneCard = makeNode('card', 'DIV', [progressLead, streakLine]);
  const pills = makeNode('全体の進捗 50%', 'DIV');
  const hdrStreak = makeNode('🔥 連続3日', 'SPAN');

  const domMap = {
    p166MilestoneCard: milestoneCard,
    hdrStreak,
  };

  const mockDoc = {
    getElementById: (id) => domMap[id] || null,
    querySelector: (sel) => (sel === '.p67-growth-pills' ? pills : null),
    querySelectorAll: () => [],
  };

  const sandbox = { window: {} };
  sandbox.window = sandbox;
  vm.runInNewContext(numericUnifySrc, sandbox);
  const api = sandbox.window.EigoFlowNumericDisplayUnify;
  assert.ok(api && typeof api.dedupeHomeProgressAndGoal === 'function');

  api.dedupeHomeProgressAndGoal(mockDoc, null);
  assert.equal(progressLead.style.display, 'none', 'emoji-prefixed 全体の進捗 should be hidden');
  assert.equal(streakLine.textContent, '今日 5枚', 'duplicate 連続N日 in milestone card should be stripped when hdrStreak shows streak');
}

// 3. #482: Revenge description is concise & anti-consecutive revenge cap is enforced
assert.ok(
  focusHomeSrc.includes("desc: '前回まちがえた問題から出題します。'"),
  'revenge card desc should not duplicate weak item count'
);
assert.ok(
  focusHomeSrc.includes("window._p482LastFinishedKind !== 'weak'"),
  'focus home should block consecutive weak revenge recommendations via _p482LastFinishedKind'
);
assert.ok(
  eikenCoreSrc.includes('global._p482LastFinishedKind = app.EK ? app.EK.kind'),
  'p259RenderResultActions should record _p482LastFinishedKind'
);
assert.ok(
  eikenCoreSrc.includes('weakBefore'),
  'startEikenPart should capture weakBefore count when starting weak revenge'
);
assert.ok(
  eikenStudySrc.includes('｜苦手残り ${weakBefore}問→${weakAfter}問'),
  'weak revenge result should display before->after remaining weak count delta'
);

// 4. #483: Resume snapshot saves/restores missDetails, hides resume banner after 1 answer,
//    clears stale .p141-res-more, and formats goal-achieved sheet summary cleanly
assert.ok(
  eikenCoreSrc.includes('missDetails:'),
  'p259SavePartResume should persist missDetails'
);
assert.ok(
  eikenCoreSrc.includes('_p310MissDetails'),
  'resume restore should hydrate _p310MissDetails'
);
assert.ok(
  eikenStudySrc.includes('.p259-resume-banner') && eikenStudySrc.includes('app.EK._p259Resumed = false'),
  'recordEikenAnswer should hide .p259-resume-banner and clear _p259Resumed after 1 answer'
);
assert.ok(
  eikenStudySrc.includes('ekObj.missed') && eikenStudySrc.includes('p310BuildResultMissReviewSection'),
  'result miss review should backfill from ekObj.missed so counts match'
);
assert.ok(
  eikenCoreSrc.includes('.p141-res-more') && eikenCoreSrc.includes('.remove()'),
  'p259RenderResultActions should remove stale .p141-res-more buttons before rendering'
);
assert.ok(
  eikenCoreSrc.includes('今日 ${done}枚（目標 ${goal}枚達成・このシートで+1枚）'),
  'p271BuildSheetPrintSummary should format post-goal sheet summary without confusing (目標5枚+1)'
);

console.log('phase-334-home-revenge-cap-and-resume-sync-issue482-483: PASS');

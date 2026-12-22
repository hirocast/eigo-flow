import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');

assert.ok(
  src.includes('const p643GetTopicLabel = () =>'),
  'Must extract shared p643GetTopicLabel helper for miss and hit tracking'
);
assert.ok(
  src.includes('app.EK._p643MissedLabels[missLbl643] = true'),
  'Must record missed grammar/topic labels in app.EK._p643MissedLabels on wrong answers'
);
assert.ok(
  src.includes('const p643HadRecentMiss ='),
  'Must check whether the same topic label was just missed in the current session'
);
assert.ok(
  src.includes('if (p643HadRecentMiss) return `🌱 さっき間違えた「${p586ConcreteLabel}」、今回はできたね！`'),
  'Must replace contradictory "バッチリ" praise with truthful turnaround praise after a recent miss'
);
assert.ok(
  src.includes('delete app.EK._p643MissedLabels[p586ConcreteLabel]'),
  'Must clear the missed flag after delivering turnaround praise'
);

console.log('PASS phase-643-praise-no-contradiction');

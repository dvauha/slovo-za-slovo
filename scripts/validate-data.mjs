import { QUESTIONS, QUESTION_BY_ID, SKILL_LABELS } from '../src/data/questions.ts';
import { ROUND_PLAN, ROUND_SIZE, TOPIC_IDS } from '../src/data/topics.ts';
import { buildRound, pickReplacement } from '../src/lib/learning.ts';

const errors = [];
const ids = new Set();

for (const q of QUESTIONS) {
  if (ids.has(q.id)) errors.push(`Duplicate id: ${q.id}`);
  ids.add(q.id);
  if (!TOPIC_IDS.includes(q.topicId)) errors.push(`Bad topicId: ${q.id}`);
  if (![1, 2, 3].includes(q.difficulty)) errors.push(`Bad difficulty: ${q.id}`);
  if (!SKILL_LABELS[q.skill]) errors.push(`Unknown skill ${q.skill} in ${q.id}`);
  if (!q.prompt || !q.explanation) errors.push(`Empty text: ${q.id}`);
  if (/[—–]/.test(q.prompt + q.explanation + JSON.stringify(q))) errors.push(`Dash found in ${q.id}`);
  if (q.kind === 'single') {
    if (!q.options.some((o) => o.id === q.correct)) errors.push(`Bad correct in ${q.id}`);
    if (new Set(q.options.map((o) => o.id)).size !== q.options.length) errors.push(`Duplicate option id in ${q.id}`);
  }
  if (q.kind === 'multiple') {
    if (q.correct.length < 2) errors.push(`Multiple with <2 correct: ${q.id}`);
    if (!q.correct.every((id) => q.options.some((o) => o.id === id))) errors.push(`Bad correct in ${q.id}`);
  }
  if (q.kind === 'input' && (!q.answers?.length || q.answers.some((a) => !a.trim()))) errors.push(`Bad input answers: ${q.id}`);
  if (q.kind === 'sort') {
    const bucketIds = new Set(q.buckets.map((b) => b.id));
    if (!q.items.every((item) => bucketIds.has(item.bucket))) errors.push(`Bad sort bucket in ${q.id}`);
    if (!q.items.every((item, i) => q.items.findIndex((other) => other.text === item.text) === i)) errors.push(`Duplicate sort item in ${q.id}`);
  }
}

const counts = {};
for (const topicId of TOPIC_IDS) {
  counts[topicId] = { total: 0, 1: 0, 2: 0, 3: 0, kinds: {} };
  for (let run = 0; run < 30; run += 1) {
    const plan = buildRound(topicId);
    if (plan.length !== ROUND_SIZE) errors.push(`Round length ${plan.length} for ${topicId}`);
    if (new Set(plan).size !== ROUND_SIZE) errors.push(`Duplicate in round for ${topicId}: ${plan}`);
    plan.forEach((id, i) => {
      const q = QUESTION_BY_ID[id];
      if (!q) errors.push(`Missing question ${id}`);
      else if (q.difficulty !== ROUND_PLAN[i]) errors.push(`Difficulty mismatch ${id} at ${i}: ${q.difficulty} vs ${ROUND_PLAN[i]}`);
    });
    const seen = [...plan];
    for (let slot = 0; slot < ROUND_SIZE; slot += 1) {
      const q = QUESTION_BY_ID[plan[slot]];
      if (run === 0) {
        counts[topicId].total += 1;
        counts[topicId][q.difficulty] += 1;
        counts[topicId].kinds[q.kind] = (counts[topicId].kinds[q.kind] ?? 0) + 1;
      }
      const replacement = pickReplacement(q, seen);
      if (!replacement || replacement.id === q.id) errors.push(`No replacement for ${q.id}`);
      if (replacement.topicId !== topicId) errors.push(`Replacement from other topic for ${q.id}`);
      seen.push(replacement.id);
    }
  }
}

for (const topicId of TOPIC_IDS) {
  const c = counts[topicId];
  if (c[1] < 3 || c[2] < 4 || c[3] < 3) errors.push(`Not enough questions for ${topicId}: ${JSON.stringify(c)}`);
}

console.log('Questions:', QUESTIONS.length);
console.log('Counts (first round):', JSON.stringify(counts));
if (errors.length) {
  console.log('ERRORS:');
  for (const error of errors) console.log(' -', error);
  process.exit(1);
} else {
  console.log('OK: data and round generation are valid.');
}

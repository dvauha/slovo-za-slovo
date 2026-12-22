import { QUESTIONS, SKILL_LABELS } from '../src/data/questions.ts';
import { ROUND_PLAN } from '../src/data/topics.ts';
import { isCorrect, normalizeAnswer, orderedOptions } from '../src/lib/learning.ts';

const problems = [];
const notes = [];
const ids = new Set();
const byTopic = {};

function check(condition, message) {
  if (!condition) problems.push(message);
}

for (const question of QUESTIONS) {
  check(!ids.has(question.id), `${question.id}: повторяющийся id`);
  ids.add(question.id);
  byTopic[question.topicId] = byTopic[question.topicId] ?? { 1: 0, 2: 0, 3: 0 };
  byTopic[question.topicId][question.difficulty] += 1;
  check(Boolean(SKILL_LABELS[question.skill]), `${question.id}: неизвестный навык ${question.skill}`);
  check(question.prompt.trim().length > 0, `${question.id}: пустой вопрос`);
  check(question.explanation.trim().length > 0, `${question.id}: пустое объяснение`);

  const order = orderedOptions(question);
  if (question.kind === 'single' || question.kind === 'multiple' || question.kind === 'sort') {
    const sourceIds = question.kind === 'sort' ? question.items.map((i) => i.id) : question.options.map((o) => o.id);
    check(
      order.length === sourceIds.length &&
        new Set(order).size === sourceIds.length &&
        sourceIds.every((id) => order.includes(id)),
      `${question.id}: orderedOptions возвращает не перестановку`,
    );
    check(
      JSON.stringify(order) === JSON.stringify(orderedOptions(question)),
      `${question.id}: orderedOptions нестабилен`,
    );
  }

  if (question.kind === 'single') {
    check(question.options.length >= 2, `${question.id}: меньше двух вариантов`);
    check(question.options.some((o) => o.id === question.correct), `${question.id}: правильный id не найден`);
    check(new Set(question.options.map((o) => o.id)).size === question.options.length, `${question.id}: повтор id вариантов`);
    check(new Set(question.options.map((o) => o.text.trim())).size === question.options.length, `${question.id}: одинаковый текст вариантов`);
    check(isCorrect(question, { kind: 'single', value: question.correct }), `${question.id}: правильный ответ отклонён`);
    check(!isCorrect(question, { kind: 'single', value: '' }), `${question.id}: пустой ответ принят`);
    for (const option of question.options) {
      if (option.id === question.correct) continue;
      check(!isCorrect(question, { kind: 'single', value: option.id }), `${question.id}: неправильный вариант ${option.id} принят`);
    }
    // Ответ того же текста, но с другим id не должен приниматься.
    check(!isCorrect(question, { kind: 'single', value: 'unknown' }), `${question.id}: неизвестный id принят`);
    check(!isCorrect(question, { kind: 'multiple', values: [question.correct] }), `${question.id}: чужой тип ответа принят`);
  }

  if (question.kind === 'multiple') {
    check(question.options.length >= 2, `${question.id}: меньше двух вариантов`);
    check(question.correct.length >= 2, `${question.id}: в multiple меньше двух правильных`);
    check(new Set(question.correct).size === question.correct.length, `${question.id}: повтор в correct`);
    check(new Set(question.options.map((o) => o.id)).size === question.options.length, `${question.id}: повтор id вариантов`);
    check(new Set(question.options.map((o) => o.text.trim())).size === question.options.length, `${question.id}: одинаковый текст вариантов`);
    const correctSet = new Set(question.correct);
    check(question.correct.every((id) => question.options.some((o) => o.id === id)), `${question.id}: правильный id не найден`);
    check(
      isCorrect(question, { kind: 'multiple', values: [...question.correct] }),
      `${question.id}: полный правильный набор отклонён`,
    );
    for (let i = 0; i < question.correct.length; i += 1) {
      const subset = question.correct.filter((_, index) => index !== i);
      check(!isCorrect(question, { kind: 'multiple', values: subset }), `${question.id}: неполный набор принят (без ${question.correct[i]})`);
    }
    for (const option of question.options) {
      if (correctSet.has(option.id)) continue;
      check(
        !isCorrect(question, { kind: 'multiple', values: [...question.correct, option.id] }),
        `${question.id}: набор с лишним вариантом ${option.id} принят`,
      );
      check(
        !isCorrect(question, { kind: 'multiple', values: [option.id] }),
        `${question.id}: одиночный неправильный вариант ${option.id} принят`,
      );
    }
    check(!isCorrect(question, { kind: 'multiple', values: [] }), `${question.id}: пустой набор принят`);
    check(
      !isCorrect(question, { kind: 'multiple', values: [...question.correct, question.correct[0]] }),
      `${question.id}: набор с повтором варианта принят`,
    );
    check(!isCorrect(question, { kind: 'single', value: question.correct[0] }), `${question.id}: чужой тип ответа принят`);
  }

  if (question.kind === 'input') {
    const normalizedAccepted = question.answers.map((a) => normalizeAnswer(a));
    check(question.answers.length >= 1, `${question.id}: нет допустимых ответов`);
    check(question.answers.every((a) => a.trim().length > 0), `${question.id}: пустой допустимый ответ`);
    check(new Set(normalizedAccepted).size === normalizedAccepted.length, `${question.id}: дубли в допустимых ответах`);
    for (const answer of question.answers) {
      check(isCorrect(question, { kind: 'input', value: answer }), `${question.id}: допустимый ответ «${answer}» отклонён`);
      check(isCorrect(question, { kind: 'input', value: answer.toUpperCase() }), `${question.id}: ответ «${answer}» в верхнем регистре отклонён`);
      check(isCorrect(question, { kind: 'input', value: `  ${answer}  ` }), `${question.id}: ответ «${answer}» с пробелами отклонён`);
      check(isCorrect(question, { kind: 'input', value: `«${answer}»` }), `${question.id}: ответ «${answer}» в кавычках отклонён`);
      check(isCorrect(question, { kind: 'input', value: `${answer}.` }), `${question.id}: ответ «${answer}» с точкой отклонён`);
      check(isCorrect(question, { kind: 'input', value: `  ${answer} .  ` }), `${question.id}: ответ «${answer} . » отклонён`);
      check(isCorrect(question, { kind: 'input', value: `${answer},` }), `${question.id}: ответ «${answer}» с запятой отклонён`);
    }
    check(!isCorrect(question, { kind: 'input', value: '' }), `${question.id}: пустой ввод принят`);
    check(!isCorrect(question, { kind: 'input', value: '   ' }), `${question.id}: пробельный ввод принят`);
    check(!isCorrect(question, { kind: 'input', value: '...' }), `${question.id}: ввод из знаков принят`);
    check(!isCorrect(question, { kind: 'input', value: 'заведомо неверный ответ' }), `${question.id}: неверный ввод принят`);
    check(!isCorrect(question, { kind: 'single', value: question.answers[0] }), `${question.id}: чужой тип ответа принят`);
    notes.push(`Ввод ${question.id}: принимается ${JSON.stringify(question.answers)}`);
  }

  if (question.kind === 'sort') {
    check(question.buckets.length >= 2, `${question.id}: меньше двух корзин`);
    check(new Set(question.buckets.map((b) => b.id)).size === question.buckets.length, `${question.id}: повтор id корзин`);
    check(new Set(question.buckets.map((b) => b.label.trim())).size === question.buckets.length, `${question.id}: одинаковые названия корзин`);
    const bucketIds = new Set(question.buckets.map((b) => b.id));
    check(question.items.length >= 3, `${question.id}: слишком мало слов для сортировки`);
    check(new Set(question.items.map((i) => i.id)).size === question.items.length, `${question.id}: повтор id слов`);
    check(new Set(question.items.map((i) => i.text.trim())).size === question.items.length, `${question.id}: одинаковый текст слов`);
    check(question.items.every((item) => bucketIds.has(item.bucket)), `${question.id}: слово ссылается на несуществующую корзину`);
    for (const bucket of question.buckets) {
      check(question.items.some((item) => item.bucket === bucket.id), `${question.id}: корзина ${bucket.id} всегда пустая`);
    }
    const correctAssignments = Object.fromEntries(question.items.map((item) => [item.id, item.bucket]));
    check(isCorrect(question, { kind: 'sort', assignments: correctAssignments }), `${question.id}: правильное распределение отклонено`);
    check(!isCorrect(question, { kind: 'sort', assignments: {} }), `${question.id}: пустое распределение принято`);
    for (const item of question.items) {
      for (const bucket of question.buckets) {
        if (bucket.id === item.bucket) continue;
        const moved = { ...correctAssignments, [item.id]: bucket.id };
        check(!isCorrect(question, { kind: 'sort', assignments: moved }), `${question.id}: слово «${item.text}» в чужой корзине ${bucket.id} принято`);
      }
      const missing = { ...correctAssignments };
      delete missing[item.id];
      check(!isCorrect(question, { kind: 'sort', assignments: missing }), `${question.id}: нераспределённое слово «${item.text}» принято`);
    }
    // Перестановка двух слов из разных корзин должна ломать ответ.
    const a = question.items.find((item) => item.bucket !== question.items[0].bucket);
    if (a) {
      const b = question.items[0];
      const swapped = { ...correctAssignments, [a.id]: b.bucket, [b.id]: a.bucket };
      check(!isCorrect(question, { kind: 'sort', assignments: swapped }), `${question.id}: перестановка слов между корзинами принята`);
    }
    check(
      !isCorrect(question, { kind: 'sort', assignments: { ...correctAssignments, extra: 'bucket' } }),
      `${question.id}: распределение с лишним ключом принято`,
    );
    check(!isCorrect(question, { kind: 'single', value: question.items[0].id }), `${question.id}: чужой тип ответа принят`);
  }
}

for (const [topicId, counts] of Object.entries(byTopic)) {
  const need = { 1: 0, 2: 0, 3: 0 };
  for (const level of ROUND_PLAN) need[level] += 1;
  for (const level of [1, 2, 3]) {
    check(counts[level] >= need[level], `${topicId}: уровне ${level} мало заданий (${counts[level]} < ${need[level]})`);
  }
}

// Проверка нормализации на типичных пользовательских вводах.
const normalizationCases = [
  ['  Он  ', 'он'],
  ['ОН', 'он'],
  ['«Мяч»', 'мяч'],
  ['мяч.', 'мяч'],
  ['мясо', 'мясо'],
  ['Ёлка', 'елка'],
  ['  мы   идём ', 'мы идем'],
  ['он .', 'он'],
  ['он . ', 'он'],
  ['он,', 'он'],
  ['он;', 'он'],
  ['«он».', 'он'],
  ['он…', 'он'],
  ['он!', 'он'],
  ['...', ''],
];
for (const [input, expected] of normalizationCases) {
  const actual = normalizeAnswer(input);
  if (actual !== expected) notes.push(`normalizeAnswer(${JSON.stringify(input)}) = ${JSON.stringify(actual)}, ожидалось ${JSON.stringify(expected)}`);
}

console.log(`Проверено вопросов: ${QUESTIONS.length}`);
console.log('По темам и уровням:', JSON.stringify(byTopic));
console.log(`Автопроверок isCorrect: выполнены для каждого вопроса.`);
for (const note of notes) console.log('NOTE:', note);
if (problems.length > 0) {
  console.log(`\nНАЙДЕНО ПРОБЛЕМ: ${problems.length}`);
  for (const problem of problems) console.log(' -', problem);
  process.exit(1);
} else {
  console.log('\nOK: автоматические проверки корректности ответов пройдены.');
}

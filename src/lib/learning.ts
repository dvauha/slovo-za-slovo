import { QUESTION_BY_ID, questionsForTopic } from '../data/questions';
import { ROUND_PLAN, ROUND_SIZE } from '../data/topics';
import type { Difficulty, Question, TopicId } from '../types';

export type AnswerResponse =
  | { kind: 'single'; value: string }
  | { kind: 'multiple'; values: string[] }
  | { kind: 'input'; value: string }
  | { kind: 'sort'; assignments: Record<string, string> };

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRandom<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function shuffle<T>(items: T[]): T[] {
  return shuffleWithRandom(items, Math.random);
}

export function deterministicShuffle<T>(items: T[], seed: string): T[] {
  return shuffleWithRandom(items, mulberry32(hashString(seed)));
}

/** Варианты ответа и слова для сортировки перемешиваются одинаково при каждом открытии задания. */
export function orderedOptions(question: Question): string[] {
  if (question.kind === 'single' || question.kind === 'multiple') {
    return deterministicShuffle(
      question.options.map((option) => option.id),
      `${question.id}:options`,
    );
  }
  if (question.kind === 'sort') {
    return deterministicShuffle(
      question.items.map((item) => item.id),
      `${question.id}:items`,
    );
  }
  return [];
}

export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?,;:…]+$/g, '')
    .trim();
}

export function isCorrect(question: Question, response: AnswerResponse): boolean {
  if (question.kind === 'single' && response.kind === 'single') {
    return response.value === question.correct;
  }
  if (question.kind === 'multiple' && response.kind === 'multiple') {
    const given = new Set(response.values);
    // Повторы в ответе не допускаются: пользователь выбирает каждый вариант один раз.
    if (given.size !== response.values.length) return false;
    if (given.size !== question.correct.length) return false;
    return question.correct.every((id) => given.has(id));
  }
  if (question.kind === 'input' && response.kind === 'input') {
    const normalized = normalizeAnswer(response.value);
    if (!normalized) return false;
    const accepted = question.answers.map(normalizeAnswer);
    return accepted.includes(normalized);
  }
  if (question.kind === 'sort' && response.kind === 'sort') {
    const assignedIds = Object.keys(response.assignments);
    // В ответе должны быть ровно все слова задания, без пропусков и лишних ключей.
    if (assignedIds.length !== question.items.length) return false;
    return question.items.every((item) => response.assignments[item.id] === item.bucket);
  }
  return false;
}

function randomSample<T>(pool: T[], count: number): T[] {
  return shuffle(pool).slice(0, count);
}

/**
 * Собирает раунд из 10 заданий: 2 задания 1-го уровня, 4 задания 2-го уровня
 * и 4 задания 3-го уровня. По возможности избегает заданий прошлой попытки.
 */
export function buildRound(topicId: TopicId, avoidIds: string[] = []): string[] {
  const avoid = new Set(avoidIds);
  const topicQuestions = questionsForTopic(topicId);
  const pickedByDifficulty: Record<Difficulty, Question[]> = { 1: [], 2: [], 3: [] };

  for (const difficulty of [1, 2, 3] as Difficulty[]) {
    const needed = ROUND_PLAN.filter((level) => level === difficulty).length;
    const pool = topicQuestions.filter((question) => question.difficulty === difficulty);
    const fresh = shuffle(pool.filter((question) => !avoid.has(question.id)));
    const familiar = shuffle(pool.filter((question) => avoid.has(question.id)));
    pickedByDifficulty[difficulty] = [...fresh, ...familiar].slice(0, needed);
  }

  const cursors: Record<Difficulty, number> = { 1: 0, 2: 0, 3: 0 };
  return ROUND_PLAN.map((difficulty) => {
    const question = pickedByDifficulty[difficulty][cursors[difficulty]];
    cursors[difficulty] += 1;
    return question.id;
  });
}

export function pickReplacement(current: Question, seenIds: string[]): Question {
  const seen = new Set(seenIds);
  const sameTopic = questionsForTopic(current.topicId);
  const bands: Question[][] = [
    sameTopic.filter(
      (question) =>
        question.skill === current.skill &&
        question.difficulty === current.difficulty &&
        !seen.has(question.id),
    ),
    sameTopic.filter((question) => question.difficulty === current.difficulty && !seen.has(question.id)),
    sameTopic.filter((question) => question.skill === current.skill && !seen.has(question.id)),
    sameTopic.filter((question) => question.difficulty === current.difficulty && question.id !== current.id),
    sameTopic.filter((question) => question.skill === current.skill && question.id !== current.id),
    sameTopic.filter((question) => question.id !== current.id),
    Object.values(QUESTION_BY_ID).filter((question) => question.id !== current.id),
  ];

  for (const band of bands) {
    if (band.length > 0) {
      return band[Math.floor(Math.random() * band.length)];
    }
  }
  return current;
}

export function questionById(id: string): Question | undefined {
  return QUESTION_BY_ID[id];
}

export interface ActiveRound {
  topicId: TopicId;
  plan: string[];
  slotIndex: number;
  currentQuestionId: string;
  seenIds: string[];
  firstTryFlags: boolean[];
  currentHadWrong: boolean;
  xpEarned: number;
  roundMistakes: string[];
  startedAt: number;
}

export function createActiveRound(topicId: TopicId, avoidIds: string[] = []): ActiveRound {
  const plan = buildRound(topicId, avoidIds);
  return {
    topicId,
    plan,
    slotIndex: 0,
    currentQuestionId: plan[0],
    seenIds: [...plan],
    firstTryFlags: [],
    currentHadWrong: false,
    xpEarned: 0,
    roundMistakes: [],
    startedAt: Date.now(),
  };
}

export function validateActiveRound(value: unknown): ActiveRound | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<ActiveRound>;
  if (typeof candidate.topicId !== 'string') return null;
  if (!Array.isArray(candidate.plan) || candidate.plan.length !== ROUND_SIZE) return null;
  if (!candidate.plan.every((id) => typeof id === 'string' && Boolean(QUESTION_BY_ID[id]))) return null;
  if (typeof candidate.slotIndex !== 'number' || candidate.slotIndex < 0 || candidate.slotIndex >= ROUND_SIZE) {
    return null;
  }
  if (typeof candidate.currentQuestionId !== 'string' || !QUESTION_BY_ID[candidate.currentQuestionId]) {
    return null;
  }
  const seenIds = Array.isArray(candidate.seenIds)
    ? candidate.seenIds.filter((id): id is string => typeof id === 'string')
    : candidate.plan;
  return {
    topicId: candidate.topicId as TopicId,
    plan: candidate.plan,
    slotIndex: candidate.slotIndex,
    currentQuestionId: candidate.currentQuestionId,
    seenIds,
    firstTryFlags: Array.isArray(candidate.firstTryFlags)
      ? candidate.firstTryFlags.map(Boolean).slice(0, ROUND_SIZE)
      : [],
    currentHadWrong: Boolean(candidate.currentHadWrong),
    xpEarned: typeof candidate.xpEarned === 'number' ? candidate.xpEarned : 0,
    roundMistakes: Array.isArray(candidate.roundMistakes)
      ? candidate.roundMistakes.filter((skill): skill is string => typeof skill === 'string')
      : [],
    startedAt: typeof candidate.startedAt === 'number' ? candidate.startedAt : Date.now(),
  };
}

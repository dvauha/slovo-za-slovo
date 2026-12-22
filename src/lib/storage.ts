import {
  DAILY_GOAL,
  PASS_FIRST_TRY,
  ROUND_SIZE,
  TOPIC_IDS,
  XP_AFTER_HELP,
  XP_FIRST_TRY,
  XP_ROUND_BONUS,
  starsForFirstTry,
} from '../data/topics';
import type { ProgressState, Question, TopicId, TopicProgress } from '../types';
import { validateActiveRound, type ActiveRound } from './learning';

export const PROGRESS_KEY = 'slovo-za-slovo-progress-v2';
export const ACTIVE_ROUND_KEY = 'slovo-za-slovo-active-round-v1';
export const SURVEY_KEY = 'slovo-za-slovo-survey-v1';

export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function yesterdayKey(): string {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return localDateKey(date);
}

function emptyTopicProgress(): TopicProgress {
  return { attempts: 0, bestFirstTry: 0, bestStars: 0, passed: false, lastPlayedAt: null };
}

export function createInitialProgress(): ProgressState {
  return {
    version: 2,
    xp: 0,
    streak: { count: 0, lastActiveDate: null },
    daily: { date: localDateKey(), xp: 0, goal: DAILY_GOAL, reached: false },
    totalSolved: 0,
    totalFirstTry: 0,
    totalSlots: 0,
    topics: {
      pronouns: emptyTopicProgress(),
      personal: emptyTopicProgress(),
      nouns: emptyTopicProgress(),
      cases: emptyTopicProgress(),
    },
    mistakes: {},
    lastTopicId: null,
  };
}

function cloneProgress(state: ProgressState): ProgressState {
  return JSON.parse(JSON.stringify(state)) as ProgressState;
}

export function normalizeProgress(raw: unknown): ProgressState {
  const initial = createInitialProgress();
  if (!raw || typeof raw !== 'object') return initial;
  const data = raw as Partial<ProgressState>;
  const topics = { ...initial.topics };
  for (const topicId of TOPIC_IDS) {
    const saved = data.topics?.[topicId];
    if (saved && typeof saved === 'object') {
      topics[topicId] = {
        attempts: Number.isFinite(saved.attempts) ? Number(saved.attempts) : 0,
        bestFirstTry: Number.isFinite(saved.bestFirstTry) ? Math.min(ROUND_SIZE, Math.max(0, Number(saved.bestFirstTry))) : 0,
        bestStars: Number.isFinite(saved.bestStars) ? Math.min(3, Math.max(0, Number(saved.bestStars))) : 0,
        passed: Boolean(saved.passed),
        lastPlayedAt: Number.isFinite(saved.lastPlayedAt) ? Number(saved.lastPlayedAt) : null,
      };
    }
  }

  const savedDaily = data.daily;
  const daily =
    savedDaily && savedDaily.date === initial.daily.date
      ? {
          date: savedDaily.date,
          xp: Number.isFinite(savedDaily.xp) ? Math.max(0, Number(savedDaily.xp)) : 0,
          goal: DAILY_GOAL,
          reached: Boolean(savedDaily.reached),
        }
      : initial.daily;

  const lastActiveDate = typeof data.streak?.lastActiveDate === 'string' ? data.streak.lastActiveDate : null;
  const today = localDateKey();
  const yesterday = yesterdayKey();
  const streakCount = Number.isFinite(data.streak?.count) ? Math.max(0, Number(data.streak?.count)) : 0;
  const streak =
    lastActiveDate === today || lastActiveDate === yesterday
      ? { count: streakCount, lastActiveDate }
      : { count: 0, lastActiveDate: null };

  return {
    version: 2,
    xp: Number.isFinite(data.xp) ? Math.max(0, Number(data.xp)) : 0,
    streak,
    daily,
    totalSolved: Number.isFinite(data.totalSolved) ? Math.max(0, Number(data.totalSolved)) : 0,
    totalFirstTry: Number.isFinite(data.totalFirstTry) ? Math.max(0, Number(data.totalFirstTry)) : 0,
    totalSlots: Number.isFinite(data.totalSlots) ? Math.max(0, Number(data.totalSlots)) : 0,
    topics,
    mistakes: data.mistakes && typeof data.mistakes === 'object' ? data.mistakes : {},
    lastTopicId: TOPIC_IDS.includes(data.lastTopicId as TopicId) ? (data.lastTopicId as TopicId) : null,
  };
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createInitialProgress();
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
  } catch {
    // Если хранилище недоступно, приложение продолжит работать до перезагрузки.
  }
}

export function getEffectiveStreak(state: ProgressState): number {
  const last = state.streak.lastActiveDate;
  if (last === localDateKey() || last === yesterdayKey()) return state.streak.count;
  return 0;
}

export function getDailyXp(state: ProgressState): number {
  return state.daily.date === localDateKey() ? state.daily.xp : 0;
}

function applyXp(state: ProgressState, amount: number): { next: ProgressState; goalReachedNow: boolean } {
  const next = cloneProgress(state);
  const today = localDateKey();

  if (next.daily.date !== today) {
    next.daily = { date: today, xp: 0, goal: DAILY_GOAL, reached: false };
  }

  const wasReached = next.daily.reached;
  next.xp += amount;
  next.daily.xp += amount;
  next.daily.reached = wasReached || next.daily.xp >= next.daily.goal;

  if (next.streak.lastActiveDate !== today) {
    next.streak.count = next.streak.lastActiveDate === yesterdayKey() ? next.streak.count + 1 : 1;
    next.streak.lastActiveDate = today;
  }

  return { next, goalReachedNow: !wasReached && next.daily.reached };
}

export function recordWrongAnswer(state: ProgressState, question: Question): ProgressState {
  const next = cloneProgress(state);
  const existing = next.mistakes[question.skill];
  next.mistakes[question.skill] = {
    skill: question.skill,
    topicId: question.topicId,
    count: (existing?.count ?? 0) + 1,
    lastAt: Date.now(),
  };
  return next;
}

export function recordCorrectAnswer(
  state: ProgressState,
  question: Question,
  firstTry: boolean,
): { state: ProgressState; goalReachedNow: boolean; xpAwarded: number } {
  const working = cloneProgress(state);
  working.totalSolved += 1;
  if (firstTry) {
    delete working.mistakes[question.skill];
  }
  const xpAwarded = firstTry ? XP_FIRST_TRY : XP_AFTER_HELP;
  const { next, goalReachedNow } = applyXp(working, xpAwarded);
  next.lastTopicId = question.topicId;
  return { state: next, goalReachedNow, xpAwarded };
}

export interface RoundSummaryInput {
  topicId: TopicId;
  firstTryCorrect: number;
  stars: number;
  passed: boolean;
}

export function finishRound(
  state: ProgressState,
  input: RoundSummaryInput,
): { state: ProgressState; bonus: number; goalReachedNow: boolean } {
  const prevPassed = state.topics[input.topicId].passed;
  const working = cloneProgress(state);
  const topic = working.topics[input.topicId];
  topic.attempts += 1;
  topic.bestFirstTry = Math.max(topic.bestFirstTry, input.firstTryCorrect);
  topic.bestStars = Math.max(topic.bestStars, input.stars) as 0 | 1 | 2 | 3;
  topic.passed = topic.passed || input.passed;
  topic.lastPlayedAt = Date.now();
  working.lastTopicId = input.topicId;
  working.totalSlots += ROUND_SIZE;
  working.totalFirstTry += input.firstTryCorrect;

  const bonus = input.passed && !prevPassed ? XP_ROUND_BONUS : 0;
  if (bonus > 0) {
    const { next, goalReachedNow } = applyXp(working, bonus);
    return { state: next, bonus, goalReachedNow };
  }
  return { state: working, bonus: 0, goalReachedNow: false };
}

export function calculateStars(firstTryCorrect: number): number {
  return starsForFirstTry(firstTryCorrect);
}

export function isRoundPassed(firstTryCorrect: number): boolean {
  return firstTryCorrect >= PASS_FIRST_TRY;
}

export function loadActiveRound(): ActiveRound | null {
  try {
    const raw = localStorage.getItem(ACTIVE_ROUND_KEY);
    if (!raw) return null;
    return validateActiveRound(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveActiveRound(round: ActiveRound | null): void {
  try {
    if (!round) {
      localStorage.removeItem(ACTIVE_ROUND_KEY);
    } else {
      localStorage.setItem(ACTIVE_ROUND_KEY, JSON.stringify(round));
    }
  } catch {
    // Игнорируем недоступность хранилища.
  }
}

export function clearActiveRound(): void {
  saveActiveRound(null);
}

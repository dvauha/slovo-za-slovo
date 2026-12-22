import { QUESTIONS } from './data';
import { computeResult } from './logic';

export const SURVEY_STORAGE_KEY = 'slovo-za-slovo-survey-v1';
const TOTAL_QUESTIONS = QUESTIONS.length;

export type SurveyPhase = 'intro' | 'quiz' | 'result';

export interface SurveyState {
  phase: SurveyPhase;
  current: number;
  answers: Record<string, string>;
}

export function freshSurveyState(): SurveyState {
  return { phase: 'intro', current: 0, answers: {} };
}

export function loadSurvey(): SurveyState {
  try {
    const raw = localStorage.getItem(SURVEY_STORAGE_KEY);
    if (!raw) return freshSurveyState();
    const parsed = JSON.parse(raw) as Partial<SurveyState>;
    const rawAnswers =
      parsed.answers && typeof parsed.answers === 'object'
        ? (parsed.answers as Record<string, unknown>)
        : {};
    const answers: Record<string, string> = {};
    for (const question of QUESTIONS) {
      const value = rawAnswers[question.id];
      if (typeof value === 'string' && question.options.some((option) => option.id === value)) {
        answers[question.id] = value;
      }
    }
    const current =
      typeof parsed.current === 'number'
        ? Math.min(Math.max(0, Math.floor(parsed.current)), TOTAL_QUESTIONS - 1)
        : 0;
    let phase: SurveyPhase =
      parsed.phase === 'quiz' || parsed.phase === 'result' || parsed.phase === 'intro'
        ? parsed.phase
        : 'intro';
    if (phase === 'result' && !computeResult(answers)) phase = 'quiz';
    return { phase, current, answers };
  } catch {
    return freshSurveyState();
  }
}

export function saveSurvey(state: SurveyState): void {
  try {
    localStorage.setItem(SURVEY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Если хранилище недоступно, опрос работает до перезагрузки.
  }
}

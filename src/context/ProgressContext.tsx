import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { XP_AFTER_HELP, XP_FIRST_TRY } from '../data/topics';
import {
  finishRound as finishRoundInState,
  loadProgress,
  recordCorrectAnswer,
  recordWrongAnswer,
  saveProgress,
  type RoundSummaryInput,
} from '../lib/storage';
import type { ProgressState, Question } from '../types';

interface ProgressContextValue {
  progress: ProgressState;
  recordWrong: (question: Question) => void;
  recordCorrect: (question: Question, firstTry: boolean) => number;
  finishRound: (input: RoundSummaryInput) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<ProgressState>(loadProgress);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const recordWrong = useCallback((question: Question) => {
    setProgress((prev) => recordWrongAnswer(prev, question));
  }, []);

  const recordCorrect = useCallback((question: Question, firstTry: boolean) => {
    setProgress((prev) => recordCorrectAnswer(prev, question, firstTry).state);
    return firstTry ? XP_FIRST_TRY : XP_AFTER_HELP;
  }, []);

  const finishRound = useCallback((input: RoundSummaryInput) => {
    setProgress((prev) => finishRoundInState(prev, input).state);
  }, []);

  const value = useMemo<ProgressContextValue>(
    () => ({ progress, recordWrong, recordCorrect, finishRound }),
    [progress, recordWrong, recordCorrect, finishRound],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const context = useContext(ProgressContext);
  if (!context) {
    throw new Error('useProgress должен использоваться внутри ProgressProvider');
  }
  return context;
}

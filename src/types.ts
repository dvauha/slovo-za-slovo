export type TopicId = 'pronouns' | 'personal' | 'nouns' | 'cases';
export type Difficulty = 1 | 2 | 3;

export interface Option {
  id: string;
  text: string;
}

interface QuestionBase {
  id: string;
  topicId: TopicId;
  skill: string;
  difficulty: Difficulty;
  prompt: string;
  explanation: string;
}

export interface SingleQuestion extends QuestionBase {
  kind: 'single';
  options: Option[];
  correct: string;
}

export interface MultipleQuestion extends QuestionBase {
  kind: 'multiple';
  options: Option[];
  correct: string[];
}

export interface InputQuestion extends QuestionBase {
  kind: 'input';
  answers: string[];
  placeholder?: string;
}

export interface SortBucket {
  id: string;
  label: string;
}

export interface SortItem {
  id: string;
  text: string;
  bucket: string;
}

export interface SortQuestion extends QuestionBase {
  kind: 'sort';
  items: SortItem[];
  buckets: SortBucket[];
}

export type Question = SingleQuestion | MultipleQuestion | InputQuestion | SortQuestion;

export interface ExampleToken {
  text: string;
  accent?: boolean;
}

export interface TopicRule {
  ruleTitle: string;
  summary: string;
  exampleLines: ExampleToken[][];
  exampleNote: string;
  remember: string;
  pictureCaption: string;
}

export type TopicIcon = 'chat' | 'person' | 'shapes' | 'compass';
export type TopicTone = 'peach' | 'sky' | 'lemon' | 'mint';

export interface Topic {
  id: TopicId;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  icon: TopicIcon;
  tone: TopicTone;
  rule: TopicRule;
}

export interface TopicProgress {
  attempts: number;
  bestFirstTry: number;
  bestStars: number;
  passed: boolean;
  lastPlayedAt: number | null;
}

export interface ProgressState {
  version: 2;
  xp: number;
  streak: {
    count: number;
    lastActiveDate: string | null;
  };
  daily: {
    date: string;
    xp: number;
    goal: number;
    reached: boolean;
  };
  totalSolved: number;
  totalFirstTry: number;
  totalSlots: number;
  topics: Record<TopicId, TopicProgress>;
  mistakes: Record<
    string,
    {
      skill: string;
      topicId: TopicId;
      count: number;
      lastAt: number;
    }
  >;
  lastTopicId: TopicId | null;
}

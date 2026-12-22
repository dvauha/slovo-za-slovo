import {
  FORMATS,
  FORMAT_ORDER,
  INSIGHT_QUESTION_IDS,
  QUESTIONS,
  type FormatId,
  type SurveyOption,
} from './data';

export interface SurveyResult {
  primary: FormatId;
  secondary: FormatId;
  scores: Record<FormatId, number>;
  percents: Record<FormatId, number>;
  gap: number;
  isBlend: boolean;
  insights: Array<{ category: string; text: string }>;
  sorted: FormatId[];
}

function optionFor(questionId: string, answers: Record<string, string>): SurveyOption | undefined {
  const question = QUESTIONS.find((item) => item.id === questionId);
  const optionId = answers[questionId];
  return question?.options.find((option) => option.id === optionId);
}

function interestPreference(answers: Record<string, string>): FormatId | undefined {
  const option = optionFor('interest', answers);
  if (!option) return undefined;
  const ranked = Object.entries(option.scores).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
  return ranked[0]?.[0] as FormatId | undefined;
}

export function computeResult(answers: Record<string, string>): SurveyResult | null {
  if (QUESTIONS.some((question) => !answers[question.id])) return null;

  const scores: Record<FormatId, number> = { workshop: 0, detective: 0, tournament: 0 };

  for (const question of QUESTIONS) {
    const option = question.options.find((item) => item.id === answers[question.id]);
    if (!option) continue;
    for (const formatId of FORMAT_ORDER) {
      scores[formatId] += option.scores[formatId] ?? 0;
    }
  }

  const preference = interestPreference(answers);
  const sorted = [...FORMAT_ORDER].sort((a, b) => {
    if (scores[b] !== scores[a]) return scores[b] - scores[a];
    if (preference === a) return -1;
    if (preference === b) return 1;
    return FORMAT_ORDER.indexOf(a) - FORMAT_ORDER.indexOf(b);
  });

  const primary = sorted[0];
  const secondary = sorted[1];
  const total = FORMAT_ORDER.reduce((sum, id) => sum + scores[id], 0) || 1;

  const percents: Record<FormatId, number> = {
    workshop: Math.round((scores.workshop / total) * 100),
    detective: Math.round((scores.detective / total) * 100),
    tournament: Math.round((scores.tournament / total) * 100),
  };
  const sum = percents.workshop + percents.detective + percents.tournament;
  percents[primary] += 100 - sum;

  const gap = percents[primary] - percents[secondary];
  const insights = INSIGHT_QUESTION_IDS.map((questionId) => {
    const question = QUESTIONS.find((item) => item.id === questionId);
    const option = optionFor(questionId, answers);
    return {
      category: question?.category ?? '',
      text: option?.insight ?? '',
    };
  }).filter((item) => item.text.length > 0);

  return {
    primary,
    secondary,
    scores,
    percents,
    gap,
    isBlend: gap <= 12,
    insights,
    sorted,
  };
}

export function buildResultText(result: SurveyResult): string {
  const primary = FORMATS[result.primary];
  const secondary = FORMATS[result.secondary];
  const lines: string[] = [];

  lines.push('Опросник «Слово за слово»: какой формат обучения нужен?');
  lines.push('');
  lines.push(`Рекомендованный формат: ${primary.title} (${primary.letter}).`);
  lines.push(
    `Профиль: ${FORMAT_ORDER.map((id) => `${FORMATS[id].title} ${result.percents[id]}%`).join(', ')}.`,
  );
  lines.push('');
  if (result.isBlend) {
    lines.push(`Формула: «${primary.title}» + элементы «${secondary.title}».`);
    lines.push(primary.blendTips[secondary.id]);
  } else {
    lines.push(
      `Дополнение: к «${primary.title}» можно добавить немного из «${secondary.title}». ${primary.blendTips[secondary.id]}`,
    );
  }
  lines.push('');
  lines.push('Что мы услышали:');
  for (const insight of result.insights) {
    lines.push(`- ${insight.text}`);
  }
  lines.push('');
  lines.push(`Режим занятий: ${primary.session}.`);
  lines.push('');
  lines.push('Что войдёт в приложение:');
  for (const mechanic of primary.mechanics) {
    lines.push(`- ${mechanic.title}: ${mechanic.text}`);
  }
  lines.push('');
  lines.push(`На что обратить внимание: ${primary.watchOut}`);
  lines.push('');
  lines.push('Общее для всех форматов: интерактивное объяснение, три уровня сложности, проверочные вопросы, разбор ошибки и новое похожее задание.');

  return lines.join('\n');
}

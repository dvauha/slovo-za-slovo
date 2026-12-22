import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  ArrowClockwise,
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  Check,
  CheckCircle,
  ImageSquare,
  Info,
  Lightning,
  Lightbulb,
  Sparkle,
  Target,
  Trophy,
  X,
  type Icon,
} from '@phosphor-icons/react';
import { Brand } from '../components/Brand';
import { QuestionCard } from '../components/QuestionCard';
import { Stars, TOPIC_ICONS } from '../components/topicUi';
import { TopicIllustration } from '../components/TopicIllustration';
import { FoxMascot } from '../survey/FoxMascot';
import { useProgress } from '../context/ProgressContext';
import { SKILL_LABELS } from '../data/questions';
import {
  LEVEL_META,
  ROUND_SIZE,
  TOPIC_BY_ID,
  TOPIC_IDS,
  XP_ROUND_BONUS,
} from '../data/topics';
import {
  createActiveRound,
  pickReplacement,
  questionById,
  type ActiveRound,
} from '../lib/learning';
import {
  calculateStars,
  clearActiveRound,
  isRoundPassed,
  loadActiveRound,
  saveActiveRound,
} from '../lib/storage';
import type { Difficulty, ExampleToken, Question, Topic, TopicId } from '../types';

const DIFFICULTY_NOTES: Record<Difficulty, string> = {
  1: 'Включаемся: применяем правило в коротких заданиях.',
  2: 'Два шага: контекст, сравнение и выбор.',
  3: 'Ловушки и рассуждения: нужно быть внимательным.',
};

const DIFFICULTY_ICONS: Record<Difficulty, Icon> = {
  1: Sparkle,
  2: Target,
  3: Trophy,
};

interface RoundResultData {
  firstTryCorrect: number;
  stars: number;
  passed: boolean;
  xpEarned: number;
  bonus: number;
  mistakes: string[];
  plan: string[];
}

type TopicStep = 'rule' | 'tasks' | 'result';

function getInitialTopicState(topicId: TopicId): { step: TopicStep; round: ActiveRound | null } {
  const active = loadActiveRound();
  if (active && active.topicId === topicId) {
    return { step: 'tasks', round: active };
  }
  return { step: 'rule', round: null };
}

function scrollToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
}

function ExampleLines({ lines }: { lines: ExampleToken[][] }) {
  return (
    <div className="rule-example__lines">
      {lines.map((line, lineIndex) => (
        <p className="rule-example__line" key={lineIndex}>
          {line.map((token, tokenIndex) =>
            token.accent ? (
              <mark key={tokenIndex}>{token.text}</mark>
            ) : (
              <span key={tokenIndex}>{token.text}</span>
            ),
          )}
        </p>
      ))}
    </div>
  );
}

function RuleSheet({ topic, onClose }: { topic: Topic; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section
        className="rule-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rule-sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          className="rule-sheet__close"
          aria-label="Закрыть правило"
          onClick={onClose}
        >
          <X size={22} weight="bold" />
        </button>
        <span className="rule-card__label">
          <BookOpenText size={19} weight="bold" />
          Короткое правило
        </span>
        <h2 id="rule-sheet-title">{topic.rule.ruleTitle}</h2>
        <p className="rule-sheet__summary">{topic.rule.summary}</p>
        <div className="rule-example">
          <span className="rule-example__label">Пример</span>
          <ExampleLines lines={topic.rule.exampleLines} />
          <p className="rule-example__note">{topic.rule.exampleNote}</p>
        </div>
        <div className="rule-remember">
          <Lightbulb size={21} weight="bold" />
          <p>
            <strong>Запомни:</strong> {topic.rule.remember}
          </p>
        </div>
        <button type="button" className="btn btn--primary btn--large btn--wide" onClick={onClose}>
          Понятно, вернуться к заданию
        </button>
      </section>
    </div>
  );
}

function RoundStepper({
  total,
  current,
  flags,
  hadWrong,
}: {
  total: number;
  current: number;
  flags: boolean[];
  hadWrong: boolean;
}) {
  const firstTryCount = flags.filter(Boolean).length;
  return (
    <div className="round-steps" aria-label={`Пройдено заданий: ${current} из ${total}, с первой попытки: ${firstTryCount}`}>
      <div className="round-steps__track" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => {
          const done = index < current;
          const isCurrent = index === current;
          const firstTry = flags[index];
          const classes = [
            'round-step',
            done ? (firstTry ? 'is-done-first' : 'is-done-help') : '',
            isCurrent ? 'is-current' : '',
            isCurrent && hadWrong ? 'is-retry' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <span className={classes} key={index}>
              {done ? (
                <Check size={15} weight="bold" />
              ) : isCurrent && hadWrong ? (
                <ArrowClockwise size={14} weight="bold" />
              ) : (
                index + 1
              )}
            </span>
          );
        })}
      </div>
      <div className="round-steps__legend">
        <span>
          С первой попытки: <strong>{firstTryCount}</strong>
        </span>
        <span>
          Осталось: <strong>{Math.max(0, total - current)}</strong>
        </span>
      </div>
    </div>
  );
}

export function TopicPage() {
  const { topicId } = useParams();
  const valid = TOPIC_IDS.includes(topicId as TopicId);
  if (!valid) return <Navigate to="/" replace />;
  return <TopicScreen key={topicId} topic={TOPIC_BY_ID[topicId as TopicId]} />;
}

function TopicScreen({ topic }: { topic: Topic }) {
  const navigate = useNavigate();
  const { progress, recordWrong, recordCorrect, finishRound } = useProgress();
  const [initial] = useState(() => getInitialTopicState(topic.id));
  const [step, setStep] = useState<TopicStep>(initial.step);
  const [round, setRound] = useState<ActiveRound | null>(initial.round);
  const [result, setResult] = useState<RoundResultData | null>(null);
  const [ruleOpen, setRuleOpen] = useState(false);

  const topicProgress = progress.topics[topic.id];
  const TopicIcon = TOPIC_ICONS[topic.icon];
  const question = round ? questionById(round.currentQuestionId) ?? null : null;

  useEffect(() => {
    if (step === 'tasks' && round) {
      saveActiveRound(round);
    }
  }, [step, round]);

  const closeRule = useCallback(() => setRuleOpen(false), []);

  const startNewRound = useCallback(
    (avoidIds: string[] = []) => {
      const nextRound = createActiveRound(topic.id, avoidIds);
      setRound(nextRound);
      setResult(null);
      setStep('tasks');
      scrollToTop();
    },
    [topic.id],
  );

  const handleWrong = useCallback(
    (wrongQuestion: Question) => {
      recordWrong(wrongQuestion);
      setRound((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          currentHadWrong: true,
          roundMistakes: prev.roundMistakes.includes(wrongQuestion.skill)
            ? prev.roundMistakes
            : [...prev.roundMistakes, wrongQuestion.skill],
        };
      });
    },
    [recordWrong],
  );

  const handleCorrect = useCallback(
    (correctQuestion: Question, firstTry: boolean) => {
      const xp = recordCorrect(correctQuestion, firstTry);
      setRound((prev) => (prev ? { ...prev, xpEarned: prev.xpEarned + xp } : prev));
      return xp;
    },
    [recordCorrect],
  );

  const handleSimilar = useCallback(() => {
    setRound((prev) => {
      if (!prev) return prev;
      const currentQuestion = questionById(prev.currentQuestionId);
      if (!currentQuestion) return prev;
      const replacement = pickReplacement(currentQuestion, prev.seenIds);
      return {
        ...prev,
        currentQuestionId: replacement.id,
        seenIds: [...prev.seenIds, replacement.id],
        currentHadWrong: true,
      };
    });
    scrollToTop();
  }, []);

  const handleNext = useCallback(
    (firstTry: boolean) => {
      if (!round) return;
      const newFlags = [...round.firstTryFlags];
      newFlags[round.slotIndex] = firstTry;

      if (round.slotIndex + 1 >= ROUND_SIZE) {
        const firstTryCorrect = newFlags.filter(Boolean).length;
        const stars = calculateStars(firstTryCorrect);
        const passed = isRoundPassed(firstTryCorrect);
        const bonus = passed && !progress.topics[topic.id].passed ? XP_ROUND_BONUS : 0;
        finishRound({
          topicId: topic.id,
          firstTryCorrect,
          stars,
          passed,
        });
        clearActiveRound();
        setRound({ ...round, firstTryFlags: newFlags, currentHadWrong: false });
        setResult({
          firstTryCorrect,
          stars,
          passed,
          xpEarned: round.xpEarned,
          bonus,
          mistakes: round.roundMistakes,
          plan: round.plan,
        });
        setStep('result');
        scrollToTop();
        return;
      }

      setRound({
        ...round,
        firstTryFlags: newFlags,
        slotIndex: round.slotIndex + 1,
        currentQuestionId: round.plan[round.slotIndex + 1],
        currentHadWrong: false,
      });
      scrollToTop();
    },
    [finishRound, progress.topics, round, topic.id],
  );

  const currentXP = progress.xp;

  return (
    <div className="topic-shell">
      <header className="topic-topbar">
        <div className="topic-topbar__inner">
          <button type="button" className="topic-back" onClick={() => navigate('/')}>
            <ArrowLeft size={19} weight="bold" />
            <span>Все темы</span>
          </button>
          <div className="topic-topbar__brand">
            <Brand onClick={() => navigate('/')} />
          </div>
          <span className="stat-chip stat-chip--xp" aria-label={`Опыт: ${currentXP}`}>
            <Lightning size={18} weight="fill" />
            <span>{currentXP} XP</span>
          </span>
        </div>
      </header>

      {step === 'rule' && (
        <main className="topic-main">
          <section className="topic-heading" aria-labelledby="topic-title">
            <span className="eyebrow">Тема {String(topic.order).padStart(2, '0')} из 4</span>
            <div className="topic-heading__row">
              <span className={`topic-heading__icon topic-heading__icon--${topic.tone}`}>
                <TopicIcon size={36} weight="bold" />
              </span>
              <div>
                <h1 id="topic-title">{topic.title}</h1>
                <p>{topic.subtitle}</p>
              </div>
            </div>
          </section>

          <div className="rule-layout">
            <section className="rule-card" aria-labelledby="rule-title">
              <span className="rule-card__label">
                <BookOpenText size={19} weight="bold" />
                Короткое правило
              </span>
              <h2 id="rule-title">{topic.rule.ruleTitle}</h2>
              <p className="rule-card__summary">{topic.rule.summary}</p>

              <div className="rule-example">
                <span className="rule-example__label">Пример</span>
                <ExampleLines lines={topic.rule.exampleLines} />
                <p className="rule-example__note">{topic.rule.exampleNote}</p>
              </div>

              <div className="rule-remember">
                <span className="rule-remember__icon">
                  <Lightbulb size={22} weight="bold" />
                </span>
                <p>
                  <strong>Запомни:</strong> {topic.rule.remember}
                </p>
              </div>
            </section>

            <aside className="picture-card" aria-label="Картинка к правилу">
              <span className="picture-card__label">
                <ImageSquare size={19} weight="bold" />
                Картинка-подсказка
              </span>
              <div className={`picture-card__frame picture-card__frame--${topic.tone}`}>
                <TopicIllustration topicId={topic.id} />
              </div>
              <p className="picture-card__caption">{topic.rule.pictureCaption}</p>
            </aside>
          </div>

          <section className="round-cta" aria-labelledby="practice-title">
            <div className="round-cta__copy">
              <span className="eyebrow">Практика</span>
              <h2 id="practice-title">10 заданий с проверкой</h2>
              <p>
                Задания идут от простых к сложным. Больше половины раунда: тренировка и испытания
                с ловушками. Если ответишь неверно, объясним правило и дадим похожее задание.
              </p>
              <div className="round-cta__chips">
                <span>
                  <Sparkle size={17} weight="bold" />2 разминки
                </span>
                <span>
                  <Target size={17} weight="bold" />4 тренировки
                </span>
                <span>
                  <Trophy size={17} weight="bold" />4 испытания
                </span>
              </div>
            </div>
            <div className="round-cta__action">
              {topicProgress.attempts > 0 && (
                <div className="round-cta__best">
                  <Stars value={topicProgress.bestStars} size={22} />
                  <span>
                    Лучший результат: <strong>{topicProgress.bestFirstTry} из 10</strong>
                  </span>
                </div>
              )}
              <button
                type="button"
                className="btn btn--primary btn--large btn--wide"
                onClick={() => startNewRound()}
              >
                {topicProgress.attempts > 0 ? 'Пройти ещё раз' : 'Начать задания'}
                <ArrowRight size={21} weight="bold" />
              </button>
              <span className="round-cta__note">
                {topicProgress.attempts > 0
                  ? 'Задания подберутся заново, без повторов прошлой попытки.'
                  : 'Можно возвращаться к правилу прямо во время заданий.'}
              </span>
            </div>
          </section>
        </main>
      )}

      {step === 'tasks' && round && question && (
        <main className="round-main">
          <div className="round-toolbar">
            <div className="round-toolbar__title">
              <span className={`round-toolbar__icon round-toolbar__icon--${topic.tone}`}>
                <TopicIcon size={26} weight="bold" />
              </span>
              <div>
                <span className="round-toolbar__kicker">
                  Тема {String(topic.order).padStart(2, '0')} · {topic.title}
                </span>
                <strong>Задания</strong>
              </div>
            </div>
            <button type="button" className="btn btn--secondary round-rule-btn" onClick={() => setRuleOpen(true)}>
              <BookOpenText size={19} weight="bold" />
              Правило
            </button>
          </div>

          <RoundStepper
            total={ROUND_SIZE}
            current={round.slotIndex}
            flags={round.firstTryFlags}
            hadWrong={round.currentHadWrong}
          />

          <div className="round-difficulty">
            {(() => {
              const DifficultyIcon = DIFFICULTY_ICONS[question.difficulty];
              return (
                <span className={`difficulty-badge difficulty-badge--${question.difficulty}`}>
                  <DifficultyIcon size={16} weight="bold" />
                  {LEVEL_META[question.difficulty].title}
                </span>
              );
            })()}
            <span className="round-difficulty__note">{DIFFICULTY_NOTES[question.difficulty]}</span>
          </div>

          <QuestionCard
            key={`${round.slotIndex}:${question.id}`}
            question={question}
            slotIndex={round.slotIndex}
            totalSlots={ROUND_SIZE}
            hadWrong={round.currentHadWrong}
            onWrong={handleWrong}
            onCorrect={handleCorrect}
            onNext={handleNext}
            onSimilar={handleSimilar}
          />

          <p className="round-footnote">
            <CheckCircle size={17} weight="bold" />
            Ответ проверяется сразу. Ошибка не обнуляет прогресс: ты получишь разбор и похожее
            задание.
          </p>

          {ruleOpen && <RuleSheet topic={topic} onClose={closeRule} />}
        </main>
      )}

      {step === 'result' && result && (
        <ResultScreen
          topic={topic}
          result={result}
          onRetry={() => startNewRound(result.plan)}
          onRule={() => {
            setResult(null);
            setRound(null);
            setStep('rule');
            scrollToTop();
          }}
          onHome={() => navigate('/')}
        />
      )}
    </div>
  );
}

function ResultScreen({
  topic,
  result,
  onRetry,
  onRule,
  onHome,
}: {
  topic: Topic;
  result: RoundResultData;
  onRetry: () => void;
  onRule: () => void;
  onHome: () => void;
}) {
  const title = result.stars === 3 ? 'Блестяще!' : result.passed ? 'Отлично!' : 'Почти получилось!';
  const message = result.passed
    ? result.stars === 3
      ? 'Все или почти все задания решены верно с первой попытки. Тема освоена уверенно.'
      : 'Тема пройдена. Загляни в список ниже и повтори то, что вызвало трудности.'
    : 'Чтобы пройти тему, нужно хотя бы 6 верных ответов с первой попытки. Повтори правило и попробуй ещё раз: задания будут новыми.';
  const totalXp = result.xpEarned + result.bonus;

  useEffect(() => {
    if (!result.passed) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#ff6b2c', '#18213a', '#2a9d8f', '#ffe9a8', '#dcecf7'];
    const end = Date.now() + 900;
    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 58,
        origin: { x: 0, y: 0.72 },
        colors,
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 58,
        origin: { x: 1, y: 0.72 },
        colors,
      });
      if (Date.now() < end) {
        window.requestAnimationFrame(frame);
      }
    };
    frame();
  }, [result.passed]);

  return (
    <main className="round-result-main">
      <section className={`round-result round-result--${topic.tone}`} aria-labelledby="round-result-title">
        <div className="round-result__art" aria-hidden="true">
          <span className="round-result__ring" />
          <FoxMascot size={154} />
        </div>
        <span className="eyebrow">Раунд завершён</span>
        <h1 id="round-result-title">{title}</h1>
        <div className="round-result__stars">
          <Stars value={result.stars} size={42} />
        </div>
        <p className="round-result__score">
          <strong>{result.firstTryCorrect} из 10</strong> заданий решено верно с первой попытки
        </p>
        <p className="round-result__text">{message}</p>

        <div className="round-result__xp">
          <Lightning size={19} weight="fill" />
          <span>
            +{totalXp} XP за раунд
            {result.bonus > 0 && <em> (включая бонус +{result.bonus} за первое прохождение)</em>}
          </span>
        </div>

        {result.mistakes.length > 0 && (
          <div className="round-result__review">
            <strong>Стоит повторить</strong>
            <div className="round-result__skills">
              {result.mistakes.map((skill) => (
                <span key={skill}>{SKILL_LABELS[skill] ?? skill}</span>
              ))}
            </div>
          </div>
        )}

        <div className="round-result__actions">
          <button type="button" className="btn btn--primary btn--large" onClick={onRetry}>
            <ArrowClockwise size={20} weight="bold" />
            Пройти ещё раз
          </button>
          <button type="button" className="btn btn--secondary" onClick={onRule}>
            <BookOpenText size={19} weight="bold" />
            Повторить правило
          </button>
          <button type="button" className="btn btn--ghost" onClick={onHome}>
            <ArrowLeft size={19} weight="bold" />
            К темам
          </button>
        </div>
      </section>
    </main>
  );
}

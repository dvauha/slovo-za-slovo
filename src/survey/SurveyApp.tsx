import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  Brain,
  CalendarCheck,
  Check,
  CheckCircle,
  Clock,
  Copy,
  Detective,
  FileText,
  Flame,
  Footprints,
  Info,
  Lightbulb,
  ListChecks,
  MagnifyingGlass,
  MapTrifold,
  Path,
  PuzzlePiece,
  Question,
  SealCheck,
  Sparkle,
  Star,
  Target,
  Timer,
  Trophy,
  type Icon,
} from '@phosphor-icons/react';
import { Brand } from '../components/Brand';
import { FoxMascot } from './FoxMascot';
import {
  FORMATS,
  FORMAT_ORDER,
  QUESTIONS,
  SHARED_FEATURES,
  SURVEY_TOPICS,
  type FormatId,
  type QuestionIconKey,
  type SurveyQuestion,
} from './data';
import { buildResultText, computeResult, type SurveyResult } from './logic';
import { loadSurvey, saveSurvey, type SurveyState } from './storage';

const TOTAL_QUESTIONS = QUESTIONS.length;

const FORMAT_ICONS: Record<FormatId, Icon> = {
  workshop: Footprints,
  detective: Detective,
  tournament: Trophy,
};

const QUESTION_ICONS: Record<QuestionIconKey, Icon> = {
  goal: Target,
  mistakes: Brain,
  time: Clock,
  interest: PuzzlePiece,
  reading: BookOpenText,
  motivation: Flame,
  hints: Lightbulb,
  after: ArrowClockwise,
  routine: CalendarCheck,
};

const MECHANIC_ICONS: Record<string, Icon> = {
  steps: Footprints,
  levels: Path,
  repair: ArrowClockwise,
  map: MapTrifold,
  case: FileText,
  clue: MagnifyingGlass,
  question: Question,
  seal: SealCheck,
  round: Timer,
  streak: Flame,
};

function WorkshopMini() {
  return (
    <div className="mini-workshop" aria-hidden="true">
      <div className="mini-workshop__bar">
        <span>Тема: Падежи</span>
        <span>Шаг 2 из 4</span>
      </div>
      <div className="mini-track">
        <div className="mini-track__item is-done">
          <span className="mini-track__dot">
            <Check size={14} weight="bold" />
          </span>
          <span>
            <strong>Объяснение</strong>
            <small>интерактивные шаги</small>
          </span>
        </div>
        <span className="mini-track__line" />
        <div className="mini-track__item is-active">
          <span className="mini-track__dot">2</span>
          <span>
            <strong>Практика</strong>
            <small>3 уровня сложности</small>
          </span>
        </div>
        <span className="mini-track__line" />
        <div className="mini-track__item">
          <span className="mini-track__dot">3</span>
          <span>
            <strong>Зачёт</strong>
            <small>8 вопросов</small>
          </span>
        </div>
      </div>
      <div className="mini-workshop__feedback">
        <span className="mini-workshop__feedback-icon">
          <Lightbulb size={16} weight="bold" />
        </span>
        <span>Ошибка → разбор → похожее задание</span>
      </div>
    </div>
  );
}

function DetectiveMini() {
  return (
    <div className="mini-detective" aria-hidden="true">
      <div className="mini-case">
        <span className="mini-case__label">Дело № 1</span>
        <strong>Кто прячется за «он»?</strong>
        <div className="mini-case__tags">
          <span className="clue-tag">«Он» → Вова</span>
          <span className="clue-tag clue-tag--sky">улика 2: у него</span>
        </div>
      </div>
      <span className="mini-stamp">
        <SealCheck size={16} weight="bold" />
        Версия подтверждена
      </span>
    </div>
  );
}

function TournamentMini() {
  return (
    <div className="mini-tournament" aria-hidden="true">
      <div className="mini-score">
        <span>Раунд дня</span>
        <strong>5 / 5</strong>
      </div>
      <div className="mini-stars">
        {[0, 1, 2, 3, 4].map((index) => (
          <Star key={index} size={20} weight="fill" />
        ))}
      </div>
      <div className="mini-streak">
        <Flame size={17} weight="fill" />
        <span>3 дня подряд</span>
        <span className="mini-streak__dots">
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}

function FormatVisual({ id }: { id: FormatId }) {
  if (id === 'workshop') return <WorkshopMini />;
  if (id === 'detective') return <DetectiveMini />;
  return <TournamentMini />;
}

function HeroArt() {
  const bars = [
    { label: 'Мастерская', value: 56, primary: true },
    { label: 'Детектив', value: 26, primary: false },
    { label: 'Турнир', value: 18, primary: false },
  ];
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-art__backdrop" />
      <span className="hero-art__spark hero-art__spark--one">
        <Sparkle size={26} weight="fill" />
      </span>
      <span className="hero-art__spark hero-art__spark--two">
        <Star size={20} weight="fill" />
      </span>
      <FoxMascot size={188} className="hero-art__fox" />
      <div className="preview-card">
        <div className="preview-card__head">
          <span>Пример результата</span>
          <span className="preview-card__badge">
            <ListChecks size={14} weight="bold" /> 9 ответов
          </span>
        </div>
        <span className="preview-card__label">Вам подойдёт</span>
        <strong className="preview-card__title">Словесная мастерская</strong>
        <div className="preview-bars">
          {bars.map((bar) => (
            <div className="preview-bar" key={bar.label}>
              <div className="preview-bar__top">
                <span>{bar.label}</span>
                <strong>{bar.value}%</strong>
              </div>
              <div className="preview-bar__track">
                <span
                  className={`preview-bar__fill ${bar.primary ? 'is-primary' : ''}`}
                  style={{ '--bar': bar.value / 100 } as CSSProperties}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="preview-card__foot">
          <CheckCircle size={17} weight="fill" />
          <span>Ошибка → разбор → похожее задание</span>
        </div>
      </div>
      <span className="float-chip float-chip--one">Формат А</span>
      <span className="float-chip float-chip--two">
        <Clock size={15} weight="bold" /> 10-15 минут
      </span>
    </div>
  );
}

function Landing({
  onStart,
  hasProgress,
  onGoHome,
}: {
  onStart: () => void;
  hasProgress: boolean;
  onGoHome: () => void;
}) {
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div className="landing">
      <header className="landing-header">
        <div className="landing-header__inner">
          <Brand onClick={onGoHome} />
          <nav className="landing-nav" aria-label="Навигация по странице">
            <button type="button" className="nav-text-btn" onClick={() => scrollToSection('formats')}>
              Три формата
            </button>
            <button type="button" className="nav-text-btn" onClick={() => scrollToSection('how')}>
              Как устроен опрос
            </button>
            <button type="button" className="nav-home-btn" onClick={onGoHome}>
              К темам
              <ArrowRight size={16} weight="bold" />
            </button>
          </nav>
          <button type="button" className="survey-home-mobile btn btn--ghost btn--small" onClick={onGoHome}>
            К темам
          </button>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__copy">
            <span className="eyebrow">Опросник для родителей · около 2 минут</span>
            <h1 id="hero-title">
              Какое приложение нужно <span className="hero__underline">вашему сыну?</span>
            </h1>
            <p className="hero__lead">
              Девять вопросов о том, как он учится и что его увлекает. В конце: рекомендованный
              формат и план первых занятий.
            </p>
            <div className="hero__actions">
              <button type="button" className="btn btn--primary btn--large" onClick={onStart}>
                {hasProgress ? 'Продолжить опрос' : 'Начать опрос'}
                <ArrowRight size={20} weight="bold" />
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--large"
                onClick={() => scrollToSection('formats')}
              >
                Сравнить форматы
              </button>
            </div>
          </div>
          <HeroArt />
        </section>

        <section className="how-strip" id="how" aria-label="Как устроен опрос">
          <div className="how-step">
            <span className="how-step__num">1</span>
            <div>
              <strong>Отвечаете о сыне</strong>
              <p>Без правильных и неправильных ответов. Выбирайте то, что ближе именно сейчас.</p>
            </div>
          </div>
          <div className="how-step">
            <span className="how-step__num">2</span>
            <div>
              <strong>Получаете профиль</strong>
              <p>Видно, какой из трёх форматов подходит больше и какие ответы на это повлияли.</p>
            </div>
          </div>
          <div className="how-step">
            <span className="how-step__num">3</span>
            <div>
              <strong>Забираете план</strong>
              <p>Что войдёт в приложение, сколько заниматься и на что обратить внимание.</p>
            </div>
          </div>
        </section>

        <section className="formats-section" id="formats" aria-labelledby="formats-title">
          <div className="section-head">
            <span className="eyebrow">Три формата</span>
            <h2 id="formats-title">Один предмет. Три разных способа учиться.</h2>
            <p>
              В основе всех форматов одни и те же темы: местоимения, личные местоимения, имена
              существительные и падежи. Меняется упаковка, темп и то, что удерживает интерес.
            </p>
          </div>

          <div className="format-grid">
            {FORMAT_ORDER.map((id) => {
              const format = FORMATS[id];
              const FormatIcon = FORMAT_ICONS[id];
              return (
                <article
                  key={id}
                  className={`format-card format-card--${id} format-card--${format.tone}`}
                >
                  <div className="format-card__top">
                    <span className="format-card__letter" aria-hidden="true">
                      {format.letter}
                    </span>
                    <div className="format-card__heading">
                      <span className="format-card__kicker">
                        <FormatIcon size={18} weight="bold" />
                        {format.kicker}
                      </span>
                      <h3>{format.title}</h3>
                    </div>
                  </div>
                  <FormatVisual id={id} />
                  <p className="format-card__desc">{format.description}</p>
                  <div className="format-card__meta">
                    <div className="format-card__for">
                      <span>Кому подойдёт</span>
                      <p>{format.bestFor}</p>
                    </div>
                    <div className="format-card__session">
                      <Clock size={17} weight="bold" />
                      <span>{format.session}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="shared-panel">
            <div className="shared-panel__copy">
              <span className="eyebrow">Общее ядро</span>
              <h3>Что будет в приложении при любом формате</h3>
              <ul className="shared-list">
                {SHARED_FEATURES.map((feature) => (
                  <li key={feature}>
                    <span className="shared-list__check">
                      <Check size={15} weight="bold" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
            <div className="shared-panel__topics">
              <span className="shared-panel__label">Темы курса</span>
              <div className="topic-cloud">
                {SURVEY_TOPICS.map((topic, index) => (
                  <span key={topic} className={`topic-pill topic-pill--${index + 1}`}>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    {topic}
                  </span>
                ))}
              </div>
              <p>
                Задания составлены по темам учебника С. В. Ломакович и Л. И. Тимченко для 4 класса.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer__inner">
          <Brand />
          <p>Ответы и результат сохраняются только в этом браузере.</p>
        </div>
      </footer>
    </div>
  );
}

interface QuizProps {
  current: number;
  answers: Record<string, string>;
  onSelect: (questionId: string, optionId: string) => void;
  onNext: () => void;
  onBack: () => void;
  onExit: () => void;
}

function Quiz({ current, answers, onSelect, onNext, onBack, onExit }: QuizProps) {
  const question: SurveyQuestion = QUESTIONS[current];
  const selected = answers[question.id];
  const isLast = current === TOTAL_QUESTIONS - 1;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const QuestionIcon = QUESTION_ICONS[question.icon];

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [current]);

  return (
    <div className="quiz-shell">
      <header className="quiz-topbar">
        <Brand onClick={onExit} />
        <div className="quiz-topbar__right">
          <span className="quiz-topbar__note">Опросник для родителей</span>
          <button type="button" className="btn btn--ghost btn--small" onClick={onExit}>
            Выйти
          </button>
        </div>
      </header>

      <main className="quiz-main">
        <div className="quiz-progress">
          <div className="quiz-progress__top">
            <span>
              Вопрос {current + 1} из {TOTAL_QUESTIONS}
            </span>
            <span>Осталось: {TOTAL_QUESTIONS - current}</span>
          </div>
          <div className="quiz-progress__segments" aria-hidden="true">
            {QUESTIONS.map((item, index) => (
              <span
                key={item.id}
                className={`quiz-progress__segment ${
                  index < current || (index === current && selected)
                    ? 'is-done'
                    : index === current
                      ? 'is-current'
                      : ''
                }`}
              />
            ))}
          </div>
        </div>

        <div className="quiz-grid">
          <section className="question-card" key={question.id} aria-labelledby="question-title">
            <div className="question-card__meta">
              <span className="question-card__icon">
                <QuestionIcon size={20} weight="bold" />
              </span>
              <span>{question.category}</span>
            </div>
            <h1 id="question-title" ref={headingRef} tabIndex={-1}>
              {question.title}
            </h1>
            <p className="question-card__helper">{question.helper}</p>

            <fieldset className="options">
              <legend className="sr-only">{question.title}</legend>
              {question.options.map((option) => {
                const isSelected = selected === option.id;
                return (
                  <label
                    key={option.id}
                    className={`option ${isSelected ? 'is-selected' : ''}`}
                  >
                    <input
                      className="sr-only"
                      type="radio"
                      name={question.id}
                      value={option.id}
                      checked={isSelected}
                      onChange={() => onSelect(question.id, option.id)}
                    />
                    <span className="option__radio" aria-hidden="true">
                      {isSelected && <Check size={15} weight="bold" />}
                    </span>
                    <span className="option__copy">
                      <span className="option__label">{option.label}</span>
                      <span className="option__hint">{option.hint}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <div className="quiz-actions">
              <button type="button" className="btn btn--ghost" onClick={onBack}>
                <ArrowLeft size={18} weight="bold" />
                {current === 0 ? 'К началу' : 'Назад'}
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={onNext}
                disabled={!selected}
              >
                {isLast ? 'Показать результат' : 'Далее'}
                <ArrowRight size={19} weight="bold" />
              </button>
            </div>
          </section>

          <aside className="why-card" aria-label="Зачем этот вопрос">
            <div className="why-card__fox">
              <FoxMascot size={58} />
            </div>
            <span className="why-card__label">Зачем этот вопрос</span>
            <p className="why-card__text">{question.why}</p>
            <div className="why-card__tip">
              <Lightbulb size={18} weight="bold" />
              <p>Отвечайте о том, как бывает чаще всего, а не о лучшем сценарии.</p>
            </div>
          </aside>
        </div>

        <p className="quiz-footnote">
          <Info size={16} weight="bold" />
          Ответы сохраняются в этом браузере. Можно вернуться назад и изменить выбор.
        </p>
      </main>
    </div>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Переходим к резервному способу ниже.
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

interface ResultProps {
  result: SurveyResult;
  onEdit: () => void;
  onRestart: () => void;
  onHome: () => void;
  onOpenApp: () => void;
}

function Result({ result, onEdit, onRestart, onHome, onOpenApp }: ResultProps) {
  const primary = FORMATS[result.primary];
  const secondary = FORMATS[result.secondary];
  const PrimaryIcon = FORMAT_ICONS[result.primary];
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'error'>('idle');
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (copyState === 'idle') return;
    const timer = window.setTimeout(() => setCopyState('idle'), 2600);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(buildResultText(result));
    setCopyState(ok ? 'done' : 'error');
  };

  return (
    <div className="result-shell">
      <header className="quiz-topbar">
        <Brand onClick={onHome} />
        <div className="quiz-topbar__right">
          <span className="quiz-topbar__note">Результат опросника</span>
          <button type="button" className="btn btn--ghost btn--small" onClick={onHome}>
            На главную
          </button>
        </div>
      </header>

      <main className="result-main">
        <section className={`result-hero result-hero--${primary.tone}`} aria-labelledby="result-title">
          <div className="result-hero__copy">
            <span className="eyebrow">Рекомендация по вашим ответам</span>
            <div className="result-hero__meta">
              <span className="result-hero__letter">Формат {primary.letter}</span>
              <span className="result-hero__kicker">
                <PrimaryIcon size={18} weight="bold" />
                {primary.kicker}
              </span>
            </div>
            <h1 id="result-title" ref={headingRef} tabIndex={-1}>
              {primary.title}
            </h1>
            <p className="result-hero__lead">{primary.description}</p>
            <div className="result-hero__session">
              <Clock size={18} weight="bold" />
              <span>{primary.session}</span>
            </div>
          </div>
          <div className="result-hero__art" aria-hidden="true">
            <span className="result-hero__ring" />
            <FoxMascot size={172} />
            <span className="result-hero__badge">
              <Sparkle size={16} weight="fill" />
              {result.isBlend ? 'Есть близкий второй формат' : 'Явный лидер'}
            </span>
          </div>
        </section>

        <div className="result-grid">
          <section className="panel profile-panel" aria-labelledby="profile-title">
            <div className="panel__head">
              <span className="panel__num">01</span>
              <h2 id="profile-title">Профиль форматов</h2>
            </div>
            <div className="profile-bars">
              {result.sorted.map((id, index) => {
                const format = FORMATS[id];
                return (
                  <div
                    className={`profile-bar ${id === result.primary ? 'is-primary' : ''}`}
                    key={id}
                    style={{ '--bar': result.percents[id] / 100, '--i': index } as CSSProperties}
                  >
                    <div className="profile-bar__top">
                      <span className="profile-bar__name">
                        <b>{format.letter}</b>
                        {format.title}
                        {id === result.primary && <em>ваш формат</em>}
                      </span>
                      <strong>{result.percents[id]}%</strong>
                    </div>
                    <div className="profile-bar__track">
                      <span className="profile-bar__fill" />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="formula-card">
              <span className="formula-card__label">
                {result.isBlend ? 'Формула формата' : 'Небольшое дополнение'}
              </span>
              <p>
                {result.isBlend ? (
                  <>
                    <strong>
                      «{primary.title}» + элементы «{secondary.title}».
                    </strong>{' '}
                    {primary.blendTips[secondary.id]}
                  </>
                ) : (
                  <>
                    <strong>«{primary.title}»</strong> остаётся основой. Из «{secondary.title}» можно
                    взять немного полезных деталей. {primary.blendTips[secondary.id]}
                  </>
                )}
              </p>
            </div>
          </section>

          <section className="panel insights-panel" aria-labelledby="insights-title">
            <div className="panel__head">
              <span className="panel__num">02</span>
              <h2 id="insights-title">Что мы услышали</h2>
            </div>
            <ul className="insights-list">
              {result.insights.map((insight) => (
                <li key={insight.category}>
                  <span className="insight-tag">{insight.category}</span>
                  <p>{insight.text}</p>
                </li>
              ))}
            </ul>
            <p className="panel__note">
              В основе рекомендации лежат все девять ответов. Здесь собраны главные из них.
            </p>
          </section>

          <section className="panel mechanics-panel" aria-labelledby="mechanics-title">
            <div className="panel__head">
              <span className="panel__num">03</span>
              <h2 id="mechanics-title">Что войдёт в приложение</h2>
            </div>
            <div className="mechanics-grid">
              {primary.mechanics.map((mechanic) => {
                const MechanicIcon = MECHANIC_ICONS[mechanic.icon] ?? Sparkle;
                return (
                  <div className="mechanic" key={mechanic.title}>
                    <span className="mechanic__icon">
                      <MechanicIcon size={22} weight="bold" />
                    </span>
                    <div>
                      <h3>{mechanic.title}</h3>
                      <p>{mechanic.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel plan-panel" aria-labelledby="plan-title">
            <div className="panel__head">
              <span className="panel__num">04</span>
              <h2 id="plan-title">План первых занятий</h2>
            </div>
            <ol className="plan-list">
              {primary.plan.map((step, index) => (
                <li key={step}>
                  <span>{index + 1}</span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
            <div className="watch-out">
              <Info size={20} weight="bold" />
              <div>
                <strong>На что обратить внимание</strong>
                <p>{primary.watchOut}</p>
              </div>
            </div>
          </section>
        </div>

        <div className="result-actions">
          <button type="button" className="btn btn--primary btn--large" onClick={onOpenApp}>
            Перейти к темам
            <ArrowRight size={20} weight="bold" />
          </button>
          <button type="button" className="btn btn--secondary" onClick={handleCopy}>
            {copyState === 'done' ? (
              <Check size={19} weight="bold" />
            ) : (
              <Copy size={19} weight="bold" />
            )}
            {copyState === 'done' ? 'Результат скопирован' : 'Скопировать результат'}
          </button>
          <button type="button" className="btn btn--secondary" onClick={onEdit}>
            <ArrowCounterClockwise size={18} weight="bold" />
            Изменить ответы
          </button>
          <button type="button" className="btn btn--ghost" onClick={onRestart}>
            <ArrowClockwise size={18} weight="bold" />
            Пройти заново
          </button>
        </div>

        <p className="result-disclaimer">
          Это рекомендация, а не диагноз. Если сын захочет другой формат, начните с него: интерес
          важнее идеальной схемы.
        </p>
      </main>

      <div
        className={`copy-toast ${copyState !== 'idle' ? 'is-visible' : ''}`}
        role="status"
        aria-live="polite"
      >
        {copyState === 'done' && (
          <>
            <CheckCircle size={20} weight="fill" />
            Результат в буфере обмена. Его можно вставить в чат или заметки.
          </>
        )}
        {copyState === 'error' && (
          <>
            <Info size={20} weight="bold" />
            Не удалось скопировать автоматически. Выделите текст на странице вручную.
          </>
        )}
      </div>
    </div>
  );
}

interface SurveyAppProps {
  onOpenApp: () => void;
  onGoHome: () => void;
}

export function SurveyApp({ onOpenApp, onGoHome }: SurveyAppProps) {
  const [state, setState] = useState<SurveyState>(loadSurvey);

  useEffect(() => {
    saveSurvey(state);
  }, [state]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [state.phase, state.current]);

  const result = useMemo(() => computeResult(state.answers), [state.answers]);
  const answeredCount = Object.keys(state.answers).length;
  const hasProgress = answeredCount > 0;

  const startOrResume = useCallback(() => {
    setState((prev) => {
      const firstUnanswered = QUESTIONS.findIndex((question) => !prev.answers[question.id]);
      let nextIndex = prev.current;
      if (firstUnanswered !== -1) {
        nextIndex = firstUnanswered;
      } else if (prev.phase === 'intro' && Object.keys(prev.answers).length === 0) {
        nextIndex = 0;
      } else if (firstUnanswered === -1) {
        nextIndex = TOTAL_QUESTIONS - 1;
      }
      return { ...prev, phase: 'quiz', current: nextIndex };
    });
  }, []);

  const exitToIntro = useCallback(() => {
    setState((prev) => ({ ...prev, phase: 'intro' }));
  }, []);

  const selectOption = useCallback((questionId: string, optionId: string) => {
    setState((prev) => ({
      ...prev,
      answers: { ...prev.answers, [questionId]: optionId },
    }));
  }, []);

  const goNext = useCallback(() => {
    setState((prev) => {
      const question = QUESTIONS[prev.current];
      if (!prev.answers[question.id]) return prev;
      if (prev.current === TOTAL_QUESTIONS - 1) {
        return { ...prev, phase: 'result' };
      }
      return { ...prev, current: prev.current + 1 };
    });
  }, []);

  const goBack = useCallback(() => {
    setState((prev) => {
      if (prev.current === 0) return { ...prev, phase: 'intro' };
      return { ...prev, current: prev.current - 1 };
    });
  }, []);

  const editAnswers = useCallback(() => {
    setState((prev) => ({ ...prev, phase: 'quiz', current: 0 }));
  }, []);

  const restart = useCallback(() => {
    const answered = QUESTIONS.filter((question) => state.answers[question.id]).length;
    if (answered > 0) {
      const confirmed = window.confirm('Начать опрос заново? Все отмеченные ответы будут сброшены.');
      if (!confirmed) return;
    }
    setState({ phase: 'quiz', current: 0, answers: {} });
  }, [state.answers]);

  if (state.phase === 'quiz') {
    return (
      <Quiz
        current={state.current}
        answers={state.answers}
        onSelect={selectOption}
        onNext={goNext}
        onBack={goBack}
        onExit={exitToIntro}
      />
    );
  }

  if (state.phase === 'result' && result) {
    return (
      <Result
        result={result}
        onEdit={editAnswers}
        onRestart={restart}
        onHome={onGoHome}
        onOpenApp={onOpenApp}
      />
    );
  }

  return <Landing onStart={startOrResume} hasProgress={hasProgress} onGoHome={onGoHome} />;
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowClockwise,
  ArrowRight,
  BookOpenText,
  CheckCircle,
  Clock,
  Detective,
  DeviceMobile,
  Flame,
  Footprints,
  Lightbulb,
  Lightning,
  ListChecks,
  Play,
  Sparkle,
  Trophy,
  type Icon,
} from '@phosphor-icons/react';
import { Brand } from '../components/Brand';
import { InstallSheet } from '../components/InstallSheet';
import { FoxMascot } from '../survey/FoxMascot';
import { Stars, TOPIC_ICONS } from '../components/topicUi';
import { useProgress } from '../context/ProgressContext';
import { TOPICS } from '../data/topics';
import { FORMATS, type FormatId } from '../survey/data';
import { computeResult, type SurveyResult } from '../survey/logic';
import { loadSurvey } from '../survey/storage';
import { getDailyXp, getEffectiveStreak, loadActiveRound } from '../lib/storage';
import type { ActiveRound } from '../lib/learning';
import { daysLabel, plural } from '../lib/format';
import { isStandalone } from '../lib/install';
import type { TopicId } from '../types';

const FORMAT_ICONS: Record<FormatId, Icon> = {
  workshop: Footprints,
  detective: Detective,
  tournament: Trophy,
};

interface HomeSnapshot {
  surveyResult: SurveyResult | null;
  surveyInProgress: boolean;
  activeRound: ActiveRound | null;
}

function readSnapshot(): HomeSnapshot {
  const survey = loadSurvey();
  const result = survey.phase === 'result' ? computeResult(survey.answers) : null;
  const surveyInProgress = survey.phase !== 'result' && Object.keys(survey.answers).length > 0;
  return { surveyResult: result, surveyInProgress, activeRound: loadActiveRound() };
}

const STATUS_META: Record<
  'new' | 'active' | 'retry' | 'passed',
  { label: string; icon: Icon; cta: string }
> = {
  new: { label: 'Не начато', icon: Sparkle, cta: 'Начать' },
  active: { label: 'Есть прогресс', icon: Play, cta: 'Продолжить' },
  retry: { label: 'Можно улучшить', icon: ArrowClockwise, cta: 'Пройти ещё раз' },
  passed: { label: 'Пройдено', icon: CheckCircle, cta: 'Повторить' },
};

function statusFor(
  topicId: TopicId,
  topicProgress: { attempts: number; passed: boolean },
  activeRound: ActiveRound | null,
): 'new' | 'active' | 'retry' | 'passed' {
  if (activeRound?.topicId === topicId) return 'active';
  if (topicProgress.passed) return 'passed';
  if (topicProgress.attempts > 0) return 'retry';
  return 'new';
}

export function HomePage() {
  const navigate = useNavigate();
  const { progress } = useProgress();
  const [snapshot] = useState<HomeSnapshot>(readSnapshot);
  const [installOpen, setInstallOpen] = useState(false);
  const [standalone] = useState(() => isStandalone());

  const dailyXp = getDailyXp(progress);
  const streak = getEffectiveStreak(progress);
  const goal = progress.daily.goal;
  const dailyPercent = Math.min(1, dailyXp / goal);
  const remainingXp = Math.max(0, goal - dailyXp);
  const remainingTasks = Math.max(1, Math.ceil(remainingXp / 10));

  return (
    <div className="home-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <Brand />
          <div className="app-header__stats" aria-label="Твой прогресс">
            <span className="stat-chip stat-chip--xp">
              <Lightning size={18} weight="fill" />
              <span>{progress.xp} XP</span>
            </span>
            <span className="stat-chip stat-chip--flame">
              <Flame size={18} weight="fill" />
              <span>{daysLabel(streak)}</span>
            </span>
          </div>
        </div>
      </header>

      <main className="home-main">
        <section className="home-intro" aria-labelledby="home-title">
          <div className="home-intro__copy">
            <span className="eyebrow">Русский язык · 4 класс</span>
            <h1 id="home-title">Что повторим сегодня?</h1>
            <p>
              Выбери тему: сначала короткое правило с картинкой, потом 10 заданий с проверкой.
            </p>
          </div>
          <div className="home-intro__buddy" aria-hidden="true">
            <div className="home-intro__bubble">Выбирай тему!</div>
            <div className="home-intro__fox">
              <FoxMascot size={86} />
            </div>
          </div>
        </section>

        <section className="topic-grid" aria-label="Выбор темы">
          {TOPICS.map((topic) => {
            const topicProgress = progress.topics[topic.id];
            const status = statusFor(topic.id, topicProgress, snapshot.activeRound);
            const meta = STATUS_META[status];
            const StatusIcon = meta.icon;
            const TopicIcon = TOPIC_ICONS[topic.icon];
            return (
              <Link
                key={topic.id}
                to={`/topic/${topic.id}`}
                className={`topic-card topic-card--${topic.tone}`}
                aria-label={`${topic.title}. ${meta.cta}`}
              >
                <div className="topic-card__top">
                  <span className="topic-card__icon">
                    <TopicIcon size={30} weight="bold" />
                  </span>
                  <span className="topic-card__num">Тема {String(topic.order).padStart(2, '0')}</span>
                  <span className={`status-pill status-pill--${status}`}>
                    <StatusIcon size={15} weight="bold" />
                    {meta.label}
                  </span>
                </div>

                <div className="topic-card__body">
                  <h2>{topic.title}</h2>
                  <p className="topic-card__subtitle">{topic.subtitle}</p>
                  <p className="topic-card__desc">{topic.description}</p>
                </div>

                <div className="topic-card__meta">
                  <span>
                    <BookOpenText size={18} weight="bold" />
                    Короткое правило
                  </span>
                  <span>
                    <ListChecks size={18} weight="bold" />
                    10 заданий
                  </span>
                </div>

                <div className="topic-card__footer">
                  <div className="topic-card__result">
                    {topicProgress.attempts > 0 ? (
                      <>
                        <Stars value={topicProgress.bestStars} size={18} />
                        <span>
                          Лучший результат: <strong>{topicProgress.bestFirstTry} из 10</strong>
                        </span>
                      </>
                    ) : (
                      <span className="topic-card__levels">2 разминки · 4 тренировки · 4 испытания</span>
                    )}
                  </div>
                  <span className="topic-card__cta">
                    {meta.cta}
                    <ArrowRight size={19} weight="bold" />
                  </span>
                </div>
              </Link>
            );
          })}
        </section>

        <section className="home-bottom" aria-label="Дополнительно">
          {snapshot.surveyResult ? (
            <SurveyResultCard result={snapshot.surveyResult} onOpen={() => navigate('/survey')} />
          ) : (
            <section className="home-panel home-survey">
              <div className="home-panel__head">
                <span className="home-panel__icon home-panel__icon--sky">
                  <Lightbulb size={24} weight="bold" />
                </span>
                <div>
                  <span className="panel-eyebrow">Опросник для родителей</span>
                  <h2>
                    {snapshot.surveyInProgress
                      ? 'Опрос уже начат'
                      : 'Не знаете, какой формат выбрать?'}
                  </h2>
                </div>
              </div>
              <p>
                9 коротких вопросов о том, как учится сын. В конце: рекомендация из трёх форматов
                и план первых занятий.
              </p>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => navigate('/survey')}
              >
                {snapshot.surveyInProgress ? 'Продолжить опрос' : 'Пройти опрос'}
                <ArrowRight size={19} weight="bold" />
              </button>
            </section>
          )}

          <section className="home-panel home-daily" aria-labelledby="daily-title">
            <div className="home-panel__head home-panel__head--daily">
              <span className="home-panel__icon home-panel__icon--orange">
                <Lightning size={24} weight="fill" />
              </span>
              <div>
                <span className="panel-eyebrow">Сегодня</span>
                <h2 id="daily-title">Цель дня</h2>
              </div>
              <strong className="home-daily__value">
                {Math.min(dailyXp, goal)} / {goal} XP
              </strong>
            </div>
            <div
              className="daily-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={goal}
              aria-valuenow={Math.min(dailyXp, goal)}
              aria-label="Прогресс цели дня"
            >
              <span style={{ transform: `scaleX(${dailyPercent})` }} />
            </div>
            <p className="home-daily__text">
              {dailyXp >= goal
                ? 'Цель дня выполнена. Отличная работа!'
                : `Осталось ${remainingXp} XP. Это примерно ${remainingTasks} ${plural(
                    remainingTasks,
                    'задание',
                    'задания',
                    'заданий',
                  )} с первой попытки.`}
            </p>
            <div className="home-daily__stats">
              <span>
                <Flame size={17} weight="fill" />
                {streak > 0 ? `${daysLabel(streak)} подряд` : 'Серия начнётся сегодня'}
              </span>
              <span>
                <CheckCircle size={17} weight="bold" />
                Решено заданий: {progress.totalSolved}
              </span>
            </div>
          </section>
        </section>

        {!standalone && (
          <div className="home-install-row">
            <button
              type="button"
              className="btn btn--secondary home-install-btn"
              onClick={() => setInstallOpen(true)}
            >
              <DeviceMobile size={20} weight="bold" />
              Установить приложение
            </button>
            <span>С иконкой на главном экране, работает без интернета</span>
          </div>
        )}

        <footer className="home-footer">
          <span>
            Темы учебника С. В. Ломакович и Л. И. Тимченко, 4 класс. Задания авторские.
          </span>
          <span>
            <Clock size={15} weight="bold" /> Прогресс хранится только в этом браузере.
          </span>
        </footer>
      </main>

      {installOpen && <InstallSheet onClose={() => setInstallOpen(false)} />}
    </div>
  );
}

function SurveyResultCard({ result, onOpen }: { result: SurveyResult; onOpen: () => void }) {
  const format = FORMATS[result.primary];
  const FormatIcon = FORMAT_ICONS[result.primary];
  return (
    <section className={`home-panel home-survey home-survey--${format.tone}`}>
      <div className="home-panel__head">
        <span className={`home-panel__icon home-panel__icon--${format.tone}`}>
          <FormatIcon size={24} weight="bold" />
        </span>
        <div>
          <span className="panel-eyebrow">Формат по результатам опросника</span>
          <h2>{format.title}</h2>
        </div>
      </div>
      <p>
        <strong>Рекомендация сохранена.</strong> {format.bestFor}
      </p>
      <div className="home-survey__meta">
        <span>
          <Clock size={17} weight="bold" />
          {format.session}
        </span>
        <span>
          <CheckCircle size={17} weight="bold" />
          Опросник пройден
        </span>
      </div>
      <button type="button" className="btn btn--secondary" onClick={onOpen}>
        Открыть рекомендацию
        <ArrowRight size={19} weight="bold" />
      </button>
    </section>
  );
}

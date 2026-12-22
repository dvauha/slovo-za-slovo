import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowClockwise,
  ArrowRight,
  Check,
  CheckCircle,
  Info,
  Lightning,
  Sparkle,
  X,
  XCircle,
} from '@phosphor-icons/react';
import type { Question } from '../types';
import { isCorrect, orderedOptions, type AnswerResponse } from '../lib/learning';

type Feedback = { type: 'correct'; firstTry: boolean; xp: number } | { type: 'wrong' };

interface QuestionCardProps {
  question: Question;
  slotIndex: number;
  totalSlots: number;
  hadWrong: boolean;
  onWrong: (question: Question) => void;
  onCorrect: (question: Question, firstTry: boolean) => number;
  onNext: (firstTry: boolean) => void;
  onSimilar: () => void;
}

const HINTS: Record<Question['kind'], string> = {
  single: 'Выбери один вариант ответа.',
  multiple: 'Можно выбрать несколько вариантов.',
  input: 'Впиши слово или его форму в поле.',
  sort: 'Нажми на слово, затем на коробку, куда его нужно положить.',
};

export function QuestionCard({
  question,
  slotIndex,
  totalSlots,
  hadWrong,
  onWrong,
  onCorrect,
  onNext,
  onSimilar,
}: QuestionCardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [textValue, setTextValue] = useState('');
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const optionOrder = useMemo(() => orderedOptions(question), [question]);
  const isLastSlot = slotIndex === totalSlots - 1;

  useEffect(() => {
    if (feedback) {
      feedbackRef.current?.focus({ preventScroll: true });
    }
  }, [feedback]);

  let response: AnswerResponse | null = null;
  let ready = false;

  if (question.kind === 'single') {
    ready = selectedId !== null;
    if (selectedId) response = { kind: 'single', value: selectedId };
  } else if (question.kind === 'multiple') {
    ready = selectedIds.length > 0;
    response = { kind: 'multiple', values: selectedIds };
  } else if (question.kind === 'input') {
    ready = textValue.trim().length > 0;
    response = { kind: 'input', value: textValue };
  } else {
    ready = question.items.every((item) => Boolean(assignments[item.id]));
    response = { kind: 'sort', assignments };
  }

  const handleCheck = () => {
    if (!ready || !response || feedback) return;
    const correct = isCorrect(question, response);
    if (correct) {
      const firstTry = !hadWrong;
      const xp = onCorrect(question, firstTry);
      setFeedback({ type: 'correct', firstTry, xp });
    } else {
      onWrong(question);
      setFeedback({ type: 'wrong' });
    }
  };

  const toggleMultiple = (id: string) => {
    if (feedback) return;
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const assignToBucket = (bucketId: string) => {
    if (!selectedItem || feedback) return;
    setAssignments((prev) => ({ ...prev, [selectedItem]: bucketId }));
    setSelectedItem(null);
  };

  const removeFromBucket = (itemId: string) => {
    if (feedback) return;
    setAssignments((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    setSelectedItem(itemId);
  };

  const isWrong = feedback?.type === 'wrong';
  const isCorrectFeedback = feedback?.type === 'correct';

  return (
    <div className="task-card" data-question-id={question.id} data-question-kind={question.kind}>
      <div className="task-card__head">
        <span className="task-card__counter">
          Задание {slotIndex + 1} из {totalSlots}
        </span>
        <span className="task-card__hint">
          <Info size={16} weight="bold" />
          {HINTS[question.kind]}
        </span>
      </div>

      <h2 className="task-card__prompt" id="task-prompt">
        {question.prompt}
      </h2>

      {question.kind === 'single' && (
        <div className="answer-list" role="group" aria-labelledby="task-prompt">
          {optionOrder.map((optionId) => {
            const option = question.options.find((item) => item.id === optionId)!;
            const selected = selectedId === optionId;
            const showCorrect = isCorrectFeedback && option.id === question.correct;
            const showWrong = isWrong && selected && option.id !== question.correct;
            return (
              <button
                key={option.id}
                type="button"
                className={`answer-option ${selected ? 'is-selected' : ''} ${
                  showCorrect ? 'is-correct' : ''
                } ${showWrong ? 'is-wrong' : ''}`}
                aria-pressed={selected}
                disabled={Boolean(feedback)}
                onClick={() => setSelectedId(option.id)}
              >
                <span className="answer-option__mark" aria-hidden="true">
                  {showCorrect ? (
                    <Check size={17} weight="bold" />
                  ) : showWrong ? (
                    <X size={17} weight="bold" />
                  ) : selected ? (
                    <Check size={17} weight="bold" />
                  ) : null}
                </span>
                <span className="answer-option__text">{option.text}</span>
              </button>
            );
          })}
        </div>
      )}

      {question.kind === 'multiple' && (
        <div className="answer-list" role="group" aria-labelledby="task-prompt">
          {optionOrder.map((optionId) => {
            const option = question.options.find((item) => item.id === optionId)!;
            const selected = selectedIds.includes(optionId);
            const isRightOption = question.correct.includes(option.id);
            const showCorrect = isCorrectFeedback && selected && isRightOption;
            const showWrong = isWrong && selected && !isRightOption;
            return (
              <button
                key={option.id}
                type="button"
                className={`answer-option answer-option--multi ${selected ? 'is-selected' : ''} ${
                  showCorrect ? 'is-correct' : ''
                } ${showWrong ? 'is-wrong' : ''}`}
                aria-pressed={selected}
                disabled={Boolean(feedback)}
                onClick={() => toggleMultiple(option.id)}
              >
                <span className="answer-option__mark" aria-hidden="true">
                  {showCorrect || (selected && !showWrong) ? <Check size={17} weight="bold" /> : null}
                  {showWrong ? <X size={17} weight="bold" /> : null}
                </span>
                <span className="answer-option__text">{option.text}</span>
              </button>
            );
          })}
        </div>
      )}

      {question.kind === 'input' && (
        <div className="answer-input">
          <label htmlFor="answer-input-field">Твой ответ</label>
          <input
            id="answer-input-field"
            type="text"
            value={textValue}
            onChange={(event) => setTextValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                handleCheck();
              }
            }}
            placeholder={question.placeholder ?? 'Впиши ответ'}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={Boolean(feedback)}
            className={isCorrectFeedback ? 'is-correct' : isWrong ? 'is-wrong' : ''}
          />
          <p className="answer-input__note">
            {isCorrectFeedback
              ? 'Ответ принят.'
              : isWrong
                ? 'Посмотри разбор ниже: там есть правильный ответ.'
                : 'Регистр букв и лишние пробелы не важны.'}
          </p>
        </div>
      )}

      {question.kind === 'sort' && (
        <div className="sort-area">
          <div className="sort-pool" aria-label="Слова для распределения">
            {question.items
              .filter((item) => !assignments[item.id])
              .sort((a, b) => optionOrder.indexOf(a.id) - optionOrder.indexOf(b.id))
              .map((item) => {
                const selected = selectedItem === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sort-chip ${selected ? 'is-selected' : ''}`}
                    aria-pressed={selected}
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedItem(selected ? null : item.id)}
                  >
                    {item.text}
                  </button>
                );
              })}
            {question.items.every((item) => Boolean(assignments[item.id])) && (
              <span className="sort-pool__done">
                <CheckCircle size={18} weight="bold" /> Все слова распределены
              </span>
            )}
          </div>

          <div
            className={`sort-buckets ${
              question.buckets.length === 3 ? 'sort-buckets--three' : 'sort-buckets--two'
            }`}
          >
            {question.buckets.map((bucket) => {
              const placed = question.items
                .filter((item) => assignments[item.id] === bucket.id)
                .sort((a, b) => optionOrder.indexOf(a.id) - optionOrder.indexOf(b.id));
              const selectedText = question.items.find((item) => item.id === selectedItem)?.text;
              return (
                <div className="sort-bucket" key={bucket.id}>
                  <div className="sort-bucket__title">{bucket.label}</div>
                  <div className="sort-bucket__items">
                    {placed.length === 0 && <span className="sort-bucket__empty">Пока пусто</span>}
                    {placed.map((item) => {
                      const itemCorrect = assignments[item.id] === item.bucket;
                      const stateClass = feedback
                        ? itemCorrect
                          ? 'is-correct'
                          : 'is-wrong'
                        : '';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`sort-chip sort-chip--placed ${stateClass}`}
                          disabled={Boolean(feedback)}
                          onClick={() => removeFromBucket(item.id)}
                          title={feedback ? undefined : 'Нажми, чтобы вернуть слово'}
                        >
                          {item.text}
                          {feedback &&
                            (itemCorrect ? (
                              <Check size={15} weight="bold" />
                            ) : (
                              <X size={15} weight="bold" />
                            ))}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className="sort-bucket__drop"
                    disabled={!selectedItem || Boolean(feedback)}
                    onClick={() => assignToBucket(bucket.id)}
                  >
                    {selectedItem && selectedText ? `Положить «${selectedText}»` : 'Выбери слово выше'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!feedback && (
        <button
          type="button"
          className="btn btn--primary btn--large btn--wide task-card__check"
          disabled={!ready}
          onClick={handleCheck}
        >
          <CheckCircle size={22} weight="bold" />
          Проверить ответ
        </button>
      )}

      {feedback && (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          className={`feedback ${feedback.type === 'correct' ? 'feedback--correct' : 'feedback--wrong'}`}
          role="status"
          aria-live="polite"
        >
          <div className="feedback__head">
            <span className="feedback__icon" aria-hidden="true">
              {feedback.type === 'correct' ? (
                <CheckCircle size={28} weight="fill" />
              ) : (
                <XCircle size={28} weight="fill" />
              )}
            </span>
            <div className="feedback__title">
              <strong>
                {feedback.type === 'correct'
                  ? feedback.firstTry
                    ? 'Верно!'
                    : 'Теперь верно!'
                  : 'Пока неверно'}
              </strong>
              {feedback.type === 'correct' && (
                <span className="feedback__xp">
                  <Lightning size={15} weight="fill" />+{feedback.xp} XP
                </span>
              )}
            </div>
          </div>

          <div className="feedback__body">
            <span className="feedback__label">
              {feedback.type === 'correct' ? 'Почему так' : 'Разбор'}
            </span>
            <p>{question.explanation}</p>
            {feedback.type === 'wrong' && (
              <p className="feedback__retry-note">
                <Sparkle size={17} weight="fill" />
                Сейчас дадим похожее задание, чтобы закрепить правило.
              </p>
            )}
          </div>

          {feedback.type === 'wrong' ? (
            <button type="button" className="btn btn--primary btn--large btn--wide" onClick={onSimilar}>
              <ArrowClockwise size={20} weight="bold" />
              Попробовать похожее задание
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--large btn--wide"
              onClick={() => onNext(feedback.firstTry)}
            >
              {isLastSlot ? 'Показать результат' : 'Следующее задание'}
              <ArrowRight size={20} weight="bold" />
            </button>
          )}
        </div>
      )}

    </div>
  );
}

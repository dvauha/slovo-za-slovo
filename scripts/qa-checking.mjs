import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { QUESTION_BY_ID } from '../src/data/questions.ts';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TOPICS = ['pronouns', 'personal', 'nouns', 'cases'];
const html = fs.readFileSync(path.resolve('dist/index.html'));

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(html);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const BASE = `http://127.0.0.1:${port}/`;

const failures = [];
const result = {};
function check(condition, message) {
  if (!condition) failures.push(message);
}

async function readQuestion(page) {
  const id = await page.locator('.task-card').getAttribute('data-question-id');
  const question = QUESTION_BY_ID[id];
  if (!question) throw new Error(`Неизвестный вопрос в DOM: ${id}`);
  return question;
}

async function optionTexts(page) {
  return page.locator('.answer-option__text').allTextContents();
}

async function clickOptionByText(page, text) {
  const texts = await optionTexts(page);
  const index = texts.findIndex((value) => value.trim() === text.trim());
  if (index < 0) throw new Error(`Вариант не найден: ${text}`);
  await page.locator('.answer-option').nth(index).click();
}

async function clickOptionsByIndexes(page, indexes) {
  for (const index of indexes) {
    await page.locator('.answer-option').nth(index).click();
  }
}

async function placeSortItem(page, itemText, bucketLabel) {
  const chips = page.locator('.sort-chip:not(.sort-chip--placed)');
  const chipCount = await chips.count();
  let clicked = false;
  for (let i = 0; i < chipCount; i += 1) {
    if ((await chips.nth(i).textContent()).trim() === itemText.trim()) {
      await chips.nth(i).click();
      clicked = true;
      break;
    }
  }
  if (!clicked) throw new Error(`Слово для сортировки не найдено: ${itemText}`);
  const buckets = page.locator('.sort-bucket');
  const bucketCount = await buckets.count();
  let placed = false;
  for (let i = 0; i < bucketCount; i += 1) {
    if ((await buckets.nth(i).locator('.sort-bucket__title').textContent()).trim() === bucketLabel.trim()) {
      await buckets.nth(i).locator('.sort-bucket__drop').click();
      placed = true;
      break;
    }
  }
  if (!placed) throw new Error(`Корзина не найдена: ${bucketLabel}`);
}

async function submitWrong(page, question, slotIndex) {
  if (question.kind === 'single') {
    const wrong = question.options.find((option) => option.id !== question.correct);
    await clickOptionByText(page, wrong.text);
    return 'неверный вариант';
  }
  if (question.kind === 'multiple') {
    const texts = await optionTexts(page);
    const correctIndexes = question.correct.map((id) =>
      texts.findIndex((text) => text.trim() === question.options.find((option) => option.id === id).text.trim()),
    );
    if (slotIndex % 2 === 0) {
      // Все верные варианты плюс один лишний: ответ должен быть отклонён.
      // Варианты на экране перемешаны, поэтому ищем лишний по тексту, а не по позиции в данных.
      const wrongIndex = texts.findIndex((text) => {
        const option = question.options.find((item) => item.text.trim() === text.trim());
        return Boolean(option) && !question.correct.includes(option.id);
      });
      if (wrongIndex < 0) throw new Error(`Не найден лишний вариант для ${question.id}`);
      await clickOptionsByIndexes(page, [...correctIndexes, wrongIndex]);
      return 'верные + лишний';
    }
    // Только один верный вариант из нескольких: ответ должен быть отклонён.
    await clickOptionsByIndexes(page, [correctIndexes[0]]);
    return 'неполный набор';
  }
  if (question.kind === 'input') {
    await page.locator('#answer-input-field').fill('неверный ответ');
    return 'неверный ввод';
  }
  // sort: меняем местами два слова из разных корзин.
  const first = question.items[0];
  const other = question.items.find((item) => item.bucket !== first.bucket);
  for (const item of question.items) {
    let targetBucket = item.bucket;
    if (item.id === first.id) targetBucket = other.bucket;
    else if (item.id === other.id) targetBucket = first.bucket;
    const label = question.buckets.find((bucket) => bucket.id === targetBucket).label;
    await placeSortItem(page, item.text, label);
  }
  return 'перестановка между корзинами';
}

async function solveCorrectly(page, question) {
  if (question.kind === 'single') {
    const correct = question.options.find((option) => option.id === question.correct);
    await clickOptionByText(page, correct.text);
    return;
  }
  if (question.kind === 'multiple') {
    const texts = await optionTexts(page);
    const indexes = question.correct.map((id) =>
      texts.findIndex((text) => text.trim() === question.options.find((option) => option.id === id).text.trim()),
    );
    await clickOptionsByIndexes(page, indexes);
    return;
  }
  if (question.kind === 'input') {
    await page.locator('#answer-input-field').fill(question.answers[0]);
    return;
  }
  for (const item of question.items) {
    const label = question.buckets.find((bucket) => bucket.id === item.bucket).label;
    await placeSortItem(page, item.text, label);
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const report = {};

  for (const topicId of TOPICS) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => localStorage.clear());
    await page.goto(`${BASE}#/topic/${topicId}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.rule-card');
    await page.locator('.round-cta__action .btn').click();
    await page.waitForSelector('.task-card');

    const topicReport = { slots: [], errors };
    for (let slot = 0; slot < 10; slot += 1) {
      const question = await readQuestion(page);
      const counterBefore = (await page.locator('.task-card__counter').textContent()).trim();
      check(counterBefore === `Задание ${slot + 1} из 10`, `${topicId}: неверный счётчик в начале слота ${slot + 1}: ${counterBefore}`);
      const wrongMode = await submitWrong(page, question, slot);
      await page.locator('.task-card__check').click();
      await page.waitForSelector('.feedback--wrong');
      check((await page.locator('.feedback--correct').count()) === 0, `${topicId}/${question.id}: неверный ответ отмечен как верный`);
      check((await page.locator('.feedback__title strong').textContent()).trim() === 'Пока неверно', `${topicId}/${question.id}: неверный заголовок ошибки`);
      check((await page.getByRole('button', { name: 'Попробовать похожее задание' }).count()) === 1, `${topicId}/${question.id}: нет кнопки похожего задания`);
      check((await page.locator('.feedback__retry-note').count()) === 1, `${topicId}/${question.id}: нет пояснения про похожее задание`);

      if (question.kind === 'single') {
        check((await page.locator('.answer-option.is-wrong').count()) === 1, `${topicId}/${question.id}: не подсвечен неверный вариант`);
      }
      if (question.kind === 'multiple' && wrongMode === 'верные + лишний') {
        check((await page.locator('.answer-option.is-wrong').count()) === 1, `${topicId}/${question.id}: не подсвечен лишний вариант`);
      }
      if (question.kind === 'input') {
        check((await page.locator('#answer-input-field.is-wrong').count()) === 1, `${topicId}/${question.id}: поле ввода не подсвечено как ошибочное`);
      }
      if (question.kind === 'sort') {
        const wrongPlaced = await page.locator('.sort-chip--placed.is-wrong').count();
        const correctPlaced = await page.locator('.sort-chip--placed.is-correct').count();
        check(wrongPlaced >= 2 && correctPlaced >= 1, `${topicId}/${question.id}: неверная разметка сортировки (wrong=${wrongPlaced}, correct=${correctPlaced})`);
      }

      await page.getByRole('button', { name: 'Попробовать похожее задание' }).click();
      await page.waitForFunction(
        (oldId) => {
          const card = document.querySelector('.task-card');
          return Boolean(card) && card.getAttribute('data-question-id') !== oldId;
        },
        question.id,
      );
      const replacement = await readQuestion(page);
      const counterAfter = (await page.locator('.task-card__counter').textContent()).trim();
      check(replacement.id !== question.id, `${topicId}: похожее задание совпало с исходным`);
      check(counterAfter === counterBefore, `${topicId}: после похожего задания счётчик изменился: ${counterAfter}`);
      check((await page.locator('.feedback').count()) === 0, `${topicId}: после похожего задания остался старый разбор`);
      check((await page.locator('.answer-option.is-selected').count()) === 0, `${topicId}: после похожего задания остался старый выбор`);
      check((await page.locator('.sort-chip--placed').count()) === 0, `${topicId}: после похожего задания остались старые слова в корзинах`);

      await solveCorrectly(page, replacement);
      await page.locator('.task-card__check').click();
      await page.waitForSelector('.feedback--correct');
      check((await page.locator('.feedback__title strong').textContent()).trim() === 'Теперь верно!', `${topicId}/${replacement.id}: после похожего задания неверный заголовок успеха`);
      check((await page.locator('.feedback__xp').textContent()).replace(/\s+/g, ' ').trim() === '+5 XP', `${topicId}/${replacement.id}: после похожего задания должно быть +5 XP`);
      check((await page.locator('.answer-option.is-wrong').count()) === 0, `${topicId}/${replacement.id}: верный ответ подсвечен как ошибочный`);
      check((await page.locator('.sort-chip--placed.is-wrong').count()) === 0, `${topicId}/${replacement.id}: верная сортировка подсвечена как ошибочная`);

      topicReport.slots.push({ slot: slot + 1, original: question.id, kind: question.kind, wrongMode, replacement: replacement.id, replacementKind: replacement.kind });

      const nextButton = page.locator('.feedback .btn--primary');
      if (slot === 9) {
        await nextButton.click();
        await page.waitForSelector('.round-result');
      } else {
        const currentId = await page.locator('.task-card').getAttribute('data-question-id');
        await nextButton.click();
        await page.waitForFunction(
          (previousId) => {
            const card = document.querySelector('.task-card');
            return Boolean(card) && card.getAttribute('data-question-id') !== previousId;
          },
          currentId,
        );
      }
    }

    await page.waitForSelector('.round-result');
    const scoreText = (await page.locator('.round-result__score').textContent()).replace(/\s+/g, ' ').trim();
    check(scoreText.startsWith('0 из 10'), `${topicId}: после десяти ответов с ошибкой ожидалось «0 из 10», получено «${scoreText}»`);
    check((await page.locator('.round-result__stars .stars').getAttribute('aria-label')) === 'Звёзд: 0 из 3', `${topicId}: после 0 верных с первой попытки должно быть 0 звёзд`);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('slovo-za-slovo-progress-v2')));
    check(stored.topics[topicId].bestFirstTry === 0, `${topicId}: в прогрессе bestFirstTry должен быть 0`);
    check(stored.topics[topicId].passed === false, `${topicId}: тема не должна считаться пройденной после 0 из 10`);
    check(Object.keys(stored.mistakes).length > 0, `${topicId}: ошибки не попали в список повторения`);
    report[topicId] = { ...topicReport, score: scoreText, stars: '0 из 3', attempts: stored.topics[topicId].attempts };
    await context.close();
  }

  await browser.close();
  server.close();

  for (const topicId of TOPICS) {
    check(report[topicId].errors.length === 0, `${topicId}: ошибки в консоли: ${report[topicId].errors.join('; ')}`);
  }

  console.log(JSON.stringify(report, null, 2));
  if (failures.length > 0) {
    console.error(`\nПРОВАЛЕНО ПРОВЕРОК: ${failures.length}`);
    for (const failure of failures) console.error(' -', failure);
    process.exit(1);
  }
  console.log('\nOK: все 40 заданий четырех раундов отвергли неверные ответы, приняли похожие задания и засчитали только верные ответы.');
}

run().catch((error) => {
  console.error(error);
  server.close();
  process.exit(1);
});

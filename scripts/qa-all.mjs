import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { QUESTION_BY_ID } from '../src/data/questions.ts';

const BASE = process.env.QA_URL || 'http://localhost:4173/';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.resolve('qa');
await mkdir(OUT, { recursive: true });

async function currentQuestion(page) {
  const id = await page.locator('.task-card').getAttribute('data-question-id');
  const q = QUESTION_BY_ID[id];
  if (!q) throw new Error(`Unknown question ${id}`);
  return q;
}

async function clickOption(page, text) {
  const texts = await page.locator('.answer-option__text').allTextContents();
  const index = texts.findIndex((t) => t.trim() === text.trim());
  if (index < 0) throw new Error(`Option not found: ${text}`);
  await page.locator('.answer-option').nth(index).click();
}

async function solve(page, q) {
  if (q.kind === 'single') {
    await clickOption(page, q.options.find((o) => o.id === q.correct).text);
  } else if (q.kind === 'multiple') {
    const texts = await page.locator('.answer-option__text').allTextContents();
    const indexes = q.correct.map((id) =>
      texts.findIndex((t) => t.trim() === q.options.find((o) => o.id === id).text.trim()),
    );
    for (const i of indexes) await page.locator('.answer-option').nth(i).click();
  } else if (q.kind === 'input') {
    await page.locator('#answer-input-field').fill(q.answers[0]);
  } else {
    for (const item of q.items) {
      const chips = page.locator('.sort-chip:not(.sort-chip--placed)');
      const n = await chips.count();
      let found = false;
      for (let i = 0; i < n; i += 1) {
        if ((await chips.nth(i).textContent()).trim() === item.text) {
          await chips.nth(i).click();
          found = true;
          break;
        }
      }
      if (!found) throw new Error(`Sort item not found: ${item.text}`);
      const label = q.buckets.find((b) => b.id === item.bucket).label;
      const buckets = page.locator('.sort-bucket');
      const bn = await buckets.count();
      let placed = false;
      for (let i = 0; i < bn; i += 1) {
        if ((await buckets.nth(i).locator('.sort-bucket__title').textContent()).trim() === label) {
          await buckets.nth(i).locator('.sort-bucket__drop').click();
          placed = true;
          break;
        }
      }
      if (!placed) throw new Error(`Bucket not found: ${label}`);
    }
  }
}

async function wrongAnswer(page, q) {
  if (q.kind === 'single') {
    await clickOption(page, q.options.find((o) => o.id !== q.correct).text);
    return true;
  }
  if (q.kind === 'multiple') {
    await clickOption(page, q.options.find((o) => !q.correct.includes(o.id)).text);
    return true;
  }
  if (q.kind === 'input') {
    await page.locator('#answer-input-field').fill('неверно');
    return true;
  }
  return false;
}

async function run() {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const report = {};
  for (const topicId of ['personal', 'nouns', 'cases', 'pronouns']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.clear());
    await page.goto(`${BASE}#/topic/${topicId}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForSelector('.rule-card');
    await page.locator('.round-cta__action .btn').click();
    await page.waitForSelector('.task-card');
    let testedWrong = false;
    const kinds = [];
    const shots = [];
    for (let slot = 0; slot < 10; slot += 1) {
      let q = await currentQuestion(page);
      kinds.push(q.kind);
      const shotKey = `${topicId}-${q.kind}`;
      if (!shots.includes(shotKey) && (q.kind === 'sort' || q.kind === 'input')) {
        await page.waitForTimeout(350);
        await page.locator('.task-card').screenshot({ path: path.join(OUT, `qa-kind-${topicId}-${q.kind}.png`) });
        shots.push(shotKey);
      }
      if (!testedWrong && slot <= 1 && (await wrongAnswer(page, q))) {
        testedWrong = true;
        await page.locator('.task-card__check').click();
        await page.waitForSelector('.feedback--wrong');
        await page.getByRole('button', { name: 'Попробовать похожее задание' }).click();
        await page.waitForFunction((oldId) => {
          const card = document.querySelector('.task-card');
          return card && card.getAttribute('data-question-id') !== oldId;
        }, q.id);
        q = await currentQuestion(page);
      }
      await solve(page, q);
      if (q.kind === 'sort') {
        const screenshotKey = `solved-${topicId}-sort`;
        if (!shots.includes(screenshotKey)) {
          await page.waitForTimeout(150);
          await page.locator('.task-card').screenshot({ path: path.join(OUT, `qa-kind-${topicId}-sort-solved.png`) });
          shots.push(screenshotKey);
        }
      }
      await page.locator('.task-card__check').click();
      await page.waitForSelector('.feedback--correct');
      const btn = page.locator('.feedback .btn--primary');
      if (slot === 9) {
        await btn.click();
        await page.waitForSelector('.round-result');
      } else {
        const prev = await page.locator('.task-card').getAttribute('data-question-id');
        await btn.click();
        await page.waitForFunction((prevId) => {
          const card = document.querySelector('.task-card');
          return Boolean(card) && card.getAttribute('data-question-id') !== prevId;
        }, prev);
      }
    }
    await page.waitForSelector('.round-result');
    await page.waitForTimeout(1000);
    const result = {
      title: await page.locator('.round-result h1').textContent(),
      score: await page.locator('.round-result__score').textContent(),
      starsLabel: await page.locator('.round-result__stars .stars').getAttribute('aria-label'),
      kinds,
      testedWrong,
      overflow: await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      errors,
    };
    report[topicId] = result;
    await page.locator('.round-result').screenshot({ path: path.join(OUT, `qa-result-${topicId}.png`) });
    await context.close();
  }
  await browser.close();
  console.log(JSON.stringify(report, null, 2));
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});

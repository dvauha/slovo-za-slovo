import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { QUESTION_BY_ID } from '../src/data/questions.ts';

const BASE = process.env.QA_URL || 'http://localhost:4173/';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.resolve('qa');
await mkdir(OUT, { recursive: true });

const log = (...args) => console.log(...args);

async function currentQuestion(page) {
  const id = await page.locator('.task-card').getAttribute('data-question-id');
  const question = QUESTION_BY_ID[id];
  if (!question) throw new Error(`Unknown question id in DOM: ${id}`);
  return question;
}

async function clickOptionByText(page, text) {
  const texts = await page.locator('.answer-option__text').allTextContents();
  const index = texts.findIndex((value) => value.trim() === text.trim());
  if (index === -1) throw new Error(`Option not found: ${text}. Options: ${JSON.stringify(texts)}`);
  await page.locator('.answer-option').nth(index).click();
}

async function answerCorrectly(page, question) {
  if (question.kind === 'single') {
    const option = question.options.find((item) => item.id === question.correct);
    await clickOptionByText(page, option.text);
  } else if (question.kind === 'multiple') {
    const initialTexts = await page.locator('.answer-option__text').allTextContents();
    const indexes = question.correct.map((id) =>
      initialTexts.findIndex((value) => value.trim() === question.options.find((item) => item.id === id).text.trim()),
    );
    for (const index of indexes) {
      await page.locator('.answer-option').nth(index).click();
    }
  } else if (question.kind === 'input') {
    await page.locator('#answer-input-field').fill(question.answers[0]);
  } else if (question.kind === 'sort') {
    for (const item of question.items) {
      const poolChips = page.locator('.sort-chip:not(.sort-chip--placed)');
      const count = await poolChips.count();
      let clicked = false;
      for (let i = 0; i < count; i += 1) {
        if ((await poolChips.nth(i).textContent()).trim() === item.text) {
          await poolChips.nth(i).click();
          clicked = true;
          break;
        }
      }
      if (!clicked) throw new Error(`Sort chip not found: ${item.text}`);
      const bucketLabel = question.buckets.find((bucket) => bucket.id === item.bucket).label;
      const buckets = page.locator('.sort-bucket');
      const bucketCount = await buckets.count();
      let placed = false;
      for (let i = 0; i < bucketCount; i += 1) {
        const title = (await buckets.nth(i).locator('.sort-bucket__title').textContent()).trim();
        if (title === bucketLabel) {
          await buckets.nth(i).locator('.sort-bucket__drop').click();
          placed = true;
          break;
        }
      }
      if (!placed) throw new Error(`Bucket not found: ${bucketLabel}`);
    }
  }
}

async function answerWrongly(page, question) {
  if (question.kind === 'single') {
    const wrong = question.options.find((item) => item.id !== question.correct);
    await clickOptionByText(page, wrong.text);
    return true;
  }
  if (question.kind === 'multiple') {
    const wrong = question.options.find((item) => !question.correct.includes(item.id));
    await clickOptionByText(page, wrong.text);
    return true;
  }
  if (question.kind === 'input') {
    await page.locator('#answer-input-field').fill('неправильный ответ');
    return true;
  }
  return false;
}

async function getTopicCards(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.topic-card')].map((card) => ({
      text: card.textContent.replace(/\s+/g, ' ').trim(),
      href: card.getAttribute('href'),
      height: Math.round(card.getBoundingClientRect().height),
    })),
  );
}

async function checkNoOverflow(page, label) {
  const result = await page.evaluate(() => {
    const vw = window.innerWidth;
    const sw = document.documentElement.scrollWidth;
    const overflow = [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > vw + 1 && getComputedStyle(el).position !== 'fixed')
      .slice(0, 6)
      .map((el) => `${el.tagName}.${typeof el.className === 'string' ? el.className : ''}`);
    return { vw, sw, overflow };
  });
  log(`[overflow] ${label}:`, JSON.stringify(result));
  return result;
}

async function run() {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const report = {};

  // ---------------------------------------------------------------
  // Mobile 390x844: full learning journey
  // ---------------------------------------------------------------
  {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.clear());
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForSelector('.topic-card');
    await page.screenshot({ path: path.join(OUT, 'app-mobile-home.png') });
    await page.screenshot({ path: path.join(OUT, 'app-mobile-home-full.png'), fullPage: true });
    report.home = {
      overflow: await checkNoOverflow(page, 'home'),
      url: page.url(),
      cards: await getTopicCards(page),
      ctaHeights: await page.locator('.topic-card__cta').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height))),
    };

    // Survey flow from home
    await page.getByRole('button', { name: 'Пройти опрос' }).click();
    await page.waitForSelector('.landing');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    await page.getByRole('button', { name: 'Сравнить форматы' }).click();
    await page.waitForTimeout(500);
    report.surveyHashAfterAnchor = await page.evaluate(() => ({ hash: location.hash, formatsTop: Math.round(document.querySelector('#formats').getBoundingClientRect().top) }));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole('button', { name: /Начать опрос|Продолжить опрос/ }).first().click();
    await page.waitForSelector('.question-card');
    const pattern = [2, 2, 0, 2, 0, 2, 2, 2, 2];
    for (let i = 0; i < pattern.length; i += 1) {
      await page.locator('.option').nth(pattern[i]).click();
      await page.locator('.quiz-actions .btn--primary').click();
    }
    await page.waitForSelector('.result-hero');
    await page.waitForTimeout(1100);
    await page.screenshot({ path: path.join(OUT, 'app-mobile-survey-result.png'), fullPage: true });
    report.surveyResultTitle = await page.locator('.result-hero h1').textContent();
    await page.getByRole('button', { name: 'Перейти к темам' }).click();
    await page.waitForSelector('.topic-card');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, 'app-mobile-home-with-rec.png'), fullPage: true });
    report.homeAfterSurvey = await page.locator('.home-survey h2').textContent();

    // Pronoun topic
    await page.locator('.topic-card').nth(0).click();
    await page.waitForSelector('.rule-card');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT, 'app-mobile-rule-pronouns.png') });
    await page.screenshot({ path: path.join(OUT, 'app-mobile-rule-pronouns-full.png'), fullPage: true });
    report.rule = {
      overflow: await checkNoOverflow(page, 'rule pronouns'),
      picture: await page.locator('.picture-card svg').count(),
      startHeight: await page.locator('.round-cta__action .btn').evaluate((el) => Math.round(el.getBoundingClientRect().height)),
      title: await page.locator('.topic-heading h1').textContent(),
    };

    await page.locator('.round-cta__action .btn').click();
    await page.waitForSelector('.task-card');
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT, 'app-mobile-task-start.png') });
    report.taskStart = {
      overflow: await checkNoOverflow(page, 'task start'),
      checkHeight: await page.locator('.task-card__check').evaluate((el) => Math.round(el.getBoundingClientRect().height)),
      steps: await page.locator('.round-step').count(),
    };

    // Open rule sheet
    await page.locator('.round-rule-btn').click();
    await page.waitForSelector('.rule-sheet');
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT, 'app-mobile-rule-sheet.png') });
    await page.getByRole('button', { name: 'Понятно, вернуться к заданию' }).click();
    await page.waitForSelector('.rule-sheet', { state: 'detached' });

    // Play 10 slots. Test wrong -> similar on the first suitable slot.
    let testedWrong = false;
    const slotKinds = [];
    for (let slot = 0; slot < 10; slot += 1) {
      let question = await currentQuestion(page);
      slotKinds.push(question.kind);
      const slotNumberBefore = await page.locator('.task-card__counter').textContent();

      if (!testedWrong && (await answerWrongly(page, question))) {
        testedWrong = true;
        const wrongId = question.id;
        await page.locator('.task-card__check').click();
        await page.waitForSelector('.feedback--wrong');
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(OUT, 'app-mobile-feedback-wrong.png'), fullPage: true });
        report.wrongFeedback = {
          title: await page.locator('.feedback__title strong').textContent(),
          hasSimilarButton: await page.getByRole('button', { name: 'Попробовать похожее задание' }).count(),
          counterSame: (await page.locator('.task-card__counter').textContent()) === slotNumberBefore,
        };
        await page.getByRole('button', { name: 'Попробовать похожее задание' }).click();
        await page.waitForFunction((oldId) => {
          const card = document.querySelector('.task-card');
          return Boolean(card) && card.getAttribute('data-question-id') !== oldId;
        }, wrongId);
        const replacement = await currentQuestion(page);
        report.replacement = { oldId: wrongId, newId: replacement.id, different: replacement.id !== wrongId, counter: await page.locator('.task-card__counter').textContent(), hadWrongSteps: await page.locator('.round-step.is-retry').count() };
        await answerCorrectly(page, replacement);
        await page.locator('.task-card__check').click();
        await page.waitForSelector('.feedback--correct');
        report.afterHelp = { title: await page.locator('.feedback__title strong').textContent(), xp: await page.locator('.feedback__xp').textContent() };
        if (slot === 0) await page.screenshot({ path: path.join(OUT, 'app-mobile-feedback-correct.png'), fullPage: true });
      } else {
        await answerCorrectly(page, question);
        await page.locator('.task-card__check').click();
        await page.waitForSelector('.feedback--correct');
        if (slot === 0) {
          await page.waitForTimeout(350);
          await page.screenshot({ path: path.join(OUT, 'app-mobile-feedback-correct.png'), fullPage: true });
        }
      }

      if (slot === 4) {
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(OUT, 'app-mobile-task-slot5.png'), fullPage: true });
      }

      const isLast = slot === 9;
      const primary = page.locator('.feedback .btn--primary');
      report[`slot${slot}`] = { kind: question.kind, isLast };
      if (isLast) {
        await primary.click();
        await page.waitForSelector('.round-result');
      } else {
        const oldId = await currentQuestion(page).then((q) => q.id);
        // NOTE: if replacement happened, oldId must be the replacement question's id
        const currentId = await page.locator('.task-card').getAttribute('data-question-id');
        await primary.click();
        await page.waitForFunction((prevId) => {
          const card = document.querySelector('.task-card');
          const id = card?.getAttribute('data-question-id');
          return Boolean(card) && id !== prevId;
        }, currentId);
      }
    }

    await page.waitForSelector('.round-result');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1300);
    await page.screenshot({ path: path.join(OUT, 'app-mobile-round-result.png') });
    await page.screenshot({ path: path.join(OUT, 'app-mobile-round-result-full.png'), fullPage: true });
    report.roundResult = {
      overflow: await checkNoOverflow(page, 'round result'),
      title: await page.locator('.round-result h1').textContent(),
      score: await page.locator('.round-result__score').textContent(),
      xp: await page.locator('.round-result__xp').textContent(),
      skills: await page.locator('.round-result__skills span').allTextContents(),
      slotKinds,
      testedWrong,
      storedProgress: await page.evaluate(() => JSON.parse(localStorage.getItem('slovo-za-slovo-progress-v2'))),
      activeRound: await page.evaluate(() => localStorage.getItem('slovo-za-slovo-active-round-v1')),
    };

    // Back home: topic card should now be passed (or retry) with result
    await page.getByRole('button', { name: 'К темам' }).click();
    await page.waitForSelector('.topic-card');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, 'app-mobile-home-after-round.png'), fullPage: true });
    report.homeAfterRound = await page.locator('.topic-card').nth(0).textContent();

    // Resume round check on the second topic
    await page.locator('.topic-card').nth(1).click();
    await page.waitForSelector('.rule-card');
    await page.locator('.round-cta__action .btn').click();
    await page.waitForSelector('.task-card');
    let q = await currentQuestion(page);
    await answerCorrectly(page, q);
    await page.locator('.task-card__check').click();
    await page.waitForSelector('.feedback--correct');
    await page.locator('.feedback .btn--primary').click();
    await page.waitForFunction((prevId) => document.querySelector('.task-card')?.getAttribute('data-question-id') !== prevId, q.id);
    await page.locator('.topic-back').click();
    await page.waitForSelector('.topic-card');
    await page.waitForTimeout(250);
    report.activeRoundOnHome = (await page.locator('.topic-card').nth(1).textContent()).includes('Продолжить');
    await page.screenshot({ path: path.join(OUT, 'app-mobile-home-active-round.png'), fullPage: true });
    await page.locator('.topic-card').nth(1).click();
    await page.waitForSelector('.task-card');
    await page.waitForTimeout(300);
    report.resumedCounter = await page.locator('.task-card__counter').textContent();

    report.mobileErrors = errors;
    await context.close();
  }

  // ---------------------------------------------------------------
  // Mobile 360x740: overflow + rule page for each topic + close-up pictures
  // ---------------------------------------------------------------
  {
    const context = await browser.newContext({
      viewport: { width: 360, height: 740 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.clear());
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForSelector('.topic-card');
    await page.screenshot({ path: path.join(OUT, 'app-mobile360-home.png'), fullPage: true });
    const smallReport = { homeOverflow: await checkNoOverflow(page, 'home 360'), rules: [] };
    for (let i = 0; i < 4; i += 1) {
      await page.locator('.topic-card').nth(i).click();
      await page.waitForSelector('.rule-card');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      await page.locator('.picture-card').screenshot({ path: path.join(OUT, `app-picture-${i + 1}.png`) });
      await page.screenshot({ path: path.join(OUT, `app-mobile360-rule-${i + 1}.png`), fullPage: true });
      smallReport.rules.push({
        title: await page.locator('.topic-heading h1').textContent(),
        overflow: await checkNoOverflow(page, `rule 360 ${i + 1}`),
        cardHeight: await page.locator('.rule-card').evaluate((el) => Math.round(el.getBoundingClientRect().height)),
      });
      await page.locator('.topic-back').click();
      await page.waitForSelector('.topic-card');
    }
    report.small = smallReport;
    await context.close();
  }

  // ---------------------------------------------------------------
  // Desktop 1440x900
  // ---------------------------------------------------------------
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.clear());
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForSelector('.topic-card');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, 'app-desktop-home.png') });
    await page.screenshot({ path: path.join(OUT, 'app-desktop-home-full.png'), fullPage: true });
    report.desktopHome = { overflow: await checkNoOverflow(page, 'desktop home'), cards: await getTopicCards(page) };

    await page.locator('.topic-card').nth(3).click();
    await page.waitForSelector('.rule-card');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT, 'app-desktop-rule-cases.png') });
    await page.screenshot({ path: path.join(OUT, 'app-desktop-rule-cases-full.png'), fullPage: true });
    report.desktopRule = { overflow: await checkNoOverflow(page, 'desktop rule'), ruleHeight: await page.locator('.rule-card').evaluate((el) => Math.round(el.getBoundingClientRect().height)), pictureHeight: await page.locator('.picture-card').evaluate((el) => Math.round(el.getBoundingClientRect().height)) };

    await page.locator('.round-cta__action .btn').click();
    await page.waitForSelector('.task-card');
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT, 'app-desktop-task.png') });
    report.desktopTask = { overflow: await checkNoOverflow(page, 'desktop task'), kind: (await currentQuestion(page)).kind };

    // Answer wrong on desktop if possible to capture feedback state
    const deskQ = await currentQuestion(page);
    if (await answerWrongly(page, deskQ)) {
      await page.locator('.task-card__check').click();
      await page.waitForSelector('.feedback--wrong');
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(OUT, 'app-desktop-feedback-wrong.png'), fullPage: true });
    }
    await page.locator('.round-rule-btn').click();
    await page.waitForSelector('.rule-sheet');
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT, 'app-desktop-rule-sheet.png') });
    report.desktopErrors = errors;
    await context.close();
  }

  // ---------------------------------------------------------------
  // Offline single-file check via file://
  // ---------------------------------------------------------------
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    const fileUrl = pathToFileURL(path.resolve('dist/index.html')).href;
    await page.goto(fileUrl + '#/', { waitUntil: 'load' });
    await page.waitForSelector('.topic-card', { timeout: 10000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, 'app-file-mobile-home.png') });
    report.offline = {
      url: page.url().slice(0, 80),
      cards: (await getTopicCards(page)).length,
      fonts: await page.evaluate(() => getComputedStyle(document.body).fontFamily),
      errors,
    };
    await page.locator('.topic-card').nth(0).click();
    await page.waitForSelector('.rule-card');
    report.offlineRuleTitle = await page.locator('.rule-card h2').textContent();
    await context.close();
  }

  await browser.close();
  console.log(JSON.stringify(report, null, 2));
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});

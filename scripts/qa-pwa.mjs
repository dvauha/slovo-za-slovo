import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.QA_URL || 'http://localhost:4173/';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.resolve('qa');
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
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

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForSelector('.topic-card');
await page.evaluate(() => document.fonts.ready);

const report = { errors };

report.manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
report.manifest = await page.evaluate(async (href) => {
  const response = await fetch(href);
  return { status: response.status, type: response.headers.get('content-type'), json: await response.json() };
}, report.manifestHref);

report.icons = {};
for (const icon of report.manifest.json.icons) {
  const result = await page.evaluate(async (src) => {
    const response = await fetch(src);
    const blob = await response.blob();
    return { src, status: response.status, type: response.headers.get('content-type'), bytes: blob.size };
  }, icon.src);
  report.icons[icon.src] = result;
}

const swReady = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return { supported: false };
  const registration = await navigator.serviceWorker.ready;
  return {
    supported: true,
    scope: registration.scope,
    active: registration.active?.state,
    controller: Boolean(navigator.serviceWorker.controller),
  };
});
report.serviceWorker = swReady;

// Если страница ещё не под контролем SW, перезагружаем один раз.
if (!swReady.controller) {
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.topic-card');
  report.serviceWorkerAfterReload = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
}

report.caches = await page.evaluate(async () => {
  const keys = await caches.keys();
  const result = {};
  for (const key of keys) {
    const cache = await caches.open(key);
    result[key] = (await cache.keys()).map((request) => new URL(request.url).pathname);
  }
  return result;
});

try {
  const client = await context.newCDPSession(page);
  report.installabilityErrors = await client.send('Page.getInstallabilityErrors');
} catch (error) {
  report.installabilityErrors = { cdpError: String(error) };
}

const onlineErrors = [...errors];

// Проверка офлайн-режима: полностью отключаем сеть и перезагружаем приложение.
await context.setOffline(true);
try {
  await page.reload({ waitUntil: 'load', timeout: 15000 });
  await page.waitForSelector('.topic-card', { timeout: 10000 });
  await page.locator('.topic-card').nth(0).click();
  await page.waitForSelector('.rule-card');
  report.offlineRuleTitle = await page.locator('.rule-card h2').textContent();
  await page.locator('.round-cta__action .btn').click();
  await page.waitForSelector('.task-card');
  report.offlineTaskPrompt = await page.locator('.task-card__prompt').textContent();
  await page.screenshot({ path: path.join(OUT, 'pwa-offline-task.png') });
  report.offline = { ok: true };
} catch (error) {
  report.offline = { ok: false, error: String(error) };
}
await context.setOffline(false);

// Проверка окна установки.
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForSelector('.topic-card');
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
const installTrigger = page.getByRole('button', { name: 'Установить приложение' });
report.installButtonCount = await installTrigger.count();
if (report.installButtonCount > 0) {
  await installTrigger.scrollIntoViewIfNeeded();
  await installTrigger.click();
  await page.waitForSelector('.install-sheet');
  await page.waitForTimeout(350);
  report.installSheet = {
    title: await page.locator('#install-title').textContent(),
    apkHref: await page.locator('.install-sheet__apk').getAttribute('href'),
    steps: await page.locator('.install-step').count(),
    text: (await page.locator('.install-sheet').innerText()).replace(/\s+/g, ' ').slice(0, 500),
  };
  await page.screenshot({ path: path.join(OUT, 'pwa-install-sheet.png') });
  await page.getByRole('button', { name: 'Закрыть', exact: true }).click();
  await page.waitForSelector('.install-sheet', { state: 'detached' });
}

// Во время офлайн-проверки браузер сам пишет в консоль ERR_FAILED для сетевых запросов,
// которые service worker штатно заменяет кэшем. Поэтому фиксируем ошибки онлайн-режима.
report.consoleErrors = onlineErrors;
await browser.close();
console.log(JSON.stringify(report, null, 2));
if (!report.offline?.ok) process.exit(1);
const installability = report.installabilityErrors?.installabilityErrors ?? [];
const realInstallErrors = installability.filter((item) => item.errorId !== 'in-incognito');
if (realInstallErrors.length > 0) {
  process.exit(2);
}

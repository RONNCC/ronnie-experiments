#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = (process.env.BASE_URL || 'http://127.0.0.1:8000/').replace(/\/$/, '');
const pageUrl = `${base}/experiments/composition-lab/`;
const screenshotDir = process.env.SCREENSHOT_DIR ? path.resolve(process.env.SCREENSHOT_DIR) : null;
if (screenshotDir) await fs.mkdir(screenshotDir, { recursive: true });

const launchOptions = { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] };
if (process.env.CHROMIUM_EXECUTABLE) launchOptions.executablePath = process.env.CHROMIUM_EXECUTABLE;
if (process.env.CHROMIUM_MODULE) {
  const bundled = require(process.env.CHROMIUM_MODULE);
  launchOptions.args = bundled.args;
  launchOptions.executablePath = await bundled.executablePath();
}
const browser = await chromium.launch(launchOptions);

async function screenshot(page, name, element) {
  if (!screenshotDir) return;
  await (element || page).screenshot({ path: path.join(screenshotDir, name), animations: 'disabled' });
}

async function imagesLoaded(page) {
  await page.evaluate(async () => {
    const images = Array.from(document.images);
    images.forEach((image) => { image.loading = 'eager'; });
    await Promise.all(images.map((image) => image.decode().catch(() => {})));
  });
  const broken = await page.evaluate(() => Array.from(document.images).filter((image) => !image.complete || !image.naturalWidth).map((image) => image.getAttribute('src')));
  assert.deepEqual(broken, [], `broken images: ${broken.join(', ')}`);
}

async function visibleContent(page) {
  const failures = await page.evaluate(() => {
    const selectors = ['.hero h1', '.intro h2', '.intro-body', '.method', '.lesson', '.lesson h2', '.lesson-deck', '.lesson-copy', '.phone-tip', '.lab-section', '.quiz-section', '.credits'];
    return selectors.flatMap((selector) => Array.from(document.querySelectorAll(selector)).filter((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0 || rect.width === 0 || rect.height === 0;
    }).map((element) => `${selector}: ${element.id || element.textContent.trim().slice(0, 45)}`));
  });
  assert.deepEqual(failures, [], `invisible content: ${failures.join(', ')}`);
  const overflow = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(overflow.document <= overflow.viewport + 1, `horizontal overflow: ${JSON.stringify(overflow)}`);
}

const errors = [];
try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await desktop.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(pageUrl, { waitUntil: 'networkidle' });
  await imagesLoaded(page);
  await visibleContent(page);
  assert.equal(await page.locator('.lesson').count(), 10);
  assert.equal(await page.locator('.lesson .phone-tip').count(), 10);
  assert.equal(await page.locator('.lesson .photo-credit').count(), 10);
  assert.equal(await page.locator('.guide-toggle').count(), 10);
  const lessonImages = await page.locator('.lesson .photo img').evaluateAll((images) => images.map((image) => image.getAttribute('src')));
  assert.equal(new Set(lessonImages).size, 10, 'all ten lesson photographs must be distinct');
  const allAssets = await page.locator('img').evaluateAll((images) => images.map((image) => image.currentSrc));
  assert.ok(allAssets.every((url) => new URL(url).origin === new URL(pageUrl).origin), 'photos must be self-hosted');
  assert.deepEqual(await page.locator('.guide-toggle[aria-pressed="false"]').count(), 10);
  assert.deepEqual(await page.locator('.guide-overlay').evaluateAll((guides) => guides.map((guide) => getComputedStyle(guide).visibility)), Array(10).fill('hidden'));
  assert.deepEqual(await page.locator('.guide-lines').evaluateAll((guides) => guides.map((guide) => [getComputedStyle(guide).animationName, getComputedStyle(guide).strokeDasharray])), Array(10).fill(['guide-dash', '13px, 9px']));
  const badAnchors = await page.locator('a[href^="#"]').evaluateAll((links) => links.filter((link) => !document.getElementById(link.getAttribute('href').slice(1))).map((link) => link.getAttribute('href')));
  assert.deepEqual(badAnchors, [], `missing anchor targets: ${badAnchors.join(', ')}`);
  await screenshot(page, 'desktop-hero.png');

  for (let index = 0; index < 10; index++) {
    const lesson = page.locator('.lesson').nth(index);
    const button = lesson.locator('.guide-toggle');
    await lesson.scrollIntoViewIfNeeded();
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await lesson.locator('.guide-overlay').evaluate((guide) => getComputedStyle(guide).visibility), 'visible');
    const alignment = await lesson.evaluate((element) => {
      const image = element.querySelector('.photo img').getBoundingClientRect();
      const guide = element.querySelector('.guide-overlay').getBoundingClientRect();
      return [image.x - guide.x, image.y - guide.y, image.width - guide.width, image.height - guide.height].map(Math.abs);
    });
    assert.ok(alignment.every((difference) => difference < 1), `overlay alignment ${index + 1}: ${alignment}`);
    await page.waitForTimeout(320);
    await screenshot(page, `overlay-${String(index + 1).padStart(2, '0')}.png`, lesson.locator('.photo'));
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'false');
    assert.equal(await lesson.locator('.guide-overlay').evaluate((guide) => getComputedStyle(guide).visibility), 'hidden');
  }

  const stage = page.locator('#viewfinder-stage');
  await stage.scrollIntoViewIfNeeded();
  const stageBox = await stage.boundingBox();
  await page.mouse.move(stageBox.x + stageBox.width * .5, stageBox.y + stageBox.height * .735);
  await page.mouse.down();
  await page.mouse.move(stageBox.x + stageBox.width * .27, stageBox.y + stageBox.height * .65, { steps: 8 });
  await page.mouse.up();
  assert.match(await page.locator('#feedback-placement').textContent(), /left/i);
  assert.match(await page.locator('#feedback-space').textContent(), /right/i);
  await page.locator('[data-position="66.67"]').click();
  assert.match(await page.locator('#feedback-thirds').textContent(), /third/i);
  await page.locator('#flip-subject').click();
  assert.equal(await page.locator('#flip-subject').getAttribute('aria-pressed'), 'true');
  assert.match(await page.locator('#finder-summary').textContent(), /left/i);
  await page.locator('#grid-toggle').click();
  assert.equal(await page.locator('#grid-toggle').getAttribute('aria-pressed'), 'false');
  await page.locator('#reset-finder').click();
  assert.equal(await page.locator('#feedback-placement').textContent(), 'Centered');
  assert.equal(await page.locator('#grid-toggle').getAttribute('aria-pressed'), 'true');
  await stage.focus();
  await page.keyboard.press('ArrowLeft');
  assert.match(await page.locator('#subject').getAttribute('transform'), /575/);
  await screenshot(page, 'desktop-playground.png', page.locator('#viewfinder'));

  const quizImages = [];
  for (let index = 0; index < 3; index++) {
    await page.locator('#quiz-image').evaluate((image) => image.decode());
    quizImages.push(await page.locator('#quiz-image').getAttribute('src'));
    const option = [1, 0, 2][index];
    await page.locator('.quiz-option').nth(option).click();
    assert.match(await page.locator('#quiz-feedback').textContent(), /That’s it/);
    await page.locator('#quiz-next').click();
  }
  assert.equal(new Set(quizImages).size, 3);
  assert.ok(quizImages.every((image) => !lessonImages.includes(image)), 'quiz must use separate photos');
  assert.match(await page.locator('#quiz-feedback').textContent(), /3 of 3/);
  await page.locator('#quiz-next').click();
  assert.equal(await page.locator('#quiz-count').textContent(), '01 / 03');
  await screenshot(page, 'desktop-quiz.png', page.locator('#quiz'));

  const home = await desktop.newPage();
  await home.goto(`${base}/`, { waitUntil: 'networkidle' });
  await home.locator('a[href="experiments/composition-lab/"]').first().waitFor();
  await home.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const phone = await mobile.newPage();
  phone.on('pageerror', (error) => errors.push(error.message));
  await phone.goto(pageUrl, { waitUntil: 'networkidle' });
  await imagesLoaded(phone);
  await visibleContent(phone);
  assert.match(await phone.locator('.hero-picture img').evaluate((image) => image.currentSrc), /hero-mobile\.jpg$/);
  await screenshot(phone, 'mobile-hero.png');
  for (const button of await phone.locator('.guide-toggle').all()) {
    assert.ok((await button.boundingBox()).height >= 44, 'guide buttons must be touch-friendly');
  }
  const mobileLesson = phone.locator('#leading-lines');
  await mobileLesson.scrollIntoViewIfNeeded();
  await mobileLesson.locator('.guide-toggle').click();
  await phone.waitForTimeout(320);
  await screenshot(phone, 'mobile-guide.png', mobileLesson);
  await mobileLesson.evaluate((element) => window.scrollTo({ top: element.getBoundingClientRect().top + scrollY - 125, behavior: 'instant' }));
  await screenshot(phone, 'mobile-guide-viewport.png');
  const mobileStage = phone.locator('#viewfinder-stage');
  await mobileStage.scrollIntoViewIfNeeded();
  const box = await mobileStage.boundingBox();
  const cdp = await mobile.newCDPSession(phone);
  const x = box.x + box.width * .5;
  const y = box.y + box.height * .735;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.x + box.width * .28, y: box.y + box.height * .65 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.match(await phone.locator('#feedback-placement').textContent(), /left/i);
  await phone.locator('[data-position="66.67"]').click();
  assert.match(await phone.locator('#feedback-placement').textContent(), /right/i);
  await screenshot(phone, 'mobile-playground.png', phone.locator('#viewfinder'));
  await phone.locator('#quiz').scrollIntoViewIfNeeded();
  await screenshot(phone, 'mobile-quiz.png', phone.locator('#quiz'));

  assert.deepEqual(errors, [], `page errors: ${errors.join(', ')}`);
  console.log('Composition Lab: 10 distinct lessons, all images, aligned overlays, desktop and 390px visibility, drag/touch/keyboard feedback, and 3-photo quiz passed.');
} finally {
  if (browser.isConnected()) await browser.close();
}

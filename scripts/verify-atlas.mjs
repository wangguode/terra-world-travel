import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const baseURL = process.env.WORLD_URL || 'http://localhost:3000';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
const places = [
  ['fuji', '2016-02-08', 'mount-fuji-87766', 'ISS046-E-35820'],
  ['venice', '2014-05-09', 'venice-lagoon-83793', 'ISS039-E-19482'],
  ['manhattan', '2014-05-05', 'new-york-city-83828', 'ISS039-E-18538'],
];
const errors = [];
const loaded = image => expect.poll(() => image.evaluate(el => el.naturalWidth), {timeout: 15000}).toBeGreaterThan(0);
try {
  const page = await browser.newPage({ baseURL, reducedMotion: 'reduce' });
  page.on('pageerror', e => errors.push(e.message));
  const tiles = [];
  page.on('request', req => {
    if (/arcgis|mapterhorn|openfreemap/.test(new URL(req.url()).hostname)) tiles.push(req.url());
  });
  await page.goto('/');
  const atlas = page.locator('#earth section');
  const canvas = atlas.locator('canvas');
  const dialog = atlas.locator('dialog');
  const longitude = () => canvas.getAttribute('data-longitude');
  const pixels = () => canvas.evaluate(c => new Set(new Uint32Array(c.getContext('2d').getImageData(290,290,60,60).data.buffer)).size);
  await expect.poll(pixels, {timeout: 15000}).toBeGreaterThan(25);
  const initial = await longitude();
  await canvas.press('ArrowLeft');
  await expect.poll(longitude).not.toBe(initial);
  const keyed = await longitude();
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + 80, box.y + 150);
  await page.mouse.down();
  await page.mouse.move(box.x + 140, box.y + 150, {steps: 5});
  await page.mouse.up();
  await expect.poll(longitude).not.toBe(keyed);
  for (const [id, date, slug, frame] of places) {
    const choice = atlas.locator('button[aria-pressed]').filter({hasText:date});
    await loaded(choice.locator('img'));
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed','true');
    await expect(atlas.getByRole('link', {name:/Fly over/})).toHaveAttribute('href', `/earth?flight=${id}`);
    await atlas.getByRole('button', {name:'View ISS photo'}).click();
    await expect(dialog).toBeVisible();
    await loaded(dialog.locator(`img[src="/atlas/${id}.webp"]`));
    await expect(dialog.locator('h2')).toContainText(date);
    await expect(dialog.getByText(frame, {exact:false})).toHaveAttribute('href', `https://science.nasa.gov/earth/earth-observatory/${slug}/`);
    await expect(dialog.getByRole('link', {name:/Fly over/})).toHaveAttribute('href', `/earth?flight=${id}`);
    if (process.env.SHOTS) await page.screenshot({path:`${process.env.SHOTS}/photo-${id}.jpg`});
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
  }
  await atlas.getByRole('button', {name:'View Manhattan photo'}).click();
  await dialog.locator('a[href="#guide"]').click();
  await expect(page.locator('#guide')).toBeInViewport();
  await expect(dialog).not.toBeVisible();
  for (const lang of ['en','zh']) {
    if (lang === 'zh') await page.locator('.site-lang').click();
    await expect(page.locator('main')).toHaveAttribute('lang',lang);
    for (const width of [320,390,768,920,1024,1120,1440]) {
      await page.setViewportSize({width,height:900});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang} overflow at ${width}`);
      assert.ok(await atlas.evaluate(el => el.scrollWidth <= el.clientWidth + 1), `${lang} atlas overflow at ${width}`);
    }
  }
  await atlas.getByRole('button', {name:/日本富士山.*2016/}).click();
  await atlas.getByText('查看空间站实拍').click();
  assert.deepEqual(tiles, []);
  const flight = page.waitForRequest(r => r.isNavigationRequest() && r.url().endsWith('/earth?flight=fuji'));
  await dialog.getByRole('link', {name:'飞越日本富士山'}).click();
  assert.equal((await flight).resourceType(), 'document');
  await expect(page).toHaveURL(/\/earth\?flight=fuji$/);
  await expect(page.getByRole('button', {name:'日本富士山',pressed:true})).toBeEnabled({timeout:45000});
  await expect.poll(() => tiles.some(url=>url.includes('mapterhorn'))).toBe(true);
  await page.close();

  const shell = await browser.newPage({baseURL, javaScriptEnabled:false});
  await shell.goto('/earth?flight=venice');
  await expect(shell.getByRole('link',{name:'TERRA',exact:true})).toBeVisible();
  await expect(shell.getByText('Loading 3D Earth…')).toBeVisible();
  await shell.close();

  const fallback = await browser.newPage({baseURL});
  fallback.on('pageerror', e => errors.push(e.message));
  await fallback.route('**/atlas/blue-marble.webp', route => route.abort());
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type.includes('webgl') ? null : original.call(this, type, ...args);
    };
  });
  await fallback.goto('/earth?flight=fuji');
  await expect(fallback.locator('main [role=alert]')).toContainText('WebGL', {timeout:15000});
  await fallback.getByRole('link', {name:'Astronaut photos'}).click();
  await expect(fallback).toHaveURL(/\/#earth$/);
  await loaded(fallback.locator('#earth img[src="/atlas/fuji.webp"]'));
  await expect(fallback.locator('#earth canvas')).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log('PASS', baseURL, 'globe pixels, keyboard, drag, 3 ISS photos, citations, guide, EN/ZH widths, lazy terrain, Fuji flight, WebGL and texture fallbacks');
} finally {
  await browser.close();
}

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';

const base = process.env.WORLD_URL || 'http://localhost:3000';
const browser = await chromium.launch({ channel: 'chrome', args: ['--window-size=1600,1200'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 850 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
  const frame = page.getByRole('slider').first();
  const ready = scene => page.waitForFunction(id => {
    const v = document.querySelector('video');
    return v?.dataset.scene === id && v.currentSrc.startsWith('blob:') && v.readyState >= 2 && !v.seeking &&
      Math.floor(v.currentTime * 30) === document.querySelector('input[type=range]').valueAsNumber;
  }, scene);
  const shot = async name => {
    await ready('desk01');
    await page.screenshot({ path: `screenshots/089/${name}.png` });
  };
  const clips = [];
  page.on('request', r => { if (r.url().endsWith('.mp4')) clips.push(r.url()); });
  const openReplay = () => page.locator('nav a[href="/#evaluation"]').click();
  await page.goto(base);
  await expect(page.locator('#earth canvas')).toHaveAttribute('data-longitude', /.+/);
  assert.deepEqual(clips, [], 'Earth should not request robot video');
  await openReplay();
  await shot('en');
  await expect(frame).toHaveValue('202');
  await expect(page.locator('video')).toHaveAttribute('poster', /desk01\.jpg$/);
  const values = page.locator('#evaluation strong');
  await expect(values).toHaveText(['12.12', '36.16']);
  await button('1f').click();
  await expect(values).toHaveText(['4.26', '2.57']);
  await button('15f').click();
  await frame.press('Home');
  await expect(frame).toHaveValue('15');
  await button('Next frame').click();
  await expect(frame).toHaveValue('16');
  await page.getByRole('slider').last().press('End');
  await expect(frame).toHaveValue('564');
  await button(/Jump to worst/).click();
  await expect(frame).toHaveValue('272');
  await ready('desk01');
  await button('Play').click();
  await expect(frame).not.toHaveValue('272');
  await button('Pause').click();
  const download = page.waitForEvent('download');
  await button('Export CSV').click();
  const csv = await download;
  assert.equal(csv.suggestedFilename(), 'terra-089-desk01-ep0-h15.csv');
  assert.equal((await readFile(await csv.path(), 'utf8')).trim().split('\n').length, 551);
  for (const [label, scene] of [['Place cube', 'tic_tac_toe'], ['Open door', 'microwave'], ['Press button', 'toaster']]) {
    await button(label).click();
    await ready(scene);
  }
  await page.getByRole('link', {name: 'Try a prediction'}).click();
  await expect(page.locator('nav [aria-current]')).toHaveText('World models');
  await expect(page.locator('#guide-title')).toBeInViewport();
  await expect(page.locator('#guide img')).toHaveCount(1);
  await button('Stay in place').click();
  const answer = page.locator('#guide [role=status]');
  await expect(answer).toContainText('22.84 mm');
  await expect(answer).toContainText('54.33 mm');
  await button('Try one frame').click();
  await button('Stay in place').click();
  await expect(answer).toContainText('You got it');
  await expect(answer).toContainText('5.82 mm');
  await expect(answer).toContainText('4.05 mm');
  await expect.poll(() => page.locator('#guide img').evaluateAll(images => images.every(i => i.naturalWidth > 0))).toBe(true);
  await page.getByRole('link', {name: 'Inspect replay'}).click();
  await expect(frame).toHaveValue('188');
  await ready('desk01');
  await expect(button('1f')).toHaveAttribute('aria-pressed', 'true');
  await frame.press('Home');
  await button('30f').click();
  await expect(frame).toHaveValue('30');
  await expect(page.locator('#applications article')).toHaveCount(3);
  for (const [label, scene, horizon] of [['Sort blocks', 'desk01', 15], ['Open door', 'microwave', 6]]) {
    await page.locator('a[href="#compare"]').click();
    await expect(page.locator('nav [aria-current]')).toHaveText('089 replay');
    await button(new RegExp(`^${label} · ${horizon}f`)).click();
    await button('Worst tracking window').click();
    const end = (await page.locator('#compare p').filter({hasText: '→'}).innerText()).match(/→ (\d+)/)[1];
    if (scene === 'desk01') assert.equal(end, '272');
    await page.getByRole('link', {name: 'Replay this window'}).click();
    await expect(page).toHaveURL(/#evaluation$/);
    await expect(frame).toHaveValue(end);
    await expect(button(`${horizon}f`)).toHaveAttribute('aria-pressed', 'true');
    await ready(scene);
    await expect(page.locator('nav [aria-current]')).toHaveText('089 replay');
  }
  await button('中文').click();
  await page.reload();
  await expect(page.locator('h1')).toHaveText('如果这样做，接下来会怎样？');
  await shot('zh');
  await expect(page.locator('#teams a')).toHaveAttribute('href', /^mailto:hello@statementflow\.win\?subject=.+&body=.+/);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 740 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (width === 390) await shot('mobile-zh');
  }
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto(new URL('/?flight=matterhorn', base).href, { waitUntil: 'domcontentloaded' });
  await page.waitForURL(/\/earth/);
  await page.getByRole('link', { name: 'TERRA', exact: true }).click();
  await expect(page).toHaveURL(new URL('/', base).href);
  await openReplay();
  await ready('desk01');
  assert.deepEqual(errors, []);
  console.log('089 guide, exact replay handoff, playback, horizons, CSV, languages, mobile, contact and Earth return passed');
} finally {
  await browser.close();
}

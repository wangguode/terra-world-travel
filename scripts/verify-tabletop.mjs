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
  await page.goto(base);
  await shot('en');
  await expect(frame).toHaveValue('202');
  await expect(page.locator('video')).toHaveAttribute('poster', /desk01\.jpg$/);
  const values = page.locator('#evaluation section strong');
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
  await button('中文').click();
  await page.reload();
  await expect(page.locator('h1')).toHaveText('夹爪运动预测评测');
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
  await ready('desk01');
  assert.equal(page.url(), new URL('/', base).href);
  assert.deepEqual(errors, []);
  console.log('089 playback, horizons, CSV, languages, mobile, contact and Earth return passed');
} finally {
  await browser.close();
}

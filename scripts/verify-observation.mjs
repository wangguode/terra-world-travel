import { chromium } from 'playwright';
import { expect } from 'playwright/test';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const origin = new URL(process.env.WORLD_URL || 'http://127.0.0.1:18766').origin;
const browser = await chromium.launch({channel:'chrome'});
try {
  for (const width of [1440, 1024, 390]) {
    const page = await browser.newPage({viewport:{width,height:980}, reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(origin + '/research/rollouts');
    await page.locator('a[href="/research/observation"]').click();
    const slider = page.getByRole('slider');
    await expect(slider).toBeDisabled();
    await expect(page.locator('svg text').getByText('?', {exact:true})).toHaveCount(16);
    await page.getByText('Keep the schedule').click();
    await expect(slider).toHaveValue('9');
    await expect(page.getByText('21 / 9',{exact:true})).toBeVisible();
    await page.getByText('Check a disputed turn').click();
    await expect(page.locator('aside p')).toContainText('node 16');
    await slider.press('End');
    await expect(page.getByText('8 / 12',{exact:true})).toBeVisible();
    await slider.press('Home');
    await expect(page.getByText('6 / 6',{exact:true})).toHaveCount(2);
    await page.getByRole('button',{name:'Reset'}).click();
    await expect(slider).toBeDisabled();
    await page.getByText('Check a disputed turn').click();
    await expect(page.locator('tbody tr').nth(2)).toContainText('71.29%');
    await expect(page.locator('tbody tr').last()).toContainText('-0.34');
    for (const lang of ['en','zh']) {
      if (lang === 'zh') await page.locator('nav button').click();
      await expect(page.locator('main')).toHaveAttribute('lang',lang);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (process.env.SHOTS && width===1440) await page.screenshot({path:`${process.env.SHOTS}/terra-088-${lang}.png`});
    }
    await page.reload();
    await expect(page.locator('main')).toHaveAttribute('lang','zh');
    if (width === 1440) {
      for (const name of ['088.json','run-088.mjs','run-087.mjs']) {
        const res = await page.request.get(origin+'/experiments/'+name);
        assert(res.ok());
        assert((await res.body()).equals(await readFile('public/experiments/'+name)));
      }
      await page.goto(origin+'/');
      await expect(page.locator('a[href="/research/observation"]')).toBeVisible({timeout:15000});
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS',width,'entry, hidden labels, both strategies, steps, reset, metrics, language and layout');
  }
} finally { await browser.close(); }

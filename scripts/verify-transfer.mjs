import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';
import { crossValidate, transferCSV } from '../public/experiments/089/score.mjs';

const baseURL = process.env.WORLD_URL || 'http://localhost:3000';
const { episodes } = JSON.parse(await readFile('public/experiments/089/trajectories.json','utf8'));
const results = crossValidate(episodes);
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({baseURL, viewport:{width:1440,height:900}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto("/#transfer");
  const section = page.locator('#transfer');
  await expect(section.locator('h2')).toBeInViewport({timeout:15000});
  for (const h of [6, 1, 30, 15]) {
    await section.getByRole('button',{name:`${Math.round(1000*h/30)} ms`,exact:true}).click();
    const rows = results.filter(r => r.h === h);
    await expect(section.locator('caption')).toContainText(h <= 6 ? 'Fitted tracking' : 'Fixed tracking');
    for (const [i,r] of rows.entries()) {
      const row = section.locator('tbody tr').nth(i);
      await expect(row.locator('td')).toHaveText([r.coefficient.toFixed(4), r.fitted.toFixed(2),
        r.fixed.toFixed(2),r.hold.toFixed(2),String(r.worstEnd)]);
    }
    if (process.env.SHOTS && h === 6) await page.screenshot({path:`${process.env.SHOTS}/transfer-en.png`});
  }
  const pending = page.waitForEvent('download');
  await section.locator('a[download]').click();
  const file = await pending;
  assert.equal(await readFile(await file.path(),'utf8'), transferCSV(results));
  await section.locator('tbody a').last().click();
  const target = results.find(r => r.id === 'toaster' && r.h === 15);
  await expect(page.locator('video')).toHaveAttribute('data-scene',target.id);
  await expect(page.getByRole('slider').first()).toHaveValue(String(target.worstEnd));
  await expect(page.getByRole('button',{name:'15f',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'中文',exact:true}).click();
  await page.locator('a[href="#transfer"]').click();
  await expect(section.locator('caption')).toContainText('固定跟随在全部 4 段');
  await expect(section.locator('h2')).toBeInViewport();
  await page.mouse.move(2,2);
  if (process.env.SHOTS) await page.screenshot({path:`${process.env.SHOTS}/transfer-zh.png`});
  assert.deepEqual(errors,[]);
  console.log('PASS transfer · 16 comparisons, 4 horizons, CSV, recorded frame handoff, EN/中文');
} finally { await browser.close(); }

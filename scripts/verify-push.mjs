import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';

const baseURL = process.env.WORLD_URL || 'http://localhost:3000';
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({baseURL, viewport:{width:1440,height:990}});
  const errors = [], scripts = new Set();
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (r.resourceType() === 'script') scripts.add(r.url()); });
  await page.goto('/');
  await page.locator('#earth a[href="#simulate"]').click();
  const lab = page.locator('#simulate');
  const button = name => lab.getByRole('button', {name, exact:true});
  const launch = async (angle, outcome) => {
    await button(`${angle}°`).click();
    await button('Run simulation').click();
    await expect(lab.locator(`[data-run="${angle}"]`)).toContainText(outcome, {timeout:15000});
    await expect(lab.locator('polyline').last()).toHaveAttribute('points', /^(\S+ ){120}\S+$/);
  };
  const download = async () => {
    const result = page.waitForEvent('download');
    await lab.getByRole('button', {name:/Download runs/}).click();
    const file = await result;
    assert.equal(file.suggestedFilename(), 'terra-push.json');
    return JSON.parse(await readFile(await file.path(), 'utf8'));
  };
  await expect(page.locator('nav [aria-current]')).toHaveText('Simulation');
  await expect(button('14°')).toHaveAttribute('aria-pressed','true');
  const initial = scripts.size;
  await launch(14, 'Deflected');
  assert.ok(scripts.size > initial, 'load a simulation chunk on first use');
  await launch(15, 'On target');
  await expect(lab.locator('polyline')).toHaveCount(2);
  await expect(lab.locator('[data-run="14"]')).toContainText('38.3 cm');
  await expect(lab.locator('[data-run="15"]')).toContainText('0.0 cm');
  const [pass, glance] = await download();
  if (process.env.SHOTS) {
    await lab.evaluate(el => el.scrollIntoView({behavior:'instant'}));
    await page.mouse.move(1,1);
    await page.screenshot({path:`${process.env.SHOTS}/push.jpg`, quality:94});
  }
  await page.locator('.site-lang').click();
  await expect(lab.getByRole('status')).toContainText('碰撞偏转');
  await expect(lab.getByRole('status')).toContainText('命中目标');
  await button('重置').click();
  await expect(lab.locator('polyline')).toHaveCount(0);
  await expect(lab.getByRole('button',{name:/JSON/})).toHaveCount(0);
  await page.locator('.site-lang').click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await launch(14, 'Deflected');
  assert.deepEqual(await download(), [glance], 'same input must reproduce the full trajectory');
  await launch(0, 'Deflected');
  await launch(20, 'Missed');
  const other = await download();
  assert.equal(other.length, 2);
  const runs = [pass, glance, ...other];
  assert.deepEqual(runs.map(r => [r.angle,r.contactStep,r.hit]), [[15,null,true],[14,63,false],[20,null,false],[0,60,false]]);
  for (const {schema, angle, setup, trace, predicted, errorM, hit} of runs) {
    assert.equal(schema, 'terra.push.v1');
    assert.equal(trace.length, 121);
    assert.deepEqual(trace[0], {x:0,y:0});
    const end = trace.at(-1), theta = angle * Math.PI / 180;
    assert.ok(Math.hypot(predicted.x-Math.cos(theta),predicted.y-Math.sin(theta)) < 1e-10);
    assert.ok(Math.abs(Math.hypot(end.x-predicted.x,end.y-predicted.y)-errorM) < 1e-10);
    assert.equal(Math.hypot(end.x-setup.target.x,end.y-setup.target.y) <= setup.target.radius, hit);
  }
  assert.deepEqual(errors, []);
  console.log('PASS', baseURL, runs.map(({angle,contactStep,errorM,hit})=>({angle,contactStep,errorM,hit})));
} finally {
  await browser.close();
}

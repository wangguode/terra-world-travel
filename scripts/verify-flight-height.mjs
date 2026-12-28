import { chromium, expect } from '@playwright/test';

const baseURL = process.env.WORLD_URL || 'http://127.0.0.1:3100';
if (!['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) throw new Error('Local builds only');
const browser = await chromium.launch({channel: 'chrome', args: ['--enable-unsafe-swiftshader']});
try {
  for (const meters of [0, 385, -12]) {
    const page = await browser.newPage({baseURL, viewport:{width:1440,height:900}, reducedMotion:'reduce'});
    await page.addInitScript(() => localStorage.setItem('terra_lang','zh'));
    const tile = await page.evaluate(m => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 512;
      const ctx = canvas.getContext('2d');
      const h = m + 32768;
      ctx.fillStyle = `rgb(${h >> 8},${h & 255},0)`;
      ctx.fillRect(0,0,512,512);
      return canvas.toDataURL().split(',')[1];
    }, meters);
    const image = {body:Buffer.from(tile,'base64'),contentType:'image/png',headers:{'access-control-allow-origin':'*'}};
    let release, resumeFar, requested = 0, held = 0;
    const gate = new Promise(resolve => { release = resolve; });
    const far = new Promise(resolve => { resumeFar = resolve; });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === new URL(baseURL).origin) return route.continue();
      if (url.hostname === 'tiles.mapterhorn.com') {
        requested++;
        await gate;
        if (url.pathname === '/10/907/405.webp') {
          held++;
          await far;
        }
      } else if (url.hostname !== 'server.arcgisonline.com') return route.abort();
      return route.fulfill(image);
    });
    await page.goto('/earth?flight=fuji',{waitUntil:'domcontentloaded'});
    const compass = page.getByLabel('Flight Compass');
    await expect.poll(() => requested,{timeout:15000}).toBeGreaterThan(0);
    await expect(compass).toContainText('正在载入地形…',{timeout:15000});
    await expect(compass).not.toContainText('地面');
    release();
    try {
      await expect(compass).toContainText(`地面 ${meters} m`,{timeout:15000});
      expect(held).toBeGreaterThan(0);
      console.log('PASS pending →', meters, 'm with', held, 'distant request held');
    } finally { resumeFar(); }
    await page.close();
  }
} finally { await browser.close(); }

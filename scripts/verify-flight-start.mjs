import { chromium, expect } from '@playwright/test';

// No tile response can free a queue slot. Both sources must start in parallel.
const baseURL = process.env.WORLD_URL || 'http://localhost:3000';
const browser = await chromium.launch({channel: 'chrome', args: ['--enable-unsafe-swiftshader']});
try {
  for (const flight of ['fuji', 'hongkong', 'matterhorn']) {
    const page = await browser.newPage({baseURL, viewport:{width:1440,height:900}, reducedMotion:'reduce'});
    const requests = [];
    await page.route(/^https:\/\/(server\.arcgisonline\.com|tiles\.mapterhorn\.com)\//, route => {
      requests.push(route.request().url().includes('mapterhorn') ? 'height' : 'image');
      // Leave requests paused until this page closes.
    });
    await page.goto(`/earth?flight=${flight}`, {waitUntil:'domcontentloaded'});
    await expect.poll(() => requests.length, {timeout:30000}).toBeGreaterThanOrEqual(16);
    const batch = requests.slice(0,16);
    expect(batch).toContain('height');
    expect(batch).toContain('image');
    console.log(flight, 'first 16 before any response:', batch.join(' '));
    await page.close();
  }
} finally { await browser.close(); }

import { chromium } from "playwright";
import { expect } from "playwright/test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const origin = new URL(process.env.WORLD_URL || "http://127.0.0.1:8834").origin;
const data = JSON.parse(await readFile("public/experiments/085.json", "utf8"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 1024, 375]) {
    const page = await browser.newPage({ viewport: { width, height: 960 } });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    const response = await page.goto(origin + "/research/rollouts", {
      waitUntil: "load",
    });
    assert.equal(response.status(), 200);
    await expect(page.locator("h1")).toHaveText("When routes change");
    const dataURL = await page.locator("a[download]").evaluate((a) => a.href);
    assert.equal(dataURL, origin + "/experiments/085.json");
    const file = await page.request.get(dataURL);
    assert.deepEqual(await file.json(), data);
    for (const [i, id] of [
      "clean",
      "noisy",
      "noisy_shift",
      "noisy_late_shift",
    ].entries()) {
      const choice = page.getByRole("group").getByRole("button").nth(i);
      await choice.click();
      await expect(choice).toHaveAttribute("aria-pressed", "true");
      const test = data.conditions[id];
      await expect(page.locator("aside strong")).toContainText(
        test.recent_first_vs.pooled.delta_pp.toFixed(2),
      );
      await expect(page.locator("main b")).toHaveText(
        ["recent_first", "pooled", "last"].map(
          (key) =>
            (
              (test.models[key].exact * 100) /
              data.test_paths_per_condition
            ).toFixed(2) + "%",
        ),
      );
      assert(
        await page.evaluate(
          () => document.querySelector("main").scrollWidth <= innerWidth,
        ),
      );
    }
    await page.getByRole("button", { name: "中文" }).click();
    await expect(page.locator("h1")).toHaveText("当记忆里的路变了");
    await page.reload();
    await expect(page.locator("h1")).toHaveText("当记忆里的路变了");
    if (process.env.SHOTS)
      await page.screenshot({
        path: `${process.env.SHOTS}/terra-085-${width}.png`,
        fullPage: true,
      });
    assert.deepEqual(errors, []);
    if (width === 1440) {
      await page.locator('a[href="/research"]').click();
      await expect(page.locator('a[href="/research/rollouts"]')).toBeVisible({
        timeout: 15000,
      });
      await page.locator('a[href="/research/rollouts"]').click();
      await expect(page.locator("h1")).toHaveText("当记忆里的路变了");
    }
    console.log(width, "OK: 4 scenarios, raw counts, language, reload, layout");
    await page.close();
  }
} finally {
  await browser.close();
}

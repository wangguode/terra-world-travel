import { chromium } from "playwright";
import { expect } from "playwright/test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const origin = new URL(process.env.WORLD_URL || "http://127.0.0.1:8834").origin;
const data = JSON.parse(await readFile("public/experiments/085.json", "utf8"));
const sampling = JSON.parse(await readFile("public/experiments/086.json", "utf8"));
const timing = JSON.parse(await readFile("public/experiments/087.json", "utf8"));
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
    const dataURL = await page.locator('a[download][href$="085.json"]').evaluate((a) => a.href);
    assert.equal(dataURL, origin + "/experiments/085.json");
    const file = await page.request.get(dataURL);
    assert.deepEqual(await file.json(), data);
    const rows = page.locator("#sampling tbody tr");
    await page.locator('a[href="#sampling"]').click();
    await expect(page).toHaveURL(/#sampling$/);
    await expect(page.locator("#sampling-title")).toBeInViewport();
    await expect(rows).toHaveCount(5);
    const url = await page.locator('#sampling a[download]').evaluate(a => a.href);
    assert.equal(url, origin + "/experiments/086.json");
    assert.deepEqual(await (await page.request.get(url)).json(), sampling);
    for (const [i, row] of sampling.conditions.shift.entries()) {
      const control = sampling.conditions.stable[i];
      assert.equal(control.retained, row.retained);
      await expect(rows.nth(i).locator("th,td")).toHaveText([
        String(row.retained), row.exact_pct.pooled.toFixed(2) + "%", row.exact_pct.recent_first.toFixed(2) + "%",
        "", "+" + row.paired_scene_delta_pp.toFixed(2), row.bootstrap95_pp.map(x => x.toFixed(2)).join("–"),
        control.paired_scene_delta_pp.toFixed(2),
      ]);
    }
    await page.locator('a[href="#timing"]').click();
    await expect(page).toHaveURL(/#timing$/);
    await expect(page.locator("#timing-title")).toBeInViewport();
    const section = page.locator("#timing");
    const comparisons = section.locator("tbody tr");
    await expect(comparisons).toHaveCount(6);
    for (const [i, condition] of Object.values(timing.conditions).entries()) {
      const row = comparisons.nth(i);
      const { delta_pp, bootstrap95_pp } = condition.late_vs_spaced;
      await expect(row.locator("td:nth-child(-n+4)")).toHaveText(
        ["early", "spaced", "late"].map(key => condition.models[key].exact_pct.toFixed(2)),
      );
      await expect(row.locator("strong")).toHaveText((delta_pp > 0 ? "+" : "") + delta_pp.toFixed(2));
      await expect(row.locator("small")).toHaveText(`[${bootstrap95_pp.map(v => v.toFixed(2)).join(", ")}]`);
    }
    await section.locator("summary").click();
    await expect(section.locator("code")).toContainText("node run-087.mjs");
    for (const name of ["087.json", "run-087.mjs"]) {
      const href = await section.locator(`a[download][href$="/${name}"]`).evaluate(a => a.href);
      assert.equal(href, `${origin}/experiments/${name}`);
      assert.deepEqual(await (await page.request.get(href)).body(), await readFile(`public/experiments/${name}`));
    }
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
    await expect(page.locator("#sampling-title")).toHaveText("需要多少新观测？");
    await expect(page.locator("#timing-title")).toHaveText("何时采样？");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.SHOTS) await page.locator("#timing").screenshot({path:`${process.env.SHOTS}/terra-087-${width}.png`});
    if (process.env.SHOTS) await page.locator("#sampling").screenshot({path:`${process.env.SHOTS}/terra-086-${width}.png`});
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
    console.log(width, "OK: 4 scenarios, 5 sampling results, 6 timing comparisons, 3 JSON downloads and 087 script, raw counts, language, reload, layout");
    await page.close();
  }
} finally {
  await browser.close();
}

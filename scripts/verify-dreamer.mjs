import { chromium, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const url = process.env.WORLD_URL || "http://127.0.0.1:8834";
const dir = process.env.SHOTS || "screenshots/dreamer";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url + "/research/dreamer");
  await expect(page.locator("select option")).toHaveCount(26);
  await expect(page.locator(".recharts-line-curve")).toHaveCount(2);
  await expect(page.locator("aside b")).toHaveText(["1,007.7", "275.4"]);
  const snap = async (name, width) => {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(450);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: `${dir}/${name}.png` });
  };
  await snap("dreamer", 1440);
  await page.locator("select").selectOption("freeway");
  await expect(page.locator("aside b")).toHaveText(["0.0", "2.2"]);
  await page.locator("nav button").click();
  await expect(page.locator("main")).toHaveAttribute("lang", "zh");
  await snap("dreamer-cn", 1280);
  await page.locator('a[href="#up_n_down"]').click();
  await expect(page.locator("aside")).toContainText("2/5");
  await page.reload();
  await expect(page.locator("aside")).toContainText("不补零");
  await snap("coverage", 1024);
  await page.locator("select").selectOption("frostbite");
  const range = page.getByRole("slider");
  await range.press("Home");
  for (let i = 0; i < 9; i++) await range.press("ArrowRight");
  await expect(range).toHaveAttribute("aria-valuetext", "180k – 200k");
  await expect(page.locator("aside")).toContainText("4/5");
  await page.locator("summary").click();
  await expect(page.locator("tbody tr")).toHaveCount(20);
  const file = "/experiments/dreamer/atari.json";
  const res = await page.request.get(url + file);
  expect(res.ok()).toBe(true);
  const hash = (b) => createHash("sha256").update(b).digest("hex");
  expect(hash(await res.body())).toBe(hash(readFileSync("public" + file)));
  for (const route of ["/", "/research"]) {
    await page.goto(url + route, { waitUntil: "domcontentloaded" });
    await expect(
      page.locator('a[href="/research/dreamer"]').first(),
    ).toBeVisible({ timeout: 10000 });
  }
  expect(errors).toEqual([]);
  console.log(
    "PASS 26 tasks, 2 curves, EN/ZH, hash reload, missing seeds, frame keyboard, 20 rows, JSON parity and both entry points",
  );
} finally {
  await browser.close();
}

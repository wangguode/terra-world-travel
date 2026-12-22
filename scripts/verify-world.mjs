import { chromium } from "playwright";
import { expect } from "playwright/test";
import fs from "node:fs";
import path from "node:path";

const URL = process.env.WORLD_URL || "http://127.0.0.1:3100";
const OUT_DIR = path.resolve(process.env.SHOTS || "screenshots/world-verification");
fs.mkdirSync(OUT_DIR, { recursive: true });

const report = {
  url: URL,
  checks: {},
  errors: [],
  warnings: [],
  screenshots: [],
  passed: false,
};

async function run() {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    report.chrome = browser.version();
    const compass = page.getByLabel("Flight Compass");
    const layer = page.getByTitle("估算建筑轮廓");
    const vectorTiles = new Set();
    page.on("response", response => {
      if (response.ok() && /tiles\.openfreemap\.org\/.*\/14\/\d+\/\d+/.test(response.url())) vectorTiles.add(response.url());
    });
    const coords = page.getByLabel("Camera coordinates");
    const waitForTerrain = async () => {
      await expect(page.locator("#hero-3d-world [aria-busy]")).toHaveAttribute("aria-busy", "false", { timeout: 45000 });
      await expect(compass).toContainText("地面", { timeout: 10000 });
    };

    await page.addInitScript(() => localStorage.setItem("terra_lang", "zh"));
    page.on("pageerror", (err) => report.errors.push(String(err)));
    page.on("console", (msg) => {
      if (msg.type() === "error") report.errors.push(msg.text());
    });

    await page.goto(URL + "#hero-3d-world", { waitUntil: "domcontentloaded", timeout: 30000 });

    // 1. 验证默认开屏：3D 太空地球全景
    await expect(page.getByRole("status").filter({ hasText: "轨道卫星全景" })).toBeVisible({
      timeout: 25000,
    });
    await page.waitForTimeout(3500);
    report.checks.globeReady = true;

    // 2. 点击「自由驾驶」：自动俯冲马特洪峰并激活 飞行仪表
    await page.getByRole("button", { name: "自由驾驶" }).click();
    await expect(page.getByRole("status").filter({ hasText: "自由驾驶 · 马特洪峰" })).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByLabel("Flight Compass")).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/flight=matterhorn/);
    await waitForTerrain();
    await expect(layer).toHaveAttribute("aria-pressed", "false");
    const dayShot = path.join(OUT_DIR, "earth-pilot-matterhorn-day-1440.png");
    await page.screenshot({ path: dayShot });
    report.screenshots.push(dayShot);

    // Reload at the fixed 1440×900 pilot pose, excluding the globe fly-in.
    // Count distinct Esri tiles, not bytes: some responses may be cached.
    const imagery = new Map();
    const trackImagery = (response) => {
      const tile = response.url().match(/\/World_Imagery\/MapServer\/tile\/(\d+)\/\d+\/\d+/);
      if (tile && response.ok()) imagery.set(tile[0], Number(tile[1]));
    };
    page.on("response", trackImagery);
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForTerrain();
    page.off("response", trackImagery);
    await expect(compass.locator("strong")).toContainText("232°");
    const detailed = [...imagery.values()].filter(z => z >= 14).length;
    report.checks.matterhornLod = { tiles: imagery.size, zoom14Plus: detailed };
    // Allow variance around ~106 total / ~46 detailed; the old double pass was ~170 / ~25.
    expect(imagery.size).toBeLessThanOrEqual(135);
    expect(detailed).toBeGreaterThanOrEqual(32);
    const start = await coords.textContent();

    // 3. 真实按住 W + Shift 向前物理加速飞行 1.2 秒，验证位移与航速
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    await page.waitForTimeout(1200);
    await expect(compass.locator("span").first()).toHaveText(/^[1-9]\d* km\/h$/);
    await expect(coords).not.toHaveText(start, { timeout: 10000 });
    const compassText = await compass.textContent();
    report.checks.compassDuringFlight = compassText;
    await page.keyboard.up("w");
    await page.keyboard.up("Shift");
    await expect(compass.locator("span").first()).toHaveText("0 km/h", { timeout: 25000 });
    await waitForTerrain();
    report.checks.displacement = [start, await coords.textContent()];

    // 切换黄金日落光影，截取第一人称驾驶实机图
    await page.getByRole("button", { name: "晴空" }).click();
    await page.waitForTimeout(1500);
    const pilotShot = path.join(OUT_DIR, "earth-pilot-matterhorn-1440.png");
    await page.screenshot({ path: pilotShot });
    report.screenshots.push(pilotShot);
    report.checks.pilotModeVerified = true;

    // 4. 切换到纽约曼哈顿低空驾驶视角并截图
    await page.getByRole("button", { name: "纽约曼哈顿" }).click();
    await waitForTerrain();
    await expect(compass.locator("strong")).toContainText("209°");
    await expect(layer).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => vectorTiles.size, {timeout: 30000}).toBeGreaterThan(0);
    await expect(page.getByText("建筑高度为估算值")).toBeVisible();
    report.checks.manhattanZ14 = vectorTiles.size;
    const manhattanPilotShot = path.join(OUT_DIR, "earth-pilot-manhattan-1440.png");
    await page.screenshot({ path: manhattanPilotShot });
    report.screenshots.push(manhattanPilotShot);

    // Yaw should rotate the view, not fly the camera around the target.
    const stationary = await coords.textContent();
    const heading = await compass.locator("strong").textContent();
    await page.keyboard.down("e");
    await expect(compass.locator("strong")).not.toHaveText(heading, { timeout: 10000 });
    await page.keyboard.up("e");
    await waitForTerrain();
    await expect(coords).toHaveText(stationary);
    report.checks.turnInPlace = [heading, await compass.locator("strong").textContent(), stationary];
    await page.keyboard.press("Space", { delay: 500 });
    await expect(page.getByRole("link", { name: "Esri World Imagery" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Mapterhorn DEM" })).toBeVisible();
    await expect(page).toHaveURL(/flight=manhattan/);
    await page.getByRole("button", { name: "退出驾驶" }).click();
    await expect(page).not.toHaveURL(/flight=/);
    await expect(page.getByLabel("Flight Compass")).toHaveCount(0);
    await page.getByRole("button", { name: "自由驾驶" }).click();
    await expect(page).toHaveURL(/flight=manhattan/);
    await layer.click();
    await expect(layer).toHaveAttribute("aria-pressed", "false");
    for (const [id, name] of [["venice", "威尼斯"], ["hongkong", "香港维港"]]) {
      vectorTiles.clear();
      await page.getByRole("button", { name }).click();
      await expect(layer).toHaveAttribute("aria-pressed", "true");
      await waitForTerrain();
      await expect.poll(() => vectorTiles.size, {timeout: 30000}).toBeGreaterThan(0);
      await expect(page.getByText("建筑高度为估算值")).toBeVisible();
      report.checks[id + "Z14"] = vectorTiles.size;
      const file = path.join(OUT_DIR, `earth-pilot-${id}-1440.png`);
      await page.screenshot({path:file});
      report.screenshots.push(file);
    }
    await page.getByRole("button", { name: "纽约曼哈顿" }).click();
    await expect(layer).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: "太空地球" }).click();
    await expect(page).not.toHaveURL(/flight=/);
    await page.waitForTimeout(2600);
    expect(report.errors).toEqual([]);
    report.passed = true;
  } catch (err) {
    report.passed = false;
    report.failure = String(err);
    throw err;
  } finally {
    await browser.close();
    console.log(JSON.stringify(report, null, 2));
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});

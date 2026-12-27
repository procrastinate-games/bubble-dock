import { chromium } from "playwright-core";
import { preview } from "vite";
import { existsSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { steer } from "./pilot.js";
const server = await preview({
  preview: { port: 4188, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(existsSync),
  args: ["--enable-unsafe-swiftshader"],
});
mkdirSync("test-results", { recursive: true });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  // Freeze only the render clock. No game state writes, saves or teleports.
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Denied", "SecurityError");
      },
    });
  });
  await page.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
  const state = () =>
    page.evaluate(() => JSON.parse(window.render_game_to_text()));
  await page.focus("#lang");
  await page.keyboard.press("Enter");
  await page.focus("#ru");
  await page.keyboard.press("Space");
  assert.equal((await state()).locale, "ru");
  await page.click("#sound");
  assert.equal(
    await page.getAttribute("#sound", "aria-label"),
    "Включить звук",
  );
  await page.click("#go");
  await page.keyboard.press("Escape");
  assert.equal((await state()).mode, "paused");
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    document.querySelector("#pause").click();
    document.querySelector("#restart").click();
  });
  let h = await state();
  for (let id = 0; id < 8; id++) {
    while (h.mode === "playing") {
      const axes = steer(h, id);
      if (!axes) break;
      const [x, z] = axes;
      const keys = [
        x > 0 ? "ArrowRight" : x < 0 ? "ArrowLeft" : null,
        z > 0 ? "ArrowDown" : z < 0 ? "ArrowUp" : null,
      ].filter(Boolean);
      for (const key of keys) await page.keyboard.down(key);
      await page.evaluate(() => window.advanceTime(150));
      for (const key of keys) await page.keyboard.up(key);
      h = await state();
    }
    console.log(id, h.pods.length, h.time, h.score);
  }
  assert.equal(h.mode, "won");
  assert.equal(h.best, h.score);
  await page.screenshot({ path: "test-results/win.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}

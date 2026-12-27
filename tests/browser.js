import { chromium } from "playwright-core";
import { preview } from "vite";
import { existsSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4177, strictPort: true },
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
  for (const [width, height] of [
    [1100, 700],
    [360, 640],
    [640, 360],
  ]) {
    const mobile = width < 800;
    const page = await browser.newPage({
      viewport: { width, height },
      locale: "ru-RU",
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const state = () =>
      page.evaluate(() => JSON.parse(window.render_game_to_text()));
    const click = (sel) => (mobile ? page.tap(sel) : page.click(sel));
    const snap = async (label) => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: "test-results/" + width + "-" + label + ".png",
      });
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll("button,h1,p")]
          .filter((el) => {
            const b = el.getBoundingClientRect();
            return (
              b.width &&
              (b.left < -0.5 ||
                b.right > innerWidth + 0.5 ||
                b.top < -0.5 ||
                b.bottom > innerHeight + 0.5 ||
                el.scrollWidth > el.clientWidth + 2 ||
                (el.tagName === "BUTTON" && (b.width < 44 || b.height < 44)))
            );
          })
          .map((e) => e.id + e.textContent),
      );
      assert.deepEqual(bad, [], label + " " + JSON.stringify(bad));
    };
    await page.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
    assert.equal((await state()).locale, "en");
    await snap("menu");
    await click("#lang");
    await snap("language");
    await click("#ru");
    await page.reload({ waitUntil: "networkidle" });
    assert.equal((await state()).locale, "ru");
    await snap("ru");
    await click("#go");
    await snap("play");
    if (mobile) {
      const c = await page.context().newCDPSession(page);
      const touch = (type, y) =>
        c.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: y ? [{ x: 70, y }] : [],
        });
      await touch("touchStart", height - 42);
      await touch("touchMove", height - 140);
      await page.waitForFunction(
        () => JSON.parse(window.render_game_to_text()).score >= 100,
        null,
        { timeout: 8000 },
      );
      await touch("touchEnd");
    } else {
      await page.keyboard.down("ArrowUp");
      await page.waitForFunction(
        () => JSON.parse(window.render_game_to_text()).score >= 100,
      );
      await page.keyboard.up("ArrowUp");
    }
    await click("#pause");
    await snap("pause");
    const s = await state();
    assert.equal(s.mode, "paused");
    await click("#lang");
    await click("#en");
    await page.evaluate(() => window.advanceTime(2000));
    assert.equal((await state()).time, s.time);
    await snap("englishPause");
    await click("#go");
    await click("#rescue");
    assert.ok((await state()).score >= 100);
    await page.evaluate(() => window.advanceTime(91000));
    assert.equal((await state()).mode, "timeout");
    await snap("result");
    await click("#go");
    assert.equal((await state()).score, 0);
    assert.ok((await state()).best >= 100);
    await click("#pause");
    await click("#restart");
    assert.equal((await state()).mode, "playing");
    await page.evaluate(() => window.advanceTime(91000));
    assert.equal((await state()).score, 0);
    await page.reload({ waitUntil: "networkidle" });
    assert.ok((await state()).best >= 100);
    await page.evaluate(() =>
      localStorage.setItem("pg:bubble-dock:locale", "xx"),
    );
    await page.reload({ waitUntil: "networkidle" });
    assert.equal((await state()).locale, "en");
    await page.close();
    console.log(width, height, "passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}

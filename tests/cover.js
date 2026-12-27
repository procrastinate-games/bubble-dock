import { chromium } from "playwright-core";
import { createServer } from "vite";
import { existsSync, writeFileSync } from "node:fs";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4187, strictPort: true },
});
await server.listen();
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(existsSync),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 600 },
    deviceScaleFactor: 2,
  });
  await page.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
  const data = await page.evaluate(() => {
    const g = window.__GAME__;
    g.cover = true;
    g.view.motion = 0.42;
    g.tick(0);
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 600;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(document.querySelector("canvas"), 0, 0, 960, 600);
    return c.toDataURL("image/webp", 0.94).split(",")[1];
  });
  writeFileSync("public/cover.webp", Buffer.from(data, "base64"));
} finally {
  await browser.close();
  await server.close();
}

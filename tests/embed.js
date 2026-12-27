// Exercise a Publisher v8 artifact with the portal's real loader in a private,
// network-isolated Chromium context. No account or deployed portal required.
import { chromium } from "playwright-core";
import { existsSync, readFileSync, mkdirSync } from "node:fs";
import { resolve, sep } from "node:path";
import assert from "node:assert/strict";
const root = resolve(process.env.BUILD_DIR || "dist");
const bridge = readFileSync(process.env.PG_SAVE_BRIDGE);
const origin = "https://bubble-dock.procrastinate.games";
const portal = "https://procrastinate.games";
const game = JSON.parse(readFileSync(root + "/game.json"));
const html = readFileSync(root + "/index.html", "utf8");
for (const expected of [
  '<link rel="canonical" href="' + origin + '/">',
  "index, follow",
  "VideoGame",
  origin + "/cover.webp",
  "data-pg-save",
  "twitter:card",
  "og:image",
])
  assert.ok(html.includes(expected), expected);
assert.equal(game.version, "1.0.0");
assert.match(game.commit, /^[a-f0-9]{40}$/);
assert.ok(readFileSync(root + "/sitemap.xml", "utf8").includes(origin + "/"));
assert.ok(readFileSync(root + "/robots.txt", "utf8").includes("Allow: /"));
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(existsSync),
  args: ["--enable-unsafe-swiftshader"],
});
mkdirSync("test-results", { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.href === portal + "/fixture")
      return route.fulfill({
        contentType: "text/html",
        body: `<style>body{margin:0}iframe{width:100%;height:100%;border:0}</style><button>Let's play</button>
<script>
window.messages=[]
addEventListener('message',e=>{
 if(e.origin!=='${origin}')return
 messages.push(e.data)
 if(e.data.type==='pg-save:hello')e.source.postMessage({type:'pg-save:mode',v:1,mode:'cloud'},e.origin)
})
document.querySelector('button').onclick=()=>document.body.innerHTML='<iframe title="Play Bubble Dock" src="${origin}/" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen; autoplay" allowfullscreen></iframe>'
</script>`,
      });
    if (url.href === portal + "/pg-save/v1.js")
      return route.fulfill({
        body: bridge,
        contentType: "application/javascript",
      });
    const path = resolve(
      root,
      "." + (url.pathname === "/" ? "/index.html" : url.pathname),
    );
    if (
      url.origin === origin &&
      path.startsWith(root + sep) &&
      existsSync(path)
    )
      return route.fulfill({ path });
    errors.push(url.href);
    return route.abort();
  });
  await page.goto(portal + "/fixture");
  await page.click("button");
  const frame = page.frameLocator("iframe");
  await frame.locator("#go").waitFor();
  await page.waitForFunction(() =>
    messages.some((m) => m.type === "pg-save:snapshot"),
  );
  const inner = page.frames()[1];
  await inner.evaluate(() => localStorage.setItem("test-other", "preserve"));
  await frame.locator("#lang").click();
  await frame.locator("#ru").click();
  await frame.locator("#go").click();
  await page.mouse.move(140, 370);
  await page.mouse.down();
  await page.mouse.move(140, 260);
  await inner.waitForFunction(
    () => JSON.parse(render_game_to_text()).score >= 100,
  );
  await page.mouse.up();
  await frame.locator("#pause").click();
  await page.waitForFunction(() =>
    messages.some(
      (m) =>
        m.type === "pg-save:snapshot" &&
        m.data["pg:bubble-dock:locale"] === "ru",
    ),
  );
  const snapshot = await page.evaluate(
    () => messages.filter((m) => m.type === "pg-save:snapshot").at(-1).data,
  );
  assert.equal(snapshot["test-other"], undefined);
  await page.evaluate(
    (origin) =>
      document
        .querySelector("iframe")
        .contentWindow.postMessage(
          {
            type: "pg-save:restore",
            v: 1,
            data: {
              "pg:bubble-dock:best": "1230",
              "pg:bubble-dock:locale": "en",
              "test-other": "reject",
            },
          },
          origin,
        ),
    origin,
  );
  await page.waitForFunction(() =>
    messages.some((m) => m.type === "pg-save:restored"),
  );
  await frame.locator("#best").getByText("Best 1230").waitFor();
  assert.equal(
    await inner.evaluate(() => localStorage.getItem("test-other")),
    "preserve",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS offline portal fixture: SEO, click to embed, mouse delivery, cloud snapshot, restore, foreign-key isolation and reload",
    game.commit,
  );
} finally {
  await browser.close();
}

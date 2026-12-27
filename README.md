# Bubble Dock

A 90-second, single-player 3D harbor game for [Games to Procrastinate To](https://procrastinate.games/).

![A toy tug pushing a star capsule](public/cover.webp)

Steer with arrows, WASD or a drag on the water. Push each capsule into the dock with the same symbol. Aim a little upstream or bounce off the piers. Rescue returns the tug and undelivered cargo to open water. Press Escape or P to pause, or use the pause button to restart. Each delivery earns 100 points. Dock all eight and each full second left adds 10 points.

Fresh launches use English. The globe switches between English and Russian. Language, mute and best score are saved separately under `pg:bubble-dock:`. The game works without storage.

## Local run

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. For a static build run `npm run build` and `npm run preview`. Open the printed HTTP address. WebGL 2 is required.

## Verification

Run `npm test` and `npm run build`. Run `npm run test:browser` and `npm run test:route` against the built game. Both use a local Chromium or Google Chrome executable. Set CHROME_PATH when it lives outside /usr/bin. Screenshots go to test-results/. Use `npm run cover` to render the text-free 960×600 cover from the Three.js scene.

The shared Game Publisher v8 workflow handles deployment, SEO and cloud-save integration. Draft status skips deployment. See docs/STATE.md for the release state and public/licenses for third-party notices.

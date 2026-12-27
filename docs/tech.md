# Tech stack
## Engine / runtime
Three.js WebGL2 and JavaScript ES modules. A deterministic 120 Hz planar simulation drives the 3D view.
## Libraries / frameworks
Three meshes with merged static geometry. Local Nunito fonts. HTML audio for the score, Web Audio for cues.
## Tooling
Node 24, npm, Vite, node:test and Chromium via Playwright Core for native CDP touch. Game Publisher v8 consumes dist/.
## Project layout
src/core owns orchestration, state and events. src/level draws the harbor. src/systems handles input and audio. src/ui owns menus and locales.
## Conventions
+x right, +z down. Keep simulation free of DOM and graphics code. Local keys use pg:bubble-dock:. No parent navigation.
## Out-of-scope dependencies
No external physics engine, user account, paid API, analytics or remote assets.

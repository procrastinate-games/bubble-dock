import "@fontsource-variable/nunito";
import "./ui/style.css";
import { Game } from "./core/Game.js";
const game = new Game();
window.render_game_to_text = () =>
  JSON.stringify({
    ...game.state,
    time: game.state.time,
    locale: game.locale,
    best: game.best,
    axes: "+x right, +z down",
  });
window.advanceTime = (ms) => {
  if (Number.isFinite(ms) && ms > 0) game.tick(Math.min(ms, 91000) / 1000);
};
if (import.meta.env.DEV) window.__GAME__ = game;

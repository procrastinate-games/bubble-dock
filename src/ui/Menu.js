import { copy } from "./copy.js";
import { COUNT } from "../core/Constants.js";
import pkg from "../../package.json";
const $ = (id) => document.getElementById(id);
const text = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value;
};
export class Menu {
  constructor(game) {
    $("version").textContent =
      "v" + (import.meta.env.VITE_GAME_VERSION || pkg.version);
    $("go").onclick = () =>
      game.state.mode === "paused" ? game.pause() : game.start();
    $("pause").onclick = () => game.pause();
    $("restart").onclick = () => game.start();
    $("rescue").onclick = () => {
      game.state.rescue();
      game.input.clear();
    };
    $("lang").onclick = () => this.languages($("choices").hidden);
    for (const locale of ["en", "ru"])
      $(locale).onclick = () => {
        game.select(locale);
        this.languages(false);
        $("lang").focus();
      };
    $("sound").onclick = () => game.toggleSound();
  }
  languages(open) {
    $("choices").hidden = !open;
    $("lang").setAttribute("aria-expanded", open);
  }
  show(game) {
    const { state: h, locale, best, muted } = game,
      l = copy[locale];
    const home = h.mode === "home",
      paused = h.mode === "paused",
      playing = h.mode === "playing";
    document.documentElement.lang = locale;
    $("menu").hidden = playing;
    $("hud").hidden = !playing;
    $("menu").className = home ? "home" : "";
    this.languages(false);
    if (playing) document.activeElement?.blur();
    $("lang").querySelector("span").textContent = locale.toUpperCase();
    for (const lang of ["en", "ru"])
      $(lang).setAttribute("aria-pressed", lang === locale);
    $("waves").setAttribute(
      "d",
      muted ? "M16 9l6 6m0-6-6 6" : "M16 8q3 4 0 8m3-11q5 7 0 14",
    );
    $("sound").ariaLabel = muted ? l.soundOff : l.soundOn;
    $("pause").ariaLabel = l.pause;
    $("rescue").querySelector("span").textContent = l.rescue;
    $("rescue").title = l.help;
    const heading = document.querySelector("h1");
    if (home) heading.innerHTML = l.title.replace("Dock", "<span>Dock</span>");
    else
      heading.textContent = paused
        ? l.paused
        : h.mode === "won"
          ? l.win
          : l.timeout;
    text(
      "hint",
      home
        ? l.hint
        : l.cargo +
            " " +
            (COUNT - h.pods.length) +
            " / 8 · " +
            l.score +
            " " +
            h.score,
    );
    text("go", home ? l.play : paused ? l.resume : l.again);
    $("restart").hidden = !paused;
    text("restart", l.restart);
    $("controls").hidden = !paused && !home && h.mode !== "won";
    text(
      "controls",
      home
        ? matchMedia("(pointer:coarse)").matches
          ? l.drag
          : l.keys
        : paused
          ? l.help
          : l.bonus + " +" + (h.score - 800),
    );
    text("best", best ? l.best + " " + best : "");
    $("version").hidden = !home;
  }
  hud(game) {
    const { state: h, locale, notice } = game;
    const t = Math.ceil(h.time);
    text("time", Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"));
    $("time").className = t <= 10 ? "warn" : "";
    text("cargo", COUNT - h.pods.length + " / " + COUNT);
    $("cargo").ariaLabel = copy[locale].cargo + " " + $("cargo").textContent;
    $("time").ariaLabel = copy[locale].time + " " + $("time").textContent;
    text(
      "toast",
      notice.end > h.ticks ? (copy[locale][notice.key] ?? notice.key) : "",
    );
  }
}

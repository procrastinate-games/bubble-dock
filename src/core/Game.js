import { Harbor } from "./GameState.js";
import { HarborView } from "../level/HarborView.js";
import { InputSystem } from "../systems/InputSystem.js";
import { Sound } from "../systems/Sound.js";
import { Menu } from "../ui/Menu.js";
import { readLocale, copy } from "../ui/copy.js";
import { bus, Events } from "./EventBus.js";
import { HZ } from "./Constants.js";
const prefix = "pg:bubble-dock:";
function read(key) {
  try {
    return localStorage.getItem(prefix + key);
  } catch {
    return null;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(prefix + key, value);
  } catch {
    /* Guest play with storage disabled. */
  }
}
export class Game {
  constructor() {
    const canvas = document.querySelector("canvas");
    this.locale = readLocale(read("locale"));
    if (!canvas.getContext("webgl2", { antialias: true })) {
      document.querySelector("main").textContent = copy[this.locale].error;
      return;
    }
    this.best = Math.max(0, Number(read("best")) || 0);
    this.muted = read("muted") === "true";
    this.view = new HarborView(canvas);
    this.sound = new Sound();
    this.state = new Harbor();
    this.state.mode = "home";
    this.menu = new Menu(this);
    this.input = new InputSystem(
      canvas,
      () => this.state.mode === "playing",
      () => this.pause(),
    );
    this.menu.show(this);
    this.variation = 0;
    bus.addEventListener(Events.DOCK, () => this.message("+100", 1.25));
    bus.addEventListener(Events.RESET, () => this.message("rescued", 2));
    const away = () => {
      if (this.state.mode === "playing") this.pause();
    };
    addEventListener("blur", away);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) away();
    });
    this.last = performance.now();
    const frame = (now) => {
      if (!document.hidden && (this.state.mode !== "paused" || !this.view.last))
        this.tick(Math.min(0.5, Math.max(0, (now - this.last) / 1000)));
      this.last = now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  message(key, seconds) {
    this.notice = { key, end: this.state.ticks + seconds * HZ };
  }
  select(locale) {
    this.locale = locale;
    save("locale", locale);
    this.menu.show(this);
  }
  toggleSound() {
    this.muted = !this.muted;
    save("muted", this.muted);
    this.menu.show(this);
  }
  start() {
    this.state = new Harbor(innerHeight > innerWidth * 1.12, this.variation++);
    this.view.angle = 0;
    for (const s of this.view.particles) s.life = 0;
    this.message("guide", 5);
    this.update();
  }
  pause() {
    if (!document.getElementById("choices").hidden) {
      this.menu.languages(false);
      return;
    }
    if (!["paused", "playing"].includes(this.state.mode)) return;
    this.state.mode = this.state.mode === "playing" ? "paused" : "playing";
    this.update();
  }
  update() {
    this.input.clear();
    this.last = performance.now();
    this.sound.update(!this.muted && this.state.mode === "playing");
    this.menu.show(this);
    if (this.state.mode === "playing") this.menu.hud(this);
  }
  tick(dt) {
    const h = this.state;
    if (h.mode === "playing") {
      h.advance(dt, ...this.input.axes());
      this.menu.hud(this);
      if (h.mode !== "playing") {
        if (h.score > this.best) {
          this.best = h.score;
          save("best", this.best);
        }
        this.update();
      }
    }
    this.view.draw(
      h,
      h.mode === "home",
      h.mode === "paused" ? 0 : Math.min(dt, 0.1),
      this.cover,
    );
  }
}

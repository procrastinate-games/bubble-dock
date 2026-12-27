import { bus, Events } from "../core/EventBus.js";
export class Sound {
  constructor() {
    this.music = new Audio("./harbor.mp3");
    this.music.loop = true;
    this.music.volume = 0.32;
    bus.addEventListener(Events.DOCK, () => this.cue(630, 1320, 0.26));
    bus.addEventListener(Events.HIT, () => this.cue(160, 330, 0.075));
    bus.addEventListener(Events.BOUNCE, () => this.cue(245, 100, 0.12));
    bus.addEventListener(Events.RESET, () => this.cue(270, 610, 0.24));
  }
  update(active) {
    if (!active) {
      this.music.pause();
      return;
    }
    this.music.play().catch(() => {});
    if (window.AudioContext)
      try {
        this.ctx ??= new AudioContext();
        this.ctx.resume().catch(() => {});
      } catch {
        /* Audio is optional. */
      }
  }
  cue(start, end, duration) {
    const ctx = this.ctx;
    if (!ctx || this.music.paused) return;
    const o = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime;
    o.frequency.value = start;
    o.frequency.exponentialRampToValueAtTime(end, t + duration);
    gain.gain.value = 0.075;
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(gain);
    gain.connect(ctx.destination);
    o.start();
    o.stop(t + duration);
  }
}

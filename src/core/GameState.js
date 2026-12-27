import { HZ, DURATION, COUNT, SPEED, RADIUS } from "./Constants.js";
import { emit, Events } from "./EventBus.js";

const disk = (x, z, r = RADIUS) => ({ x, z, r, vx: 0, vz: 0, edge: 0 });
const clamp = (x, limit) => Math.max(-limit, Math.min(limit, x));
export function current(x, z, t) {
  // Two narrow tidal streams, visible as drifting chevrons.
  const w = Math.min(1, Math.max(0, 1.3 - Math.abs(Math.abs(z) - 1.5) * 1.8));
  return Math.sign(z) * w * (0.34 + 0.1 * Math.sin(t + x));
}
export class Harbor {
  constructor(portrait = false, variation = 0) {
    this.a = portrait ? 4.1 : 6.25;
    this.b = portrait ? 6.6 : 4.45;
    this.docks = [
      { x: 0, z: -this.b },
      { x: this.a, z: 0 },
      { x: 0, z: this.b },
      { x: -this.a, z: 0 },
    ];
    this.mode = "playing";
    this.ticks = 0;
    this.remainder = 0;
    this.score = 0;
    this.variation = variation;
    this.pods = Array.from({ length: COUNT }, (_, id) => ({
      id,
      kind: id % 4,
    }));
    this.arrange();
  }
  arrange() {
    this.tug = disk(0, 0, 0.61);
    this.pods.forEach((p, i) => {
      const d = this.docks[i % 4];
      const side = this.variation % 2 ? -1 : 1;
      const x =
        i < 4 ? d.x * 0.44 : Math.sign(d.x - side * d.z) * this.a * 0.49;
      const z =
        i < 4 ? d.z * 0.44 : Math.sign(d.z + side * d.x) * this.b * 0.49;
      Object.assign(p, disk(x, z));
    });
  }
  rescue() {
    if (this.mode !== "playing") return;
    this.variation++;
    this.arrange();
    emit(Events.RESET);
  }
  get time() {
    return DURATION - this.ticks / HZ;
  }
  advance(seconds, x = 0, z = 0) {
    if (this.mode !== "playing") return;
    this.remainder += seconds * HZ;
    const length = Math.max(1, Math.hypot(x, z));
    while (this.remainder >= 1 - 1e-8 && this.mode === "playing") {
      this.remainder--;
      this.step(x / length, z / length);
    }
  }
  step(x, z) {
    this.ticks++;
    const t = this.tug;
    t.vx += (x * SPEED - t.vx) * 0.125;
    t.vz += (z * SPEED - t.vz) * 0.125;
    t.x += t.vx / HZ;
    t.z += t.vz / HZ;
    this.wall(t);
    for (const p of this.pods) {
      const flow = current(p.x, p.z, this.ticks / HZ);
      p.vx += (flow - p.vx) * 0.012;
      p.vz *= 0.988;
      p.x += p.vx / HZ;
      p.z += p.vz / HZ;
      this.contact(t, p, true);
    }
    for (let i = 0; i < this.pods.length; i++)
      for (let j = i + 1; j < this.pods.length; j++)
        this.contact(this.pods[i], this.pods[j], false);
    for (let i = this.pods.length - 1; i >= 0; i--) {
      const p = this.pods[i],
        d = this.docks[p.kind];
      if (Math.hypot(p.x - d.x, p.z - d.z) < 1.32) {
        this.pods.splice(i, 1);
        this.score += 100;
        emit(Events.DOCK, p);
        if (!this.pods.length) {
          this.mode = "won";
          this.score += 10 * Math.floor(this.time);
        }
        continue;
      }
      this.wall(p);
      const edge = Math.min(this.a - Math.abs(p.x), this.b - Math.abs(p.z));
      p.edge = edge < 1.05 ? p.edge + 1 : 0;
      if (p.edge >= HZ * 1.25) {
        p.vx = -Math.sign(p.x) * 3.25;
        p.vz = -Math.sign(p.z) * 3.25;
        p.edge = 0;
      }
    }
    if (this.time <= 0 && this.mode === "playing") this.mode = "timeout";
  }
  wall(p) {
    for (const [axis, limit] of [
      ["x", this.a - p.r],
      ["z", this.b - p.r],
    ]) {
      if (Math.abs(p[axis]) <= limit) continue;
      const v = "v" + axis;
      p[axis] = clamp(p[axis], limit);
      if (p[v] * p[axis] > 0) {
        if (Math.abs(p[v]) > 2 && p !== this.tug) emit(Events.BOUNCE, p);
        p[v] *= -0.74;
      }
    }
  }
  contact(a, b, towing) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      dist = Math.hypot(dx, dz),
      overlap = a.r + b.r - dist;
    if (overlap <= 0) return;
    const x = dist ? dx / dist : 1,
      z = dist ? dz / dist : 0;
    const share = towing ? 0 : 0.5;
    a.x -= x * overlap * share;
    a.z -= z * overlap * share;
    b.x += x * overlap * (1 - share);
    b.z += z * overlap * (1 - share);
    const speed = (a.vx - b.vx) * x + (a.vz - b.vz) * z;
    if (speed <= 0) return;
    if (!towing) {
      const impulse = 0.82 * speed;
      a.vx -= x * impulse;
      a.vz -= z * impulse;
      b.vx += x * impulse;
      b.vz += z * impulse;
      return;
    }
    if (speed > 1.5) emit(Events.HIT, b);
    b.vx += x * speed * 1.27;
    b.vz += z * speed * 1.27;
    // Aim assistance only on a push pointing roughly at the correct dock.
    const d = this.docks[b.kind],
      tx = d.x - b.x,
      tz = d.z - b.z,
      n = Math.hypot(tx, tz);
    if (n > 0 && (tx * x + tz * z) / n > 0.65) {
      const pace = Math.max(
        Math.hypot(b.vx, b.vz),
        Math.hypot(a.vx, a.vz) * 1.18,
      );
      b.vx = (pace * tx) / n;
      b.vz = (pace * tz) / n;
    }
  }
}

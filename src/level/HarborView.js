import * as T from "three";
import { tugboat, capsule, dock, pier, island, stamp } from "./Toys.js";
import { COLORS } from "../core/Constants.js";
import { bus, Events } from "../core/EventBus.js";

function water() {
  return new T.Mesh(
    new T.PlaneGeometry(250, 250).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 } },
      vertexShader:
        "varying vec2 p; void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `
  varying vec2 p;uniform float clock;
  void main(){
   float t=clock*.75;
   vec2 v=p*vec2(2.,3.);
   float f=sin(v.x+t+sin(v.y*.73-t))+sin(v.y+.6*t+sin(v.x*.49+t));
   float g=sin(p.x*.62+sin(p.y*.82+t*.32))+cos(.91*p.y+.4*t);
   float b=smoothstep(1.63,1.96,f);
   float shallow=clamp(.47+g*.2+f*.045,0.,1.);
   vec3 col=mix(vec3(.033,.5,.80),vec3(.11,.87,.83),shallow);
   col+=vec3(.23,.16,.12)*b;
   col+=vec3(.056,.04,.034)*smoothstep(.93,1.,sin(f*3.1+g*1.1));
   float sun=sin(v.x*1.7+t+sin(v.y))*sin(v.y*4.+sin(v.x*2.+t));
   col+=vec3(.56,.41,.24)*smoothstep(.93,.985,sun);
   gl_FragColor=vec4(col,1.);
  }`,
    }),
  );
}
const place = (parent, obj, x = 0, y = 0, z = 0, size = 1) => {
  parent.add(obj);
  obj.position.set(x, y, z);
  obj.scale.setScalar(size);
  return obj;
};
const flat = (geometry, color, opacity) =>
  new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
function floating(root, obj) {
  const g = place(root, new T.Group());
  const s = place(
    g,
    flat(new T.CircleGeometry(0.55, 32).rotateX(-Math.PI / 2), "#005789", 0.46),
    0.065,
    0.01,
    0.095,
  );
  const ring = place(
    g,
    flat(
      new T.RingGeometry(0.54, 0.57, 40).rotateX(-Math.PI / 2),
      "#ebffff",
      0.7,
    ),
    0,
    0.017,
    0,
  );
  const body = place(g, obj);
  return { g, s, ring, body };
}
export class HarborView {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    this.scene = new T.Scene();
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 140);
    const scene = this.scene;
    scene.add(new T.HemisphereLight(0xfffaff, 0xacc7ff, 1.72));
    place(scene, new T.DirectionalLight(0xfff1cc, 2.1), -5, 10, 5);
    place(scene, new T.DirectionalLight(0xb9edff, 1.45), 4, 5, -6);
    this.water = place(scene, water());
    this.tug = floating(scene, tugboat());
    this.tug.s.scale.set(1.08, 1, 1.63);
    this.tug.ring.scale.set(1.08, 1, 1.58);
    this.stamps = COLORS.map((_, i) => stamp(i));
    this.pods = Array.from({ length: 8 }, (_, i) => {
      const p = floating(scene, capsule(i % 4));
      p.badge = place(p.g, this.stamps[i % 4].clone(), 0, 0.72, 0.07, 0.67);
      return p;
    });
    this.docks = COLORS.map((_, i) => {
      const d = place(scene, new T.Group());
      place(d, dock(i));
      place(d, this.stamps[i], 0, 0.615, -0.04, 1.18);
      return d;
    });
    this.islands = [true, false, false, true].map((n) =>
      place(scene, island(n)),
    );
    this.arenas = new Map();
    const puff = new T.SphereGeometry(1, 8, 6);
    this.foam = Array.from({ length: 22 }, () =>
      place(
        scene,
        new T.Mesh(puff, new T.MeshBasicMaterial({ color: "#fffdf0" })),
      ),
    );
    this.particles = Array.from({ length: 36 }, () => ({
      m: place(scene, new T.Mesh(puff, new T.MeshBasicMaterial())),
      life: 0,
    }));
    this.particleId = 0;
    bus.addEventListener(Events.DOCK, (e) => {
      const p = e.detail;
      for (let i = 0; i < 18; i++) {
        const s = this.particles[this.particleId++ % 36];
        s.m.material.color.set(i % 2 ? COLORS[p.kind] : "#fff9d5");
        s.life = 0.75;
        s.x = p.x;
        s.z = p.z;
        s.a = i * 2.4;
        s.speed = 1 + Math.random() * 1.8;
      }
    });
    this.motion = 0;
    this.angle = 0;
    this.last = null;
    window.addEventListener("resize", () => (this.last = null));
  }
  arena({ a, b }) {
    if (this.arenas.has(a)) return this.arenas.get(a);
    const root = place(this.scene, new T.Group());
    this.arenas.set(a, root);
    const arrows = [];
    for (const sign of [-1, 1])
      for (const side of [-1, 1]) {
        const x = (a + 1.88) / 2,
          z = (b + 1.88) / 2;
        place(root, pier(a - 1.42), sign * x, 0, side * (b + 0.25)).rotation.y =
          side === 1 ? Math.PI : 0;
        place(root, pier(b - 1.42), sign * (a + 0.25), 0, side * z).rotation.y =
          (-sign * Math.PI) / 2;
      }
    for (const sign of [-1, 1])
      for (let i = 0; i < 8; i++) {
        const shape = new T.Shape();
        shape.moveTo(-0.16, -0.16);
        shape.lineTo(-0.02, -0.16);
        shape.lineTo(0.14, 0);
        shape.lineTo(-0.02, 0.16);
        shape.lineTo(-0.16, 0.16);
        shape.lineTo(0, 0);
        const m = place(
          root,
          flat(
            new T.ShapeGeometry(shape).rotateX(-Math.PI / 2),
            "#ecffff",
            0.55,
          ),
          0,
          0.005,
          sign * 1.5,
        );
        m.rotation.y = sign > 0 ? 0 : Math.PI;
        arrows.push({ sign, i, m });
      }
    root.userData.arrows = arrows;
    return root;
  }
  layout(h, menu, cover) {
    const w = innerWidth,
      height = innerHeight,
      ratio = w / height;
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio, 1800 / w));
    this.renderer.setSize(w, height, false);
    const angle = ((menu ? 35 : h.a < h.b ? 70 : 60) * Math.PI) / 180;
    const pad = height < 440 ? 65 : 100;
    const width = menu
      ? cover
        ? 6.95
        : Math.max(6.7, ratio * 5.45)
      : Math.max(
          2 * h.a + 2.35,
          ((2 * h.b * Math.sin(angle) + 2.23) * w) /
            Math.max(100, height - pad),
        );
    const depth = width / ratio;
    const z = menu ? (cover ? -0.36 : ratio < 0.8 ? -0.96 : -0.18) : -0.22;
    Object.assign(this.cam, {
      left: -width / 2,
      right: width / 2,
      top: depth / 2,
      bottom: -depth / 2,
    });
    this.cam.position.set(0, 30 * Math.sin(angle), 30 * Math.cos(angle) + z);
    this.cam.lookAt(0, 0, z);
    this.cam.updateProjectionMatrix();
    for (const a of this.arenas.values()) a.visible = false;
    if (!menu) this.arena(h).visible = true;
    this.docks.forEach((g, i) => {
      const d = h.docks[i];
      g.visible = !menu || i === 0;
      g.position.set(menu ? 2.45 : d.x, 0, menu ? -2.4 : d.z);
      g.rotation.y = menu ? -0.55 : (-i * Math.PI) / 2;
      g.scale.setScalar(menu ? 0.72 : 1);
    });
    this.islands.forEach((m, i) => {
      m.visible = !menu || i < 2;
      m.position.set(
        menu ? (i === 0 ? -2.61 : 3.85) : (i % 2 ? 1 : -1) * (h.a + 1.15),
        0,
        menu ? (i === 0 ? -1.6 : 1.75) : (i >= 2 ? 1 : -1) * (h.b + 1.07),
      );
      m.scale.setScalar(menu ? (i === 0 ? 0.524 : 0.66) : 1);
    });
    this.last = h;
    this.wasMenu = menu;
    this.cover = cover;
  }
  draw(h, menu, dt, cover = false) {
    if (this.last !== h || menu !== this.wasMenu || cover !== this.cover)
      this.layout(h, menu, cover);
    this.motion += dt;
    const t = this.motion;
    this.water.material.uniforms.clock.value = t;
    const { tug, pods } = this,
      p = h.tug;
    const moving = Math.hypot(p.vx, p.vz) > 0.2;
    if (!menu) {
      for (const { sign, i, m } of this.arena(h).userData.arrows)
        m.position.x =
          sign * (((i * h.a * 0.23 + t * 0.42) % (h.a * 1.84)) - h.a * 0.92);
      if (moving) {
        const target = Math.atan2(-p.vx, -p.vz);
        this.angle +=
          Math.atan2(
            Math.sin(target - this.angle),
            Math.cos(target - this.angle),
          ) * Math.min(1, dt * 17);
      }
    }
    tug.g.position.set(menu ? -0.66 : p.x, 0, menu ? 1.06 : p.z);
    tug.g.rotation.y = menu ? -2.01 : this.angle;
    tug.g.scale.setScalar(menu ? 1.48 : 1);
    tug.body.rotation.z = Math.sin(t * 3) * 0.045;
    tug.body.position.y = 0.038 * Math.sin(t * 3.1);
    const hero = [
      [1.3, 1.34, 1.39],
      [2.43, 0.21, 0.9],
      [-2.25, -0.1, 0.8],
      [-1.88, 2.37, 0.78],
    ];
    for (const [i, pod] of pods.entries()) {
      const cargo = h.pods.find((p) => p.id === i);
      pod.g.visible = menu ? i < 4 : !!cargo;
      if (!pod.g.visible) continue;
      const [x, z, size] = menu ? hero[i] : [cargo.x, cargo.z, 1];
      pod.g.position.set(x, 0, z);
      pod.g.scale.setScalar(size);
      pod.body.position.y = 0.038 * Math.sin(i + 3 * t);
      pod.badge.position.set(
        0,
        (menu ? 0.58 : 0.72) + pod.body.position.y,
        menu ? 0.36 : 0.07,
      );
      pod.ring.scale.setScalar(1 + 0.055 * Math.sin(t * 3 + i));
    }
    this.foam.forEach((m, i) => {
      const phase = (t * 0.86 + i * 0.163) % 1;
      const x = (i % 2 ? 1 : -1) * (0.35 + phase * 0.54),
        z = 0.53 + phase * 1.35;
      const a = tug.g.rotation.y,
        k = tug.g.scale.x;
      m.position.set(
        tug.g.position.x + k * (Math.cos(a) * x + Math.sin(a) * z),
        0.04,
        tug.g.position.z + k * (-Math.sin(a) * x + Math.cos(a) * z),
      );
      m.scale.setScalar((moving || menu ? 0.085 : 0.018) * (1 - phase) * k);
    });
    for (const s of this.particles) {
      s.life -= dt;
      s.m.visible = s.life > 0 && !menu;
      if (!s.m.visible) continue;
      const f = 0.75 - s.life,
        r = f * s.speed;
      s.m.position.set(
        s.x + r * Math.sin(s.a),
        0.5 + f * (7 - 10 * f),
        s.z + r * Math.cos(s.a),
      );
      s.m.scale.setScalar(0.145 * s.life);
    }
    this.renderer.render(this.scene, this.cam);
  }
}

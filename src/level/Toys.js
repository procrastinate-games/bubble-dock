import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { COLORS } from "../core/Constants.js";

const cream = "#fff6d8",
  ink = "#14305b",
  red = "#ff4337",
  gold = "#ffac17",
  wood = "#c27950";
const plastic = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 35,
  specular: 0x444444,
});
// Bake each rigid toy to one vertex-colored mesh.
function toy() {
  const parts = [];
  function place(g, c, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (g.index) g = g.toNonIndexed();
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const { r, g: green, b } = new T.Color(c);
    const a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) {
      a[i] = r;
      a[i + 1] = green;
      a[i + 2] = b;
    }
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  const box = (c, w, h, d, x, y, z, r = 0.06, angle = 0) =>
    place(new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z, 0, angle);
  const tube = (c, r, h, x, y, z, b = r, tilt = 0) =>
    place(new T.CylinderGeometry(r, b, h, 24), c, x, y, z, tilt);
  const ball = (c, w, h, d, x, y, z) =>
    place(new T.SphereGeometry(1, 20, 12).scale(w, h, d), c, x, y, z);
  const ring = (c, r, w, x, y, z, rx = Math.PI / 2, ry = 0) =>
    place(new T.TorusGeometry(r, w, 8, 28), c, x, y, z, rx, ry);
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(parts), plastic);
    for (const g of parts) g.dispose();
    return mesh;
  }
  return { box, tube, ball, ring, finish, place };
}
export function tugboat() {
  const { box, tube, ball, ring, finish, place } = toy();
  ball(ink, 0.52, 0.34, 0.82, 0, 0.14, 0);
  ball(red, 0.53, 0.27, 0.83, 0, 0.28, 0);
  ball(cream, 0.48, 0.12, 0.76, 0, 0.43, 0);
  box(cream, 0.71, 0.52, 0.68, 0, 0.7, 0.04, 0.11);
  box("#165074", 0.73, 0.27, 0.7, 0, 0.747, 0.04, 0.085);
  for (const x of [-0.32, 0, 0.32])
    box(cream, 0.05, 0.33, 0.74, x, 0.75, 0.04, 0.02);
  box(red, 0.89, 0.14, 0.82, 0, 0.99, 0.04, 0.07);
  box(gold, 0.68, 0.07, 0.63, 0, 1.065, 0.04, 0.03);
  tube(ink, 0.145, 0.43, 0, 0.76, 0.53, 0.19);
  tube(red, 0.155, 0.13, 0, 0.94, 0.53);
  tube(ink, 0.18, 0.07, 0, 1.03, 0.53);
  tube(cream, 0.04, 0.48, 0, 1.28, 0.13);
  ball(gold, 0.064, 0.064, 0.064, 0, 1.54, 0.13);
  box(red, 0.045, 0.18, 0.33, 0, 1.39, 0.31, 0.02);
  for (const side of [-1, 1]) {
    ring(ink, 0.117, 0.05, side * 0.5, 0.34, 0.04, 0, Math.PI / 2);
    ring(ink, 0.095, 0.044, side * 0.426, 0.34, 0.43, 0, Math.PI / 2);
    ball(ink, 0.048, 0.067, 0.033, 0.16 * side, 0.327, -0.765);
    ball(cream, 0.021, 0.022, 0.021, 0.16 * side, 0.35, -0.79);
  }
  ring(red, 0.13, 0.048, 0, 0.54, -0.54);
  for (let i = 0; i < 4; i++)
    place(
      new T.TorusGeometry(0.13, 0.05, 8, 6, 0.46),
      cream,
      0,
      0.54,
      -0.54,
      Math.PI / 2,
      (i * Math.PI) / 2,
    );
  return finish();
}
export function capsule(kind) {
  const { ball, tube, ring, finish } = toy(),
    c = COLORS[kind];
  ball(c, 0.47, 0.45, 0.47, 0, 0.23, 0);
  ring(cream, 0.45, 0.038, 0, 0.225, 0);
  ring(c, 0.435, 0.032, 0, 0.32, 0);
  tube(cream, 0.33, 0.055, 0, 0.56, 0, 0.36);
  ball("#ffffff", 0.047, 0.031, 0.065, -0.29, 0.49, 0.08);
  return finish();
}
export function dock(kind) {
  const { box, tube, ring, finish } = toy(),
    c = COLORS[kind];
  box(ink, 3.35, 0.4, 1.14, 0, 0.07, -0.32, 0.19);
  box(c, 3.28, 0.37, 1.09, 0, 0.26, -0.32, 0.18);
  for (const side of [-1, 1]) {
    box(c, 0.36, 0.4, 1.55, side * 1.48, 0.21, 0.53, 0.17);
    for (const z of [0.48, 0.91])
      box(cream, 0.37, 0.41, 0.19, side * 1.48, 0.21, z, 0.07);
    tube(ink, 0.155, 0.71, side * 1.27, 0.33, -0.36);
    tube(cream, 0.17, 0.1, side * 1.27, 0.64, -0.36);
    tube(gold, 0.115, 0.065, side * 1.27, 0.715, -0.36);
  }
  tube(cream, 0.715, 0.15, 0, 0.5, -0.05);
  ring(c, 0.67, 0.055, 0, 0.56, -0.05);
  return finish();
}
export function pier(length) {
  const { box, tube, finish } = toy();
  box("#704450", length, 0.3, 0.49, 0, 0.05, 0, 0.08);
  const n = Math.ceil(length / 0.62);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * length) / n - length / 2;
    box(
      i % 2 ? "#e69155" : "#f6b467",
      length / n - 0.02,
      0.21,
      0.56,
      x,
      0.225,
      0,
      0.045,
    );
    if (i % 3 === 1) {
      tube(ink, 0.15, 0.41, x, 0.29, 0);
      tube(cream, 0.135, 0.065, x, 0.52, 0);
      box("#254669", 0.39, 0.26, 0.23, x, 0.16, 0.3, 0.09);
    }
  }
  return finish();
}
export function island(lighthouse) {
  const { box, tube, ball, ring, finish } = toy();
  ball("#4b9d98", 1.68, 0.37, 1.52, 0, -0.12, 0);
  ball("#ffd383", 1.5, 0.4, 1.36, 0, 0.01, 0);
  ball("#81cf68", 1.21, 0.36, 1.09, -0.08, 0.22, -0.13);
  for (let i = 0; i < 6; i++)
    ball(
      i % 2 ? "#37b47a" : "#299e76",
      0.36,
      0.41,
      0.38,
      Math.sin(i) * 0.97,
      0.41,
      Math.cos(i) * 0.81,
    );
  if (lighthouse) {
    for (let i = 0; i < 4; i++)
      tube(
        i % 2 ? red : cream,
        0.6 - 0.058 * (i + 1),
        0.43,
        0,
        0.69 + i * 0.43,
        0,
        0.6 - 0.058 * i,
      );
    tube(ink, 0.54, 0.15, 0, 2.25, 0);
    tube("#ffcf42", 0.345, 0.5, 0, 2.56, 0);
    for (const x of [-0.25, 0.25])
      for (const z of [-0.25, 0.25]) tube(ink, 0.04, 0.51, x, 2.56, z);
    tube(red, 0.08, 0.37, 0, 2.98, 0, 0.52);
    ball(gold, 0.1, 0.11, 0.1, 0, 3.2, 0);
    box(ink, 0.26, 0.45, 0.12, 0, 0.72, 0.54, 0.05);
    ring(ink, 0.117, 0.052, 0, 1.5, 0.45, 0);
  } else {
    for (const x of [-0.58, 0.22, 0.71]) {
      tube(wood, 0.08, 1.1, x, 0.88, 0);
      ball(
        x < 0 ? "#29a76b" : "#62bb44",
        0.46,
        0.75,
        0.46,
        x,
        1.47 - Math.abs(x) * 0.6,
        0,
      );
    }
  }
  return finish();
}
// Draw symbols as paths so every device gets the same silhouettes.
export function stamp(kind) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const c = canvas.getContext("2d");
  c.translate(96, 96);
  c.fillStyle = COLORS[kind];
  c.beginPath();
  c.arc(0, 0, 93, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  if (kind === 0)
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        r = i % 2 ? 37 : 75;
      c.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
    }
  if (kind === 1) {
    c.moveTo(0, 65);
    c.bezierCurveTo(-128, -29, -38, -92, 0, -40);
    c.bezierCurveTo(38, -92, 128, -29, 0, 65);
  }
  if (kind === 2) {
    c.moveTo(0, -71);
    c.lineTo(59, 0);
    c.lineTo(0, 71);
    c.lineTo(-59, 0);
  }
  if (kind === 3) {
    c.rect(-23, -66, 46, 132);
    c.rect(-66, -23, 132, 46);
  }
  c.closePath();
  c.fillStyle = "white";
  c.fill();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Sprite(
    new T.SpriteMaterial({ map, depthWrite: false, depthTest: false }),
  );
}

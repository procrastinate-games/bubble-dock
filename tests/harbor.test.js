import test from "node:test";
import assert from "node:assert/strict";
import { Harbor } from "../src/core/GameState.js";
import { copy, readLocale } from "../src/ui/copy.js";
test("four symbols, eight cargoes and no passive win", () => {
  for (const portrait of [true, false]) {
    const h = new Harbor(portrait);
    assert.deepEqual(
      h.docks.map((d, i) => h.pods.filter((p) => p.kind === i).length),
      [2, 2, 2, 2],
    );
    for (let i = 0; i < 450; i++) h.advance(0.2);
    assert.equal(h.mode, "timeout");
    assert.equal(h.score, 0);
  }
});
test("real push delivers on either aspect at 5, 15 and 60 fps", () => {
  for (const portrait of [true, false]) {
    const traces = [];
    for (const fps of [5, 15, 60]) {
      const h = new Harbor(portrait);
      for (let i = 0; i < 2 * fps; i++) h.advance(1 / fps, 0, -1);
      assert.equal(h.score, 100);
      traces.push(JSON.stringify(h.pods));
    }
    assert.equal(new Set(traces).size, 1);
  }
});
test("wrong dock rebounds, then eight matches end the round and freeze the bonus", () => {
  const h = new Harbor();
  const p = h.pods[0];
  Object.assign(p, { x: 0, z: h.b - 0.44, vz: 3 });
  h.advance(0.02);
  assert.ok(p.vz < 0);
  assert.equal(h.score, 0);
  for (const p of [...h.pods]) {
    const { x, z } = h.docks[p.kind];
    Object.assign(p, { x: x * 0.92, z: z * 0.92 });
    h.advance(0.02);
  }
  assert.equal(h.mode, "won");
  assert.equal(h.score, 1690);
  h.advance(10);
  assert.equal(h.score, 1690);
});
test("corner recovery and rescue preserve deliveries, score and time", () => {
  const h = new Harbor();
  h.advance(2, 0, -1);
  const p = h.pods[0];
  Object.assign(p, { x: h.a - 0.44, z: h.b - 0.44, vx: 0, vz: 0 });
  h.advance(3);
  assert.ok(p.x < h.a - 1 && p.z < h.b - 1);
  h.rescue();
  assert.equal(h.pods.length, 7);
  assert.equal(h.score, 100);
  assert.equal(h.time, 85);
  assert.ok(h.pods.every((p) => Math.hypot(p.x, p.z) > 1.1));
});
test("long erratic controls leave all objects finite and inside walls", () => {
  const h = new Harbor(true);
  for (let i = 0; i < 550; i++) {
    h.advance(0.16, Math.sin(i * 0.31), Math.cos(i * 0.5));
    for (const p of [...h.pods, h.tug])
      assert.ok(
        Math.abs(p.x) <= h.a - p.r + 0.001 &&
          Math.abs(p.z) <= h.b - p.r + 0.001,
      );
  }
});
test("catalog parity and safe fallback", () => {
  assert.deepEqual(Object.keys(copy.en).sort(), Object.keys(copy.ru).sort());
  for (const key in copy.en)
    assert.ok(copy.ru[key].trim() && copy.en[key].trim());
  assert.equal(readLocale("fr"), "en");
  assert.equal(readLocale("ru"), "ru");
});
import { steer } from "./pilot.js";
test("a keyboard route clears every capsule without teleportation or rescue", () => {
  for (const portrait of [true, false]) {
    const h = new Harbor(portrait);
    for (let id = 0; id < 8; id++) {
      while (h.mode === "playing") {
        const axes = steer(h, id);
        if (!axes) break;
        h.advance(0.15, ...axes);
      }
    }
    assert.equal(h.mode, "won");
    assert.ok(h.score >= 800);
  }
});

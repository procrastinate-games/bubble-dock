// Plan a route from visible positions, using only the eight keyboard directions.
export function steer(h, id) {
  const p = h.pods.find((p) => p.id === id);
  if (!p) return null;
  const t = h.tug,
    d = h.docks[p.kind];
  const dx = d.x - p.x,
    dz = d.z - p.z,
    n = Math.hypot(dx, dz);
  const u = dx / n,
    v = dz / n;
  const diff = (p.x - t.x) * u + (p.z - t.z) * v;
  const offset = (p.x - t.x) * v - (p.z - t.z) * u;
  const right = Math.abs(offset) < 0.46 && diff > 0.77;
  const around = diff < 0.76 && Math.abs(offset) < 1.25;
  const distance = right ? -0.55 : 1.41;
  const side = around ? Math.sign(offset || 1) * 1.6 : 0;
  const x = p.x - u * distance - v * side - t.x,
    z = p.z - v * distance + u * side - t.z;
  const length = Math.hypot(x, z) || 1;
  return [Math.round(x / length), Math.round(z / length)];
}

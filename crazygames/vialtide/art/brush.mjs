/**
 * Line-art brushes for the Vialtide scenes: dark ink outline, flat fills, one shade and one highlight per shape.
 * Every helper returns an SVG fragment string in scene space (1600 x 900).
 */
export const W = 1600;
export const H = 900;
export const INK = '#0f1d29';
export const SW = 5;

const f = (n) => Number(n.toFixed(1));
let uid = 0;

/** Seeded PRNG (mulberry32) so every render of a scene is identical. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const flat = (d, fill, op = 1) => `<path d="${d}" fill="${fill}" opacity="${op}"/>`;
export const outline = (d, fill, sw = SW) =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
export const line = (d, color, w, op = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
/** Outlined stroke: an ink line under a coloured line. */
export const stem = (d, color, w) => line(d, INK, w + SW * 2) + line(d, color, w);
export const circle = (x, y, r, fill, { stroke = true, op = 1, sw = SW } = {}) =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" opacity="${op}"${stroke ? ` stroke="${INK}" stroke-width="${sw}"` : ''}/>`;
export const g = (transform, body) => `<g transform="${transform}">${body}</g>`;
export const place = (body, x, y, s = 1, { flip = false, rot = 0 } = {}) =>
  g(`translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${flip ? -s : s} ${s})`, body);

/** Filled shape with a clipped shade and highlight, then the ink outline on top. */
export function cel(d, fill, { shade, hi, shadeCol = '#000', shadeOp = 0.2, hiCol = '#fff', hiOp = 0.25, sw = SW } = {}) {
  const id = `c${uid++}`;
  const inner = (shade ? flat(shade, shadeCol, shadeOp) : '') + (hi ? flat(hi, hiCol, hiOp) : '');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>` +
    (inner ? `<g clip-path="url(#${id})">${inner}</g>` : '') +
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

/** Smooth closed path through points (quadratic through midpoints). */
export function smooth(pts) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n = pts.length;
  const start = mid(pts[n - 1], pts[0]);
  let d = `M${f(start[0])} ${f(start[1])}`;
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    d += ` Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`;
  }
  return `${d} Z`;
}

export function ellipsePts(cx, cy, rx, ry, n, R, jit = 0.15) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (R() - 0.5) * 2 * jit;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
}
export const ellipse = (cx, cy, rx, ry) =>
  `M${f(cx - rx)} ${f(cy)} A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)} A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)} Z`;

/** Lumpy rock with a lower-right shade and upper-left highlight. */
export function rock(cx, cy, rx, ry, fill, R, { hiOp = 0.18, shadeOp = 0.28 } = {}) {
  const d = smooth(ellipsePts(cx, cy, rx, ry, 9, R, 0.2));
  return cel(d, fill, {
    shade: smooth(ellipsePts(cx + rx * 0.35, cy + ry * 0.5, rx, ry, 9, R, 0.15)), shadeOp,
    hi: ellipse(cx - rx * 0.35, cy - ry * 0.45, rx * 0.35, ry * 0.2), hiOp,
  });
}

/** Wavy horizontal edge from x=-20 to x=W+20 at height y. */
export function waveEdge(y, amp, wl, phase = 0) {
  let d = `M-20 ${f(y)}`;
  for (let x = -20; x < W + 20; x += wl) {
    const s = Math.floor((x + 20) / wl + phase) % 2 ? 1 : -1;
    d += ` Q${f(x + wl / 2)} ${f(y + amp * s)} ${f(x + wl)} ${f(y)}`;
  }
  return d;
}

/** Stepped flat colour bands, top colour first; each lower band has a wavy top edge. */
export function bands(cols, { y0 = 0, y1 = H, amp = 10, wl = 220 } = {}) {
  let s = `<rect width="${W}" height="${H}" fill="${cols[0]}"/>`;
  for (let i = 1; i < cols.length; i++) {
    const y = y0 + ((y1 - y0) * i) / cols.length;
    s += flat(`${waveEdge(y, amp, wl, i)} L${W + 20} ${H + 20} L-20 ${H + 20} Z`, cols[i]);
  }
  return s;
}

/** Light shafts fanning down from the surface. */
export function rays(xs, R, { col = '#ffffff', op = 0.08, len = H } = {}) {
  return xs.map((x) => {
    const w = 40 + R() * 70;
    const lean = 120 + R() * 160;
    return flat(`M${f(x)} -10 L${f(x + w)} -10 L${f(x + w + lean + w * 1.6)} ${f(len)} L${f(x + lean)} ${f(len)} Z`, col, op);
  }).join('');
}

/** Sea floor: a wavy outlined band along the bottom with pebbles. */
export function floor(y, fill, R, { amp = 18, wl = 260, pebble = '#000', pebbleOp = 0.15 } = {}) {
  let s = outline(`${waveEdge(y, amp, wl)} L${W + 20} ${H + 20} L-20 ${H + 20} Z`, fill);
  s += flat(`${waveEdge(y + 34, amp * 0.6, wl * 0.8, 1)} L${W + 20} ${H + 20} L-20 ${H + 20} Z`, '#000', 0.1);
  for (let i = 0; i < 40; i++) {
    const x = R() * W;
    s += flat(ellipse(x, y + 30 + R() * (H - y), 4 + R() * 8, 2 + R() * 4), pebble, pebbleOp);
  }
  return s;
}

export function bubbles(n, R, box, { col = '#e8fbff' } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = box[0] + R() * box[2];
    const y = box[1] + R() * box[3];
    const r = 4 + R() * 10;
    s += circle(x, y, r, col, { op: 0.55, sw: 2.5 }) + circle(x - r * 0.35, y - r * 0.35, r * 0.28, '#fff', { stroke: false, op: 0.9 });
  }
  return s;
}

/* ---------- sea life ---------- */

/** Fish facing +x, centred near the origin, about 120 units long. */
export function fish(col, { belly = '#ffffff', stripe } = {}) {
  const body = 'M-44 0 Q-12 -32 34 -8 Q48 0 34 8 Q-12 32 -44 0 Z';
  return outline('M-38 0 L-66 -22 L-58 0 L-66 22 Z', col) +
    outline('M-6 -22 Q8 -40 20 -16 Z', col) +
    cel(body, col, { hi: 'M-40 4 Q-8 30 34 6 L34 30 L-40 30 Z', hiCol: belly, hiOp: 0.45, shade: 'M-44 -40 L40 -40 L40 -12 Q0 -26 -44 -2 Z', shadeOp: 0.15 }) +
    (stripe ? line('M2 -20 Q-6 0 2 20', stripe, 8) : '') +
    circle(20, -4, 6, INK, { stroke: false }) + circle(22, -6, 2, '#fff', { stroke: false });
}

/** Far-away fish silhouette (no outline) facing +x. */
export const fishSil = (col, op = 0.35) => flat('M-30 0 Q-6 -16 22 -4 Q30 0 22 4 Q-6 16 -30 0 Z M-26 0 L-42 -12 L-38 0 L-42 12 Z', col, op);

export function school(n, R, box, col, op, dir = 1) {
  let s = '';
  for (let i = 0; i < n; i++) s += place(fishSil(col, op), box[0] + R() * box[2], box[1] + R() * box[3], 0.5 + R() * 0.5, { flip: dir < 0 });
  return s;
}

export function starPath(x, y, r, inner = 0.45, pts = 5, rot = 0) {
  const out = [];
  for (let i = 0; i < pts * 2; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / pts;
    const rr = i % 2 ? r * inner : r;
    out.push(`${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)}`);
  }
  return `M${out.join(' L')} Z`;
}

export function starfish(x, y, r, col, rot = 0) {
  return cel(starPath(x, y, r, 0.42, 5, rot), col, { hi: ellipse(x - r * 0.2, y - r * 0.3, r * 0.3, r * 0.15), hiOp: 0.35 }) +
    circle(x, y, r * 0.12, '#fff', { stroke: false, op: 0.5 });
}

/** Wavy seaweed blade rising from (x, y). */
export function weed(x, y, h, col, R, w = 12) {
  const sway = (R() - 0.5) * 60;
  const d = `M${f(x)} ${f(y)} C${f(x + sway)} ${f(y - h * 0.35)} ${f(x - sway)} ${f(y - h * 0.65)} ${f(x + sway * 0.6)} ${f(y - h)}`;
  return stem(d, col, w);
}

/** Branching coral rooted at (x, y). */
export function coral(x, y, len, col, R, { depth = 4, w = 18, spread = 0.5 } = {}) {
  const segs = [];
  const grow = (sx, sy, ang, l, lvl) => {
    const ex = sx + Math.cos(ang) * l;
    const ey = sy + Math.sin(ang) * l;
    const cx = (sx + ex) / 2 + (R() - 0.5) * l * 0.3;
    const cy = (sy + ey) / 2;
    segs.push({ d: `M${f(sx)} ${f(sy)} Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}`, w: w * 0.72 ** lvl });
    if (lvl < depth) {
      grow(ex, ey, ang - spread * (0.6 + R() * 0.6), l * (0.68 + R() * 0.1), lvl + 1);
      grow(ex, ey, ang + spread * (0.6 + R() * 0.6), l * (0.68 + R() * 0.1), lvl + 1);
    }
  };
  grow(x, y, -Math.PI / 2 + (R() - 0.5) * 0.3, len, 0);
  return segs.map((s) => line(s.d, INK, s.w + SW * 2)).join('') + segs.map((s) => line(s.d, col, s.w)).join('') +
    segs.map((s) => line(s.d, '#fff', s.w * 0.25, 0.3)).join('');
}

/** Sea fan: a lattice fan on a short stalk. */
export function fan(x, y, r, col, lattice) {
  const d = `M${x} ${y} C${x - r * 1.2} ${y - r * 0.2} ${x - r * 1.1} ${y - r * 1.3} ${x} ${y - r * 1.25} C${x + r * 1.1} ${y - r * 1.3} ${x + r * 1.2} ${y - r * 0.2} ${x} ${y} Z`;
  let lat = '';
  for (let i = -3; i <= 3; i++) lat += line(`M${x} ${y} Q${x + i * r * 0.18} ${y - r * 0.7} ${x + i * r * 0.32} ${y - r * 1.2}`, lattice, 3);
  for (let j = 1; j <= 3; j++) lat += line(`M${x - r * 0.25 * j} ${y - r * 0.32 * j} Q${x} ${y - r * 0.42 * j} ${x + r * 0.25 * j} ${y - r * 0.32 * j}`, lattice, 3);
  return cel(d, col, { hi: ellipse(x - r * 0.35, y - r * 0.8, r * 0.3, r * 0.2), hiOp: 0.25 }) + lat + outline(d, 'none');
}

/** Sea anemone: a cup with curling tentacles. */
export function anemone(x, y, r, col, tip, R) {
  let t = '';
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI + (i / 8) * Math.PI;
    const ex = x + Math.cos(a) * r * 1.2;
    const ey = y - r * 0.6 + Math.sin(a) * r * 1.1;
    t += stem(`M${f(x + Math.cos(a) * r * 0.4)} ${f(y - r * 0.5)} Q${f(ex + (R() - 0.5) * 20)} ${f(ey - 10)} ${f(ex)} ${f(ey)}`, tip, 9);
  }
  return t + cel(`M${x - r * 0.6} ${y - r * 0.55} Q${x} ${y - r * 0.8} ${x + r * 0.6} ${y - r * 0.55} L${x + r * 0.5} ${y} L${x - r * 0.5} ${y} Z`, col, { shade: `M${x} ${y - r} L${x + r} ${y - r} L${x + r} ${y} L${x} ${y} Z` });
}

export function shell(x, y, r, col, rot = 0) {
  const d = `M${-r} 0 Q${-r} ${-r * 1.2} 0 ${-r * 1.1} Q${r} ${-r * 1.2} ${r} 0 Q0 ${r * 0.25} ${-r} 0 Z`;
  let ridges = '';
  for (let i = -2; i <= 2; i++) ridges += line(`M0 ${r * 0.1} L${i * r * 0.42} ${-r * 0.95}`, INK, 2.5, 0.6);
  return place(cel(d, col, { hi: ellipse(-r * 0.4, -r * 0.6, r * 0.25, r * 0.15), hiOp: 0.4 }) + ridges, x, y, 1, { rot });
}

/** Kelp: a long swaying stalk with alternating blades and float bulbs. */
export function kelp(x, y, h, col, R) {
  const sway = 50 + R() * 50;
  const pt = (t) => [x + Math.sin(t * Math.PI * 1.5 + R() * 0.2) * sway * t, y - h * t];
  let path = `M${x} ${y}`;
  for (let t = 0.1; t <= 1.001; t += 0.1) {
    const [px, py] = pt(t);
    path += ` L${f(px)} ${f(py)}`;
  }
  let blades = '';
  for (let t = 0.18; t < 1; t += 0.12) {
    const [px, py] = pt(t);
    const side = Math.round(t * 100) % 2 ? 1 : -1;
    const L = 70 + R() * 50;
    blades += outline(`M${f(px)} ${f(py)} Q${f(px + side * L * 0.15)} ${f(py - 75)} ${f(px + side * L)} ${f(py - 70)} Q${f(px + side * L * 0.85)} ${f(py - 5)} ${f(px)} ${f(py)} Z`, col);
    blades += circle(px, py, 8, '#c9a33b', { sw: 3 });
  }
  return stem(path, col, 12) + blades;
}

/** Jellyfish with flat glow rings (no blur) for dark scenes. */
export function jelly(x, y, r, col, glow) {
  let rings = '';
  for (let i = 3; i >= 1; i--) rings += circle(x, y, r * (1 + i * 0.45), glow, { stroke: false, op: 0.07 });
  let t = '';
  for (let i = -2; i <= 2; i++) t += stem(`M${x + i * r * 0.32} ${y + r * 0.1} q${10 + i * 3} ${r * 0.6} 0 ${r * 1.2} t0 ${r * 1.1}`, col, 5);
  return rings + t + cel(`M${x - r} ${y + r * 0.15} Q${x - r} ${y - r} ${x} ${y - r} Q${x + r} ${y - r} ${x + r} ${y + r * 0.15} Q${x} ${y - r * 0.15} ${x - r} ${y + r * 0.15} Z`, col, {
    hi: ellipse(x - r * 0.35, y - r * 0.5, r * 0.3, r * 0.18), hiOp: 0.6,
  });
}

/** Concentric flat discs that read as a glow without any blur. */
export function glow(x, y, r, col, op = 0.08, n = 4) {
  let s = '';
  for (let i = n; i >= 1; i--) s += circle(x, y, (r * i) / n, col, { stroke: false, op });
  return s;
}

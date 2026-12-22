/** Larger set pieces for the Vialtide scenes, built from the shared line-art brushes. */
import { INK, cel, circle, ellipse, flat, glow, line, outline, place, smooth, ellipsePts, stem } from './brush.mjs';

export function lighthouse(x, y) {
  let s = '';
  const seg = (y0, y1, w0, w1, col) => cel(`M${x - w0} ${y0} L${x + w0} ${y0} L${x + w1} ${y1} L${x - w1} ${y1} Z`, col, {
    shade: `M${x + w0 * 0.3} ${y0} L${x + w0 + 4} ${y0} L${x + w1 + 4} ${y1} L${x + w1 * 0.3} ${y1} Z`, shadeOp: 0.22,
  });
  const cols = ['#f4efe2', '#d9473f', '#f4efe2', '#d9473f'];
  for (let i = 0; i < 4; i++) s += seg(y - i * 44, y - (i + 1) * 44, 34 - i * 4, 34 - (i + 1) * 4, cols[i]);
  const top = y - 176;
  s += glow(x, top - 22, 120, '#ffe7a0', 0.07, 5);
  s += outline(`M${x - 30} ${top} L${x + 30} ${top} L${x + 30} ${top - 6} L${x - 30} ${top - 6} Z`, '#2b2f3e');
  s += cel(`M${x - 18} ${top - 6} L${x + 18} ${top - 6} L${x + 18} ${top - 38} L${x - 18} ${top - 38} Z`, '#ffe07a', { hi: `M${x - 18} ${top - 38} L${x - 6} ${top - 38} L${x - 6} ${top} L${x - 18} ${top} Z`, hiOp: 0.5 });
  s += cel(`M${x - 26} ${top - 38} L${x} ${top - 66} L${x + 26} ${top - 38} Z`, '#c23b35');
  return s;
}

/** Wooden hull lying on its side, bow to the right; origin at the keel's lowest point. */
export function hull(R) {
  const d = 'M-40 0 L520 -40 Q600 -60 640 -150 L560 -170 L-60 -120 Z';
  let planks = '';
  for (let i = 1; i < 5; i++) planks += line(`M${-50 + i * 2} ${-i * 26} L${560 + i * 14} ${-40 - i * 26}`, INK, 3, 0.55);
  let ports = '';
  for (let i = 0; i < 4; i++) ports += circle(80 + i * 120, -78 - i * 6, 15, '#0b2a33', { sw: 4 }) + circle(80 + i * 120, -78 - i * 6, 6, '#3c7c85', { stroke: false, op: 0.6 });
  const mast = stem('M260 -150 L330 -520', '#6b4b33', 22);
  const sail = cel('M300 -470 L470 -430 L440 -330 Q400 -300 380 -350 L330 -310 Z', '#d9cfae', { shade: 'M380 -470 L480 -470 L480 -300 L380 -300 Z', shadeOp: 0.15 });
  const yard = stem('M240 -470 L470 -430', '#6b4b33', 12);
  let crust = '';
  for (let i = 0; i < 14; i++) crust += circle(-20 + R() * 560, -10 - R() * 140, 6 + R() * 10, R() > 0.5 ? '#e07b5f' : '#9ac06a', { sw: 3 });
  return mast + yard + sail + cel(d, '#7a5638', { shade: 'M-60 -60 L700 -110 L700 40 L-60 40 Z', shadeOp: 0.3, hi: 'M-60 -122 L560 -172 L560 -150 L-60 -104 Z', hiOp: 0.18 }) +
    planks + ports + crust;
}

export function anchor(col = '#5b6670') {
  return stem('M0 0 L0 -200', col, 18) + stem('M-50 -160 L50 -160', col, 14) +
    stem('M-80 -40 Q-70 30 0 30 Q70 30 80 -40', col, 18) + stem(ellipse(0, -218, 20, 20), col, 10) +
    outline('M-92 -36 L-80 -60 L-66 -34 Z', col) + outline('M92 -36 L80 -60 L66 -34 Z', col);
}

export function barrel(col = '#8a6340') {
  const d = 'M-40 -60 Q-52 0 -40 60 L40 60 Q52 0 40 -60 Z';
  return cel(d, col, { shade: 'M10 -70 L60 -70 L60 70 L10 70 Z', shadeOp: 0.25, hi: 'M-36 -56 L-24 -56 L-24 56 L-36 56 Z', hiOp: 0.2 }) +
    line('M-48 -30 Q0 -24 48 -30', '#3d434a', 8) + line('M-48 30 Q0 36 48 30', '#3d434a', 8);
}

/** Faceted iceberg / ice cliff polygon with flat light and shade facets. */
export function ice(pts, { fill = '#d8f3fb', shade = '#8fcbe0', R }) {
  const d = `M${pts.map((p) => p.join(' ')).join(' L')} Z`;
  let facets = '';
  for (let i = 1; i < pts.length - 2; i += 2) {
    const [a, b] = [pts[i], pts[i + 1]];
    const c = [(a[0] + b[0]) / 2 + (R() - 0.5) * 60, (a[1] + b[1]) / 2 + 60 + R() * 80];
    facets += flat(`M${a.join(' ')} L${b.join(' ')} L${c.join(' ')} Z`, shade, 0.55);
  }
  return cel(d, fill) + facets + outline(d, 'none');
}

/** Glowing mushroom coral for the bioluminescent bay. */
export function glowShroom(x, y, h, cap, R) {
  const lean = (R() - 0.5) * 40;
  return glow(x + lean, y - h, h * 0.7, cap, 0.06, 4) + stem(`M${x} ${y} Q${x + lean * 0.3} ${y - h * 0.5} ${x + lean} ${y - h}`, '#2c4b63', 10) +
    cel(`M${x + lean - h * 0.32} ${y - h} Q${x + lean} ${y - h * 1.45} ${x + lean + h * 0.32} ${y - h} Q${x + lean} ${y - h * 0.9} ${x + lean - h * 0.32} ${y - h} Z`, cap, {
      hi: ellipse(x + lean - h * 0.1, y - h * 1.2, h * 0.1, h * 0.05), hiOp: 0.7,
    });
}

/** Hydrothermal chimney with a smoke plume drifting right. */
export function chimney(x, y, h, R, dir = 1) {
  let s = '';
  let px = x;
  let py = y - h;
  for (let i = 0; i < 9; i++) {
    px += dir * (18 + i * 6 + R() * 10);
    py -= 50 + R() * 20;
    s += circle(px - dir * 20, py, 30 + i * 9, '#5a4c56', { stroke: false, op: 0.5 - i * 0.04 });
  }
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const w = 70 - t * 42 + (R() - 0.5) * 16;
    pts.push([x - w, y - h * t]);
    pts.unshift([x + w, y - h * t]);
  }
  const d = smooth(pts);
  s = glow(x, y - h, 90, '#ff8a3d', 0.08, 4) + s;
  return s + cel(d, '#4b3d3e', { shade: `M${x + 6} ${y + 10} L${x + 90} ${y + 10} L${x + 60} ${y - h - 10} L${x + 6} ${y - h - 10} Z`, shadeOp: 0.3 }) +
    line(`M${x - 20} ${y - h * 0.2} l14 -30 l-8 -26 l12 -30`, '#ff9a4a', 4, 0.9) +
    outline(ellipse(x, y - h, 26, 9), '#ffb15a');
}

export function tubeWorms(x, y, n, R) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const tx = x + (i - n / 2) * 22 + (R() - 0.5) * 10;
    const th = 70 + R() * 90;
    const lean = (R() - 0.5) * 30;
    s += stem(`M${tx} ${y} Q${tx + lean * 0.4} ${y - th * 0.5} ${tx + lean} ${y - th}`, '#eee3d2', 13);
    s += cel(smooth(ellipsePts(tx + lean, y - th - 12, 14, 18, 7, R, 0.25)), '#e2453c', { hi: ellipse(tx + lean - 4, y - th - 20, 5, 3), hiOp: 0.5 });
  }
  return s;
}

export function crab(col = '#f1ece4') {
  let legs = '';
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) legs += stem(`M${sx * 20} ${4 + i * 6} l${sx * 24} ${-4 + i * 8} l${sx * 8} 16`, col, 4);
  return legs + stem('M-22 -6 l-18 -22', col, 5) + stem('M22 -6 l18 -22', col, 5) +
    outline(ellipse(-42, -32, 10, 8), col) + outline(ellipse(42, -32, 10, 8), col) +
    cel(ellipse(0, 6, 30, 18), col, { shade: 'M-40 10 L40 10 L40 30 L-40 30 Z', shadeOp: 0.15 }) +
    circle(-8, -8, 4, INK, { stroke: false }) + circle(8, -8, 4, INK, { stroke: false });
}

/** Anglerfish facing -x with its lure lit; origin at the body centre. */
export function angler() {
  const body = 'M-90 -10 Q-80 -90 10 -86 Q100 -80 110 -10 Q100 60 20 70 Q-70 70 -90 -10 Z';
  let teeth = '';
  for (let i = 0; i < 6; i++) teeth += outline(`M${-86 + i * 12} ${-6} l6 14 l6 -14 Z`, '#f4f0e6', 2.5);
  for (let i = 0; i < 5; i++) teeth += outline(`M${-80 + i * 12} ${34} l6 -14 l6 14 Z`, '#f4f0e6', 2.5);
  return outline('M100 -20 L170 -60 L150 0 L170 60 L100 20 Z', '#2c3352') +
    cel(body, '#343c5e', { shade: 'M-100 20 L120 20 L120 80 L-100 80 Z', shadeOp: 0.3, hi: ellipse(10, -60, 50, 12), hiOp: 0.12 }) +
    outline('M-92 -8 Q-50 4 -40 20 Q-50 40 -84 36 Z', '#14182b') + teeth +
    circle(-34, -40, 12, '#f6f1d0') + circle(-38, -42, 5, INK, { stroke: false }) +
    stem('M-10 -86 Q-40 -170 -130 -150', '#3d4568', 7) +
    glow(-138, -146, 90, '#ffe08a', 0.08, 5) + circle(-138, -146, 14, '#ffe9a6', { sw: 4 }) + circle(-142, -150, 5, '#fff', { stroke: false });
}

export function moon(x, y, r) {
  return glow(x, y, r * 3, '#f5ecc4', 0.05, 5) + cel(ellipse(x, y, r, r), '#f5ecc4', { shade: ellipse(x + r * 0.45, y + r * 0.2, r, r), shadeOp: 0.12 }) +
    circle(x - r * 0.3, y - r * 0.2, r * 0.16, '#d9cfa5', { stroke: false }) + circle(x + r * 0.2, y + r * 0.35, r * 0.1, '#d9cfa5', { stroke: false });
}

export const tuft = (x, y, col = '#8a9a4a') =>
  [-2, -1, 0, 1, 2].map((i) => stem(`M${x + i * 6} ${y} Q${x + i * 14} ${y - 40} ${x + i * 22} ${y - 60 - Math.abs(i) * -6}`, col, 4)).join('');

export const pool = (x, y, rx, ry, col) => outline(ellipse(x, y, rx, ry), col) + flat(ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.4, ry * 0.18), '#fff', 0.35);

export { place };

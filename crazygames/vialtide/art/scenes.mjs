/** The ten chapter scenes, shallow to deep. Each keeps the centre calm; detail sits at the edges and bottom. */
import {
  W, H, rng, bands, rays, floor, bubbles, fish, school, starfish, weed, coral, fan, anemone, shell, kelp, jelly, glow,
  rock, flat, line, outline, circle, place, starPath, waveEdge, ellipse,
} from './brush.mjs';
import { lighthouse, hull, anchor, barrel, ice, glowShroom, chimney, tubeWorms, crab, angler, moon, tuft, pool } from './props.mjs';

function shallows() {
  const R = rng(1);
  let s = bands(['#8be6e8', '#6dd8df', '#55c6d3', '#43b2c6'], { y0: 40, y1: 760 });
  s += flat(`${waveEdge(70, 10, 120)} L${W + 20} -20 L-20 -20 Z`, '#c4f6f1');
  s += rays([80, 420, 760, 1100, 1380], R, { op: 0.12 });
  s += floor(760, '#f2d79c', R, { pebble: '#b08a52', pebbleOp: 0.35 });
  for (let i = 0; i < 5; i++) s += line(waveEdge(800 + i * 18, 6, 70 + R() * 40, i), '#fff6d8', 3, 0.3);
  s += rock(110, 790, 150, 80, '#8a9fa3', R) + rock(1500, 800, 170, 90, '#8a9fa3', R) + rock(300, 830, 80, 40, '#9fb3b4', R);
  for (const x of [40, 70, 200, 230, 1380, 1420, 1560]) s += weed(x, 760 + R() * 30, 140 + R() * 120, '#5fb35a', R);
  s += starfish(210, 840, 34, '#ff8a5c', 0.3) + starfish(1330, 852, 28, '#ffb347', 1.1) + shell(470, 860, 22, '#ffd6c2', -10) + shell(1180, 855, 18, '#fde6b0', 15);
  s += place(fish('#ffb52e', { stripe: '#fff' }), 220, 430, 0.9) + place(fish('#ff7b6b'), 1400, 360, 0.8, { flip: true });
  s += school(10, R, [1250, 150, 250, 120], '#1f7f96', 0.35, -1) + school(8, R, [60, 180, 220, 100], '#1f7f96', 0.3);
  return s + bubbles(10, R, [40, 300, 220, 400]) + bubbles(8, R, [1380, 300, 200, 400]);
}

function reef() {
  const R = rng(2);
  let s = bands(['#38a8d8', '#2d93c8', '#257fb7', '#1d6aa1'], { y0: 30, y1: 780 });
  s += rays([150, 600, 1000, 1300], R, { op: 0.08 });
  s += floor(800, '#d8c18c', R, { pebble: '#8d744a', pebbleOp: 0.3 });
  s += rock(140, 760, 190, 120, '#5c6f8c', R) + rock(1470, 770, 200, 120, '#5c6f8c', R);
  s += coral(70, 690, 150, '#ff6f5e', R) + coral(250, 720, 110, '#ffc24a', R, { depth: 3 }) + fan(170, 690, 120, '#b77be0', '#7c4cae');
  s += coral(1520, 690, 160, '#ffa04a', R) + coral(1340, 740, 110, '#ff6f9c', R, { depth: 3 }) + fan(1440, 700, 110, '#ff8f7a', '#c25a4b');
  s += anemone(380, 860, 40, '#c95a8c', '#ff9cc8', R) + anemone(1230, 860, 36, '#4aa3a0', '#9ef0d8', R);
  for (const x of [330, 1290, 1580]) s += weed(x, 820, 120 + R() * 80, '#4e9a58', R);
  s += place(fish('#ff8c2e', { stripe: '#fff' }), 330, 470, 0.9) + place(fish('#3f7be0', { belly: '#ffe066' }), 1280, 420, 1, { flip: true });
  s += place(fish('#ffd84a'), 120, 300, 0.6);
  s += school(12, R, [1150, 120, 350, 140], '#0f4f7a', 0.35, -1);
  return s + bubbles(8, R, [60, 200, 200, 300]) + bubbles(8, R, [1400, 200, 160, 300]);
}

function kelpForest() {
  const R = rng(3);
  let s = bands(['#46ad95', '#379784', '#2b8073', '#206a60'], { y0: 30, y1: 800 });
  s += rays([200, 700, 1150], R, { op: 0.07, col: '#e9ffd8' });
  s += floor(810, '#9a8d68', R, { pebble: '#5c5238', pebbleOp: 0.35 });
  for (const [x, h, c] of [[40, 820, '#7a9a3a'], [150, 700, '#8fae45'], [270, 560, '#6b8a33'], [1340, 600, '#6b8a33'], [1450, 760, '#8fae45'], [1560, 840, '#7a9a3a']]) s += kelp(x, 880, h, c, R);
  s += rock(200, 860, 150, 60, '#5d6a63', R) + rock(1420, 865, 170, 60, '#5d6a63', R);
  s += school(14, R, [380, 140, 280, 160], '#174c44', 0.35) + school(10, R, [1050, 560, 300, 120], '#174c44', 0.3, -1);
  s += place(fish('#d9b25a'), 1250, 300, 0.7, { flip: true }) + starfish(620, 860, 26, '#ff9b5c', 0.4);
  return s + bubbles(10, R, [80, 150, 260, 500]) + bubbles(10, R, [1300, 150, 260, 500]);
}

function tidepools() {
  const R = rng(4);
  let s = bands(['#3d3a78', '#6b4a8e', '#b25f86', '#e8806c', '#f7b46c'], { y0: 0, y1: 380, amp: 8 });
  s += glow(1120, 380, 220, '#ffd98a', 0.1, 4) + outline('M1030 380 A90 90 0 0 1 1210 380 Z', '#ffd98a');
  s += flat(`M-20 380 L${W + 20} 380 L${W + 20} ${H + 20} L-20 ${H + 20} Z`, '#8d5a7e');
  s += flat(`${waveEdge(470, 6, 160)} L${W + 20} ${H + 20} L-20 ${H + 20} Z`, '#74496f') + flat(`${waveEdge(580, 6, 200, 1)} L${W + 20} ${H + 20} L-20 ${H + 20} Z`, '#5e3d63');
  for (let i = 0; i < 7; i++) s += flat(ellipse(1120 + (R() - 0.5) * 60, 400 + i * 26, 120 - i * 12, 4), '#ffd98a', 0.55);
  s += outline(`M-20 300 L300 340 L420 380 L-20 380 Z`, '#4f4566') + outline(`M${W + 20} 320 L1380 350 L1300 380 L${W + 20} 380 Z`, '#4f4566');
  s += rock(150, 800, 280, 150, '#6b5465', R) + rock(1450, 790, 280, 160, '#6b5465', R) + rock(520, 900, 220, 80, '#7a6172', R) + rock(1100, 910, 240, 80, '#7a6172', R);
  s += pool(150, 730, 110, 30, '#f2a07a') + pool(1440, 720, 120, 30, '#f2a07a') + pool(1110, 870, 90, 20, '#e8906f');
  s += starfish(300, 820, 36, '#ff7a3d', 0.4) + starfish(1290, 800, 30, '#ffb347', 1) + anemone(80, 900, 40, '#a94f78', '#ff8fb8', R) + anemone(1550, 900, 38, '#3f8f8a', '#8ff0d0', R);
  for (const x of [420, 460, 1210, 1600]) s += weed(x, 900, 90 + R() * 60, '#6e8f3e', R, 10);
  return s + shell(620, 880, 20, '#ffe0c8', 20);
}

function cove() {
  const R = rng(5);
  let s = bands(['#111a3d', '#18234c', '#1f2d5a', '#29396a'], { y0: 0, y1: 400, amp: 6 });
  for (let i = 0; i < 70; i++) s += flat(starPath(R() * W, R() * 330, 2 + R() * 4, 0.4, 4), '#fff7d6', 0.5 + R() * 0.5);
  s += moon(250, 140, 52);
  s += flat(`M-20 400 L${W + 20} 400 L${W + 20} ${H + 20} L-20 ${H + 20} Z`, '#1c2b52');
  s += flat(`${waveEdge(520, 6, 180)} L${W + 20} ${H + 20} L-20 ${H + 20} Z`, '#172447') + flat(`${waveEdge(660, 6, 220, 1)} L${W + 20} ${H + 20} L-20 ${H + 20} Z`, '#121d3b');
  for (let i = 0; i < 9; i++) s += flat(ellipse(250 + (R() - 0.5) * 50, 420 + i * 34, 70 - i * 5, 4), '#f5ecc4', 0.5);
  s += flat(`M1370 205 L${-80} ${120} L${-80} ${330} Z`, '#ffe7a0', 0.08);
  s += outline(`M${W + 20} 260 L1500 250 L1420 270 L1350 330 L1280 360 L1230 420 L${W + 20} 430 Z`, '#3a4358');
  s += flat('M1420 270 L1350 330 L1300 360 L1400 360 L1460 300 Z', '#000', 0.2) + lighthouse(1440, 260);
  s += tuft(1520, 255, '#55704a') + tuft(1580, 258, '#55704a');
  s += rock(120, 840, 220, 120, '#3b4459', R) + rock(1470, 860, 230, 110, '#3b4459', R) + rock(380, 900, 150, 60, '#454e65', R);
  s += line('M10 760 Q120 730 240 770', '#e8f1ff', 5, 0.6) + line('M1300 790 Q1420 760 1560 790', '#e8f1ff', 5, 0.6);
  return s + tuft(80, 730, '#6d7c4a') + tuft(1500, 760, '#6d7c4a');
}

function wreck() {
  const R = rng(6);
  let s = bands(['#1f7480', '#196470', '#14545f', '#0f4450'], { y0: 30, y1: 780 });
  s += rays([350, 900, 1250], R, { op: 0.05 });
  s += floor(790, '#5e6f60', R, { pebble: '#2f3b33', pebbleOp: 0.4 });
  s += place(hull(R), 10, 870, 1.05);
  s += place(anchor(), 1420, 860, 0.9, { rot: -18 }) + line('M1380 680 Q1300 760 1250 860', '#4a535b', 10);
  s += place(barrel(), 1180, 830, 0.8, { rot: 80 }) + place(barrel('#7a5636'), 1540, 820, 0.7);
  s += coral(1300, 820, 90, '#e07b5f', R, { depth: 3, w: 12 }) + fan(560, 830, 70, '#c76a8c', '#8a3f5f');
  for (const x of [640, 1100, 1590]) s += weed(x, 840, 110 + R() * 70, '#4a8a5a', R);
  s += place(fish('#d9c25a'), 1230, 380, 0.7, { flip: true }) + school(12, R, [1100, 150, 300, 140], '#0a333c', 0.4, -1);
  return s + bubbles(8, R, [1350, 250, 200, 350]) + bubbles(5, R, [380, 200, 120, 300]);
}

function glacier() {
  const R = rng(7);
  let s = bands(['#74c6d8', '#58afc8', '#4396b5', '#327f9f'], { y0: 140, y1: 800 });
  s += rays([200, 600, 1000, 1350], R, { op: 0.1 });
  let top = '';
  for (let x = -20; x <= W + 20; x += 80) top += ` L${x + 40} ${110 + R() * 70} L${x + 80} ${60 + R() * 40}`;
  s += outline(`M-20 -20 L-20 80${top} L${W + 40} -20 Z`, '#d6f1fa');
  for (let x = 30; x < W; x += 160 + R() * 80) s += outline(`M${x} ${80 + R() * 30} L${x + 14} ${180 + R() * 90} L${x + 28} ${80 + R() * 30} Z`, '#cdeefa');
  s += ice([[-20, 120], [130, 200], [170, 400], [220, 560], [150, 720], [190, 900], [-20, 900]], { fill: '#b9e3f0', shade: '#7cb9d0', R });
  s += ice([[W + 20, 140], [1470, 230], [1430, 440], [1380, 600], [1450, 760], [1410, 900], [W + 20, 900]], { fill: '#b9e3f0', shade: '#7cb9d0', R });
  s += floor(820, '#9cc3cf', R, { pebble: '#5d8796', pebbleOp: 0.4 });
  s += rock(420, 880, 120, 50, '#b7d4dd', R) + rock(1180, 875, 130, 50, '#b7d4dd', R);
  s += school(12, R, [1050, 280, 260, 140], '#1d5f78', 0.35, -1) + place(fish('#9fb7c8', { belly: '#eef7ff' }), 420, 520, 0.7);
  for (let i = 0; i < 30; i++) s += flat(starPath(R() * W, 200 + R() * 600, 3 + R() * 4, 0.3, 6), '#ffffff', 0.5);
  return s + bubbles(10, R, [280, 300, 160, 400]) + bubbles(10, R, [1180, 300, 160, 400]);
}

function glowBay() {
  const R = rng(8);
  let s = bands(['#10224a', '#0d1c3e', '#0a1733', '#081229'], { y0: 30, y1: 800 });
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 80; i++) {
      const t = i / 80;
      const x = (k ? 1180 : 0) + t * 420;
      const y = 300 + Math.sin(t * Math.PI * 2 + k) * 120 + (R() - 0.5) * 90 + t * 200 * (k ? -1 : 1);
      s += circle(x, y, 1.5 + R() * 3.5, R() > 0.3 ? '#7ff7e8' : '#c79bff', { stroke: false, op: 0.4 + R() * 0.5 });
    }
  }
  s += floor(810, '#13293f', R, { pebble: '#000', pebbleOp: 0.3 });
  s += rock(150, 850, 200, 90, '#1c3449', R) + rock(1460, 860, 220, 90, '#1c3449', R);
  s += glowShroom(90, 820, 120, '#6ff2ff', R) + glowShroom(220, 840, 80, '#ff7ad9', R) + glowShroom(330, 860, 60, '#6ff2ff', R);
  s += glowShroom(1300, 850, 70, '#ff7ad9', R) + glowShroom(1430, 820, 120, '#6ff2ff', R) + glowShroom(1550, 840, 90, '#b98cff', R);
  s += jelly(180, 260, 46, '#b98cff', '#b98cff') + jelly(320, 470, 30, '#6ff2ff', '#6ff2ff') + jelly(1430, 330, 50, '#6ff2ff', '#6ff2ff') + jelly(1270, 560, 28, '#ff9fe0', '#ff9fe0');
  return s;
}

function vents() {
  const R = rng(9);
  let s = bands(['#2c2232', '#251c2b', '#1f1724', '#19121d'], { y0: 30, y1: 780 });
  s += glow(800, 900, 700, '#ff6a2a', 0.025, 5);
  s += floor(780, '#2d2428', R, { pebble: '#000', pebbleOp: 0.35 });
  for (let i = 0; i < 6; i++) s += line(`M${R() * W} ${820 + R() * 60} l${30 + R() * 40} ${-8 + R() * 16} l${20 + R() * 30} ${R() * 10}`, '#ff8a3d', 3, 0.8);
  s += chimney(170, 820, 360, R, -1) + chimney(340, 840, 220, R, -1) + chimney(1300, 830, 260, R) + chimney(1470, 820, 400, R);
  s += tubeWorms(520, 870, 6, R) + tubeWorms(1150, 880, 5, R);
  s += place(crab(), 640, 860, 0.8) + place(crab('#e8d6c8'), 1020, 870, 0.7);
  for (let i = 0; i < 40; i++) s += circle(R() * W, 120 + R() * 600, 1 + R() * 2.5, '#d9c4b8', { stroke: false, op: 0.3 });
  return s;
}

function trench() {
  const R = rng(10);
  let s = bands(['#0d1230', '#0a0e26', '#080b1d', '#050814'], { y0: 0, y1: 820 });
  const wall = (side) => {
    const pts = [];
    for (let y = -20; y <= H + 20; y += 90) pts.push([(side ? W : 0) + (side ? -1 : 1) * (180 + R() * 160 + (y / H) * 60), y]);
    const edge = side ? W + 20 : -20;
    return outline(`M${edge} -20 L${pts.map((p) => p.join(' ')).join(' L')} L${edge} ${H + 20} Z`, '#151b38') +
      pts.slice(1, -1).map(([x, y]) => flat(`M${x} ${y} L${x + (side ? 60 : -60)} ${y + 40} L${x + (side ? 50 : -50)} ${y + 90} Z`, '#232b52', 0.9)).join('');
  };
  s += wall(0) + wall(1);
  for (let i = 0; i < 120; i++) s += circle(R() * W, R() * H, 1 + R() * 2.2, '#dfe6ff', { stroke: false, op: 0.15 + R() * 0.35 });
  s += place(angler(), 1300, 540, 1);
  for (let i = 0; i < 8; i++) s += glow(200 + R() * 200, 200 + R() * 500, 14, '#6ff2ff', 0.18, 3);
  s += jelly(260, 330, 26, '#ff7a8c', '#ff7a8c') + flat(`${waveEdge(850, 10, 200)} L${W + 20} ${H + 20} L-20 ${H + 20} Z`, '#0c1024');
  return s;
}

/** Scene ids match src/crazygames/scenes.js; order is the chapter order. */
export const SCENE_ART = {
  shallows, reef, kelp: kelpForest, tidepools, lighthouse: cove, wreck, glacier, glow: glowBay, vents, trench,
};

export const svgFor = (id) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${SCENE_ART[id]()}</svg>`;

/**
 * 錄影時鐘校正：Playwright 影片開始的時間早於 director 的 t0，差距每次不同。
 * 在影片裡找第一個點擊漣漪（紅圈）真正出現的影格，回傳「影片時間 − 記錄時間」（秒）。
 */
import { execFileSync } from 'node:child_process';

const FPS = 30;
const BOX = 20;

/** 回傳每格在漣漪左上象限的紅色像素數。 */
function redCounts(file, from, duration, x, y) {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-ss', from.toFixed(3), '-i', file, '-t', duration.toFixed(3),
    '-vf', `fps=${FPS},crop=${BOX}:${BOX}:${Math.max(0, x - 25)}:${Math.max(0, y - 25)}`,
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 64 << 20 });
  const size = BOX * BOX * 3;
  const counts = [];
  for (let f = 0; f + size <= buf.length; f += size) {
    let n = 0;
    for (let i = f; i < f + size; i += 3) if (buf[i] > 170 && buf[i] - buf[i + 1] > 70 && buf[i] - buf[i + 2] > 70) n += 1;
    counts.push(n);
  }
  return counts;
}

export function clockOffset(file, click, before = 2.0) {
  const from = Math.max(0, click.t - before);
  const counts = redCounts(file, from, before + 0.6, click.x, click.y);
  const first = counts.findIndex((n) => n > 3);
  if (first < 0) throw new Error(`${file} 找不到 ${click.name} 的漣漪`);
  return from + first / FPS - click.t;
}

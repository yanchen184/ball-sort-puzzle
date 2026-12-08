/**
 * 把 record-acceptance.mjs 的 lobby.webm（從大廳載入完成、第一段字幕前 0.3 秒，截到點卡片後 0.3 秒）與 game.webm 接成 acceptance.mp4。
 * 用法：node vdd/compose-acceptance.mjs <錄影輸出目錄>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { clockOffset } from './calibrate.mjs';
import { compose } from './compose.mjs';

const dir = resolve(process.argv[2]);
const raw = JSON.parse(readFileSync(`${dir}/events.json`, 'utf8')).events;
const firstClick = (page) => raw.find((e) => e.page === page && e.type === 'click' && e.x >= 40 && e.y >= 40);
const offsets = {
  lobby: clockOffset(`${dir}/lobby.webm`, firstClick('lobby')),
  game: clockOffset(`${dir}/game.webm`, firstClick('game')),
};
const events = raw.map((e) => ({ ...e, t: Number((e.t + offsets[e.page]).toFixed(3)) }));
const of = (page) => events.filter((e) => e.page === page);
const handoff = of('lobby').find((e) => e.type === 'handoff').t;
const captions = (page) => of(page).filter((e) => e.type === 'caption');
const lobbyStart = Math.max(0, captions('lobby')[0].t - 0.3);
const segments = [
  { file: 'lobby.webm', from: lobbyStart, to: handoff + 0.3, captions: captions('lobby') },
  { file: 'game.webm', from: 0, to: of('game').at(-1).t + 0.5, captions: captions('game') },
];
const result = compose({ workDir: dir, out: 'acceptance.mp4', segments });
const clicks = events.filter((e) => e.type === 'click').map((e) => ({
  name: e.name,
  x: e.x,
  y: e.y,
  inView: e.inView,
  at: Number((e.page === 'lobby' ? e.t - lobbyStart : segments[0].to - lobbyStart + e.t).toFixed(3)),
}));
writeFileSync(`${dir}/timeline.json`, `${JSON.stringify({ ...result, offsets, clicks }, null, 2)}\n`);
console.log(`時鐘校正 lobby ${offsets.lobby.toFixed(3)}s、game ${offsets.game.toFixed(3)}s`);
console.log(`acceptance.mp4 ${result.duration.toFixed(2)}s, 字幕 ${result.timeline.length} 段, 點擊 ${clicks.length} 次, 畫面外點擊 ${clicks.filter((c) => !c.inView).length}`);

/**
 * 把 record-promo.mjs 的錄影剪成約 60 秒宣傳片 promo.mp4：標題卡 → 大廳登入與點卡片 → 遊戲全程 → 結尾卡。
 * 遊戲段從「已登入」那一刻開始，不放載入畫面。字幕以 events.json 的 mark 定時。
 * 用法：node vdd/compose-promo.mjs <錄影輸出目錄>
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
const find = (page, type, name) => {
  const hit = events.find((e) => e.page === page && e.type === type && e.name === name);
  if (!hit) throw new Error(`缺少 ${page} ${type} ${name}`);
  return hit.t;
};
const firstTube = events.find((e) => e.page === 'game' && e.type === 'click' && e.name.startsWith('tube-')).t;

const lobbyFrom = find('lobby', 'click', 'login-link') - 0.5;
const lobbyTo = find('lobby', 'click', 'play-ball-sort') + 0.3;
const gameFrom = find('game', 'mark', 'game-ready') - 0.1;
const gameTo = find('game', 'mark', 'end') + 0.3;

const segments = [
  { card: { title: '倒球', sub: '把同色的球倒進同一根試管' }, duration: 3.5 },
  {
    file: 'lobby.webm',
    from: lobbyFrom,
    to: lobbyTo,
    captions: [
      { t: lobbyFrom, text: '在遊戲大廳登入一次', sub: 'game.yanchen.app（帳號已遮蓋）' },
      { t: find('lobby', 'mark', 'lobby-card') - 0.6, text: '點「倒球」，直接開玩' },
    ],
  },
  {
    file: 'game.webm',
    from: gameFrom,
    to: gameTo,
    captions: [
      { t: gameFrom, text: '帳號自動帶進來，不用再登入' },
      { t: find('game', 'mark', 'hard-start'), text: '難度一路往上，困難局 13 根試管' },
      { t: firstTube - 0.3, text: '點一根、再點一根，球就倒過去', sub: '同色才能疊，每管最多 4 顆' },
      { t: find('game', 'mark', 'beginner-start'), text: '換入門局，從頭玩到完' },
      { t: find('game', 'mark', 'hint'), text: '卡住了？按「提示」' },
      { t: find('game', 'mark', 'undo'), text: '倒錯了，復原一步' },
      { t: find('game', 'mark', 'solve'), text: '一管一管，排成同色' },
      { t: find('game', 'mark', 'solved'), text: '完成！步數與時間存到伺服器' },
      { t: find('game', 'mark', 'stats'), text: '戰績跟著大廳帳號走' },
    ],
  },
  { card: { title: '倒球', sub: 'game.yanchen.app → 倒球' }, duration: 4 },
];

const result = compose({ workDir: dir, out: 'promo.mp4', segments });
const lobbyAt = segments[0].duration;
const gameAt = lobbyAt + (lobbyTo - lobbyFrom);
const clicks = events.filter((e) => e.type === 'click').map((e) => ({
  name: e.name,
  x: e.x,
  y: e.y,
  inView: e.inView,
  at: Number((e.page === 'lobby' ? lobbyAt + e.t - lobbyFrom : gameAt + e.t - gameFrom).toFixed(3)),
})).filter((c) => c.at >= 0);
writeFileSync(`${dir}/timeline.json`, `${JSON.stringify({ ...result, offsets, clicks }, null, 2)}\n`);
console.log(`時鐘校正 lobby ${offsets.lobby.toFixed(3)}s、game ${offsets.game.toFixed(3)}s`);
console.log(`promo.mp4 ${result.duration.toFixed(2)}s, 字幕 ${result.timeline.filter((x) => x.caption).length} 段, 點擊 ${clicks.length} 次, 畫面外點擊 ${clicks.filter((c) => !c.inView).length}`);

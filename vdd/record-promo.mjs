/**
 * 宣傳片錄影：正式環境登入大廳 → 開倒球 → 困難盤面走幾步 → 入門局用提示、復原、一路解到結算 → 戰績更新。
 * 用法：node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON vdd/record-promo.mjs <帳號檔> <輸出目錄>
 * 輸出：lobby.webm、game.webm、events.json（type=mark 為剪輯用的時間點，秒，以各自影片開頭為 0）。
 */
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { chromium, expect } from '@playwright/test';
import { canMove } from '../src/utils/gameUtils.js';
import { solve } from '../tests/lobby/solver.mjs';
import { GAME, LOBBY, director, findLeaks, loadAccount, prepareContext } from './lib.mjs';

const [accountPath, OUT] = process.argv.slice(2);
if (!accountPath || !OUT) throw new Error('用法：record-promo.mjs <帳號檔> <輸出目錄>');
mkdirSync(OUT, { recursive: true });
const account = loadAccount(accountPath, 'a');
const secrets = [account.name, account.email];
const SIZE = { width: 1280, height: 800 };
const DWELL = 300;

const events = [];
const leaks = [];
const summary = {};
const checkLeaks = async (page, stage) => {
  const found = await findLeaks(page, secrets);
  if (found.length) leaks.push({ stage, elements: found });
};
const moveCount = async (game) => Number((await game.getByTestId('lobby-moves').textContent()).match(/\d+/)[0]);

async function pour(d, { from, to }) {
  const game = d.page;
  const before = await moveCount(game);
  await d.click(game.getByTestId(`lobby-tube-${from}`), `tube-${from}`, { dwell: DWELL });
  const response = game.waitForResponse((res) => res.url().endsWith('/api/puzzles/current/moves'));
  await d.click(game.getByTestId(`lobby-tube-${to}`), `tube-${to}`, { dwell: DWELL });
  const res = await response;
  expect(res.status()).toBe(200);
  await expect(game.getByTestId('lobby-moves')).toHaveText(String(before + 1));
  return (await res.json()).puzzle.tubes;
}

async function startLevel(d, level) {
  const game = d.page;
  await d.click(game.getByTestId('lobby-difficulty'), `difficulty-${level}`, { dwell: 350 });
  await game.getByTestId('lobby-difficulty').selectOption(level);
  await d.pause(350);
  const started = game.waitForResponse((res) => res.url().endsWith('/api/puzzles') && res.request().method() === 'POST');
  await d.click(game.getByTestId('lobby-new-game'), `new-game-${level}`, { dwell: 350 });
  const opening = await (await started).json();
  await expect(game.getByTestId('lobby-board')).toHaveAttribute('data-puzzle-status', 'playing');
  return opening.puzzle;
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir: OUT, size: SIZE }, locale: 'zh-TW' });
await prepareContext(context);
let failure = null;
let lobbyPage;
let gamePage;

try {
  lobbyPage = await context.newPage();
  const lobby = director(lobbyPage, events, 'lobby');
  await lobbyPage.goto(`${LOBBY}/`);
  await expect(lobbyPage.locator('#grid .card').first()).toBeVisible();
  await lobby.click(lobbyPage.locator('#login-link'), 'login-link');
  const form = lobbyPage.locator('#form-login');
  await expect(form).toBeVisible();
  await form.locator('input[name=email]').fill(account.email);
  await form.locator('input[name=password]').fill(account.password);
  await checkLeaks(lobbyPage, 'login-filled');
  const signedIn = lobbyPage.waitForResponse((res) => res.url().includes('/api/auth/'));
  await lobby.click(form.locator('button[type=submit]'), 'login-submit', { dwell: 250 });
  expect((await signedIn).ok()).toBe(true);
  await lobbyPage.waitForURL((url) => url.origin === LOBBY && !url.pathname.startsWith('/login'));
  await expect(lobbyPage.locator('#account-name')).toHaveText(account.name);
  await checkLeaks(lobbyPage, 'lobby-signed-in');
  const card = lobbyPage.locator('.card[data-id="ball-sort"]');
  await card.scrollIntoViewIfNeeded();
  await lobby.pause(600);
  lobby.log('mark', { name: 'lobby-card' });
  await lobby.pause(1400);
  const popupPromise = context.waitForEvent('page');
  await lobby.click(card.locator('a.btn-play'), 'play-ball-sort');
  gamePage = await popupPromise;

  const game = director(gamePage, events, 'game');
  await expect(gamePage.getByTestId('lobby-puzzle')).toHaveAttribute('data-status', 'signed-in', { timeout: 20000 });
  game.log('mark', { name: 'game-ready' });
  await checkLeaks(gamePage, 'game-signed-in');
  const statsBefore = await gamePage.getByTestId('lobby-stats').textContent();
  const solvedBefore = Number(statsBefore.match(/完成 (\d+) 局/)[1]);
  await game.pause(2000);

  game.log('mark', { name: 'hard-start' });
  const hard = await startLevel(game, 'HARD');
  game.log('mark', { name: 'hard-board' });
  await game.pause(2000);
  summary.hard = { tubes: hard.tubes.length, par: hard.par };
  for (const move of solve(hard.tubes).slice(0, 4)) {
    await pour(game, move);
    await game.pause(400);
  }
  game.log('mark', { name: 'hard-end' });
  await game.pause(600);

  game.log('mark', { name: 'beginner-start' });
  const beginner = await startLevel(game, 'BEGINNER');
  const moves = solve(beginner.tubes);
  summary.beginner = { id: beginner.id, par: beginner.par, solverMoves: moves.length };
  game.log('mark', { name: 'beginner-board' });
  await game.pause(1500);
  let tubes = await pour(game, moves[0]);
  await game.pause(300);

  game.log('mark', { name: 'hint' });
  await game.click(gamePage.getByTestId('lobby-hint'), 'hint', { dwell: DWELL });
  await game.pause(2200);

  const detour = tubes.flatMap((_, from) => tubes.map((__, to) => ({ from, to })))
    .find(({ from, to }) => from !== to && canMove(tubes, from, to) && !(from === moves[1].from && to === moves[1].to));
  game.log('mark', { name: 'undo' });
  await pour(game, detour);
  await game.pause(300);
  const undone = gamePage.waitForResponse((res) => res.url().includes('/api/puzzles/current/'));
  await game.click(gamePage.getByTestId('lobby-undo'), 'undo', { dwell: DWELL });
  expect((await undone).status()).toBe(200);
  await expect(gamePage.getByTestId('lobby-moves')).toHaveText('1');
  await game.pause(700);

  game.log('mark', { name: 'solve' });
  for (const move of moves.slice(1)) {
    tubes = await pour(game, move);
    await game.pause(260);
  }
  await expect(gamePage.getByTestId('result-dialog')).toBeVisible();
  game.log('mark', { name: 'solved' });
  summary.result = await gamePage.getByTestId('lobby-result').textContent();
  summary.resultMoves = await gamePage.getByTestId('result-moves').textContent();
  await checkLeaks(gamePage, 'solved');
  await game.pause(3600);

  await game.click(gamePage.getByTestId('result-next'), 'result-next', { dwell: 400 });
  await expect(gamePage.getByTestId('lobby-stats')).toContainText(`完成 ${solvedBefore + 1} 局`);
  await gamePage.getByTestId('lobby-stats').evaluate((el) => { el.style.outline = '3px solid #ff3b30'; el.style.outlineOffset = '4px'; });
  game.log('mark', { name: 'stats' });
  summary.statsAfter = (await gamePage.getByTestId('lobby-stats').textContent()).replace(/｜.*/, '');
  await game.pause(3400);
  game.log('mark', { name: 'end' });
  await game.pause(300);
} catch (error) {
  failure = error.message.split('\n')[0];
} finally {
  await context.close();
  await browser.close();
}

const save = async (page, name) => {
  if (!page) return null;
  const path = await page.video().path();
  renameSync(path, `${OUT}/${name}.webm`);
  return `${name}.webm`;
};
const files = { lobby: await save(lobbyPage, 'lobby'), game: await save(gamePage, 'game') };
writeFileSync(`${OUT}/events.json`, `${JSON.stringify({ at: new Date().toISOString(), size: SIZE, files, summary, leaks, failure, events }, null, 2)}\n`);
console.log(JSON.stringify({ files, summary, leaks, failure, events: events.length }, null, 2));
process.exit(failure || leaks.length ? 1 : 0);

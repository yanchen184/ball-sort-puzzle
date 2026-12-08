/**
 * 驗收片錄影：正式環境 game.yanchen.app 登入 → 點倒球卡片 → 玩完一局入門到結算 → 登出。
 * 用法：node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON vdd/record-acceptance.mjs <帳號檔> <輸出目錄>
 * 輸出：lobby.webm、game.webm、events.json（字幕與點擊時間，秒，以各自影片開頭為 0）。
 */
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { chromium, expect } from '@playwright/test';
import { canMove } from '../src/utils/gameUtils.js';
import { solve } from '../tests/lobby/solver.mjs';
import { GAME, LOBBY, director, findLeaks, loadAccount, prepareContext } from './lib.mjs';

const [accountPath, OUT] = process.argv.slice(2);
if (!accountPath || !OUT) throw new Error('用法：record-acceptance.mjs <帳號檔> <輸出目錄>');
mkdirSync(OUT, { recursive: true });
const account = loadAccount(accountPath, 'a');
const secrets = [account.name, account.email];
const SIZE = { width: 1280, height: 800 };

const events = [];
const leaks = [];
const checkLeaks = async (page, stage) => {
  const found = await findLeaks(page, secrets);
  if (found.length) leaks.push({ stage, elements: found });
};

const moveCount = async (game) => Number((await game.getByTestId('lobby-moves').textContent()).match(/\d+/)[0]);

async function pour(d, { from, to }) {
  const game = d.page;
  const before = await moveCount(game);
  await d.click(game.getByTestId(`lobby-tube-${from}`), `tube-${from}`, { dwell: 480 });
  const response = game.waitForResponse((res) => res.url().endsWith('/api/puzzles/current/moves'));
  await d.click(game.getByTestId(`lobby-tube-${to}`), `tube-${to}`, { dwell: 480 });
  const res = await response;
  expect(res.status()).toBe(200);
  await expect(game.getByTestId('lobby-moves')).toHaveText(String(before + 1));
  return (await res.json()).puzzle.tubes;
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir: OUT, size: SIZE }, locale: 'zh-TW' });
await prepareContext(context);
const created = new Map();
context.on('page', (p) => created.set(p, Date.now()));
let failure = null;
let lobbyPage;
let gamePage;
const summary = {};

try {
  lobbyPage = await context.newPage();
  const lobby = director(lobbyPage, events, 'lobby');
  await lobbyPage.goto(`${LOBBY}/`);
  await expect(lobbyPage.locator('#grid .card').first()).toBeVisible();
  await lobby.caption('倒球驗收：從遊戲大廳開始', 'game.yanchen.app');
  await lobby.pause(2200);

  await lobby.caption('步驟 1／6：登入大廳', '帳號欄位已遮蓋');
  await lobby.click(lobbyPage.locator('#login-link'), 'login-link');
  const form = lobbyPage.locator('#form-login');
  await expect(form).toBeVisible();
  await checkLeaks(lobbyPage, 'login-form');
  await lobby.click(form.locator('input[name=email]'), 'email', { dwell: 400 });
  await form.locator('input[name=email]').fill(account.email);
  await lobby.click(form.locator('input[name=password]'), 'password', { dwell: 400 });
  await form.locator('input[name=password]').fill(account.password);
  await checkLeaks(lobbyPage, 'login-filled');
  const signedIn = lobbyPage.waitForResponse((res) => res.url().includes('/api/auth/'));
  await lobby.click(form.locator('button[type=submit]'), 'login-submit');
  expect((await signedIn).ok()).toBe(true);
  await lobbyPage.waitForURL((url) => url.origin === LOBBY && !url.pathname.startsWith('/login'));
  await expect(lobbyPage.locator('#account-name')).toHaveText(account.name);
  await lobby.caption('步驟 1／6：登入大廳', '右上角顯示已登入（名稱已遮蓋）');
  await checkLeaks(lobbyPage, 'lobby-signed-in');
  await lobby.pause(1800);

  await lobby.caption('步驟 2／6：在大廳點「倒球」卡片');
  const card = lobbyPage.locator('.card[data-id="ball-sort"]');
  await card.scrollIntoViewIfNeeded();
  await lobby.pause(1200);
  const playLink = card.locator('a.btn-play');
  await expect(playLink).toHaveAttribute('href', GAME);
  const popupPromise = context.waitForEvent('page');
  await lobby.click(playLink, 'play-ball-sort');
  lobby.log('handoff');
  gamePage = await popupPromise;

  const game = director(gamePage, events, 'game');
  game.log('created-offset', { ms: Date.now() - created.get(gamePage) });
  await gamePage.waitForLoadState('domcontentloaded');
  game.log('domcontentloaded');
  await expect(gamePage.getByTestId('lobby-puzzle')).toHaveAttribute('data-status', 'signed-in', { timeout: 20000 });
  game.log('signed-in');
  const nameInput = gamePage.getByTestId('lobby-player-name');
  await expect(nameInput).toHaveValue(account.name);
  await expect(nameInput).toHaveAttribute('readonly', '');
  await game.caption('步驟 3／6：倒球自動沿用大廳帳號', '玩家名稱唯讀（已遮蓋），不必再登入');
  await checkLeaks(gamePage, 'game-signed-in');
  const statsBefore = await gamePage.getByTestId('lobby-stats').textContent();
  const solvedBefore = Number(statsBefore.match(/完成 (\d+) 局/)[1]);
  await game.pause(2600);

  await game.caption('步驟 4／6：難度選「入門」，開一局新的');
  await game.click(gamePage.getByTestId('lobby-difficulty'), 'difficulty', { dwell: 500 });
  await gamePage.getByTestId('lobby-difficulty').selectOption('BEGINNER');
  await game.pause(500);
  const started = gamePage.waitForResponse((res) => res.url().endsWith('/api/puzzles') && res.request().method() === 'POST');
  await game.click(gamePage.getByTestId('lobby-new-game'), 'new-game');
  const opening = await (await started).json();
  await expect(gamePage.getByTestId('lobby-board')).toHaveAttribute('data-puzzle-status', 'playing');
  await checkLeaks(gamePage, 'puzzle-started');
  await game.pause(1500);

  const moves = solve(opening.puzzle.tubes);
  summary.puzzleId = opening.puzzle.id;
  summary.par = opening.puzzle.par;
  summary.solverMoves = moves.length;

  await game.caption('步驟 5／6：點來源管、再點目標管，把球倒過去', '同色才能疊，每管最多 4 顆');
  let tubes = await pour(game, moves[0]);
  await game.pause(600);

  await game.caption('步驟 5／6：按「提示」，畫面標出建議的一步');
  await game.click(gamePage.getByTestId('lobby-hint'), 'hint');
  await game.pause(2200);

  const detour = tubes.flatMap((_, from) => tubes.map((__, to) => ({ from, to })))
    .find(({ from, to }) => from !== to && canMove(tubes, from, to) && !(from === moves[1].from && to === moves[1].to));
  await game.caption('步驟 5／6：倒錯了可以「復原一步」');
  await pour(game, detour);
  await game.pause(500);
  const undone = gamePage.waitForResponse((res) => res.url().includes('/api/puzzles/current/'));
  await game.click(gamePage.getByTestId('lobby-undo'), 'undo');
  expect((await undone).status()).toBe(200);
  await expect(gamePage.getByTestId('lobby-moves')).toHaveText('1');
  await game.pause(1200);

  await game.caption('步驟 5／6：照解法把每一管排成同色');
  for (const move of moves.slice(1)) {
    tubes = await pour(game, move);
    await game.pause(350);
  }
  await expect(gamePage.getByTestId('lobby-board')).toHaveAttribute('data-puzzle-status', 'solved');
  await expect(gamePage.getByTestId('result-dialog')).toBeVisible();
  summary.result = await gamePage.getByTestId('lobby-result').textContent();
  summary.resultMoves = await gamePage.getByTestId('result-moves').textContent();
  await game.caption(`步驟 6／6：完成！結算 ${summary.resultMoves} 步`, '伺服器記下這一局的步數與時間');
  await checkLeaks(gamePage, 'solved');
  await game.pause(3200);

  await game.click(gamePage.getByTestId('result-next'), 'result-next');
  await expect(gamePage.getByTestId('lobby-stats')).toContainText(`完成 ${solvedBefore + 1} 局`);
  summary.statsAfter = (await gamePage.getByTestId('lobby-stats').textContent()).replace(/｜.*/, '');
  await game.caption(`戰績更新：完成 ${solvedBefore} → ${solvedBefore + 1} 局`);
  await gamePage.getByTestId('lobby-stats').evaluate((el) => { el.style.outline = '3px solid #ff3b30'; el.style.outlineOffset = '4px'; });
  await game.pause(2600);
  await gamePage.getByTestId('lobby-stats').evaluate((el) => { el.style.outline = ''; });

  await game.caption('最後：登出');
  await game.click(gamePage.getByTestId('lobby-logout-button'), 'logout');
  await expect(gamePage.getByTestId('lobby-puzzle')).toHaveAttribute('data-status', 'signed-out');
  await game.caption('已登出，回到未登入狀態');
  await game.pause(2200);
  await game.caption('');
  await game.pause(400);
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

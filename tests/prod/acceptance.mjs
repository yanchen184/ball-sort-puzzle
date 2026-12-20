/**
 * 正式環境驗收：大廳登入 → 進倒球 → 身分正確 → 大廳模式連解 3 關 → 本機模式解 1 關 → 登出大廳。
 * 用法：LIVE_ACCOUNTS_FILE=<帳號檔> node tests/prod/acceptance.mjs <截圖目錄>
 *   LIVE_ACCOUNTS_FILE  JSON 帳號檔 { "a": { "name", "email", "password" }, ... }，放在 repo 外；不註冊新帳號
 *   ACCOUNT_KEY         帳號檔裡用哪一個鍵（預設 a）
 *   BROWSERS            逗號分隔：chromium,firefox,webkit（預設三種都跑）
 *   ENTRY=card          從大廳卡片「開始遊戲」進入（預設）；ENTRY=direct 直接開遊戲網址
 * 換頁時被瀏覽器中斷的請求（ERR_ABORTED 等）另計 abortedByNavigation，不算失敗。
 * 每種瀏覽器跑 1440 與 390 兩個寬度。截圖遮蓋帳號欄位；acceptance.json 不記名稱與 email。
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium, firefox, webkit, expect } from '@playwright/test';
import { solve } from '../lobby/solver.mjs';

const LOBBY = 'https://game.yanchen.app';
const GAME = 'https://ballsort.yanchen.app/';
const ENTRY = process.env.ENTRY ?? 'card';
const OUT = process.argv[2];
const ENGINES = { chromium, firefox, webkit };
const BROWSERS = (process.env.BROWSERS ?? 'chromium,firefox,webkit').split(',').map((name) => name.trim());
const LOBBY_LEVELS = ['BEGINNER', 'EASY', 'MEDIUM'];
const LOCAL_LEVEL = 'BEGINNER';
const MASK_COLOR = '#2b2b2b';

if (!OUT) throw new Error('請指定截圖目錄');
if (!process.env.LIVE_ACCOUNTS_FILE) throw new Error('請設定 LIVE_ACCOUNTS_FILE（既有大廳帳號檔，不註冊新帳號）');
const user = JSON.parse(readFileSync(process.env.LIVE_ACCOUNTS_FILE, 'utf8'))[process.env.ACCOUNT_KEY ?? 'a'];
if (!user?.email || !user?.password || !user?.name) throw new Error('帳號檔缺 name／email／password');
for (const name of BROWSERS) if (!ENGINES[name]) throw new Error(`不支援的瀏覽器：${name}`);

const viewportsFor = (browserName) => [
  { label: 'desktop-1440', viewport: { width: 1440, height: 900 } },
  {
    label: 'mobile-390',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    ...(browserName === 'firefox' ? {} : { isMobile: true }),
  },
];

const accountMasks = (page) => [
  page.locator('#account-name'),
  page.locator('#account-button'),
  page.getByTestId('lobby-player-name'),
];

async function shot(page, dir, name) {
  await page.waitForTimeout(400);
  const path = `${dir}/${name}.png`;
  await page.screenshot({ path, fullPage: true, mask: accountMasks(page), maskColor: MASK_COLOR });
  return path;
}

async function signInOnLobby(page) {
  await page.goto(`${LOBBY}/`);
  await expect(page.locator('#grid .card').first()).toBeVisible();
  await page.locator('#login-link').click();
  const form = page.locator('#form-login');
  await form.locator('input[name=email]').fill(user.email);
  await form.locator('input[name=password]').fill(user.password);
  const response = page.waitForResponse((res) => res.url().includes('/api/auth/'));
  await form.locator('button[type=submit]').click();
  const res = await response;
  if (!res.ok()) throw new Error(`大廳登入 ${res.status()}`);
  await page.waitForURL((url) => url.origin === LOBBY && !url.pathname.startsWith('/login'));
  await expect(page.locator('#account-name')).toHaveText(user.name);
}

async function openGame(page) {
  if (ENTRY === 'direct') {
    await page.goto(GAME);
    return page;
  }
  const playLink = page.locator('.card[data-id="ball-sort"] a.btn-play');
  await expect(playLink).toHaveAttribute('href', GAME);
  const [popup] = await Promise.all([page.context().waitForEvent('page'), playLink.click()]);
  await popup.waitForLoadState();
  return popup;
}

async function pourViaUi(game, { from, to }) {
  const before = Number(await game.getByTestId('lobby-moves').textContent());
  await game.getByTestId(`lobby-tube-${from}`).click();
  const response = game.waitForResponse((res) => res.url().endsWith('/api/puzzles/current/moves'));
  await game.getByTestId(`lobby-tube-${to}`).click();
  expect((await response).status()).toBe(200);
  await expect(game.getByTestId('lobby-moves')).toHaveText(String(before + 1));
}

const solvedCount = async (game) =>
  Number((await game.getByTestId('lobby-stats').textContent()).match(/完成 (\d+) 局/)[1]);

const noHorizontalScroll = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/** 大廳模式：選難度 → 開局 → 照解法點管子 → 結算對話框。下一關先在遊玩中改難度，再按結算的「新題目」。 */
async function playLobbyLevels(game, dir, label) {
  const levels = [];
  await game.getByTestId('lobby-difficulty').selectOption(LOBBY_LEVELS[0]);
  let started = game.waitForResponse((res) => res.url().endsWith('/api/puzzles') && res.request().method() === 'POST');
  await game.getByTestId('lobby-new-game').click();
  for (let i = 0; i < LOBBY_LEVELS.length; i += 1) {
    const level = LOBBY_LEVELS[i];
    const opening = await (await started).json();
    expect(opening.puzzle.difficulty).toBe(level);
    await expect(game.getByTestId('lobby-board')).toHaveAttribute('data-puzzle-status', 'playing');
    const solvedBefore = await solvedCount(game);
    const shots = [await shot(game, dir, `${label}-lobby-${i + 1}-${level}-playing`)];
    const next = LOBBY_LEVELS[i + 1];
    if (next) await game.getByTestId('lobby-difficulty').selectOption(next);
    const moves = solve(opening.puzzle.tubes);
    for (const move of moves) await pourViaUi(game, move);
    await expect(game.getByTestId('lobby-board')).toHaveAttribute('data-puzzle-status', 'solved');
    await expect(game.getByTestId('result-dialog')).toBeVisible();
    await expect(game.getByTestId('lobby-stats')).toContainText(`完成 ${solvedBefore + 1} 局`);
    shots.push(await shot(game, dir, `${label}-lobby-${i + 1}-${level}-result`));
    levels.push({
      level,
      moves: moves.length,
      par: opening.puzzle.par ?? null,
      resultMoves: Number(await game.getByTestId('result-moves').textContent()),
      solvedBefore,
      solvedAfter: solvedBefore + 1,
      noHorizontalScroll: await noHorizontalScroll(game),
      screenshots: shots,
    });
    if (next) {
      started = game.waitForResponse((res) => res.url().endsWith('/api/puzzles') && res.request().method() === 'POST');
    }
    await game.getByTestId('result-next').click();
    if (!next) await game.getByTestId('lobby-board').waitFor();
  }
  return levels;
}

const readLocalTubes = (game) =>
  game.$$eval('[data-testid^="tube-"]', (tubes) =>
    tubes
      .sort((a, b) => Number(a.dataset.testid.slice(5)) - Number(b.dataset.testid.slice(5)))
      .map((tube) => [...tube.querySelectorAll('.ball')].map((ball) => getComputedStyle(ball).backgroundColor)),
  );

/** 本機模式：切到 #local，選入門，從 DOM 讀盤面求解，點完看結算對話框。 */
async function playLocalLevel(game, dir, label) {
  await game.getByTestId('mode-local').click();
  const resume = game.getByTestId('resume-no');
  if (await resume.isVisible().catch(() => false)) await resume.click();
  await expect(game.getByTestId('difficulty')).toBeVisible();
  await game.getByTestId('difficulty').selectOption(LOCAL_LEVEL);
  const confirm = game.getByTestId('difficulty-confirm');
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await expect(game.locator('[data-testid^="tube-"]')).toHaveCount(7);
  const shots = [await shot(game, dir, `${label}-local-playing`)];
  const moves = solve(await readLocalTubes(game));
  for (const { from, to } of moves) {
    await game.getByTestId(`tube-${from}`).click();
    await game.getByTestId(`tube-${to}`).click();
  }
  await expect(game.getByTestId('result-dialog')).toBeVisible();
  shots.push(await shot(game, dir, `${label}-local-result`));
  const result = {
    level: LOCAL_LEVEL,
    moves: moves.length,
    resultMoves: Number(await game.getByTestId('result-moves').textContent()),
    noHorizontalScroll: await noHorizontalScroll(game),
    screenshots: shots,
  };
  await game.getByTestId('result-next').click();
  await game.getByTestId('mode-lobby').click();
  await expect(game.getByTestId('lobby-puzzle')).toHaveAttribute('data-status', 'signed-in', { timeout: 20000 });
  return result;
}

function watchPage(page, sink) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') sink.consoleErrors.push(`${page.url()} ${msg.text()}`.slice(0, 300));
  });
  page.on('pageerror', (error) => sink.consoleErrors.push(`pageerror ${error.message}`.slice(0, 300)));
  page.on('requestfailed', (req) => {
    const entry = `${req.method()} ${req.url()} ${req.failure()?.errorText}`;
    if (/ERR_ABORTED|NS_BINDING_ABORTED|cancelled/i.test(entry)) sink.abortedRequests.push(entry);
    else sink.failedRequests.push(entry);
  });
  page.on('response', (res) => {
    if (res.status() >= 500) sink.failedRequests.push(`${res.status()} ${res.url()}`);
  });
}

async function runViewport(browser, browserName, { label, ...contextOptions }, dir) {
  const context = await browser.newContext(contextOptions);
  const sink = { consoleErrors: [], failedRequests: [], abortedRequests: [] };
  context.on('page', (p) => watchPage(p, sink));
  const page = await context.newPage();
  const result = { browser: browserName, label, entry: ENTRY, steps: {} };
  const step = async (name, fn) => {
    try {
      result.steps[name] = { ok: true, ...(await fn()) };
    } catch (error) {
      result.steps[name] = { ok: false, error: error.message.split('\n')[0] };
      throw error;
    }
  };

  try {
    await step('lobbySignIn', async () => {
      await signInOnLobby(page);
      await page.locator('.card[data-id="ball-sort"]').scrollIntoViewIfNeeded();
      return { screenshot: await shot(page, dir, `${label}-01-lobby-signed-in`) };
    });

    let game;
    await step('openGame', async () => {
      game = await openGame(page);
      await expect(game).toHaveURL(new RegExp(`^${GAME}`));
      await expect(game.getByTestId('lobby-puzzle')).toHaveAttribute('data-status', 'signed-in', { timeout: 20000 });
      const rootChildren = await game.evaluate(() => document.getElementById('root')?.childElementCount ?? 0);
      expect(rootChildren).toBeGreaterThan(0);
      return { url: game.url(), notBlank: rootChildren > 0 };
    });

    await step('identity', async () => {
      const nameInput = game.getByTestId('lobby-player-name');
      await expect(nameInput).toHaveValue(user.name);
      await expect(nameInput).toHaveAttribute('readonly', '');
      return { nameMatchesLobby: true, readOnly: true, screenshot: await shot(game, dir, `${label}-02-game-signed-in`) };
    });

    await step('lobbyLevels', async () => ({ levels: await playLobbyLevels(game, dir, label) }));
    await step('localLevel', async () => playLocalLevel(game, dir, label));

    await step('logout', async () => {
      const dialog = game.getByTestId('result-dialog');
      if (await dialog.isVisible().catch(() => false)) await game.getByTestId('result-next').click();
      await game.getByTestId('lobby-logout-button').click();
      await expect(game.getByTestId('lobby-puzzle')).toHaveAttribute('data-status', 'signed-out');
      const gameShot = await shot(game, dir, `${label}-05-game-signed-out`);
      await page.goto(`${LOBBY}/`);
      await expect(page.locator('#login-link')).toBeVisible();
      const session = await page.evaluate(async () => (await fetch('/api/session', { credentials: 'same-origin' })).json());
      expect(session.user ?? null).toBeNull();
      return { lobbySignedOut: true, screenshots: [gameShot, await shot(page, dir, `${label}-06-lobby-signed-out`)] };
    });
  } catch (error) {
    result.error = error.message.split('\n')[0];
  } finally {
    await context.close();
  }
  result.consoleErrors = sink.consoleErrors;
  result.failedRequests = sink.failedRequests;
  result.abortedByNavigation = sink.abortedRequests.length;
  return result;
}

const results = [];
let failed = false;
for (const browserName of BROWSERS) {
  const dir = `${OUT}/${browserName}`;
  mkdirSync(dir, { recursive: true });
  const browser = await ENGINES[browserName].launch();
  try {
    for (const viewport of viewportsFor(browserName)) {
      const result = await runViewport(browser, browserName, viewport, dir);
      if (result.error) failed = true;
      results.push(result);
      console.log(`${browserName} ${viewport.label}: ${result.error ? `FAIL ${result.error}` : 'PASS'}，console 錯誤 ${result.consoleErrors.length}，失敗請求 ${result.failedRequests.length}`);
    }
  } finally {
    await browser.close();
  }
}

const deployed = await (await fetch(`${GAME}version.txt`)).text();
writeFileSync(
  `${OUT}/acceptance.json`,
  `${JSON.stringify({ entry: ENTRY, deployedCommit: deployed.trim(), at: new Date().toISOString(), results }, null, 2)}\n`,
);
process.exit(failed ? 1 : 0);

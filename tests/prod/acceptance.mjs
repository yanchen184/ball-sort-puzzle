/**
 * 正式環境驗收：game.yanchen.app 註冊 → 進倒球 → 身分正確 → 從畫面玩完一局入門 → 登出大廳。
 * 用法：node tests/prod/acceptance.mjs <截圖目錄>
 *   ENTRY=card   從大廳卡片「開始遊戲」進入（卡片須為可遊玩）
 *   ENTRY=direct 直接開 https://ballsort.yanchen.app/（預設）
 *   PROD_EMAIL / PROD_NAME / PROD_PASSWORD 指定既有大廳帳號；沒指定就註冊一個新帳號。
 * 兩個寬度（1440、390）共用同一個帳號；帳號 email 與結果寫到 <截圖目錄>/acceptance.json。
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, expect } from '@playwright/test';
import { solve } from '../lobby/solver.mjs';

const LOBBY = 'https://game.yanchen.app';
const GAME = 'https://ballsort.yanchen.app/';
const ENTRY = process.env.ENTRY ?? 'direct';
const OUT = process.argv[2];
const PASSWORD = process.env.PROD_PASSWORD ?? `Test-${randomUUID()}`;
if (process.env.PROD_EMAIL && !process.env.PROD_PASSWORD) throw new Error('指定 PROD_EMAIL 時必須一併設定 PROD_PASSWORD');
const RUN = Date.now().toString(36);
const VIEWPORTS = [
  { label: 'desktop-1440', viewport: { width: 1440, height: 900 } },
  { label: 'mobile-390', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];

if (!OUT) throw new Error('請指定截圖目錄');
mkdirSync(OUT, { recursive: true });

const shot = async (page, name) => {
  await page.waitForTimeout(400);
  const path = `${OUT}/${name}.png`;
  await page.screenshot({ path, fullPage: true });
  return path;
};

async function signInOnLobby(page, user, register) {
  await page.goto(`${LOBBY}/`);
  await expect(page.locator('#grid .card').first()).toBeVisible();
  await page.locator('#login-link').click();
  if (register) await page.locator('#tab-register').click();
  const form = page.locator(register ? '#form-register' : '#form-login');
  if (register) await form.locator('input[name=name]').fill(user.name);
  await form.locator('input[name=email]').fill(user.email);
  await form.locator('input[name=password]').fill(PASSWORD);
  const response = page.waitForResponse((res) => res.url().includes('/api/auth/'));
  await form.locator('button[type=submit]').click();
  const res = await response;
  if (!res.ok()) throw new Error(`大廳${register ? '註冊' : '登入'} ${res.status()}：${(await res.json()).error}`);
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
  await expect(game.getByTestId('lobby-moves')).toHaveText(/^\d+$/);
  const before = Number(await game.getByTestId('lobby-moves').textContent());
  await game.getByTestId(`lobby-tube-${from}`).click();
  const response = game.waitForResponse((res) => res.url().endsWith('/api/puzzles/current/moves'));
  await game.getByTestId(`lobby-tube-${to}`).click();
  expect((await response).status()).toBe(200);
  await expect(game.getByTestId('lobby-moves')).toHaveText(String(before + 1));
}

const user = {
  name: process.env.PROD_NAME ?? '倒球驗收',
  email: process.env.PROD_EMAIL ?? `ballsort-prod-${RUN}@example.test`,
};
let registered = Boolean(process.env.PROD_EMAIL);

async function runViewport(browser, { label, ...contextOptions }) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  const result = { label, entry: ENTRY, account: user.email, name: user.name, steps: {}, screenshots: [] };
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
      const register = !registered;
      await signInOnLobby(page, user, register);
      registered = true;
      await page.locator('.card[data-id="ball-sort"]').scrollIntoViewIfNeeded();
      result.screenshots.push(await shot(page, `${label}-01-lobby-signed-in`));
      return { registered: register, lobbyUser: await page.locator('#account-name').textContent() };
    });

    let game;
    await step('openGame', async () => {
      game = await openGame(page);
      await expect(game).toHaveURL(new RegExp(`^${GAME}`));
      await expect(game.getByTestId('lobby-puzzle')).toHaveAttribute('data-status', 'signed-in', { timeout: 20000 });
      return { url: game.url() };
    });

    await step('identity', async () => {
      const nameInput = game.getByTestId('lobby-player-name');
      await expect(nameInput).toHaveValue(user.name);
      await expect(nameInput).toHaveAttribute('readonly', '');
      result.screenshots.push(await shot(game, `${label}-02-game-signed-in`));
      return { playerName: await nameInput.inputValue(), stats: await game.getByTestId('lobby-stats').textContent() };
    });

    await step('fullRound', async () => {
      const solvedBefore = Number((await game.getByTestId('lobby-stats').textContent()).match(/完成 (\d+) 局/)[1]);
      await game.getByTestId('lobby-difficulty').selectOption('BEGINNER');
      const started = game.waitForResponse((res) => res.url().endsWith('/api/puzzles'));
      await game.getByTestId('lobby-new-game').click();
      const opening = await (await started).json();
      await expect(game.getByTestId('lobby-board')).toHaveAttribute('data-puzzle-status', 'playing');
      result.screenshots.push(await shot(game, `${label}-03-puzzle-started`));
      const moves = solve(opening.puzzle.tubes);
      for (const move of moves) await pourViaUi(game, move);
      await expect(game.getByTestId('lobby-board')).toHaveAttribute('data-puzzle-status', 'solved');
      await expect(game.getByTestId('lobby-stats')).toContainText(`完成 ${solvedBefore + 1} 局`);
      result.screenshots.push(await shot(game, `${label}-04-puzzle-solved`));
      const noHorizontalScroll = await game.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      expect(noHorizontalScroll).toBe(true);
      return {
        puzzleId: opening.puzzle.id,
        moves: moves.length,
        result: await game.getByTestId('lobby-result').textContent(),
        stats: await game.getByTestId('lobby-stats').textContent(),
        noHorizontalScroll,
      };
    });

    await step('logout', async () => {
      await expect(game.getByTestId('result-dialog')).toBeVisible();
      await game.getByTestId('result-next').click();
      await expect(game.getByTestId('result-dialog')).toHaveCount(0);
      await game.getByTestId('lobby-logout-button').click();
      await expect(game.getByTestId('lobby-puzzle')).toHaveAttribute('data-status', 'signed-out');
      result.screenshots.push(await shot(game, `${label}-05-game-signed-out`));
      await page.goto(`${LOBBY}/`);
      await expect(page.locator('#login-link')).toBeVisible();
      await expect(page.locator('#account-button')).toBeHidden();
      const session = await page.evaluate(async () => (await fetch('/api/session', { credentials: 'same-origin' })).json());
      expect(session.user ?? null).toBeNull();
      result.screenshots.push(await shot(page, `${label}-06-lobby-signed-out`));
      return { lobbySession: session };
    });
  } catch (error) {
    result.error = error.message.split('\n')[0];
  } finally {
    await context.close();
  }
  return result;
}

const browser = await chromium.launch();
const results = [];
let failed = false;
try {
  for (const viewport of VIEWPORTS) {
    const result = await runViewport(browser, viewport);
    if (result.error) failed = true;
    results.push(result);
  }
} finally {
  await browser.close();
}
writeFileSync(`${OUT}/acceptance.json`, `${JSON.stringify({ run: RUN, entry: ENTRY, account: user.email, at: new Date().toISOString(), results }, null, 2)}\n`);
console.log(JSON.stringify(results, null, 2));
process.exit(failed ? 1 : 0);

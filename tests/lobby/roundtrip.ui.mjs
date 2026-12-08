/**
 * 大廳帳號端對端實測：測試大廳（fakeLobby.mjs）＋本機服務端（localServer.mjs）＋真實畫面。
 * 截圖與 roundtrip.json 寫到 SCREENSHOT_DIR。
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { API_ORIGIN, GAME_BASE, LOBBY_ORIGIN, SCREENSHOT_DIR } from './lobbyTarget.mjs';
import { solve } from './solver.mjs';

const RUN = Date.now().toString(36);
const PASSWORD = process.env.LOBBY_TEST_PASSWORD ?? `Test-${randomUUID()}`;
const AUD = 'ball-sort';
const MOVES_PATH = '/api/puzzles/current/moves';
const evidence = { run: RUN, lobby: LOBBY_ORIGIN, api: API_ORIGIN, checks: {} };
const { checks } = evidence;

mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function shot(page, name) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/${name}.png` });
}

const panel = (page) => page.getByTestId('lobby-puzzle');
const board = (page) => page.getByTestId('lobby-board');
const tube = (page, index) => page.getByTestId(`lobby-tube-${index}`);

/** 大廳登入頁註冊；大廳只導回同源或已登記的 https 遊戲 origin，所以本機會停在大廳首頁，之後自行回到遊戲。 */
const LOGIN_PAGE = /\/login(\.html)?\?/;
async function registerOnLobby(page, user, shotName) {
  await expect(page).toHaveURL(LOGIN_PAGE);
  await page.locator('#tab-register').click();
  const form = page.locator('#form-register');
  await form.locator('input[name=name]').fill(user.name);
  await form.locator('input[name=email]').fill(user.email);
  await form.locator('input[name=password]').fill(PASSWORD);
  if (shotName) await shot(page, shotName);
  await form.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

async function openLobbyMode(page) {
  await page.goto(`${GAME_BASE}#lobby`);
  await expect(panel(page)).not.toHaveAttribute('data-status', 'loading');
}

/** 從遊戲頁用瀏覽器的大廳 cookie 讀大廳 API（跟 SDK 一樣走 CORS + credentials）。 */
const lobbyGet = (page, path) =>
  page.evaluate(async (url) => {
    const response = await fetch(url, { credentials: 'include' });
    return { status: response.status, body: await response.json() };
  }, `${LOBBY_ORIGIN}${path}`);

async function ticketOf(page, aud = AUD) {
  const { status, body } = await lobbyGet(page, `/api/ticket?aud=${aud}`);
  expect(status).toBe(200);
  return body.ticket;
}

/** 從遊戲頁直接打服務端，authorization 由測試指定。 */
const apiCall = (page, path, { authorization, method = 'GET', body } = {}) =>
  page.evaluate(
    async ({ url, authorization, method, body }) => {
      const headers = {};
      if (authorization) headers.authorization = authorization;
      if (body !== undefined) headers['content-type'] = 'application/json';
      const response = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: response.status, body: await response.json() };
    },
    { url: `${API_ORIGIN}${path}`, authorization, method, body },
  );

/** 服務端只接受每張票一次，每個請求都向大廳取新票。 */
const bearer = async (page) => `Bearer ${await ticketOf(page)}`;
const me = async (page) => (await apiCall(page, '/api/me', { authorization: await bearer(page) })).body;
const DESKTOP = { width: 1440, height: 900 };
const noHorizontalScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const boardClearOfControls = (page) => page.evaluate(() => {
  const tubes = [...document.querySelectorAll('[data-testid^="lobby-tube-"]')].map((node) => node.getBoundingClientRect());
  const controls = document.querySelector('.lobby-controls').getBoundingClientRect();
  const status = document.querySelector('.lobby-board .status-bar').getBoundingClientRect();
  return {
    lowestTubeBottom: Math.round(Math.max(...tubes.map((r) => r.bottom))),
    statusBottom: Math.round(status.bottom),
    controlsTop: Math.round(controls.top),
    viewportHeight: window.innerHeight,
  };
});

const b64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const decodePart = (part) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

function tamperSignature(ticket) {
  const [header, payload, signature] = ticket.split('.');
  const flipped = (signature[5] === 'A' ? 'B' : 'A');
  return `${header}.${payload}.${signature.slice(0, 5)}${flipped}${signature.slice(6)}`;
}

function tamperPayload(ticket, changes) {
  const [header, payload, signature] = ticket.split('.');
  return `${header}.${b64url({ ...decodePart(payload), ...changes })}.${signature}`;
}

function unknownKid(ticket) {
  const [header, payload, signature] = ticket.split('.');
  return `${b64url({ ...decodePart(header), kid: 'not-a-lobby-key' })}.${payload}.${signature}`;
}

/** 從真實畫面點來源試管、再點目標試管；等服務端回應並確認步數更新。 */
async function pourViaUi(page, { from, to }) {
  const before = Number((await page.getByTestId('lobby-moves').textContent()).trim());
  await tube(page, from).click();
  await expect(tube(page, from)).toHaveClass(/selected/);
  const response = page.waitForResponse((res) => res.url().endsWith(MOVES_PATH));
  await tube(page, to).click();
  expect((await response).status()).toBe(200);
  await expect(page.getByTestId('lobby-moves')).toHaveText(String(before + 1));
}

test('LOBBY-UI 倒球大廳帳號：登入、完整一局、身分權限、錯票、重放、登出、手機寬度', async ({ browser }) => {
  const ming = { name: '阿明', email: `ming-${RUN}@example.test` };
  const mei = { name: '小美', email: `mei-${RUN}@example.test` };

  const contextA = await browser.newContext({ viewport: DESKTOP });
  const page = await contextA.newPage();

  // 1. 預設是大廳帳號（未登入）→ 本機遊戲 → 切回大廳帳號 → 大廳註冊 → 回到大廳帳號模式
  await page.goto('');
  await expect(page.getByTestId('mode-lobby')).toHaveAttribute('aria-current', 'page');
  await expect(panel(page)).toHaveAttribute('data-status', 'signed-out');
  await page.getByTestId('mode-local').click();
  await expect(page).toHaveURL(/#local$/);
  await expect(page.getByTestId('mode-local')).toHaveAttribute('aria-current', 'page');
  await shot(page, '01-local-mode');
  await page.getByTestId('mode-lobby').click();
  await expect(panel(page)).toHaveAttribute('data-status', 'signed-out');
  await expect(page).toHaveURL(/#lobby$/);
  await shot(page, '02-lobby-signed-out');
  await page.getByTestId('lobby-login-button').click();
  await registerOnLobby(page, ming, '03-lobby-register');
  await openLobbyMode(page);
  await expect(panel(page)).toHaveAttribute('data-status', 'signed-in');
  await expect(page.getByTestId('lobby-player-name')).toHaveValue(ming.name);
  await expect(page.getByTestId('lobby-player-name')).toHaveAttribute('readonly', '');
  await expect(page.getByTestId('lobby-stats')).toContainText('戰績：0 局 完成 0 局');
  await shot(page, '04-signed-in');
  const session = await lobbyGet(page, '/api/session');
  checks.login = { lobbySession: session.body.user?.name, playerName: await page.getByTestId('lobby-player-name').inputValue() };

  // 2. 開入門局 → 倒一步 → 重新整理仍是同一局（盤面存在服務端）
  await page.getByTestId('lobby-difficulty').selectOption('BEGINNER');
  const started = page.waitForResponse((res) => res.url().endsWith('/api/puzzles'));
  await page.getByTestId('lobby-new-game').click();
  expect((await started).status()).toBe(200);
  await expect(board(page)).toHaveAttribute('data-puzzle-status', 'playing');
  await expect(page.getByTestId('lobby-moves')).toHaveText('0');
  await shot(page, '05-puzzle-started');
  const opening = await me(page);
  const [firstStep] = solve(opening.puzzle.tubes);
  await pourViaUi(page, firstStep);
  await expect(page.getByTestId('lobby-undo')).toBeEnabled();
  const before = await me(page);
  await page.reload();
  await expect(panel(page)).toHaveAttribute('data-status', 'signed-in');
  await expect(board(page)).toHaveAttribute('data-puzzle-id', before.puzzle.id);
  await expect(page.getByTestId('lobby-moves')).toHaveText('1');
  const afterReload = await me(page);
  expect(afterReload.puzzle).toEqual(before.puzzle);
  checks.reloadKeepsPuzzle = { puzzleId: before.puzzle.id, moveCount: afterReload.puzzle.moveCount, same: true };

  // 3. 身分權限：另一個大廳帳號拿阿明的盤面 id 倒球、復原都被拒，阿明的盤面不變
  const contextB = await browser.newContext({ viewport: DESKTOP });
  const pageB = await contextB.newPage();
  await pageB.goto(`${GAME_BASE}#lobby`);
  await expect(panel(pageB)).toHaveAttribute('data-status', 'signed-out');
  await pageB.getByTestId('lobby-login-button').click();
  await registerOnLobby(pageB, mei);
  await openLobbyMode(pageB);
  await expect(pageB.getByTestId('lobby-player-name')).toHaveValue(mei.name);
  const puzzleId = before.puzzle.id;
  const [nextStep] = solve(before.puzzle.tubes);
  const meiMove = await apiCall(pageB, MOVES_PATH, { authorization: await bearer(pageB), method: 'POST', body: { puzzleId, ...nextStep } });
  const meiUndo = await apiCall(pageB, '/api/puzzles/current/undo', { authorization: await bearer(pageB), method: 'POST', body: { puzzleId } });
  const spoofName = await apiCall(pageB, '/api/puzzles', { authorization: await bearer(pageB), method: 'POST', body: { difficulty: 'BEGINNER', name: '阿明', id: 'someone-else' } });
  expect(meiMove).toMatchObject({ status: 409, body: { error: '這局已不存在或已被取代' } });
  expect(meiUndo).toMatchObject({ status: 409, body: { error: '這局已不存在或已被取代' } });
  expect(spoofName.status).toBe(200);
  expect(spoofName.body.player.name).toBe(mei.name);
  expect(spoofName.body.puzzle.id).not.toBe(puzzleId);
  const mingAfter = await me(page);
  expect(mingAfter.puzzle).toEqual(before.puzzle);
  await pageB.reload();
  await expect(board(pageB)).toHaveAttribute('data-puzzle-status', 'playing');
  await shot(pageB, '06-other-account-own-puzzle');
  checks.identity = {
    otherAccountMove: meiMove,
    otherAccountUndo: meiUndo,
    nameFromRequestIgnored: spoofName.body.player,
    ownerPuzzleUnchanged: true,
  };

  // 4. 復原：從畫面按「復原一步」，步數回到 0，盤面回到開局
  const undone = page.waitForResponse((res) => res.url().endsWith('/api/puzzles/current/undo'));
  await page.getByTestId('lobby-undo').click();
  expect((await undone).status()).toBe(200);
  await expect(page.getByTestId('lobby-moves')).toHaveText('0');
  await expect(page.getByTestId('lobby-undo')).toBeDisabled();
  const afterUndo = await me(page);
  expect(afterUndo.puzzle.tubes).toEqual(opening.puzzle.tubes);
  checks.undo = { moveCount: afterUndo.puzzle.moveCount, backToOpening: true };

  // 5. 完整一局：從畫面一路點到完成，戰績加一，完成後再倒被拒
  const plan = solve(afterUndo.puzzle.tubes);
  for (const [index, step] of plan.entries()) {
    await pourViaUi(page, step);
    if (index === Math.floor(plan.length / 2)) await shot(page, '07-mid-game');
  }
  await expect(board(page)).toHaveAttribute('data-puzzle-status', 'solved');
  await expect(page.getByTestId('lobby-result')).toContainText(`完成！${plan.length} 步`);
  await expect(page.getByTestId('lobby-stats')).toContainText('戰績：1 局 完成 1 局');
  await expect(page.getByTestId('lobby-stats')).toContainText(`入門最佳：${plan.length} 步`);
  await expect(page.getByTestId('lobby-undo')).toHaveCount(0);
  await expect(page.getByTestId('result-dialog')).toBeVisible();
  await shot(page, '08-puzzle-solved');
  const desktopClearance = await boardClearOfControls(page);
  expect(desktopClearance.statusBottom).toBeLessThanOrEqual(desktopClearance.controlsTop);
  checks.desktop = { viewport: '1440x900', boardClearOfControls: desktopClearance };
  const solved = await me(page);
  const afterSolved = await apiCall(page, MOVES_PATH, { authorization: await bearer(page), method: 'POST', body: { puzzleId, from: 0, to: 1 } });
  expect(afterSolved).toMatchObject({ status: 409, body: { error: '這局已經完成' } });
  checks.fullGame = { clickedMoves: plan.length, result: solved.puzzle.result, stats: solved.stats, moveAfterSolved: afterSolved };

  // 6. 放棄：開新局倒一步後按「放棄並開新局」，記一局未完成
  const second = page.waitForResponse((res) => res.url().endsWith('/api/puzzles'));
  await page.getByTestId('result-next').click();
  expect((await second).status()).toBe(200);
  await expect(board(page)).toHaveAttribute('data-puzzle-status', 'playing');
  await expect(page.getByTestId('lobby-stats')).toContainText('戰績：1 局 完成 1 局');
  const secondPuzzle = await me(page);
  await pourViaUi(page, solve(secondPuzzle.puzzle.tubes)[0]);
  await expect(page.getByTestId('lobby-new-game')).toHaveText('放棄並開新局');
  await page.getByTestId('lobby-new-game').click();
  await expect(page.getByTestId('lobby-stats')).toContainText('戰績：2 局 完成 1 局');
  await expect(page.getByTestId('lobby-moves')).toHaveText('0');
  await shot(page, '09-abandoned');
  const abandoned = await me(page);
  expect(abandoned.puzzle.id).not.toBe(secondPuzzle.puzzle.id);
  checks.abandon = { stats: abandoned.stats, newPuzzleId: abandoned.puzzle.id };

  // 7. 錯票：缺票、亂碼、改簽章、改帳號、別款遊戲的票、未知金鑰都回 401
  const good = await ticketOf(page);
  const otherGame = await ticketOf(page, 'reversi');
  const badTickets = {
    missing: await apiCall(page, '/api/me'),
    garbage: await apiCall(page, '/api/me', { authorization: 'Bearer not.a.ticket' }),
    tamperedSignature: await apiCall(page, '/api/me', { authorization: `Bearer ${tamperSignature(good)}` }),
    swappedAccount: await apiCall(page, '/api/me', { authorization: `Bearer ${tamperPayload(good, { sub: 'someone-else', name: '冒名' })}` }),
    otherGame: await apiCall(page, '/api/me', { authorization: `Bearer ${otherGame}` }),
    unknownKey: await apiCall(page, '/api/me', { authorization: `Bearer ${unknownKid(good)}` }),
  };
  expect(badTickets.missing).toMatchObject({ status: 401, body: { error: '缺少大廳票證' } });
  expect(badTickets.garbage).toMatchObject({ status: 401, body: { error: '票證格式錯誤' } });
  expect(badTickets.tamperedSignature).toMatchObject({ status: 401, body: { error: '票證簽章無效' } });
  expect(badTickets.swappedAccount).toMatchObject({ status: 401, body: { error: '票證簽章無效' } });
  expect(badTickets.otherGame).toMatchObject({ status: 401, body: { error: '票證不是給這款遊戲的' } });
  expect(badTickets.unknownKey).toMatchObject({ status: 401, body: { error: '找不到對應的大廳公鑰' } });
  checks.badTickets = badTickets;

  // 重放：同一張有效票證第二次使用回 401
  const once = `Bearer ${await ticketOf(page)}`;
  const replay = { first: await apiCall(page, '/api/me', { authorization: once }), second: await apiCall(page, '/api/me', { authorization: once }) };
  expect(replay.first.status).toBe(200);
  expect(replay.second).toMatchObject({ status: 401, body: { error: '票證已使用過' } });
  checks.replay = { firstStatus: replay.first.status, second: replay.second };

  // 畫面上的錯票：攔下對服務端的請求，換成改過簽章的票證
  await page.route(`${API_ORIGIN}/api/**`, (route) => {
    const headers = { ...route.request().headers() };
    if (headers.authorization) headers.authorization = `Bearer ${tamperSignature(headers.authorization.slice(7))}`;
    return route.continue({ headers });
  });
  await page.reload();
  await expect(panel(page)).toHaveAttribute('data-status', 'unavailable');
  await expect(page.getByTestId('lobby-error')).toHaveText('票證簽章無效');
  await shot(page, '10-ui-tampered-ticket');
  await page.unroute(`${API_ORIGIN}/api/**`);
  await page.getByTestId('lobby-retry').click();
  await expect(panel(page)).toHaveAttribute('data-status', 'signed-in');
  await expect(page.getByTestId('lobby-stats')).toContainText('戰績：2 局 完成 1 局');
  checks.uiBadTicket = { shown: '票證簽章無效', retrySignedIn: true };

  // 8. 登出：大廳 session 清除，重新整理仍是未登入，也拿不到票證；登出前用過的票不能再用
  const usedBeforeLogout = `Bearer ${await ticketOf(page)}`;
  const unusedBeforeLogout = `Bearer ${await ticketOf(page)}`;
  expect((await apiCall(page, '/api/me', { authorization: usedBeforeLogout })).status).toBe(200);
  await page.getByTestId('lobby-logout-button').click();
  await expect(panel(page)).toHaveAttribute('data-status', 'signed-out');
  await page.reload();
  await expect(panel(page)).toHaveAttribute('data-status', 'signed-out');
  const afterLogout = await lobbyGet(page, '/api/session');
  const ticketAfterLogout = await lobbyGet(page, `/api/ticket?aud=${AUD}`);
  expect(afterLogout.body.user ?? null).toBeNull();
  expect(ticketAfterLogout.status).toBe(401);
  const usedReplayAfterLogout = await apiCall(page, '/api/me', { authorization: usedBeforeLogout });
  expect(usedReplayAfterLogout).toMatchObject({ status: 401, body: { error: '票證已使用過' } });
  // 大廳 ad2d1fa 沒有撤銷清單：登出前領到、還沒用過的票在 exp 前仍可用一次，這裡記錄實際結果
  const unusedAfterLogout = await apiCall(page, '/api/me', { authorization: unusedBeforeLogout });
  const unusedSecondUse = await apiCall(page, '/api/me', { authorization: unusedBeforeLogout });
  expect(unusedSecondUse).toMatchObject({ status: 401, body: { error: '票證已使用過' } });
  await shot(page, '11-logged-out');
  checks.logout = {
    session: afterLogout.body,
    ticketStatus: ticketAfterLogout.status,
    usedTicketReplay: usedReplayAfterLogout,
    unusedTicketFirstUse: unusedAfterLogout.status,
    unusedTicketSecondUse: unusedSecondUse,
  };

  // 9. 再登入：戰績與進行中的盤面仍在（存在服務端，跟著大廳帳號走）
  await page.getByTestId('lobby-login-button').click();
  await expect(page).toHaveURL(LOGIN_PAGE);
  await page.locator('#form-login input[name=email]').fill(ming.email);
  await page.locator('#form-login input[name=password]').fill(PASSWORD);
  await page.locator('#form-login button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  await openLobbyMode(page);
  await expect(panel(page)).toHaveAttribute('data-status', 'signed-in');
  await expect(page.getByTestId('lobby-stats')).toContainText('戰績：2 局 完成 1 局');
  await expect(board(page)).toHaveAttribute('data-puzzle-id', abandoned.puzzle.id);
  await shot(page, '12-relogin-stats-kept');
  checks.relogin = { stats: await page.getByTestId('lobby-stats').textContent(), puzzleId: abandoned.puzzle.id };

  // 10. 手機寬度 390px：未登入畫面與登入後的盤面，都不出現橫向捲動
  const mobile = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const mobileGuest = await browser.newContext(mobile);
  const guestPage = await mobileGuest.newPage();
  await guestPage.goto(`${GAME_BASE}#lobby`);
  await expect(panel(guestPage)).toHaveAttribute('data-status', 'signed-out');
  await shot(guestPage, '13-mobile-signed-out');
  const guestFits = await noHorizontalScroll(guestPage);
  const mobileSigned = await browser.newContext({ ...mobile, storageState: await contextA.storageState() });
  const mobilePage = await mobileSigned.newPage();
  await openLobbyMode(mobilePage);
  await expect(panel(mobilePage)).toHaveAttribute('data-status', 'signed-in');
  await expect(board(mobilePage)).toHaveAttribute('data-puzzle-id', abandoned.puzzle.id);
  await pourViaUi(mobilePage, solve((await me(mobilePage)).puzzle.tubes)[0]);
  await shot(mobilePage, '14-mobile-board');
  const boardFits = await noHorizontalScroll(mobilePage);
  const clearance = await boardClearOfControls(mobilePage);
  expect(guestFits).toBe(true);
  expect(boardFits).toBe(true);
  expect(clearance.lowestTubeBottom).toBeLessThanOrEqual(clearance.controlsTop);
  expect(clearance.statusBottom).toBeLessThanOrEqual(clearance.controlsTop);
  for (const step of solve((await me(mobilePage)).puzzle.tubes)) await pourViaUi(mobilePage, step);
  const mobileResult = mobilePage.getByTestId('result-dialog');
  await expect(mobileResult).toBeInViewport({ ratio: 1 });
  await shot(mobilePage, '15-mobile-result');
  const replayed = mobilePage.waitForResponse((res) => res.url().endsWith('/api/puzzles'));
  await mobilePage.getByTestId('result-replay').click();
  expect((await replayed).status()).toBe(200);
  await expect(board(mobilePage)).toHaveAttribute('data-puzzle-status', 'playing');
  const mobileReplay = await me(mobilePage);
  expect(mobileReplay.puzzle.tubes).toEqual(abandoned.puzzle.tubes);
  await shot(mobilePage, '16-mobile-replay');
  for (const step of solve(mobileReplay.puzzle.tubes)) await pourViaUi(mobilePage, step);
  await mobilePage.getByTestId('result-lobby').click();
  await mobilePage.waitForURL((url) => url.origin === LOBBY_ORIGIN);
  checks.mobile = {
    viewport: '390x844',
    signedOutNoHorizontalScroll: guestFits,
    boardNoHorizontalScroll: boardFits,
    boardClearOfControls: clearance,
    replaySameOpening: true,
    backToLobby: mobilePage.url(),
  };
  await mobileGuest.close();
  await mobileSigned.close();

  writeFileSync(`${SCREENSHOT_DIR}/roundtrip.json`, `${JSON.stringify(evidence, null, 2)}\n`);
  await contextA.close();
  await contextB.close();
});

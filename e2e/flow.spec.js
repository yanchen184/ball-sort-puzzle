const { test, expect } = require('@playwright/test');

const SAVE_KEY = 'ballSortGame';
const A = '#FF5252';
const B = '#4CAF50';
const C = '#2196F3';

const press = (locator, hasTouch) => (hasTouch ? locator.tap() : locator.click());

// 開發伺服器的 React.StrictMode 會讓初始化 effect 執行兩次，接續提示會連跳兩個 confirm
let acceptDialogs = false;
const answerDialogs = (accept) => {
  acceptDialogs = accept;
};

const savedGame = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY);

const seedOnce = (page, save) => page.addInitScript(([key, data]) => {
  if (!sessionStorage.getItem('seeded')) {
    localStorage.setItem(key, JSON.stringify(data));
    sessionStorage.setItem('seeded', '1');
  }
}, [SAVE_KEY, save]);

const expectNoHorizontalScroll = async (page) => {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBe(clientWidth);
};

let pageErrors = [];

test.beforeEach(async ({ page }) => {
  pageErrors = [];
  acceptDialogs = false;
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('dialog', (dialog) => (acceptDialogs ? dialog.accept() : dialog.dismiss()));
});

test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

test('FLOW-1 新玩家：換主題、換難度、提示走一步、撤銷、取消換難度、重新整理接續、重新開始', async ({ page, hasTouch }) => {
  await page.goto('./');
  const tubes = page.locator('.tube');
  await expect(tubes).toHaveCount(9);
  await expect(page.getByText('難度: 簡單')).toBeVisible();
  await expectNoHorizontalScroll(page);

  await press(page.getByRole('button', { name: '切換到深色模式' }), hasTouch);
  await expect(page.locator('body')).toHaveClass('dark');

  await page.selectOption('select', 'BEGINNER');
  await expect(tubes).toHaveCount(7);
  await expect(page.getByText('難度: 入門')).toBeVisible();

  await press(page.getByRole('button', { name: '提示' }), hasTouch);
  const hinted = await tubes.evaluateAll((nodes) => ({
    from: nodes.findIndex((n) => n.classList.contains('source')),
    to: nodes.findIndex((n) => n.classList.contains('hinted') && !n.classList.contains('source')),
  }));
  expect(hinted.from).toBeGreaterThanOrEqual(0);
  expect(hinted.to).toBeGreaterThanOrEqual(0);

  const before = (await savedGame(page)).tubes;
  await press(tubes.nth(hinted.from), hasTouch);
  await expect(tubes.nth(hinted.from)).toHaveClass(/selected/);
  await press(tubes.nth(hinted.to), hasTouch);
  await expect(page.getByText('步數: 1')).toBeVisible();
  await expect(page.locator('.tube.hinted')).toHaveCount(0);
  await expect.poll(async () => (await savedGame(page)).tubes[hinted.to][0]).toBe(before[hinted.from][0]);

  await press(page.getByRole('button', { name: '撤銷' }), hasTouch);
  await expect(page.getByText('步數: 0')).toBeVisible();
  await expect.poll(async () => (await savedGame(page)).tubes).toEqual(before);

  await press(tubes.nth(hinted.from), hasTouch);
  await press(tubes.nth(hinted.to), hasTouch);
  await expect(page.getByText('步數: 1')).toBeVisible();

  answerDialogs(false);
  await page.selectOption('select', 'NIGHTMARE');
  await expect(page.getByText('難度: 入門')).toBeVisible();
  await expect(page.getByText('步數: 1')).toBeVisible();

  const beforeReload = (await savedGame(page)).tubes;
  answerDialogs(true);
  await page.reload();
  await expect(page.getByText('步數: 1')).toBeVisible();
  await expect(page.getByText('難度: 入門')).toBeVisible();
  await expect(page.locator('body')).toHaveClass('dark');
  expect((await savedGame(page)).tubes).toEqual(beforeReload);

  await press(page.getByRole('button', { name: '重新開始' }), hasTouch);
  await expect(page.getByText('步數: 0')).toBeVisible();
  await expect(page.getByRole('button', { name: '撤銷' })).toBeDisabled();
});

test('FLOW-2 接續入門殘局走完三步：結算在畫面內、顯示新記錄，繼續遊戲後顯示最佳成績', async ({ page, hasTouch }) => {
  await seedOnce(page, {
    tubes: [[A], [A], [A], [A], [B, B, B, B], [C, C, C, C], []],
    moveCount: 0,
    difficulty: 'BEGINNER',
    moves: [],
    gameTime: 0,
  });
  answerDialogs(true);
  await page.goto('./');
  const tubes = page.locator('.tube');
  await expect(tubes).toHaveCount(7);
  await expect(page.getByText('難度: 入門')).toBeVisible();

  for (const from of [1, 2, 3]) {
    await press(tubes.nth(from), hasTouch);
    await press(tubes.nth(0), hasTouch);
  }

  const win = page.locator('.win-message');
  await expect(win).toBeInViewport({ ratio: 1 });
  await expect(win.getByText('移動次數: 3 步')).toBeVisible();
  await expect(win.getByText('新記錄')).toBeVisible();
  await expect(page.getByRole('button', { name: '提示' })).toBeDisabled();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();

  await press(win.getByRole('button', { name: '繼續遊戲' }), hasTouch);
  await expect(win).toHaveCount(0);
  await expect(page.getByText('步數: 0')).toBeVisible();
  await expect(page.getByText(/最佳: 3步/)).toBeVisible();
  await expectNoHorizontalScroll(page);
});

const { test, expect } = require('@playwright/test');

const SAVE_KEY = 'ballSortGame';
const HOME = './#local';
const A = '#FF5252';
const B = '#4CAF50';
const C = '#2196F3';

const press = (locator, hasTouch) => (hasTouch ? locator.tap() : locator.click());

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

const moves = (page) => page.getByTestId('stat-moves');

let pageErrors = [];
let nativeDialogs = [];

test.beforeEach(async ({ page }) => {
  pageErrors = [];
  nativeDialogs = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('dialog', (dialog) => {
    nativeDialogs.push(dialog.type());
    dialog.dismiss();
  });
});

test.afterEach(() => {
  expect(pageErrors).toEqual([]);
  expect(nativeDialogs).toEqual([]);
});

test('FLOW-1 新玩家：換主題、換難度、提示走一步、復原、取消換難度、重新整理接續、重玩本題', async ({ page, hasTouch }) => {
  await page.goto(HOME);
  const tubes = page.locator('.tube');
  await expect(tubes).toHaveCount(9);
  await expect(page.getByTestId('difficulty')).toHaveValue('EASY');
  await expect(page.getByTestId('stat-par')).not.toHaveText('—');
  await expectNoHorizontalScroll(page);

  await press(page.getByRole('button', { name: '切換到深色模式' }), hasTouch);
  await expect(page.locator('body')).toHaveClass('dark');

  await page.getByTestId('difficulty').selectOption('BEGINNER');
  await expect(tubes).toHaveCount(7);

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
  await expect(moves(page)).toHaveText('1');
  await expect(page.locator('.tube.hinted')).toHaveCount(0);
  await expect.poll(async () => (await savedGame(page)).tubes[hinted.to][0]).toBe(before[hinted.from][0]);

  await press(page.getByRole('button', { name: '復原一步' }), hasTouch);
  await expect(moves(page)).toHaveText('0');
  await expect.poll(async () => (await savedGame(page)).tubes).toEqual(before);

  await press(tubes.nth(hinted.from), hasTouch);
  await press(tubes.nth(hinted.to), hasTouch);
  await expect(moves(page)).toHaveText('1');

  await page.getByTestId('difficulty').selectOption('NIGHTMARE');
  const dialog = page.getByTestId('difficulty-dialog');
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await press(page.getByTestId('difficulty-cancel'), hasTouch);
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('difficulty')).toHaveValue('BEGINNER');
  await expect(moves(page)).toHaveText('1');

  const beforeReload = (await savedGame(page)).tubes;
  await page.reload();
  await expect(page.getByTestId('resume-dialog')).toContainText('已走 1 步');
  await press(page.getByTestId('resume-yes'), hasTouch);
  await expect(moves(page)).toHaveText('1');
  await expect(page.getByTestId('difficulty')).toHaveValue('BEGINNER');
  await expect(page.locator('body')).toHaveClass('dark');
  expect((await savedGame(page)).tubes).toEqual(beforeReload);

  await press(page.getByRole('button', { name: '重玩本題' }), hasTouch);
  await expect(moves(page)).toHaveText('0');
  await expect.poll(async () => (await savedGame(page)).tubes).toEqual(before);
  await expect(page.getByRole('button', { name: '復原一步' })).toBeDisabled();
});

test('FLOW-2 0 步入門殘局直接回到盤面、走完三步：結算對話框在畫面內、顯示新紀錄，按新題目後顯示最佳成績', async ({ page, hasTouch }) => {
  await seedOnce(page, {
    tubes: [[A], [A], [A], [A], [B, B, B, B], [C, C, C, C], []],
    moveCount: 0,
    difficulty: 'BEGINNER',
    moves: [],
    gameTime: 0,
    par: 3,
  });
  await page.goto(HOME);
  const tubes = page.locator('.tube');
  await expect(tubes).toHaveCount(7);
  await expect(page.getByTestId('resume-dialog')).toHaveCount(0);
  await expect(page.getByTestId('difficulty')).toHaveValue('BEGINNER');

  for (const from of [1, 2, 3]) {
    await press(tubes.nth(from), hasTouch);
    await press(tubes.nth(0), hasTouch);
  }

  const result = page.getByTestId('result-dialog');
  await expect(result).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('result-moves')).toContainText('3');
  await expect(result.getByText('新紀錄！')).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();

  await press(page.getByTestId('result-next'), hasTouch);
  await expect(result).toHaveCount(0);
  await expect(moves(page)).toHaveText('0');
  await expect(page.getByTestId('high-score')).toHaveText('3');
  await expectNoHorizontalScroll(page);
});

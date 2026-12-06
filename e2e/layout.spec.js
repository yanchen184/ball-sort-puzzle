const { test, expect } = require('@playwright/test');

const DIFFICULTIES = ['BEGINNER', 'EASY', 'MEDIUM', 'HARD', 'EXPERT', 'MASTER', 'INSANE', 'NIGHTMARE'];
const NARROW_WIDTHS = [320, 375, 414];
const MIN_TOUCH_WIDTH = 44;

const measureOverflow = (page) => page.evaluate((MIN_TOUCH_WIDTH) => {
  const viewport = document.documentElement.clientWidth;
  const tubes = [...document.querySelectorAll('.tube')].map((tube) => {
    const box = tube.getBoundingClientRect();
    const clipped = [...tube.querySelectorAll('.ball, .empty-space')]
      .some((ball) => ball.getBoundingClientRect().right > box.right + 0.5);
    return { left: box.left, right: box.right, width: box.width, clipped };
  });
  return {
    viewport,
    scrollWidth: document.documentElement.scrollWidth,
    outside: tubes.filter((t) => t.left < 0 || t.right > viewport + 0.5).length,
    clipped: tubes.filter((t) => t.clipped).length,
    narrow: tubes.filter((t) => t.width < MIN_TOUCH_WIDTH).length,
    tubeCount: tubes.length,
  };
}, MIN_TOUCH_WIDTH);

for (const width of NARROW_WIDTHS) {
  test(`PLAY-19 ${width}px 寬時所有難度的管子都在畫面內、不窄於 ${MIN_TOUCH_WIDTH}px、不需橫向捲動`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    await page.locator('.tube').first().waitFor();
    for (const level of DIFFICULTIES) {
      await page.selectOption('select', level);
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ballSortGame')).difficulty)).toBe(level);
      const result = await measureOverflow(page);
      expect({ level, ...result }).toMatchObject({ level, scrollWidth: width, outside: 0, clipped: 0, narrow: 0 });
    }
  });
}

const nightmareNearWin = () => {
  const colors = Array.from({ length: 16 }, (_, i) => `hsl(${i * 22}, 70%, 50%)`);
  const tubes = colors.map((color) => [color, color, color, color]);
  tubes[0] = [colors[0], colors[0], colors[0]];
  tubes.push([colors[0]]);
  return { tubes, moveCount: 0, difficulty: 'NIGHTMARE', moves: [], gameTime: 0 };
};

const seedSave = (page, save) => page.addInitScript((data) => {
  if (!sessionStorage.getItem('seeded')) {
    localStorage.setItem('ballSortGame', JSON.stringify(data));
    sessionStorage.setItem('seeded', '1');
  }
}, save);

const rowSizes = (page) => page.locator('.tubes-row').evaluateAll((rows) => rows.map((row) => row.children.length));

test('PLAY-22 桌面 1280px 各難度維持兩行，換難度來回不改變行數', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  await page.locator('.tube').first().waitFor();
  const expected = { BEGINNER: [4, 3], HARD: [6, 5], NIGHTMARE: [9, 8] };
  for (const level of ['BEGINNER', 'HARD', 'NIGHTMARE', 'HARD', 'BEGINNER']) {
    await page.selectOption('select', level);
    await expect.poll(() => rowSizes(page)).toEqual(expected[level]);
  }
});

test.describe('320px 手機觸控', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

  test('PLAY-23 噩夢難度完成後遮罩蓋滿整個畫面，結算訊息在畫面內，按繼續遊戲開新局', async ({ page }) => {
    await seedSave(page, nightmareNearWin());
    page.on('dialog', (dialog) => dialog.accept());
    await page.goto('./');
    const tubes = page.locator('.tube');
    await expect(tubes).toHaveCount(17);
    await tubes.nth(16).tap();
    await tubes.nth(0).tap();
    const win = page.locator('.win-message');
    await expect(win).toBeInViewport({ ratio: 1 });
    const hits = await page.evaluate(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      return [[1, 1], [w - 1, 1], [1, h - 1], [w - 1, h - 1]]
        .map(([x, y]) => document.elementFromPoint(x, y)?.closest('.win-overlay') !== null);
    });
    expect(hits).toEqual([true, true, true, true]);
    await page.getByText('繼續遊戲').tap();
    await expect(win).toHaveCount(0);
    await expect(tubes).toHaveCount(17);
  });
});

test.describe('375px 手機觸控', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test('PLAY-20 噩夢難度接續後提示、撤銷再完成，結算在畫面內且首次完成顯示新記錄', async ({ page }) => {
    await seedSave(page, nightmareNearWin());
    page.on('dialog', (dialog) => dialog.accept());
    await page.goto('./');
    const tubes = page.locator('.tube');
    await expect(tubes).toHaveCount(17);
    await expect(page.getByText('難度: 噩夢')).toBeVisible();

    await tubes.nth(0).tap();
    await tubes.nth(16).tap();
    await expect(page.getByText('步數: 1')).toBeVisible();
    await page.getByText('提示').tap();
    await expect(page.locator('.tube.hinted')).not.toHaveCount(0);
    await page.getByText('撤銷').tap();
    await expect(page.getByText('步數: 0')).toBeVisible();
    await expect(page.locator('.tube.hinted')).toHaveCount(0);

    await tubes.nth(16).tap();
    await tubes.nth(0).tap();
    const win = page.locator('.win-message');
    await expect(win).toBeVisible();
    await expect(win).toBeInViewport({ ratio: 1 });
    await expect(win.getByText('新記錄')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });
});

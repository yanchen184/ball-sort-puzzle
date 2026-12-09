const { test, expect } = require('@playwright/test');

const DIFFICULTIES = ['BEGINNER', 'EASY', 'MEDIUM', 'HARD', 'EXPERT', 'MASTER', 'INSANE', 'NIGHTMARE'];
const NARROW_WIDTHS = [320, 375, 414];
const MIN_TOUCH_WIDTH = 44;
const HOME = './#local';
// Firefox 不支援 isMobile
const mobileUnlessFirefox = async ({ browserName }, use) => use(browserName !== 'firefox');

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
    await page.goto(HOME);
    await page.locator('.tube').first().waitFor();
    for (const level of DIFFICULTIES) {
      await page.getByTestId('difficulty').selectOption(level);
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ballSortGame')).difficulty)).toBe(level);
      const result = await measureOverflow(page);
      expect({ level, ...result }).toMatchObject({ level, scrollWidth: result.viewport, outside: 0, clipped: 0, narrow: 0 });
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
  await page.goto(HOME);
  await page.locator('.tube').first().waitFor();
  const expected = { BEGINNER: [4, 3], HARD: [7, 6], NIGHTMARE: [9, 9] };
  for (const level of ['BEGINNER', 'HARD', 'NIGHTMARE', 'HARD', 'BEGINNER']) {
    await page.getByTestId('difficulty').selectOption(level);
    await expect.poll(() => rowSizes(page)).toEqual(expected[level]);
  }
});

test.describe('320px 手機觸控', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: mobileUnlessFirefox });

  test('PLAY-23 噩夢難度完成後遮罩蓋滿整個畫面，結算對話框在畫面內，按新題目開新局', async ({ page }) => {
    await seedSave(page, nightmareNearWin());
    await page.goto(HOME);
    const tubes = page.locator('.tube');
    await expect(tubes).toHaveCount(17);
    await expect(page.getByTestId('resume-dialog')).toHaveCount(0);
    await tubes.nth(16).tap();
    await tubes.nth(0).tap();
    const win = page.getByTestId('result-dialog');
    await expect(win).toBeInViewport({ ratio: 1 });
    const hits = await page.evaluate(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      return [[1, 1], [w - 1, 1], [1, h - 1], [w - 1, h - 1]]
        .map(([x, y]) => document.elementFromPoint(x, y)?.closest('.dialog-scrim') !== null);
    });
    expect(hits).toEqual([true, true, true, true]);
    await page.getByTestId('result-next').tap();
    await expect(win).toHaveCount(0);
    await expect(tubes).toHaveCount(18);
  });
});

test.describe('375px 手機觸控', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: mobileUnlessFirefox });

  test('PLAY-20 噩夢難度接續後提示、復原再完成，結算在畫面內且首次完成顯示新紀錄', async ({ page }) => {
    await seedSave(page, nightmareNearWin());
    await page.goto(HOME);
    const tubes = page.locator('.tube');
    await expect(tubes).toHaveCount(17);
    await expect(page.getByTestId('resume-dialog')).toHaveCount(0);
    await expect(page.getByTestId('difficulty')).toHaveValue('NIGHTMARE');

    await tubes.nth(0).tap();
    await tubes.nth(16).tap();
    await expect(page.getByTestId('stat-moves')).toHaveText('1');
    await page.getByRole('button', { name: '提示' }).tap();
    await expect(page.locator('.tube.hinted')).not.toHaveCount(0);
    await page.getByRole('button', { name: '復原一步' }).tap();
    await expect(page.getByTestId('stat-moves')).toHaveText('0');
    await expect(page.locator('.tube.hinted')).toHaveCount(0);

    await tubes.nth(16).tap();
    await tubes.nth(0).tap();
    const win = page.getByTestId('result-dialog');
    await expect(win).toBeVisible();
    await expect(win).toBeInViewport({ ratio: 1 });
    await expect(win.getByText('新紀錄！')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });
});

test.describe('320×568 手機觸控', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: mobileUnlessFirefox });

  test('PLAY-24 噩夢難度三行時，操作按鈕不必捲動就在畫面內；捲到底時按鈕不遮住最後一行管子', async ({ page }) => {
    await page.goto(HOME);
    await page.locator('.tube').first().waitFor();
    const headerOverlap = await page.evaluate(() => {
      const boxes = ['.App-header h1', '.mode-tabs', '.theme-toggle']
        .map((selector) => document.querySelector(selector))
        .filter(Boolean)
        .map((node) => node.getBoundingClientRect());
      const hit = (p, q) => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom;
      return boxes.some((box, i) => boxes.slice(i + 1).some((other) => hit(box, other)));
    });
    expect(headerOverlap).toBe(false);
    await page.getByTestId('difficulty').selectOption('NIGHTMARE');
    await expect.poll(() => rowSizes(page)).toEqual([6, 6, 6]);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    for (const name of ['復原一步', '提示', '重玩本題', '新題目']) {
      await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
    }

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const lastTube = page.locator('.tube').last();
    const covered = await lastTube.evaluate((tube) => {
      const tubeBox = tube.getBoundingClientRect();
      const bar = document.querySelector('.game-controls').getBoundingClientRect();
      return tubeBox.bottom > bar.top;
    });
    expect(covered).toBe(false);
    const hitsTube = await lastTube.evaluate((tube) => {
      const box = tube.getBoundingClientRect();
      return tube.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
    });
    expect(hitsTube).toBe(true);
  });
});

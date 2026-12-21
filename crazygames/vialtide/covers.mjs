// Takes the gameplay shots used for the store covers, then builds the three cover sizes.
// Usage (repo root, after npm run build:crazygames): node crazygames/vialtide/covers.mjs
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { serve } from '../tools/harness.mjs';
import { openCrazy } from '../tools/cg-harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const LEVEL = 70;
const MOVES_PLAYED = 7;
const level = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/crazygames/levels.json'), 'utf8')).levels[LEVEL - 1];
const RAW = path.join(HERE, 'covers', 'raw');
fs.mkdirSync(RAW, { recursive: true });

const server = await serve(path.join(ROOT, 'dist-crazygames'));
for (const [name, width, height] of [['1920x1080', 1920, 1080], ['800x1200', 800, 1200], ['800x800', 800, 800]]) {
  const { browser, page } = await openCrazy(server.url, { viewport: { width, height } });
  await page.waitForSelector('[data-testid="tube-0"]');
  await page.evaluate((lv) => window.CGBridge.storage.setItem('vialtide.save.v1', JSON.stringify({
    v: 1, unlocked: lv, current: lv, tutorialDone: true, frostTipDone: true,
  })), LEVEL);
  await page.reload();
  await page.waitForSelector('[data-testid="tube-0"]');
  for (const [from, to] of level.solution.slice(0, MOVES_PLAYED)) {
    await page.click(`[data-testid="tube-${from}"]`);
    await page.click(`[data-testid="tube-${to}"]`);
  }
  await page.click(`[data-testid="tube-${level.solution[MOVES_PLAYED][0]}"]`);
  await page.addStyleTag({ content: '.vt-top,.vt-bottom,.vt-toast,.vt-tube-num{visibility:hidden}' });
  // The square cover's title band covers the bottom 30%, so the board is scaled into the top part.
  if (width === height) await page.addStyleTag({ content: '.vt-board{transform:scale(.78) translateY(-14%);transform-origin:50% 50%}' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(RAW, `${name}.png`) });
  await browser.close();
}
server.close();
const r = spawnSync('python', [path.join(HERE, 'covers.py'), RAW, path.join(HERE, 'covers')], { stdio: 'inherit' });
process.exit(r.status ?? 1);

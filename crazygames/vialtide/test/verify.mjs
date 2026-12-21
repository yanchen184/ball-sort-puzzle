// Verifies crazygames/vialtide/vialtide-crazygames.zip with the CrazyGames SDK in local mode.
// Usage (repo root): node crazygames/vialtide/test/verify.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipToTemp, serve, makeChecker } from '../../tools/harness.mjs';
import {
  openCrazy, initialDownload, silent, audible, waitEvent, checkAdCycle, formatEvents,
} from '../../tools/cg-harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const ZIP = path.join(ROOT, 'crazygames/vialtide/vialtide-crazygames.zip');
const LEVELS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/crazygames/levels.json'), 'utf8')).levels;
const FIRST_DOWNLOAD_LIMIT = 20 * 1024 * 1024;
const CJK = /[\u3000-\u9fff\uff00-\uffef]/;

const { check, results } = makeChecker('vialtide');
// CG_CHANNEL=msedge writes its results to test/msedge/.
const OUT = process.env.CG_CHANNEL ? path.join(HERE, process.env.CG_CHANNEL) : HERE;
fs.mkdirSync(OUT, { recursive: true });
const shot = (name) => path.join(OUT, name);
const isPaused = (page) => page.evaluate(() => document.querySelector('[data-testid="vialtide"]').dataset.paused === 'true');

const pkg = unzipToTemp(ZIP);
check('zip has index.html at its root', pkg.hasRootIndex);
check('zip has at most 1500 files', pkg.fileCount <= 1500, `${pkg.fileCount} files`);
check('zip unpacks to at most 250 MB', pkg.bytes <= 250 * 1024 * 1024, `${(pkg.bytes / 1024).toFixed(0)} KB`);
const html = fs.readFileSync(path.join(pkg.dir, 'index.html'), 'utf8');
check('index.html uses relative asset paths only', !/(src|href)="\/(?!\/)/.test(html));
check('index.html loads the CrazyGames SDK v3', html.includes('https://sdk.crazygames.com/crazygames-sdk-v3.js'));

const server = await serve(pkg.dir);

async function solveLevel(page, id) {
  for (const [from, to] of LEVELS[id - 1].solution) {
    await page.click(`[data-testid="tube-${from}"]`);
    await page.click(`[data-testid="tube-${to}"]`);
  }
  await page.waitForSelector('[data-testid="win"]', { timeout: 5000 });
}

// ---- desktop full flow ----
{
  const { browser, page, events, net, log } = await openCrazy(server.url, { viewport: { width: 1280, height: 720 } });
  await page.waitForSelector('[data-testid="tube-0"]');
  check('SDK local mode: game loading start/stop', (await waitEvent(events, 'game loading stop')) >= 0 && events.some((e) => e.name === 'game loading start'));
  const startIdx = await waitEvent(events, 'gameplay start');
  check('new player reaches gameplay with zero clicks', startIdx >= 0);
  const dl = initialDownload(events, net);
  check('initial download within 20 MB', dl && dl.gameBytes <= FIRST_DOWNLOAD_LIMIT, dl ? `${(dl.gameBytes / 1024).toFixed(0)} KB game + ${(dl.sdkBytes / 1024).toFixed(0)} KB SDK in ${dl.gameRequests} requests` : 'no gameplay start');
  const text = await page.evaluate(() => document.body.innerText);
  check('UI text is English only', !CJK.test(text));
  check('in-game tutorial shown on level 1', await page.isVisible('[data-testid="coach"]'));
  await page.screenshot({ path: shot('01-level1-tutorial.png') });

  // Rewarded: extra vial, player-initiated from the footer.
  const rIdx = log.bridge.length;
  await page.click('[data-testid="add-vial"]');
  await checkAdCycle(page, log.bridge, { type: 'rewarded', isPaused, check, startIdx: rIdx, shotDuring: shot('02-rewarded-ad.png') });
  await page.waitForFunction(() => document.querySelectorAll('[data-testid^="tube-"]').length === 6, null, { timeout: 5000 }).catch(() => {});
  check('rewarded ad grants the extra vial', (await page.locator('[data-testid^="tube-"]').count()) === 6);
  check('rewarded button locked after use this level', await page.isDisabled('[data-testid="add-vial"]'));

  const before = events.length;
  await solveLevel(page, 1);
  check('level 1 cleared with the solver solution', await page.isVisible('[data-testid="win"]'));
  check('happytime on level clear', (await waitEvent(events, 'happytime', before)) >= 0);
  check('gameplay stop while the result is shown', (await waitEvent(events, 'gameplay stop', before)) >= 0);
  check('extra vial caps the clear at 2 stars', (await page.locator('[data-testid="win"] .vt-stars .on').count()) <= 2);
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('03-level1-clear.png') });

  await page.click('[data-testid="next"]');
  check('level 2 loads without an ad', await page.textContent('[data-testid="level-title"]') === 'Level 2');
  await solveLevel(page, 2);
  check('level 2 cleared with 3 stars at par', (await page.locator('[data-testid="win"] .vt-stars .on').count()) === 3);
  await page.click('[data-testid="next"]');
  await solveLevel(page, 3);
  const mIdx = log.bridge.length;
  await page.click('[data-testid="next"]');
  await checkAdCycle(page, log.bridge, { type: 'midgame', isPaused, check, startIdx: mIdx, shotDuring: shot('04-midgame-ad.png') });
  await page.waitForFunction(() => document.querySelector('[data-testid="level-title"]').textContent === 'Level 4', null, { timeout: 5000 }).catch(() => {});
  check('midgame after 3 clears, then level 4', await page.textContent('[data-testid="level-title"]') === 'Level 4');

  // Keyboard: pick and drop with number keys, undo with U.
  await page.keyboard.press('1');
  check('keyboard: number key selects a vial', (await page.locator('.vt-tube.is-selected').count()) === 1);
  await page.keyboard.press('Escape');

  // Progression panels.
  await page.click('[data-testid="open-levels"]');
  check('levels panel lists 200 levels', (await page.locator('[data-testid^="level-"]').count()) >= 200);
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('05-levels.png') });
  await page.click('[data-testid="sheet-close"]');
  await page.click('[data-testid="open-goals"]');
  check('daily goals panel opens', await page.isVisible('[data-testid="goals-panel"]'));
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('06-daily-goals.png') });
  await page.click('[data-testid="daily-play"]');
  check('Daily Tide level starts', await page.textContent('[data-testid="level-title"]') === 'Daily Tide');
  await page.click('[data-testid="open-themes"]');
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('07-themes.png') });
  await page.click('[data-testid="sheet-close"]');

  await page.reload();
  await page.waitForSelector('[data-testid="tube-0"]');
  check('progress saved through SDK data (reload keeps level 4 unlocked)', await page.textContent('[data-testid="level-title"]') === 'Level 4');

  check('no page errors', log.pageErrors.length === 0, log.pageErrors.join(' | '));
  check('no 404s', log.notFound.length === 0, log.notFound.join(' | '));
  fs.writeFileSync(path.join(HERE, '.events.json'), JSON.stringify({ events: formatEvents(events), download: dl }, null, 2));
  await browser.close();
}

// ---- 1440 desktop ----
{
  const { browser, page, log } = await openCrazy(server.url, { viewport: { width: 1440, height: 900 } });
  await page.waitForSelector('[data-testid="tube-0"]');
  const fits = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="tube-"]')]
    .every((el) => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
  check('1440 desktop: every vial on screen', fits);
  await page.screenshot({ path: shot('10-desktop-1440.png') });
  check('1440 desktop: no page errors', log.pageErrors.length === 0, log.pageErrors.join('; '));
  await browser.close();
}

// ---- audio: unmuted plays, ?muteAudio=true stays silent ----
{
  const { browser, page } = await openCrazy(server.url, { viewport: { width: 1280, height: 720 } });
  await page.waitForSelector('[data-testid="tube-0"]');
  await page.click('[data-testid="tube-0"]');
  check('sound plays after a tap', await audible(page));
  await browser.close();
}
{
  const { browser, page } = await openCrazy(`${server.url}?muteAudio=true`, { viewport: { width: 1280, height: 720 } });
  await page.waitForSelector('[data-testid="tube-0"]');
  await page.click('[data-testid="tube-0"]');
  await page.click('[data-testid="tube-3"]');
  await page.waitForTimeout(600);
  check('muteAudio=true keeps the game silent', await silent(page));
  await browser.close();
}

// ---- 800x450 readability ----
{
  const { browser, page } = await openCrazy(server.url, { viewport: { width: 800, height: 450 } });
  await page.waitForSelector('[data-testid="tube-0"]');
  const ids = ['undo', 'hint', 'add-vial', 'restart', 'open-goals', 'open-levels', 'open-themes', 'toggle-sound', 'tube-0', 'tube-4'];
  const inView = await page.evaluate((list) => list.filter((id) => {
    const r = document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect();
    return !r || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth;
  }), ids);
  check('800x450: key controls fully on screen', inView.length === 0, inView.join(','));
  const small = await page.evaluate(() => [...document.querySelectorAll('body *')]
    .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.offsetParent !== null)
    .map((el) => [el.textContent.trim().slice(0, 20), parseFloat(getComputedStyle(el).fontSize)])
    .filter(([, size]) => size < 11));
  check('800x450: all text at least 11px', small.length === 0, JSON.stringify(small));
  await page.screenshot({ path: shot('08-800x450.png') });
  await browser.close();
}

// ---- phone 390 portrait with touch ----
{
  const { browser, page, log } = await openCrazy(server.url, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.waitForSelector('[data-testid="tube-0"]');
  for (const [from, to] of LEVELS[0].solution) {
    await page.tap(`[data-testid="tube-${from}"]`);
    await page.tap(`[data-testid="tube-${to}"]`);
  }
  check('390 phone: level 1 cleared by touch', await page.waitForSelector('[data-testid="win"]', { timeout: 5000 }).then(() => true, () => false));
  await page.screenshot({ path: shot('09-phone-clear.png') });
  check('390 phone: no page errors', log.pageErrors.length === 0, log.pageErrors.join(' | '));
  await browser.close();
}

server.close();
const passed = results.filter((r) => r.ok).length;
const events = JSON.parse(fs.readFileSync(path.join(HERE, '.events.json'), 'utf8'));
fs.rmSync(path.join(HERE, '.events.json'));
const lines = [
  '# Vialtide — CrazyGames package verification',
  '',
  `Run at: ${new Date().toISOString()}`,
  `Browser: ${process.env.CG_CHANNEL || 'Playwright Chromium'}`,
  `Package: crazygames/vialtide/vialtide-crazygames.zip (${pkg.fileCount} files, ${(pkg.bytes / 1024).toFixed(0)} KB unpacked)`,
  `Result: ${passed}/${results.length} passed`,
  '',
  ...results.map((r) => `- ${r.ok ? 'PASS' : 'FAIL'} ${r.label}${r.detail ? ` — ${r.detail}` : ''}`),
  '',
  `Initial download: ${events.download ? `${(events.download.gameBytes / 1024).toFixed(0)} KB game + ${(events.download.sdkBytes / 1024).toFixed(0)} KB SDK before first gameplay start` : 'n/a'}`,
  '',
  'SDK events (desktop run):',
  ...events.events.map((e) => `- ${e}`),
  '',
];
fs.writeFileSync(path.join(OUT, 'result.md'), lines.join('\n'));
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify({
  game: 'vialtide', passed, total: results.length, initialDownload: events.download,
  failed: results.filter((r) => !r.ok).map((r) => r.label),
}, null, 2));
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);

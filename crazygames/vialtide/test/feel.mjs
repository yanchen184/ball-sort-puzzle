// Captures the pour feel of crazygames/vialtide/vialtide-crazygames.zip: tilt, pour arc, seal cap,
// fireworks and the chapter scene. Usage (repo root): node crazygames/vialtide/test/feel.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipToTemp, serve, makeChecker } from '../../tools/harness.mjs';
import { openCrazy } from '../../tools/cg-harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const ZIP = path.join(ROOT, 'crazygames/vialtide/vialtide-crazygames.zip');
const LEVELS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/crazygames/levels.json'), 'utf8')).levels;
const OUT = path.join(HERE, 'feel');
fs.mkdirSync(OUT, { recursive: true });
const shot = (name) => path.join(OUT, name);

const { check, results } = makeChecker('vialtide-feel');
const pkg = unzipToTemp(ZIP);
const server = await serve(pkg.dir);

const tubeRotation = (page, t) => page.evaluate((i) => getComputedStyle(document.querySelector(`[data-testid="tube-${i}"]`)).transform, t);

for (const vp of [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844, isMobile: true, hasTouch: true }]) {
  const { browser, page } = await openCrazy(server.url, { viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
  await page.waitForSelector('[data-testid="tube-0"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="scene"]').dataset.scene === 'shallows', null, { timeout: 8000 }).catch(() => {});
  check(`${vp.name}: chapter 1 shows the lagoon scene`, await page.getAttribute('[data-testid="scene"]', 'data-scene') === 'shallows');
  check(`${vp.name}: chapter label shown`, (await page.textContent('[data-testid="chapter"]')).includes('Lagoon'));
  if (await page.isVisible('[data-testid="coach-skip"]').catch(() => false)) await page.click('[data-testid="coach-skip"]');

  const [from, to] = LEVELS[0].solution[0];
  await page.click(`[data-testid="tube-${from}"]`);
  await page.waitForTimeout(250);
  const rot = await tubeRotation(page, from);
  check(`${vp.name}: picked vial tilts`, rot !== 'none' && rot.startsWith('matrix('), rot);
  await page.screenshot({ path: shot(`${vp.name}-01-tilt.png`) });

  await page.click(`[data-testid="tube-${to}"]`);
  await page.waitForTimeout(120);
  const flying = await page.evaluate(() => {
    const el = document.querySelector('.vt-orb.is-flying');
    return el ? el.getAnimations().length : 0;
  });
  check(`${vp.name}: dropped orb flies on an arc animation`, flying > 0);
  await page.screenshot({ path: shot(`${vp.name}-02-arc.png`) });

  for (const [a, b] of LEVELS[0].solution.slice(1)) {
    await page.click(`[data-testid="tube-${a}"]`);
    await page.click(`[data-testid="tube-${b}"]`);
    const caps = await page.locator('.vt-cap').count();
    if (caps > 0 && !fs.existsSync(shot(`${vp.name}-03-seal.png`))) {
      await page.waitForTimeout(200);
      await page.screenshot({ path: shot(`${vp.name}-03-seal.png`) });
    }
  }
  check(`${vp.name}: completed vials get a seal cap`, (await page.locator('.vt-cap').count()) > 0);
  await page.waitForSelector('[data-testid="win"]', { timeout: 5000 });
  check(`${vp.name}: fireworks on level clear`, await page.isVisible('[data-testid="fireworks"]'));
  await page.waitForTimeout(450);
  await page.screenshot({ path: shot(`${vp.name}-04-fireworks.png`) });
  await browser.close();
}

server.close();
const failed = results.filter((r) => !r.ok);
fs.writeFileSync(path.join(OUT, 'result.md'), `# Vialtide feel check\n\n${results.map((r) => `- ${r.ok ? 'PASS' : 'FAIL'} ${r.label}${r.detail ? ` (${r.detail})` : ''}`).join('\n')}\n`);
console.log(`${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);

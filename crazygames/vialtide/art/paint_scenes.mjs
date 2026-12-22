/**
 * Renders the ten line-art chapter scenes (SVG drawn in code) with Chromium, then writes
 * src/crazygames/scenes/<id>.webp through to_webp.py.
 * Usage (repo root): node crazygames/vialtide/art/paint_scenes.mjs [<scene id> ...]
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { W, H } from './brush.mjs';
import { SCENE_ART, svgFor } from './scenes.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const RAW = join(HERE, 'raw');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SCENE_ART);
for (const id of ids) if (!SCENE_ART[id]) throw new Error(`unknown scene ${id}`);
mkdirSync(RAW, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  for (const id of ids) {
    await page.setContent(`<html><body style="margin:0">${svgFor(id)}</body></html>`);
    await page.locator('svg').screenshot({ path: join(RAW, `${id}.png`) });
    const r = spawnSync('python', [join(HERE, 'to_webp.py'), id, id], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error(`to_webp failed for ${id}`);
  }
} finally {
  await browser.close();
}

// Builds the CrazyGames edition (Vialtide) into dist-crazygames/ and packs
// crazygames/vialtide/vialtide-crazygames.zip.
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const OUT = 'dist-crazygames';
const ZIP = 'crazygames/vialtide/vialtide-crazygames.zip';
const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

const run = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} exited with ${r.status}`);
};

rmSync(OUT, { recursive: true, force: true });
run('npx', ['react-scripts', 'build'], {
  BUILD_PATH: OUT,
  PUBLIC_URL: '.',
  REACT_APP_TARGET: 'crazygames',
  GENERATE_SOURCEMAP: 'false',
  INLINE_RUNTIME_CHUNK: 'false',
});

const built = readFileSync(join(OUT, 'index.html'), 'utf8');
const assets = [
  ...built.matchAll(/<script defer="defer" src="[^"]+"><\/script>/g),
  ...built.matchAll(/<link href="[^"]+\.css" rel="stylesheet">/g),
].map((m) => m[0]);
if (assets.length < 2) throw new Error('could not find the built script and stylesheet tags');

writeFileSync(join(OUT, 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#062033">
<link rel="icon" type="image/svg+xml" href="./favicon.svg">
<title>Vialtide</title>
<script src="${SDK_URL}"></script>
<script src="./cg-bridge.js"></script>
${assets.join('\n')}
</head>
<body>
<div id="root"></div>
</body>
</html>
`);

for (const name of ['manifest.json', '404.html', '.nojekyll', 'asset-manifest.json']) {
  rmSync(join(OUT, name), { force: true });
}
rmSync(join(OUT, 'media'), { recursive: true, force: true });
copyFileSync('crazygames/shared/cg-bridge.js', join(OUT, 'cg-bridge.js'));
copyFileSync('crazygames/vialtide/icon.svg', join(OUT, 'favicon.svg'));
if (!existsSync(join(OUT, 'static'))) throw new Error('build output has no static/ folder');

run('python', ['crazygames/tools/pack.py', OUT, ZIP, 'crazygames']);

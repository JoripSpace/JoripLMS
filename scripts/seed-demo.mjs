import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const assets = 'frontend/demo-assets';
const bucket = 'joriplms-local';

function wrangler(...args) {
  const result = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

for (const file of readdirSync(assets).filter(file => /\.(webp|woff2)$/.test(file))) {
  wrangler('r2', 'object', 'put', `${bucket}/site/demo/${file}`, '--local',
    '--file', `${assets}/${file}`, '--content-type', file.endsWith('.woff2') ? 'font/woff2' : 'image/webp');
}
for (const file of ['frontend/demo.sql', 'frontend/demo-showcase.sql', 'frontend/demo-scale.sql', 'frontend/demo-store.sql', 'frontend/demo-practical-courses.sql']) {
  wrangler('d1', 'execute', 'DB', '--local', '--file', file);
}

import { spawnSync } from 'node:child_process';
import { access } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const adminRoot = process.cwd();
const princetaxRoot = path.resolve(
  process.env.JORIP_TAX_WORKSPACE || path.resolve(adminRoot, '..', 'jorip-tax-office-lee-jae-hong'),
);
const syncScript = path.join(princetaxRoot, 'scripts', 'sync-admin-platform.mjs');
await access(syncScript);

const result = spawnSync(
  process.execPath,
  [syncScript, '--reverse', adminRoot, ...process.argv.slice(2)],
  { cwd: princetaxRoot, stdio: 'inherit' },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

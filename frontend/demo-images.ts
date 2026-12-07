import type { Hono } from 'hono';
import { staticCache } from '../src/lib/static-cache.ts';
import type { AppEnv } from '../src/types.ts';

const demoImageFile = /^[a-z0-9-]+-([a-f0-9]{10})\.webp$/;
const storagePrefix = 'site/demo/';
const publicPrefix = '/assets/demo/';
const type = 'image/webp';
const brandFile = 'joriplms-mark-d7f7d39639.webp';
const brandBytes = Uint8Array.from(atob(
  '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'
), char => char.charCodeAt(0));

export function demoImageUrl(key: string) {
  if (!key.startsWith(storagePrefix)) return null;
  const file = key.slice(storagePrefix.length);
  const match = demoImageFile.exec(file);
  return match ? `${publicPrefix}${file}?v=${match[1]}` : null;
}

export const demoBrandUrl = demoImageUrl(storagePrefix + brandFile);

export function registerDemoImages(app: Hono<AppEnv>) {
  app.get(`${publicPrefix}:file`, async c => {
    const file = c.req.param('file');
    const match = demoImageFile.exec(file);
    if (!match) return c.notFound();
    const bytes = file === brandFile ? brandBytes : await c.env.STORAGE.get(storagePrefix + file).then(object => object?.arrayBuffer());
    if (!bytes) return c.notFound();
    const digest = await crypto.subtle.digest('SHA-1', bytes);
    const version = Array.from(new Uint8Array(digest).slice(0, 5), byte => byte.toString(16).padStart(2, '0')).join('');
    if (version !== match[1]) return c.notFound();
    return staticCache(c.req.raw, async () => c.body(bytes, 200, {
      'Content-Type': type,
      'Content-Length': String(bytes.byteLength),
    }), { [publicPrefix + file]: { version, type } });
  });
}

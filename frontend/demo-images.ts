import type { Hono } from 'hono';
import { staticCache } from '../src/lib/static-cache.ts';
import type { AppEnv } from '../src/types.ts';

// Content-addressed demo assets: images, and the SUIT webfont (SIL Open Font License) so no third-party font host is needed.
const demoImageFile = /^[a-z0-9-]+-([a-f0-9]{10})\.(webp|woff2)$/;
const types = { webp: 'image/webp', woff2: 'font/woff2' } as const;
const storagePrefix = 'site/demo/';
const publicPrefix = '/assets/demo/';

export function demoImageUrl(key: string) {
  if (!key.startsWith(storagePrefix)) return null;
  const file = key.slice(storagePrefix.length);
  const match = demoImageFile.exec(file);
  return match ? `${publicPrefix}${file}?v=${match[1]}` : null;
}

export const demoBrandUrl = demoImageUrl('site/demo/joriplms-mark-d7f7d39639.webp');
export const demoFontUrl = demoImageUrl('site/demo/suit-variable-2eaa6fa3a4.woff2')!;

export function registerDemoImages(app: Hono<AppEnv>) {
  app.get(`${publicPrefix}:file`, async c => {
    const file = c.req.param('file');
    const match = demoImageFile.exec(file);
    if (!match) return c.notFound();
    const object = await c.env.STORAGE.get(storagePrefix + file);
    if (!object) return c.notFound();
    const bytes = await object.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-1', bytes);
    const version = Array.from(new Uint8Array(digest).slice(0, 5), byte => byte.toString(16).padStart(2, '0')).join('');
    if (version !== match[1]) return c.notFound();
    const type = types[match[2] as keyof typeof types];
    return staticCache(c.req.raw, async () => c.body(bytes, 200, {
      'Content-Type': type,
      'Content-Length': String(bytes.byteLength),
    }), { [publicPrefix + file]: { version, type } });
  });
}

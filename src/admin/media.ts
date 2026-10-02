export type MediaDuplicatePolicy = 'reuse' | 'reject';

export type MediaPolicy = {
  maxFileSizeMb: number;
  maxPixels: number;
  optimizeMaxEdge: number;
  optimizeQuality: number;
  allowJpeg: boolean;
  allowPng: boolean;
  allowWebp: boolean;
  allowGif: boolean;
  duplicatePolicy: MediaDuplicatePolicy;
};

export const defaultMediaPolicy: MediaPolicy = {
  maxFileSizeMb: 5,
  maxPixels: 40_000_000,
  optimizeMaxEdge: 2400,
  optimizeQuality: 0.82,
  allowJpeg: true,
  allowPng: true,
  allowWebp: true,
  allowGif: true,
  duplicatePolicy: 'reuse',
};

const mediaFileSizeOptions = [1, 2, 5, 10] as const;
const mediaPixelOptions = [5_000_000, 10_000_000, 20_000_000, 40_000_000] as const;
const mediaOptimizeMaxEdgeOptions = [1200, 1600, 2000, 2400, 3200] as const;
const mediaOptimizeQualityOptions = [0.7, 0.75, 0.8, 0.82, 0.85, 0.9] as const;

function settingBoolean(value: string | undefined, fallback: boolean) {
  if (value === undefined || value === '') return fallback;
  return !['0', 'false', 'off', 'no'].includes(value.trim().toLowerCase());
}

export function mediaPolicyFromSettings(settings: Record<string, string>): MediaPolicy {
  const fileSize = Number(settings.media_max_file_size_mb);
  const pixels = Number(settings.media_max_pixels);
  const maxEdge = Number(settings.media_optimize_max_edge);
  const quality = Number(settings.media_optimize_quality);
  return {
    maxFileSizeMb: (mediaFileSizeOptions as readonly number[]).includes(fileSize) ? fileSize : defaultMediaPolicy.maxFileSizeMb,
    maxPixels: (mediaPixelOptions as readonly number[]).includes(pixels) ? pixels : defaultMediaPolicy.maxPixels,
    optimizeMaxEdge: (mediaOptimizeMaxEdgeOptions as readonly number[]).includes(maxEdge) ? maxEdge : defaultMediaPolicy.optimizeMaxEdge,
    optimizeQuality: (mediaOptimizeQualityOptions as readonly number[]).includes(quality) ? quality : defaultMediaPolicy.optimizeQuality,
    allowJpeg: settingBoolean(settings.media_allow_jpeg, defaultMediaPolicy.allowJpeg),
    allowPng: settingBoolean(settings.media_allow_png, defaultMediaPolicy.allowPng),
    allowWebp: settingBoolean(settings.media_allow_webp, defaultMediaPolicy.allowWebp),
    allowGif: settingBoolean(settings.media_allow_gif, defaultMediaPolicy.allowGif),
    duplicatePolicy: settings.media_duplicate_policy === 'reject' ? 'reject' : 'reuse',
  };
}

export function mediaTypeAllowed(policy: MediaPolicy, contentType: string) {
  if (contentType === 'image/jpeg') return policy.allowJpeg;
  if (contentType === 'image/png') return policy.allowPng;
  if (contentType === 'image/webp') return policy.allowWebp;
  if (contentType === 'image/gif') return policy.allowGif;
  return false;
}

export function mediaPolicyOptions() {
  return { fileSizes: mediaFileSizeOptions, pixels: mediaPixelOptions, optimizeMaxEdges: mediaOptimizeMaxEdgeOptions, optimizeQualities: mediaOptimizeQualityOptions };
}

export async function syncMediaUsage(
  db: D1Database,
  storageKey: string | null,
  ownerType: string,
  ownerId: string,
  fieldName: string,
  altText = '',
) {
  const statements = [
    db.prepare('DELETE FROM media_usages WHERE owner_type=? AND owner_id=? AND field_name=?')
      .bind(ownerType, ownerId, fieldName),
  ];
  if (storageKey) {
    statements.push(db.prepare(
      `INSERT INTO media_usages(media_id,owner_type,owner_id,field_name,sort_order,alt_text)
       SELECT id,?,?,?,0,? FROM media_assets WHERE storage_key=? AND status='active'`,
    ).bind(ownerType, ownerId, fieldName, altText, storageKey));
  }
  await db.batch(statements);
}

export function mediaStorageKeysFromHtml(value: string) {
  const keys = new Set<string>();
  const pattern = /<img\b[^>]*\bsrc\s*=\s*(?:"|')\/media\/(site\/[a-z0-9/_-]+\.(?:jpe?g|png|webp|gif))(?:"|')/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(value)) !== null) keys.add(match[1]);
  return [...keys];
}

export async function syncMediaUsageList(
  db: D1Database,
  storageKeys: string[],
  ownerType: string,
  ownerId: string,
  fieldName: string,
  altText = '',
) {
  const uniqueKeys = [...new Set(storageKeys)].slice(0, 100);
  const statements = [
    db.prepare('DELETE FROM media_usages WHERE owner_type=? AND owner_id=? AND field_name=?')
      .bind(ownerType, ownerId, fieldName),
    ...uniqueKeys.map((storageKey, index) => db.prepare(
      `INSERT INTO media_usages(media_id,owner_type,owner_id,field_name,sort_order,alt_text)
       SELECT id,?,?,?,?,? FROM media_assets WHERE storage_key=? AND status='active'`,
    ).bind(ownerType, ownerId, fieldName, index, altText, storageKey)),
  ];
  await db.batch(statements);
}

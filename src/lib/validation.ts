import { HTTPException } from 'hono/http-exception';

export async function readJson(req: { json: () => Promise<unknown> }) {
  try {
    const value = await req.json();
    return value && typeof value === 'object' ? value as Record<string, unknown> : {};
  } catch {
    throw new HTTPException(400, { message: 'invalid_json' });
  }
}

export function requiredText(value: unknown, min: number, max: number) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  return normalized.length >= min && normalized.length <= max ? normalized : null;
}

export function optionalTextValue(value: unknown, max: number) {
  if (value === undefined || value === null || value === '') return '';
  return requiredText(value, 1, max);
}

export function integerValue(value: unknown, min: number, max: number) {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

export function slugValue(value: unknown) {
  return typeof value === 'string' && /^[a-z0-9-]{1,100}$/.test(value) ? value : null;
}

import type { Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { consumeRateLimit, isSameOrigin, rateLimitKey } from '../../security.ts';
import { readJson } from '../../lib/validation.ts';
import type { AppEnv } from '../../types.ts';
import { isMonth, kstDate, readRefundAccount, sessionTimes, type ProgramRow, type ReservationSettings } from './domain.ts';
import {
  createReservation, customerCancel, expireOverdue, findReservation, listPrograms, loadSettings, monthAvailability,
  programBySlug, publicReservation,
} from './service.ts';

const base = '/api/cms/v1/reservations';

export function publicProgram(program: ProgramRow) {
  return {
    slug: program.slug, title: program.title, summary: program.summary, price: program.price, deposit: program.deposit,
    durationMinutes: program.duration_minutes, bookingMode: program.booking_mode, sessionTimes: sessionTimes(program).filter(Boolean),
    capacity: program.capacity, unitLabel: program.unit_label, minParty: program.min_party, maxParty: program.max_party, bookAheadDays: program.book_ahead_days,
    version: program.updated_at,
  };
}

export function publicSettings(settings: ReservationSettings) {
  return {
    open: Boolean(settings.consentText), depositHours: settings.depositHours, expiryAction: settings.expiryAction,
    bank: { name: settings.bankName, account: settings.bankAccount, holder: settings.bankHolder },
    refundRules: settings.refundRules, consentText: settings.consentText, notice: settings.notice,
  };
}

export function registerReservationDelivery(app: Hono<AppEnv>) {
  app.use(base + '*', bodyLimit({ maxSize: 16000 }));
  app.use(base + '*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    if (!c.get('enabledModuleIds')?.has('reservations')) return c.json({ error: 'module_disabled' }, 404);
    await next();
  });

  app.get(base, async c => {
    const [programs, settings] = await Promise.all([listPrograms(c.env.DB, true), loadSettings(c.env.DB)]);
    return c.json({ data: { programs: programs.map(publicProgram), settings: publicSettings(settings), today: kstDate(Date.now()) }, meta: { apiVersion: 'v1' } });
  });

  app.get(base + '/programs/:slug/availability', async c => {
    const month = c.req.query('month') ?? kstDate(Date.now()).slice(0, 7);
    if (!isMonth(month)) return c.json({ error: 'invalid_month' }, 400);
    const program = await programBySlug(c.env.DB, c.req.param('slug') ?? '');
    if (!program) return c.json({ error: 'not_found' }, 404);
    const settings = await loadSettings(c.env.DB);
    const days = await monthAvailability(c.env.DB, program, month, settings);
    return c.json({ data: { program: publicProgram(program), month, days }, meta: { apiVersion: 'v1' } });
  });

  app.post(base, async c => {
    if (!isSameOrigin(c)) return c.json({ error: 'invalid_origin' }, 403);
    if (!await consumeRateLimit(c.env.DB, await rateLimitKey(c, 'reservation-create'), 20, 15 * 60_000)) return c.json({ error: 'rate_limited' }, 429);
    const result = await createReservation(c.env.DB, await readJson(c.req), c.req.header('Idempotency-Key') || '',
      { encryptionKey: c.env.DATA_ENCRYPTION_KEY, salt: c.env.SESSION_HASH_SALT });
    return c.json(result.body, result.status);
  });

  async function lookup(c: Context<AppEnv>) {
    if (!isSameOrigin(c)) return { error: c.json({ error: 'invalid_origin' }, 403) };
    if (!await consumeRateLimit(c.env.DB, await rateLimitKey(c, 'reservation-lookup'), 30, 15 * 60_000)) return { error: c.json({ error: 'rate_limited' }, 429) };
    const input = await readJson(c.req);
    await expireOverdue(c.env.DB);
    const row = await findReservation(c.env.DB, input.number, input.phone, c.env.SESSION_HASH_SALT);
    if (!row) return { error: c.json({ error: 'not_found' }, 404) };
    return { input, row };
  }

  app.post(base + '/lookup', async c => {
    const found = await lookup(c);
    if (found.error) return found.error;
    return c.json({ data: publicReservation(found.row, await loadSettings(c.env.DB)), meta: { apiVersion: 'v1' } });
  });

  app.post(base + '/cancel', async c => {
    const found = await lookup(c);
    if (found.error) return found.error;
    const reason = typeof found.input.reason === 'string' ? found.input.reason.trim() : '';
    const result = await customerCancel(c.env.DB, found.row, readRefundAccount(found.input), reason, c.env.DATA_ENCRYPTION_KEY);
    return c.json(result.body, result.status);
  });
}

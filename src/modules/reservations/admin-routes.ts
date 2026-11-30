import type { Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { tAdmin, adminHtml as html, withAdminLocale } from '../../admin/locale.ts';
import { adminLayout } from '../../admin/ui.ts';
import { redirectToAdminAuth, requireModulePage } from '../../admin/access.ts';
import { hasPermission } from '../../admin/permissions.ts';
import { auditFor } from '../../admin/audit.ts';
import { isSameOrigin, randomHex } from '../../security.ts';
import type { AppEnv } from '../../types.ts';
import {
  addDays, isDate, isTime, kstDate, readProgramInput, readReservationSettings, reservationStatuses,
  type ClosureRow, type ProgramRow, type ReservationStatus,
} from './domain.ts';
import {
  availability, changeReservationStatus, expireOverdue, listPrograms, loadSettings, reservationSecrets, saveSettings, type ReservationRow,
} from './service.ts';
import { closureView, notice, programEditor, programList, reservationDetail, reservationList, scheduleView, settingsView } from './admin-views.ts';

type AdminContext = Context<AppEnv>;
const base = '/admin/reservations';
const ID = /^[a-z0-9-]{1,64}$/;

function page(c: AdminContext, title: string, active: string, body: () => ReturnType<typeof html>) {
  return c.html(withAdminLocale(c.get('adminLocale'), () => adminLayout(tAdmin(title), html`<div class="admin-page">${notice({ saved: c.req.query('saved'), error: c.req.query('error') })}${body()}</div>`, active)));
}

const canManage = (c: AdminContext) => hasPermission(c.get('adminActor').role, 'inquiries.manage');

/** 관리자 화면의 일반 form POST: 같은 출처와 관리 권한을 확인한다. */
function guardPost(c: AdminContext) {
  if (!isSameOrigin(c)) return c.text('요청 출처를 확인할 수 없습니다.', 403);
  if (!canManage(c)) return c.text('이 작업을 수행할 권한이 없습니다.', 403);
  return null;
}

async function form(c: AdminContext) {
  const body = await c.req.parseBody({ all: true });
  const value = (key: string) => { const item = body[key]; return typeof item === 'string' ? item : Array.isArray(item) && typeof item[0] === 'string' ? item[0] : ''; };
  const values = (key: string) => { const item = body[key]; return (Array.isArray(item) ? item : item === undefined ? [] : [item]).filter((entry): entry is string => typeof entry === 'string'); };
  return { value, values };
}

export function registerReservationAdmin(app: Hono<AppEnv>) {
  app.use(base + '*', bodyLimit({ maxSize: 32000 }));
  app.use(base + '*', async (c, next) => {
    const denied = await requireModulePage(c, 'reservations');
    if (denied) return denied;
    if (!c.get('adminActor').setupCompleted) return redirectToAdminAuth(c, '/admin/onboarding');
    await next();
  });

  app.get(base, async c => {
    await expireOverdue(c.env.DB);
    const status = c.req.query('status') ?? '', program = c.req.query('program') ?? '', date = c.req.query('date') ?? '', q = (c.req.query('q') ?? '').trim().slice(0, 20);
    const pageNumber = Math.max(1, Number.parseInt(c.req.query('page') ?? '1', 10) || 1), size = 30;
    const where: string[] = [], args: unknown[] = [];
    if (reservationStatuses.includes(status as ReservationStatus)) { where.push('status=?'); args.push(status); }
    if (ID.test(program)) { where.push('program_id=?'); args.push(program); }
    if (isDate(date)) { where.push('visit_date=?'); args.push(date); }
    if (q) { where.push('reservation_number LIKE ?'); args.push(q.toUpperCase() + '%'); }
    const clause = where.length ? ' WHERE ' + where.join(' AND ') : '';
    // 상태 칩의 건수는 상태 필터를 뺀 나머지 조건으로 센다.
    const chipWhere = where.filter(item => item !== 'status=?'), chipArgs = args.filter((_, index) => where[index] !== 'status=?');
    const [rows, count, programs, statusCounts] = await Promise.all([
      c.env.DB.prepare(`SELECT * FROM reservations${clause} ORDER BY created_at DESC,id LIMIT ? OFFSET ?`).bind(...args, size, (pageNumber - 1) * size).all<ReservationRow>(),
      c.env.DB.prepare(`SELECT COUNT(*) count FROM reservations${clause}`).bind(...args).first<{ count: number }>(),
      listPrograms(c.env.DB, false),
      c.env.DB.prepare(`SELECT status,COUNT(*) count FROM reservations${chipWhere.length ? ' WHERE ' + chipWhere.join(' AND ') : ''} GROUP BY status`).bind(...chipArgs).all<{ status: ReservationStatus; count: number }>(),
    ]);
    const counts = Object.fromEntries(statusCounts.results.map(row => [row.status, row.count]));
    return page(c, '예약 신청 목록', base, () => reservationList(rows.results, programs, { status, program, date, q, page: pageNumber }, count?.count ?? 0, counts, size));
  });

  app.get(base + '/schedule', async c => {
    await expireOverdue(c.env.DB);
    const today = kstDate(Date.now()), query = c.req.query('date') ?? '', date = isDate(query) ? query : today;
    const [programs, settings] = await Promise.all([listPrograms(c.env.DB, false), loadSettings(c.env.DB)]);
    const { results } = await c.env.DB.prepare(`SELECT * FROM reservations WHERE visit_date=? AND status NOT IN ('cancelled','expired') ORDER BY session_time,created_at`).bind(date).all<ReservationRow>();
    const sections = await Promise.all(programs.map(async program => ({
      program, day: (await availability(c.env.DB, program, date, date, settings))[0], reservations: results.filter(row => row.program_id === program.id),
    })));
    return page(c, '예약 현황', base + '/schedule', () => scheduleView(date, sections, addDays(date, -1), addDays(date, 1)));
  });

  app.get(base + '/programs', async c => {
    const programs = await listPrograms(c.env.DB, false);
    return page(c, '예약 상품', base + '/programs', () => programList(programs));
  });
  app.get(base + '/programs/new', c => page(c, '상품 추가', base + '/programs', () => programEditor()));
  app.get(base + '/programs/:id', async c => {
    const program = await c.env.DB.prepare('SELECT * FROM reservation_programs WHERE id=?').bind((c.req.param('id') ?? '')).first<ProgramRow>();
    if (!program) return c.notFound();
    await expireOverdue(c.env.DB);
    const stats = await c.env.DB.prepare(`SELECT
        SUM(CASE WHEN status IN ('pending_deposit','confirmed','cancel_requested') THEN 1 ELSE 0 END) upcoming,
        SUM(CASE WHEN status='pending_deposit' THEN 1 ELSE 0 END) pending
      FROM reservations WHERE program_id=? AND visit_date>=?`).bind(program.id, kstDate(Date.now())).first<{ upcoming: number | null; pending: number | null }>();
    return page(c, '상품 편집', base + '/programs', () => programEditor(program, { upcoming: stats?.upcoming ?? 0, pending: stats?.pending ?? 0 }));
  });

  async function saveProgram(c: AdminContext) {
    const denied = guardPost(c);
    if (denied) return denied;
    const { value, values } = await form(c);
    const id = c.req.param('id') || undefined;
    const input = readProgramInput({
      title: value('title'), slug: value('slug'), summary: value('summary'), price: value('price'), deposit: value('deposit'),
      duration_minutes: value('duration_minutes'), booking_mode: value('booking_mode'), session_times: value('session_times'),
      capacity: value('capacity'), min_party: value('min_party'), max_party: value('max_party'), weekdays: values('weekdays'),
      starts_on: value('starts_on'), ends_on: value('ends_on'), min_notice_hours: value('min_notice_hours'),
      book_ahead_days: value('book_ahead_days'), enabled: value('enabled'), sort_order: value('sort_order') || '0', capacity_group: value('capacity_group'),
      unit_label: value('unit_label'),
    });
    const back = id ? `${base}/programs/${encodeURIComponent(id)}` : `${base}/programs/new`;
    if (!input) return c.redirect(back + '?error=invalid_program', 303);
    const duplicate = await c.env.DB.prepare('SELECT id FROM reservation_programs WHERE slug=? AND id<>?').bind(input.slug, id ?? '').first();
    if (duplicate) return c.redirect(back + '?error=duplicate_slug', 303);
    const version = Number(value('version')), now = Math.max(Date.now(), version + 1);
    const columns = ['slug', 'title', 'summary', 'price', 'deposit', 'duration_minutes', 'booking_mode', 'session_times', 'capacity', 'min_party', 'max_party',
      'weekdays', 'starts_on', 'ends_on', 'min_notice_hours', 'book_ahead_days', 'enabled', 'sort_order', 'capacity_group', 'unit_label'] as const;
    const data = columns.map(column => input[column]);
    let programId = id;
    if (id) {
      const updated = await c.env.DB.prepare(`UPDATE reservation_programs SET ${columns.map(column => column + '=?').join(',')},updated_at=? WHERE id=? AND updated_at=?`)
        .bind(...data, now, id, version).run();
      if (!updated.meta.changes) return c.redirect(back + '?error=version_conflict', 303);
    } else {
      programId = randomHex(12);
      await c.env.DB.prepare(`INSERT INTO reservation_programs(id,${columns.join(',')},created_at,updated_at) VALUES(?,${columns.map(() => '?').join(',')},?,?)`)
        .bind(programId, ...data, now, now).run();
    }
    await auditFor(c, 'reservation.program.save', 'reservation_program', programId!).run();
    return c.redirect(`${base}/programs/${encodeURIComponent(programId!)}?saved=1`, 303);
  }
  app.post(base + '/programs', saveProgram);
  app.post(base + '/programs/:id', saveProgram);

  app.get(base + '/closures', async c => {
    const today = kstDate(Date.now());
    const [{ results }, programs] = await Promise.all([
      c.env.DB.prepare(`SELECT c.*,p.title program_title FROM reservation_closures c LEFT JOIN reservation_programs p ON p.id=c.program_id
        WHERE c.closed_on>=? ORDER BY c.closed_on,c.session_time LIMIT 200`).bind(today).all<ClosureRow & { program_title: string | null }>(),
      listPrograms(c.env.DB, false),
    ]);
    return page(c, '휴무일', base + '/closures', () => closureView(results, programs, today));
  });
  app.post(base + '/closures', async c => {
    const denied = guardPost(c);
    if (denied) return denied;
    const { value } = await form(c);
    const date = value('closed_on'), time = value('session_time').trim(), program = value('program_id'), note = value('note').trim();
    if (!isDate(date) || (time && !isTime(time)) || note.length > 200 || (program && !await c.env.DB.prepare('SELECT id FROM reservation_programs WHERE id=?').bind(program).first()))
      return c.redirect(base + '/closures?error=invalid_closure', 303);
    const id = randomHex(12);
    await c.env.DB.prepare('INSERT INTO reservation_closures(id,program_id,closed_on,session_time,note,created_at) VALUES(?,?,?,?,?,?)')
      .bind(id, program || null, date, time || null, note, Date.now()).run();
    await auditFor(c, 'reservation.closure.create', 'reservation_closure', id, { date, time }).run();
    return c.redirect(base + '/closures?saved=1', 303);
  });
  app.post(base + '/closures/:id/delete', async c => {
    const denied = guardPost(c);
    if (denied) return denied;
    await c.env.DB.prepare('DELETE FROM reservation_closures WHERE id=?').bind((c.req.param('id') ?? '')).run();
    await auditFor(c, 'reservation.closure.delete', 'reservation_closure', (c.req.param('id') ?? '')).run();
    return c.redirect(base + '/closures?saved=1', 303);
  });

  app.get(base + '/settings', async c => {
    const settings = await loadSettings(c.env.DB);
    return page(c, '예약 설정', base + '/settings', () => settingsView(settings));
  });
  app.post(base + '/settings', async c => {
    const denied = guardPost(c);
    if (denied) return denied;
    const { value, values } = await form(c);
    const days = values('refund_days'), percents = values('refund_percent');
    const refundRules = days.map((daysBefore, index) => ({ daysBefore: daysBefore.trim(), percent: (percents[index] ?? '').trim() }))
      .filter(rule => rule.daysBefore !== '' || rule.percent !== '');
    const settings = readReservationSettings({
      depositHours: value('depositHours'), expiryAction: value('expiryAction'), bankName: value('bankName'), bankAccount: value('bankAccount'),
      bankHolder: value('bankHolder'), consentText: value('consentText'), notice: value('notice'), refundRules,
    });
    if (!settings) return c.redirect(base + '/settings?error=invalid_settings', 303);
    await saveSettings(c.env.DB, settings);
    await auditFor(c, 'reservation.settings.save', 'settings', 'reservation_settings').run();
    return c.redirect(base + '/settings?saved=1', 303);
  });

  app.get(base + '/:id', async c => {
    const id = (c.req.param('id') ?? '');
    if (!/^[a-f0-9]{32}$/.test(id)) return c.notFound();
    if (!canManage(c)) return c.text('예약자 정보를 볼 권한이 없습니다.', 403);
    await expireOverdue(c.env.DB);
    const row = await c.env.DB.prepare('SELECT * FROM reservations WHERE id=?').bind(id).first<ReservationRow>();
    if (!row) return c.notFound();
    const [secrets, history] = await Promise.all([
      reservationSecrets(row, c.env.DATA_ENCRYPTION_KEY),
      c.env.DB.prepare('SELECT previous_status,next_status,actor_id,note,created_at FROM reservation_history WHERE reservation_id=? ORDER BY created_at DESC,id LIMIT 100').bind(id)
        .all<{ previous_status: ReservationStatus | null; next_status: ReservationStatus; actor_id: string; note: string; created_at: number }>(),
    ]);
    return page(c, '예약 상세', base, () => reservationDetail(row, secrets, history.results));
  });
  app.post(base + '/:id/status', async c => {
    const denied = guardPost(c);
    if (denied) return denied;
    const id = (c.req.param('id') ?? '');
    if (!/^[a-f0-9]{32}$/.test(id)) return c.notFound();
    const { value } = await form(c);
    const status = value('status') as ReservationStatus, refund = value('refund_amount').trim();
    if (!reservationStatuses.includes(status)) return c.redirect(`${base}/${id}?error=invalid_input`, 303);
    const result = await changeReservationStatus(c.env.DB, id, {
      status, note: value('note').trim(), refundAmount: refund === '' ? undefined : Number(refund), refundCompleted: ['1', 'on'].includes(value('refund_completed')),
    }, c.get('adminActor').username);
    if (result.status === 404) return c.notFound();
    if (result.status !== 200) return c.redirect(`${base}/${id}?error=${encodeURIComponent(String(result.body.error))}`, 303);
    await auditFor(c, 'reservation.status', 'reservation', id, { status }).run();
    return c.redirect(`${base}/${id}?saved=1`, 303);
  });
}

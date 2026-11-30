import { decryptJson, encryptJson, hashOpaqueToken, randomHex } from '../../security.ts';
import {
  addDays, dayAvailability, depositDueAt, isDate, isReservationNumber, isTime, kstDate, monthDays, normalizePhone,
  parseStoredSettings, readCustomer, refundPercent, reservationNumber, reservationSettingsKey, reservationStatusLabels,
  reservationTransitions, sessionTimes, slotStartsAt,
  type ClosureRow, type CustomerInfo, type DayAvailability, type ProgramRow, type RefundAccount, type ReservationSettings, type ReservationStatus,
} from './domain.ts';

export type ReservationRow = {
  id: string; reservation_number: string; program_id: string; program_title: string; visit_date: string; session_time: string;
  party_size: number; unit_price: number; unit_deposit: number; total_amount: number; deposit_amount: number;
  status: ReservationStatus; deposit_due_at: number | null; deposited_at: number | null; customer_cipher: string; phone_hash: string;
  unit_label: string; refund_cipher: string | null; refund_amount: number | null; refund_status: 'none' | 'pending' | 'completed';
  cancel_reason: string; internal_note: string; consent_text: string; consent_at: number; cancelled_at: number | null;
  created_at: number; updated_at: number;
};
type Result = { status: 200 | 201 | 400 | 403 | 404 | 409; body: Record<string, unknown> };

/** 정원 계산에 포함되는 예약. 자동 만료 설정이면 기한 지난 입금 대기는 자리를 잡지 않는다. */
const holdingSql = `(r.status IN ('confirmed','cancel_requested') OR (r.status='pending_deposit' AND (r.deposit_due_at IS NULL OR r.deposit_due_at>? OR ?=1)))`;
const holdingArgs = (settings: ReservationSettings, now: number) => [now, settings.expiryAction === 'manual' ? 1 : 0];
/** 같은 정원 공유 그룹에 속한 상품 id 목록. programSql 은 기준 상품 id 를 돌려주는 SQL 식이다. */
const sharedProgramsSql = (programSql: string) => `(SELECT g.id FROM reservation_programs g, reservation_programs me
  WHERE me.id=${programSql} AND (g.id=me.id OR (me.capacity_group<>'' AND g.capacity_group=me.capacity_group)))`;

export async function loadSettings(db: D1Database) {
  const row = await db.prepare('SELECT setting_value FROM site_settings WHERE setting_key=?').bind(reservationSettingsKey).first<{ setting_value: string }>();
  return parseStoredSettings(row?.setting_value);
}

export async function saveSettings(db: D1Database, settings: ReservationSettings) {
  await db.prepare(`INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES(?,?,?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=excluded.updated_at`)
    .bind(reservationSettingsKey, JSON.stringify(settings), Date.now()).run();
}

export async function listPrograms(db: D1Database, enabledOnly: boolean) {
  const { results } = await db.prepare(`SELECT * FROM reservation_programs${enabledOnly ? ' WHERE enabled=1' : ''} ORDER BY sort_order,title,id LIMIT 100`).all<ProgramRow>();
  return results;
}

export function programBySlug(db: D1Database, slug: string) {
  return db.prepare('SELECT * FROM reservation_programs WHERE slug=? AND enabled=1').bind(slug).first<ProgramRow>();
}

async function closuresBetween(db: D1Database, programId: string, from: string, to: string) {
  const { results } = await db.prepare(`SELECT id,program_id,closed_on,session_time,note FROM reservation_closures
    WHERE closed_on BETWEEN ? AND ? AND (program_id IS NULL OR program_id=?)`).bind(from, to, programId).all<ClosureRow>();
  return results;
}

async function bookedBetween(db: D1Database, programId: string, from: string, to: string, settings: ReservationSettings, now: number) {
  const { results } = await db.prepare(`SELECT visit_date,session_time,SUM(party_size) booked FROM reservations r
    WHERE program_id IN ${sharedProgramsSql('?')} AND visit_date BETWEEN ? AND ? AND ${holdingSql} GROUP BY visit_date,session_time`)
    .bind(programId, from, to, ...holdingArgs(settings, now)).all<{ visit_date: string; session_time: string; booked: number }>();
  return new Map(results.map(row => [`${row.visit_date} ${row.session_time}`, Number(row.booked)]));
}

export async function availability(db: D1Database, program: ProgramRow, from: string, to: string, settings: ReservationSettings, now = Date.now()): Promise<DayAvailability[]> {
  const [booked, closures] = await Promise.all([bookedBetween(db, program.id, from, to, settings, now), closuresBetween(db, program.id, from, to)]);
  const days: DayAvailability[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) days.push(dayAvailability(program, date, booked, closures, now));
  return days;
}

export function monthAvailability(db: D1Database, program: ProgramRow, month: string, settings: ReservationSettings, now = Date.now()) {
  const days = monthDays(month);
  return availability(db, program, days[0], days[days.length - 1], settings, now);
}

export type CreateInput = {
  program?: unknown; version?: unknown; date?: unknown; time?: unknown; party?: unknown;
  customer?: unknown; consent?: unknown; website?: unknown;
};

export async function createReservation(db: D1Database, input: CreateInput, key: string, secrets: { encryptionKey: string; salt: string }, now = Date.now()): Promise<Result> {
  if (!/^[a-zA-Z0-9_-]{16,100}$/.test(key)) return { status: 400, body: { error: 'invalid_idempotency_key' } };
  const requestHash = await hashOpaqueToken(JSON.stringify([input.program, input.version, input.date, input.time, input.party, input.customer, input.consent]), secrets.salt);
  const previous = () => db.prepare('SELECT reservation_number,request_hash FROM reservations WHERE idempotency_key=?').bind(key).first<{ reservation_number: string; request_hash: string }>();
  const replay = (row: { reservation_number: string; request_hash: string }): Result => row.request_hash === requestHash
    ? { status: 200, body: { ok: true, number: row.reservation_number, duplicate: true } }
    : { status: 409, body: { error: 'idempotency_conflict' } };
  const duplicate = await previous();
  if (duplicate) return replay(duplicate);

  const settings = await loadSettings(db);
  if (input.website) return { status: 400, body: { error: 'invalid_input' } };
  if (!settings.consentText || input.consent !== true) return { status: 400, body: { error: 'consent_required' } };
  const program = typeof input.program === 'string' ? await programBySlug(db, input.program) : null;
  if (!program) return { status: 404, body: { error: 'program_unavailable' } };
  if (input.version !== program.updated_at) return { status: 409, body: { error: 'program_changed' } };
  const date = input.date, time = program.booking_mode === 'daily' ? '' : input.time, party = Number(input.party);
  if (!isDate(date) || (program.booking_mode === 'session' && !isTime(time)) || !sessionTimes(program).includes(String(time)))
    return { status: 400, body: { error: 'invalid_slot' } };
  if (!Number.isSafeInteger(party) || party < program.min_party || party > program.max_party) return { status: 400, body: { error: 'invalid_party' } };
  const customer = input.customer && typeof input.customer === 'object' ? readCustomer(input.customer as Record<string, unknown>) : null;
  if (!customer) return { status: 400, body: { error: 'invalid_customer' } };

  const [day] = await availability(db, program, date, date, settings, now);
  const slot = day.slots.find(item => item.time === time);
  if (!slot || slot.state !== 'open') return { status: 409, body: { error: 'slot_unavailable' } };
  if (slot.remaining < party) return { status: 409, body: { error: 'capacity_exceeded', remaining: slot.remaining } };

  const deposit = program.deposit * party, total = program.price * party;
  const due = deposit > 0 ? depositDueAt(settings, now, slotStartsAt(date, String(time))) : null;
  const status: ReservationStatus = deposit > 0 ? 'pending_deposit' : 'confirmed';
  const id = randomHex(16), cipher = await encryptJson(customer, secrets.encryptionKey);
  const phoneHash = await hashOpaqueToken(normalizePhone(customer.phone), secrets.salt);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const number = reservationNumber(now);
    try {
      // 정원·휴무·프로그램 버전을 삽입 문장 안에서 다시 확인해 동시 예약 초과를 막는다.
      const inserted = await db.prepare(`INSERT INTO reservations(id,reservation_number,program_id,program_title,visit_date,session_time,party_size,unit_label,
          unit_price,unit_deposit,total_amount,deposit_amount,status,deposit_due_at,deposited_at,customer_cipher,phone_hash,consent_text,consent_at,
          idempotency_key,request_hash,created_at,updated_at)
        SELECT ?,?,p.id,p.title,?,?,?,p.unit_label,p.price,p.deposit,?,?,?,?,?,?,?,?,?,?,?,?,? FROM reservation_programs p
        WHERE p.id=? AND p.enabled=1 AND p.updated_at=?
          AND NOT EXISTS(SELECT 1 FROM reservation_closures c WHERE c.closed_on=? AND (c.program_id IS NULL OR c.program_id=p.id)
            AND (c.session_time IS NULL OR c.session_time=?))
          AND p.capacity>=?+COALESCE((SELECT SUM(r.party_size) FROM reservations r WHERE r.program_id IN ${sharedProgramsSql('p.id')} AND r.visit_date=? AND r.session_time=? AND ${holdingSql}),0)`)
        .bind(id, number, date, time, party, total, deposit, status, due, status === 'confirmed' ? now : null, cipher, phoneHash,
          settings.consentText, now, key, requestHash, now, now, program.id, program.updated_at, date, time, party, date, time, ...holdingArgs(settings, now)).run();
      if (!inserted.meta.changes) return { status: 409, body: { error: 'slot_unavailable' } };
      await db.prepare(`INSERT INTO reservation_history(id,reservation_id,previous_status,next_status,actor_id,note,created_at) VALUES(?,?,NULL,?,?,?,?)`)
        .bind(randomHex(16), id, status, 'customer', '', now).run();
      return { status: 201, body: { ok: true, number } };
    } catch (error) {
      if (!(error instanceof Error) || !/unique/i.test(error.message)) throw error;
      const existing = await previous();
      if (existing) return replay(existing);
    }
  }
  throw new Error('reservation_number_exhausted');
}

export async function expireOverdue(db: D1Database, now = Date.now()) {
  const settings = await loadSettings(db);
  if (settings.expiryAction !== 'auto_cancel') return 0;
  const { results } = await db.prepare(`SELECT id FROM reservations WHERE status='pending_deposit' AND deposit_due_at IS NOT NULL AND deposit_due_at<=? ORDER BY deposit_due_at LIMIT 100`)
    .bind(now).all<{ id: string }>();
  let expired = 0;
  for (const { id } of results) {
    const [update] = await db.batch([
      db.prepare(`UPDATE reservations SET status='expired',updated_at=? WHERE id=? AND status='pending_deposit'`).bind(now, id),
      db.prepare(`INSERT INTO reservation_history(id,reservation_id,previous_status,next_status,actor_id,note,created_at)
        SELECT ?,?,'pending_deposit','expired','system','입금 기한 경과',? WHERE changes()>0`).bind(randomHex(16), id, now),
    ]);
    expired += update.meta.changes ? 1 : 0;
  }
  return expired;
}

export async function findReservation(db: D1Database, number: unknown, phone: unknown, salt: string) {
  if (!isReservationNumber(number) || typeof phone !== 'string' || normalizePhone(phone).length < 9) return null;
  const row = await db.prepare('SELECT * FROM reservations WHERE reservation_number=?').bind(number).first<ReservationRow>();
  if (!row || row.phone_hash !== await hashOpaqueToken(normalizePhone(phone), salt)) return null;
  return row;
}

export function publicReservation(row: ReservationRow, settings: ReservationSettings, now = Date.now()) {
  const percent = refundPercent(settings.refundRules, row.visit_date, now);
  const paid = row.status === 'confirmed' && row.deposit_amount > 0;
  return {
    number: row.reservation_number, programTitle: row.program_title, date: row.visit_date, time: row.session_time,
    partySize: row.party_size, unitLabel: row.unit_label, totalAmount: row.total_amount, depositAmount: row.deposit_amount,
    balanceAmount: row.total_amount - row.deposit_amount, status: row.status, statusLabel: reservationStatusLabels[row.status],
    depositDueAt: row.deposit_due_at, createdAt: row.created_at,
    bank: row.status === 'pending_deposit' ? { name: settings.bankName, account: settings.bankAccount, holder: settings.bankHolder } : null,
    cancellable: (row.status === 'pending_deposit' || row.status === 'confirmed') && row.visit_date >= kstDate(now),
    refundRequired: paid,
    refundPreview: paid ? { percent, amount: Math.floor(row.deposit_amount * percent / 100) } : null,
    refundAmount: row.refund_amount, refundStatus: row.refund_status,
  };
}

/** 예약자 취소: 입금 전이면 바로 취소, 입금 후면 환불 계좌를 받아 취소 요청으로 넘긴다. */
export async function customerCancel(db: D1Database, row: ReservationRow, refund: RefundAccount | null, reason: string, encryptionKey: string, now = Date.now()): Promise<Result> {
  const settings = await loadSettings(db), view = publicReservation(row, settings, now);
  if (!view.cancellable) return { status: 409, body: { error: 'not_cancellable' } };
  if (view.refundRequired && !refund) return { status: 400, body: { error: 'refund_account_required' } };
  const next: ReservationStatus = view.refundRequired ? 'cancel_requested' : 'cancelled';
  const refundAmount = view.refundPreview?.amount ?? null;
  const [update] = await db.batch([
    db.prepare(`UPDATE reservations SET status=?,refund_cipher=?,refund_amount=?,refund_status=?,cancel_reason=?,cancelled_at=?,updated_at=? WHERE id=? AND status=?`)
      .bind(next, refund ? await encryptJson(refund, encryptionKey) : null, refundAmount, refundAmount ? 'pending' : 'none', reason.slice(0, 500),
        next === 'cancelled' ? now : null, now, row.id, row.status),
    db.prepare(`INSERT INTO reservation_history(id,reservation_id,previous_status,next_status,actor_id,note,created_at)
      SELECT ?,?,?,?,'customer',?,? WHERE changes()>0`).bind(randomHex(16), row.id, row.status, next, reason.slice(0, 500), now),
  ]);
  return update.meta.changes ? { status: 200, body: { ok: true, status: next } } : { status: 409, body: { error: 'status_changed' } };
}

export type AdminChange = { status: ReservationStatus; note?: string; refundAmount?: number | null; refundCompleted?: boolean };

export async function changeReservationStatus(db: D1Database, id: string, change: AdminChange, actor: string, now = Date.now()): Promise<Result> {
  const row = await db.prepare('SELECT * FROM reservations WHERE id=?').bind(id).first<ReservationRow>();
  if (!row) return { status: 404, body: { error: 'not_found' } };
  const note = (change.note ?? '').slice(0, 1000);
  if (change.status === row.status) {
    if (row.status !== 'cancelled' || !change.refundCompleted) return { status: 400, body: { error: 'no_change' } };
  } else if (!reservationTransitions[row.status].includes(change.status)) {
    return { status: 409, body: { error: 'invalid_transition', message: `${reservationStatusLabels[row.status]} 상태에서는 ${reservationStatusLabels[change.status]}(으)로 바꿀 수 없습니다.` } };
  }
  const refundAmount = change.refundAmount ?? row.refund_amount;
  if (refundAmount !== null && (!Number.isSafeInteger(refundAmount) || refundAmount < 0 || refundAmount > row.deposit_amount))
    return { status: 400, body: { error: 'invalid_refund', message: '환불 금액은 0원 이상, 예약금 이하로 입력해 주세요.' } };
  const paidBefore = row.deposited_at !== null;
  // 취소 요청을 반려해 다시 확정하면 대기 중이던 환불 정보는 지운다.
  const nextRefundAmount = change.status === 'cancelled' ? refundAmount : change.status === 'confirmed' ? null : row.refund_amount;
  const refundStatus = change.status === 'confirmed' ? 'none' : change.status !== 'cancelled' ? row.refund_status
    : !paidBefore || !refundAmount ? 'none' : change.refundCompleted ? 'completed' : 'pending';
  const settings = await loadSettings(db);
  // 자리를 잡지 않던 예약을 다시 확정할 때는 남은 정원을 같은 문장에서 확인한다.
  const reclaim = change.status === 'confirmed' && !['pending_deposit', 'cancel_requested', 'confirmed'].includes(row.status);
  const capacityGuard = reclaim || (change.status === 'confirmed' && row.status === 'pending_deposit' && settings.expiryAction === 'auto_cancel' && row.deposit_due_at !== null && row.deposit_due_at <= now)
    ? ` AND (SELECT capacity FROM reservation_programs WHERE id=reservations.program_id)>=party_size+COALESCE((SELECT SUM(r.party_size) FROM reservations r
        WHERE r.program_id IN ${sharedProgramsSql('reservations.program_id')} AND r.visit_date=reservations.visit_date AND r.session_time=reservations.session_time AND r.id<>reservations.id AND ${holdingSql}),0)`
    : '';
  const [update] = await db.batch([
    db.prepare(`UPDATE reservations SET status=?,deposited_at=CASE WHEN ?='confirmed' THEN COALESCE(deposited_at,?) ELSE deposited_at END,
        refund_amount=?,refund_status=?,cancelled_at=CASE WHEN ?='cancelled' THEN COALESCE(cancelled_at,?) ELSE NULL END,
        internal_note=CASE WHEN ?<>'' THEN ? ELSE internal_note END,updated_at=? WHERE id=? AND status=?${capacityGuard}`)
      .bind(change.status, change.status, now, nextRefundAmount, refundStatus, change.status, now,
        note, note, now, id, row.status, ...(capacityGuard ? holdingArgs(settings, now) : [])),
    db.prepare(`INSERT INTO reservation_history(id,reservation_id,previous_status,next_status,actor_id,note,created_at)
      SELECT ?,?,?,?,?,?,? WHERE changes()>0`).bind(randomHex(16), id, row.status, change.status, actor, note, now),
  ]);
  if (update.meta.changes) return { status: 200, body: { ok: true } };
  return capacityGuard
    ? { status: 409, body: { error: 'capacity_exceeded', message: '해당 회차 정원이 차서 다시 확정할 수 없습니다.' } }
    : { status: 409, body: { error: 'status_changed', message: '다른 곳에서 예약 상태가 바뀌었습니다. 새로고침해 주세요.' } };
}

export async function reservationSecrets(row: ReservationRow, encryptionKey: string) {
  const customer = await decryptJson<CustomerInfo>(row.customer_cipher, encryptionKey);
  const refund = row.refund_cipher ? await decryptJson<RefundAccount>(row.refund_cipher, encryptionKey) : null;
  return { customer, refund };
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import worker from '../src/index.ts'
import { memoryD1 } from './support/sqlite.ts'
import {
  addDays, dayAvailability, depositDueAt, kstDate, readProgramInput, readReservationSettings, refundPercent, reservationNumber,
  isReservationNumber, type ProgramRow,
} from '../src/modules/reservations/domain.ts'
import { changeReservationStatus, createReservation, customerCancel, expireOverdue, findReservation, type ReservationRow } from '../src/modules/reservations/service.ts'

const secrets = { encryptionKey: 'reservation-test-key', salt: 'reservation-test-salt' }
const DAY = 86_400_000
const customer = { name: '테스트 예약자', phone: '010-1234-5678', email: '', depositor: '', memo: '' }

function program(overrides: Partial<ProgramRow> = {}): ProgramRow {
  return {
    id: 'p1', slug: 'p1', title: '체험', summary: '', price: 30000, deposit: 10000, duration_minutes: 120, booking_mode: 'session',
    session_times: '["11:00","14:00"]', capacity: 4, min_party: 1, max_party: 4, weekdays: 127, starts_on: null, ends_on: null,
    min_notice_hours: 24, book_ahead_days: 60, enabled: 1, sort_order: 0, capacity_group: '', unit_label: '명', created_at: 1, updated_at: 1, ...overrides,
  }
}

const BANK_ACCOUNT = '000-1111-2222'

// 템플릿 migration은 프로그램을 만들지 않으므로 테스트가 직접 프로그램과 계좌·동의 안내를 넣는다.
function setup() {
  const memory = memoryD1()
  const settings = memory.sqlite.prepare(`SELECT setting_value FROM site_settings WHERE setting_key='reservation_settings'`).get() as { setting_value: string }
  const defaults = JSON.parse(settings.setting_value) as Record<string, unknown>
  assert.deepEqual([defaults.bankAccount, defaults.consentText, defaults.depositHours, defaults.expiryAction], ['', '', 24, 'auto_cancel'], 'default settings stay neutral')
  assert.equal((memory.sqlite.prepare('SELECT COUNT(*) AS n FROM reservation_programs').get() as { n: number }).n, 0, 'no programs are seeded')
  memory.sqlite.prepare(`UPDATE site_settings SET setting_value=json_set(setting_value,'$.consentText','테스트 동의 안내','$.bankName','테스트은행','$.bankAccount',?,'$.bankHolder','테스트 예금주') WHERE setting_key='reservation_settings'`).run(BANK_ACCOUNT)
  const insert = memory.sqlite.prepare(`INSERT INTO reservation_programs (id, slug, title, summary, price, deposit, duration_minutes, booking_mode, session_times, capacity, min_party, max_party, enabled, sort_order, capacity_group, created_at, updated_at)
    VALUES (?, ?, ?, '', 30000, 10000, 120, 'session', '["11:00","14:00"]', ?, 1, ?, ?, ?, 'studio', 1000, 1000)`)
  insert.run('program-class-a', 'class-a', '체험 A', 4, 4, 1, 1)
  insert.run('program-class-b', 'class-b', '체험 B', 12, 12, 0, 2)
  const row = memory.sqlite.prepare(`SELECT updated_at FROM reservation_programs WHERE slug='class-a'`).get() as { updated_at: number }
  return { ...memory, version: row.updated_at }
}

function enableModule(sqlite: ReturnType<typeof memoryD1>['sqlite']) {
  sqlite.prepare(`UPDATE site_settings SET setting_value=json_insert(setting_value,'$[#]','reservations') WHERE setting_key='enabled_modules'`).run()
}

const visit = (now: number, days = 5) => addDays(kstDate(now), days)
const input = (version: number, date: string, party = 2, time = '11:00') => ({ program: 'class-a', version, date, time, party, customer, consent: true })

test('domain validates programs, settings, refund rules and slot availability', () => {
  assert.equal(readProgramInput({ title: 'x', slug: 'x', booking_mode: 'session', session_times: '', price: 1, deposit: 1, capacity: 1, min_party: 1, max_party: 1, min_notice_hours: 0, book_ahead_days: 1, weekdays: ['1'] }), null)
  const daily = readProgramInput({ title: '하루', slug: 'day-a', booking_mode: 'daily', session_times: '', price: 100, deposit: 50, capacity: 8, min_party: 1, max_party: 4, min_notice_hours: 0, book_ahead_days: 30, weekdays: ['0', '6'], enabled: '1' })
  assert.equal(daily?.weekdays, 0b1000001)
  assert.equal(daily?.session_times, '[]')
  assert.equal(readProgramInput({ title: 'x', slug: 'x', booking_mode: 'daily', price: 100, deposit: 200, capacity: 1, min_party: 1, max_party: 1, min_notice_hours: 0, book_ahead_days: 1, weekdays: ['1'] }), null, 'deposit cannot exceed price')

  const settings = readReservationSettings({ depositHours: '24', expiryAction: 'manual', bankName: '', bankAccount: '', bankHolder: '', consentText: '', notice: '', refundRules: [{ daysBefore: '0', percent: '0' }, { daysBefore: '4', percent: '100' }] })
  assert.deepEqual(settings?.refundRules.map(rule => rule.daysBefore), [4, 0])
  assert.equal(readReservationSettings({ depositHours: 1, expiryAction: 'x', refundRules: [] }), null)

  const now = Date.parse('2026-12-01T00:00:00+09:00'), rules = settings!.refundRules
  assert.equal(refundPercent(rules, '2026-12-05', now), 100)
  assert.equal(refundPercent(rules, '2026-12-03', now), 0)
  assert.equal(depositDueAt({ depositHours: 24 }, now, now + 2 * 3_600_000), now + 2 * 3_600_000, 'deadline never passes the session start')
  assert.equal(depositDueAt({ depositHours: 0 }, now, now + DAY), null)
  assert.ok(isReservationNumber(reservationNumber(now)))

  const p = program({ weekdays: 127 & ~(1 << 2) }) // 화요일 휴무
  const booked = new Map([['2026-12-04 11:00', 4], ['2026-12-04 14:00', 3]])
  assert.equal(dayAvailability(p, '2026-12-01', booked, [], now).state, 'unavailable', 'inside minimum notice')
  assert.equal(dayAvailability(p, '2026-12-08', booked, [], now).state, 'unavailable', 'closed weekday')
  const busy = dayAvailability(p, '2026-12-04', booked, [], now)
  assert.deepEqual(busy.slots.map(slot => [slot.state, slot.remaining]), [['full', 0], ['open', 1]])
  const closed = dayAvailability(p, '2026-12-05', booked, [{ id: 'c', program_id: null, closed_on: '2026-12-05', session_time: null, note: '' }], now)
  assert.equal(closed.state, 'closed')
  const oneSlot = dayAvailability(p, '2026-12-05', booked, [{ id: 'c', program_id: 'p1', closed_on: '2026-12-05', session_time: '11:00', note: '' }], now)
  assert.deepEqual(oneSlot.slots.map(slot => slot.state), ['closed', 'open'])
  assert.equal(dayAvailability(p, addDays('2026-12-01', 61), booked, [], now).state, 'unavailable', 'beyond booking window')
})

test('reservations enforce capacity atomically, deduplicate retries and expire unpaid seats', async () => {
  const { db, sqlite, close, version } = setup()
  try {
    const now = Date.now(), date = visit(now)
    const first = await createReservation(db, input(version, date, 3), 'reservation-key-0001', secrets, now)
    assert.equal(first.status, 201)
    const replay = await createReservation(db, input(version, date, 3), 'reservation-key-0001', secrets, now)
    assert.deepEqual([replay.status, replay.body.number], [200, first.body.number])
    assert.equal((await createReservation(db, input(version, date, 2), 'reservation-key-0001', secrets, now)).status, 409, 'same key with a different request')
    const over = await createReservation(db, input(version, date, 2), 'reservation-key-0002', secrets, now)
    assert.deepEqual([over.status, over.body.error, over.body.remaining], [409, 'capacity_exceeded', 1])
    assert.equal((await createReservation(db, input(version + 1, date, 1), 'reservation-key-0003', secrets, now)).status, 409, 'stale program version')
    assert.equal((await createReservation(db, { ...input(version, date, 1), consent: false }, 'reservation-key-0004', secrets, now)).status, 400)
    assert.equal((await createReservation(db, input(version, date, 1, '12:00'), 'reservation-key-0005', secrets, now)).status, 400)

    const row = sqlite.prepare('SELECT * FROM reservations WHERE reservation_number=?').get(String(first.body.number)) as ReservationRow
    assert.equal(row.status, 'pending_deposit')
    assert.equal(row.deposit_amount, 30000)
    assert.equal(row.total_amount, 90000)
    assert.equal(row.deposit_due_at, now + 24 * 3_600_000)
    assert.doesNotMatch(row.customer_cipher, /010-1234-5678/)
    assert.equal(await findReservation(db, row.reservation_number, '01099998888', secrets.salt), null)
    assert.ok(await findReservation(db, row.reservation_number, '010 1234 5678', secrets.salt))

    // 기한이 지나면 자동 취소되고 자리가 풀린다.
    const later = now + 25 * 3_600_000
    assert.equal((await createReservation(db, input(version, date, 2), 'reservation-key-0006', secrets, later)).status, 201, 'overdue seats are not held')
    assert.equal(await expireOverdue(db, later), 1)
    assert.equal((sqlite.prepare('SELECT status FROM reservations WHERE id=?').get(row.id) as { status: string }).status, 'expired')
    // 늦게 입금된 만료 예약은 남은 정원 안에서만 다시 확정할 수 있다.
    assert.equal((await createReservation(db, input(version, date, 2), 'reservation-key-0007', secrets, later)).status, 201)
    const reclaim = await changeReservationStatus(db, row.id, { status: 'confirmed' }, 'admin', later)
    assert.deepEqual([reclaim.status, reclaim.body.error], [409, 'capacity_exceeded'])

    sqlite.prepare(`UPDATE site_settings SET setting_value=json_set(setting_value,'$.expiryAction','manual') WHERE setting_key='reservation_settings'`).run()
    const manual = await createReservation(db, input(version, visit(now, 6), 4), 'reservation-key-0008', secrets, now)
    assert.equal(manual.status, 201)
    assert.equal(await expireOverdue(db, later), 0, 'manual mode keeps overdue reservations')
    assert.equal((await createReservation(db, input(version, visit(now, 6), 1), 'reservation-key-0009', secrets, later)).status, 409, 'manual mode keeps holding the seat')
  } finally {
    close()
  }
})

test('programs in the same capacity group share one session capacity', async () => {
  const { db, sqlite, close, version } = setup()
  try {
    sqlite.prepare(`UPDATE reservation_programs SET enabled=1,capacity=4,max_party=4 WHERE slug='class-b'`).run()
    const other = (sqlite.prepare(`SELECT updated_at FROM reservation_programs WHERE slug='class-b'`).get() as { updated_at: number }).updated_at
    const now = Date.now(), date = visit(now)
    assert.equal((await createReservation(db, input(version, date, 3), 'reservation-key-0301', secrets, now)).status, 201)
    const shared = await createReservation(db, { ...input(other, date, 2), program: 'class-b' }, 'reservation-key-0302', secrets, now)
    assert.deepEqual([shared.status, shared.body.remaining], [409, 1], 'the studio group is already holding 3 of 4 seats')
    assert.equal((await createReservation(db, { ...input(other, date, 2, '14:00'), program: 'class-b' }, 'reservation-key-0303', secrets, now)).status, 201, 'other sessions are separate')
    sqlite.prepare(`UPDATE reservation_programs SET capacity_group='' WHERE slug='class-b'`).run()
    assert.equal((await createReservation(db, { ...input(other, date, 2), program: 'class-b' }, 'reservation-key-0304', secrets, now)).status, 201, 'ungrouped programs count separately')
    assert.equal(readProgramInput({ title: 'x', slug: 'x', booking_mode: 'daily', price: 1, deposit: 1, capacity: 1, min_party: 1, max_party: 1, min_notice_hours: 0, book_ahead_days: 1, weekdays: ['1'], capacity_group: 'Bad Group' }), null)
  } finally {
    close()
  }
})

test('customers cancel unpaid reservations directly and paid ones through a refund request', async () => {
  const { db, sqlite, close, version } = setup()
  try {
    const now = Date.now()
    const load = (number: unknown) => sqlite.prepare('SELECT * FROM reservations WHERE reservation_number=?').get(String(number)) as ReservationRow
    const unpaid = await createReservation(db, input(version, visit(now, 10), 1), 'reservation-key-0101', secrets, now)
    assert.equal((await customerCancel(db, load(unpaid.body.number), null, '일정 변경', secrets.encryptionKey, now)).body.status, 'cancelled')

    const paid = await createReservation(db, input(version, visit(now, 3), 2), 'reservation-key-0102', secrets, now)
    const id = load(paid.body.number).id
    assert.equal((await changeReservationStatus(db, id, { status: 'confirmed' }, 'admin', now)).status, 200)
    assert.equal((await customerCancel(db, load(paid.body.number), null, '', secrets.encryptionKey, now)).body.error, 'refund_account_required')
    const refund = { bank: '테스트은행', account: '123-456-7890', holder: '테스트 예약자' }
    const requested = await customerCancel(db, load(paid.body.number), refund, '개인 사정', secrets.encryptionKey, now)
    assert.equal(requested.body.status, 'cancel_requested')
    const pending = load(paid.body.number)
    assert.deepEqual([pending.refund_amount, pending.refund_status], [16000, 'pending'], '3일 전 80% 환불')
    assert.doesNotMatch(String(pending.refund_cipher), /123-456-7890/)

    assert.equal((await changeReservationStatus(db, id, { status: 'cancelled', refundAmount: 30000 }, 'admin', now)).body.error, 'invalid_refund')
    assert.equal((await changeReservationStatus(db, id, { status: 'cancelled' }, 'admin', now)).status, 200)
    assert.equal(load(paid.body.number).refund_status, 'pending')
    assert.equal((await changeReservationStatus(db, id, { status: 'cancelled', refundCompleted: true }, 'admin', now)).status, 200)
    assert.equal(load(paid.body.number).refund_status, 'completed')
    assert.equal((await changeReservationStatus(db, id, { status: 'confirmed' }, 'admin', now)).body.error, 'invalid_transition')
    const history = sqlite.prepare('SELECT next_status FROM reservation_history WHERE reservation_id=? ORDER BY created_at,rowid').all(id).map(item => (item as { next_status: string }).next_status)
    assert.deepEqual(history, ['pending_deposit', 'confirmed', 'cancel_requested', 'cancelled', 'cancelled'])
  } finally {
    close()
  }
})

test('the delivery API and admin pages work end to end', async () => {
  const { db, sqlite, close } = setup()
  const env = { DB: db, STORAGE: {} as R2Bucket, SESSION_HASH_SALT: secrets.salt, DATA_ENCRYPTION_KEY: secrets.encryptionKey }
  const ctx = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext
  const origin = 'https://cms.example.test'
  const request = (path: string, init?: RequestInit) => worker.fetch(new Request(origin + path, init), env, ctx)
  const post = (path: string, body: object, headers: Record<string, string> = {}) => request(path, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
  })
  try {
    assert.equal((await request('/api/cms/v1/reservations')).status, 404, 'the module is opt-in')
    enableModule(sqlite)
    const listing = await (await request('/api/cms/v1/reservations')).json() as { data: { programs: Array<{ slug: string; version: number }>; settings: { open: boolean; bank: { account: string } } } }
    assert.deepEqual(listing.data.programs.map(item => item.slug), ['class-a'])
    assert.equal(listing.data.settings.open, true)
    assert.equal(listing.data.settings.bank.account, BANK_ACCOUNT)
    const now = Date.now(), date = visit(now, 7)
    const month = await (await request(`/api/cms/v1/reservations/programs/class-a/availability?month=${date.slice(0, 7)}`)).json() as { data: { days: Array<{ date: string; state: string }> } }
    assert.equal(month.data.days.find(day => day.date === date)?.state, 'open')
    assert.equal((await request('/api/cms/v1/reservations/programs/class-b/availability')).status, 404, 'closed programs are hidden')

    const body = input(listing.data.programs[0].version, date, 2)
    assert.equal((await post('/api/cms/v1/reservations', body, { Origin: 'https://elsewhere.example', 'Idempotency-Key': 'reservation-key-0201' })).status, 403)
    const created = await post('/api/cms/v1/reservations', body, { 'Idempotency-Key': 'reservation-key-0201' })
    assert.equal(created.status, 201)
    const { number } = await created.json() as { number: string }
    assert.equal((await post('/api/cms/v1/reservations/lookup', { number, phone: '010-0000-0000' })).status, 404)
    const found = await (await post('/api/cms/v1/reservations/lookup', { number, phone: '01012345678' })).json() as { data: { status: string; bank: { account: string } | null; depositAmount: number } }
    assert.deepEqual([found.data.status, found.data.depositAmount, found.data.bank?.account], ['pending_deposit', 20000, BANK_ACCOUNT])

    const password = 'ReservationAdmin123!'
    const setupResponse = await post('/api/admin/setup', { username: 'reservation-admin', displayName: '운영자', password, passwordConfirm: password })
    assert.equal(setupResponse.status, 200)
    const cookie = setupResponse.headers.get('Set-Cookie')!.split(';')[0]
    assert.equal((await post('/api/admin/onboarding', { displayName: '운영자', modules: ['reservations'] }, { Cookie: cookie })).status, 200)
    assert.equal((await request('/admin/reservations')).status, 302)
    const list = await request('/admin/reservations', { headers: { Cookie: cookie } })
    assert.equal(list.status, 200)
    const id = String((sqlite.prepare('SELECT id FROM reservations WHERE reservation_number=?').get(number) as { id: string }).id)
    assert.match(await list.text(), new RegExp(number))
    assert.match(await (await request(`/admin/reservations/${id}`, { headers: { Cookie: cookie } })).text(), /테스트 예약자/)
    for (const path of ['/admin/reservations/schedule?date=' + date, '/admin/reservations/programs', '/admin/reservations/programs/program-class-a', '/admin/reservations/closures', '/admin/reservations/settings'])
      assert.equal((await request(path, { headers: { Cookie: cookie } })).status, 200, path)

    const formPost = (path: string, fields: Record<string, string | string[]>, from = origin) => {
      const data = new URLSearchParams()
      for (const [key, value] of Object.entries(fields)) for (const item of [value].flat()) data.append(key, item)
      return request(path, { method: 'POST', headers: { Origin: from, Cookie: cookie }, body: data })
    }
    assert.equal((await formPost(`/admin/reservations/${id}/status`, { status: 'confirmed' }, 'https://elsewhere.example')).status, 403)
    const confirmed = await formPost(`/admin/reservations/${id}/status`, { status: 'confirmed', note: '입금 확인' })
    assert.equal(confirmed.headers.get('Location'), `/admin/reservations/${id}?saved=1`)
    assert.equal((sqlite.prepare('SELECT status FROM reservations WHERE id=?').get(id) as { status: string }).status, 'confirmed')

    const closure = await formPost('/admin/reservations/closures', { closed_on: date, session_time: '14:00', program_id: '', note: '행사' })
    assert.equal(closure.headers.get('Location'), '/admin/reservations/closures?saved=1')
    const afterClosure = await (await request(`/api/cms/v1/reservations/programs/class-a/availability?month=${date.slice(0, 7)}`)).json() as { data: { days: Array<{ date: string; slots: Array<{ time: string; state: string }> }> } }
    assert.deepEqual(afterClosure.data.days.find(day => day.date === date)?.slots.map(slot => slot.state), ['open', 'closed'])

    const saved = await formPost('/admin/reservations/programs', {
      version: '0', title: '하루 체험', slug: 'daily-tour', summary: '', price: '20000', deposit: '0', duration_minutes: '', booking_mode: 'daily',
      session_times: '', capacity: '10', min_party: '1', max_party: '5', weekdays: ['1', '2', '3', '4', '5'], starts_on: '', ends_on: '',
      min_notice_hours: '0', book_ahead_days: '30', enabled: '1', sort_order: '5', unit_label: '팀',
    })
    assert.match(String(saved.headers.get('Location')), /\/admin\/reservations\/programs\/[a-f0-9]{24}\?saved=1/)
    const daily = sqlite.prepare("SELECT id,unit_label,updated_at FROM reservation_programs WHERE slug='daily-tour'").get() as { id: string; unit_label: string; updated_at: number }
    assert.equal(daily.unit_label, '팀')
    const team = await post('/api/cms/v1/reservations', { program: 'daily-tour', version: daily.updated_at, date: visit(Date.now(), 2), party: 2, customer, consent: true }, { 'Idempotency-Key': 'reservation-key-0202' })
    assert.equal(team.status, 201, 'a zero-deposit daily booking is confirmed immediately')
    assert.deepEqual({ ...sqlite.prepare('SELECT unit_label,status FROM reservations WHERE program_id=?').get(daily.id) }, { unit_label: '팀', status: 'confirmed' })
    assert.equal((await formPost('/admin/reservations/settings', { depositHours: '12', expiryAction: 'manual', bankName: 'A', bankAccount: '1', bankHolder: 'B', consentText: '동의', notice: '', refund_days: ['3', '3'], refund_percent: ['100', '50'] })).headers.get('Location'), '/admin/reservations/settings?error=invalid_settings')
    assert.equal((await formPost('/admin/reservations/settings', { depositHours: '12', expiryAction: 'manual', bankName: 'A', bankAccount: '1', bankHolder: 'B', consentText: '동의', notice: '', refund_days: ['3', '0', '', ''], refund_percent: ['100', '0', '', ''] })).headers.get('Location'), '/admin/reservations/settings?saved=1')
    const savedRules = JSON.parse(String((sqlite.prepare("SELECT setting_value FROM site_settings WHERE setting_key='reservation_settings'").get() as { setting_value: string }).setting_value)).refundRules
    assert.deepEqual(savedRules, [{ daysBefore: 3, percent: 100 }, { daysBefore: 0, percent: 0 }])
  } finally {
    close()
  }
})

test('the reservations migration is safe to rerun on sites that already created the tables', () => {
  const { sqlite, close } = memoryD1()
  try {
    sqlite.prepare(`INSERT INTO reservation_programs(id,slug,title,price,deposit,capacity,created_at,updated_at) VALUES('keep','keep','유지',1,1,1,1,1)`).run()
    sqlite.exec(readFileSync('migrations/047_reservations.sql', 'utf8'))
    assert.equal((sqlite.prepare('SELECT COUNT(*) AS count FROM reservation_programs').get() as { count: number }).count, 1)
  } finally {
    close()
  }
})

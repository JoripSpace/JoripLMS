export const reservationStatuses = ['pending_deposit', 'confirmed', 'cancel_requested', 'cancelled', 'expired', 'completed', 'no_show'] as const;
export type ReservationStatus = typeof reservationStatuses[number];
export const reservationStatusLabels: Record<ReservationStatus, string> = {
  pending_deposit: '입금 대기',
  confirmed: '예약 확정',
  cancel_requested: '취소 요청',
  cancelled: '취소',
  expired: '입금 기한 만료',
  completed: '이용 완료',
  no_show: '노쇼',
};
/** 정원을 차지하는 상태. 입금 대기는 기한이 남았거나 수동 만료 설정일 때만 자리를 잡는다. */
export const seatHoldingStatuses = ['confirmed', 'cancel_requested'] as const;

/** 관리자가 바꿀 수 있는 상태 흐름 */
export const reservationTransitions: Record<ReservationStatus, readonly ReservationStatus[]> = {
  pending_deposit: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'no_show', 'cancelled'],
  cancel_requested: ['cancelled', 'confirmed'],
  expired: ['confirmed', 'cancelled'],
  cancelled: [],
  completed: ['confirmed'],
  no_show: ['confirmed'],
};

export type BookingMode = 'session' | 'daily';
export type ExpiryAction = 'auto_cancel' | 'manual';
export type RefundRule = { daysBefore: number; percent: number };

export type ReservationSettings = {
  depositHours: number;
  expiryAction: ExpiryAction;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  consentText: string;
  notice: string;
  refundRules: RefundRule[];
};

export type ProgramRow = {
  id: string; slug: string; title: string; summary: string; price: number; deposit: number;
  duration_minutes: number | null; booking_mode: BookingMode; session_times: string; capacity: number;
  min_party: number; max_party: number; weekdays: number; starts_on: string | null; ends_on: string | null;
  min_notice_hours: number; book_ahead_days: number; enabled: number; sort_order: number; capacity_group: string; unit_label: string;
  created_at: number; updated_at: number;
};

export type ClosureRow = { id: string; program_id: string | null; closed_on: string; session_time: string | null; note: string };

export const reservationSettingsKey = 'reservation_settings';
export const defaultRefundRules: RefundRule[] = [
  { daysBefore: 4, percent: 100 }, { daysBefore: 3, percent: 80 }, { daysBefore: 2, percent: 70 },
  { daysBefore: 1, percent: 50 }, { daysBefore: 0, percent: 0 },
];
export const defaultReservationSettings: ReservationSettings = {
  depositHours: 24, expiryAction: 'auto_cancel', bankName: '', bankAccount: '', bankHolder: '',
  consentText: '', notice: '', refundRules: defaultRefundRules,
};

const DAY_MS = 86_400_000;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const isTime = (value: unknown): value is string => typeof value === 'string' && TIME.test(value);
export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
export const isMonth = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

const integer = (value: unknown, min: number, max: number) => {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value;
  return typeof number === 'number' && Number.isSafeInteger(number) && number >= min && number <= max ? number : null;
};

export function readRefundRules(input: unknown): RefundRule[] | null {
  if (!Array.isArray(input) || !input.length || input.length > 10) return null;
  const rules: RefundRule[] = [];
  for (const item of input) {
    const daysBefore = integer(item?.daysBefore, 0, 365), percent = integer(item?.percent, 0, 100);
    if (daysBefore === null || percent === null || rules.some(rule => rule.daysBefore === daysBefore)) return null;
    rules.push({ daysBefore, percent });
  }
  return rules.sort((a, b) => b.daysBefore - a.daysBefore);
}

export function readReservationSettings(input: unknown): ReservationSettings | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const source = input as Record<string, unknown>;
  const text = (key: string, max: number) => {
    const value = source[key] ?? '';
    return typeof value === 'string' && value.trim().length <= max ? value.trim() : null;
  };
  const depositHours = integer(source.depositHours, 0, 720);
  const expiryAction = source.expiryAction === 'manual' ? 'manual' : source.expiryAction === 'auto_cancel' ? 'auto_cancel' : null;
  const bankName = text('bankName', 50), bankAccount = text('bankAccount', 50), bankHolder = text('bankHolder', 50);
  const consentText = text('consentText', 5000), notice = text('notice', 3000);
  const refundRules = readRefundRules(source.refundRules);
  if (depositHours === null || !expiryAction || bankName === null || bankAccount === null || bankHolder === null
    || consentText === null || notice === null || !refundRules) return null;
  return { depositHours, expiryAction, bankName, bankAccount, bankHolder, consentText, notice, refundRules };
}

export function parseStoredSettings(value: string | null | undefined): ReservationSettings {
  if (!value) return defaultReservationSettings;
  try {
    return readReservationSettings(JSON.parse(value)) ?? defaultReservationSettings;
  } catch {
    return defaultReservationSettings;
  }
}

export function sessionTimes(program: Pick<ProgramRow, 'booking_mode' | 'session_times'>): string[] {
  if (program.booking_mode === 'daily') return [''];
  try {
    const times = JSON.parse(program.session_times);
    return Array.isArray(times) ? times.filter(isTime).sort() : [];
  } catch {
    return [];
  }
}

function weekdayMask(values: readonly unknown[]) {
  let mask = 0;
  for (const value of values) {
    const day = integer(value, 0, 6);
    if (day === null) return null;
    mask |= 1 << day;
  }
  return mask;
}

export type ProgramInput =Omit<ProgramRow, 'id' | 'created_at' | 'updated_at'>;

export function readProgramInput(source: Record<string, unknown>): ProgramInput | null {
  const text = (key: string, max: number) => typeof source[key] === 'string' ? (source[key] as string).trim().slice(0, max + 1) : '';
  const title = text('title', 120), slug = text('slug', 80), summary = text('summary', 500), group = text('capacity_group', 40), unit = text('unit_label', 10) || '명';
  const mode = source.booking_mode === 'daily' ? 'daily' : source.booking_mode === 'session' ? 'session' : null;
  const rawTimes = Array.isArray(source.session_times) ? source.session_times
    : String(source.session_times ?? '').split(/[\s,]+/).filter(Boolean);
  const times = [...new Set(rawTimes.map(value => String(value).trim()))].sort();
  const price = integer(source.price, 0, 100_000_000), deposit = integer(source.deposit, 0, 100_000_000);
  const duration = source.duration_minutes === '' || source.duration_minutes == null ? null : integer(source.duration_minutes, 1, 1440);
  const capacity = integer(source.capacity, 1, 10_000), minParty = integer(source.min_party, 1, 10_000), maxParty = integer(source.max_party, 1, 10_000);
  const notice = integer(source.min_notice_hours, 0, 8760), ahead = integer(source.book_ahead_days, 1, 730);
  const sort = integer(source.sort_order ?? 0, -10_000, 10_000);
  const weekdays = Array.isArray(source.weekdays) ? weekdayMask(source.weekdays) : integer(source.weekdays, 0, 127);
  const startsOn = source.starts_on ? String(source.starts_on) : null, endsOn = source.ends_on ? String(source.ends_on) : null;
  if (!title || title.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80 || summary.length > 500 || !mode
    || price === null || deposit === null || deposit > price || (source.duration_minutes !== '' && source.duration_minutes != null && duration === null)
    || capacity === null || minParty === null || maxParty === null || minParty > maxParty || notice === null || ahead === null || sort === null
    || weekdays === null || weekdays < 1 || (startsOn !== null && !isDate(startsOn)) || (endsOn !== null && !isDate(endsOn))
    || (startsOn && endsOn && startsOn > endsOn) || (group !== '' && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(group)) || group.length > 40 || unit.length > 10 || /[<>"']/.test(unit)) return null;
  if (mode === 'session' && (!times.length || times.length > 24 || !times.every(isTime))) return null;
  return {
    slug, title, summary, price, deposit, duration_minutes: duration, booking_mode: mode,
    session_times: JSON.stringify(mode === 'session' ? times : []), capacity, min_party: minParty, max_party: maxParty,
    weekdays, starts_on: startsOn, ends_on: endsOn, min_notice_hours: notice, book_ahead_days: ahead,
    enabled: source.enabled === true || source.enabled === '1' || source.enabled === 'on' ? 1 : 0, sort_order: sort, capacity_group: group, unit_label: unit,
  };
}

/** 한국 표준시(KST) 기준 날짜·시각 */
export function kstDate(now: number) {
  return new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);
}
export function slotStartsAt(date: string, time: string) {
  return Date.parse(`${date}T${time || '00:00'}:00+09:00`);
}
export function addDays(date: string, days: number) {
  return new Date(Date.parse(date + 'T00:00:00Z') + days * DAY_MS).toISOString().slice(0, 10);
}
export function monthDays(month: string) {
  const first = month + '-01', days: string[] = [];
  for (let date = first; date.startsWith(month); date = addDays(date, 1)) days.push(date);
  return days;
}
export const weekday = (date: string) => new Date(date + 'T00:00:00Z').getUTCDay();

export type SlotState = 'open' | 'full' | 'closed' | 'unavailable';
export type SlotAvailability = { time: string; capacity: number; booked: number; remaining: number; state: SlotState };
export type DayAvailability = { date: string; state: SlotState; slots: SlotAvailability[] };

/** 날짜·회차별 예약 가능 여부. booked 는 `${date} ${time}` → 예약 인원 */
export function dayAvailability(program: ProgramRow, date: string, booked: ReadonlyMap<string, number>, closures: readonly ClosureRow[], now: number): DayAvailability {
  const today = kstDate(now), last = addDays(today, program.book_ahead_days);
  const dayOpen = date >= today && date <= last && (program.weekdays & (1 << weekday(date))) !== 0
    && (!program.starts_on || date >= program.starts_on) && (!program.ends_on || date <= program.ends_on);
  const closedDay = closures.some(item => item.closed_on === date && item.session_time === null && (item.program_id === null || item.program_id === program.id));
  const slots = sessionTimes(program).map<SlotAvailability>(time => {
    const count = booked.get(`${date} ${time}`) ?? 0, remaining = Math.max(0, program.capacity - count);
    const closed = closedDay || closures.some(item => item.closed_on === date && item.session_time === time && time !== '' && (item.program_id === null || item.program_id === program.id));
    const tooSoon = slotStartsAt(date, time) < now + program.min_notice_hours * 3_600_000;
    const state: SlotState = !dayOpen || tooSoon ? 'unavailable' : closed ? 'closed' : remaining < program.min_party ? 'full' : 'open';
    return { time, capacity: program.capacity, booked: count, remaining, state };
  });
  const state: SlotState = slots.some(slot => slot.state === 'open') ? 'open'
    : !dayOpen || slots.every(slot => slot.state === 'unavailable') ? 'unavailable'
      : closedDay || slots.every(slot => slot.state === 'closed' || slot.state === 'unavailable') ? 'closed' : 'full';
  return { date, state, slots };
}

/** 이용일 기준 남은 일수로 환불 비율을 정한다. */
export function refundPercent(rules: readonly RefundRule[], visitDate: string, now: number) {
  const daysBefore = Math.round((Date.parse(visitDate + 'T00:00:00Z') - Date.parse(kstDate(now) + 'T00:00:00Z')) / DAY_MS);
  const rule = [...rules].sort((a, b) => b.daysBefore - a.daysBefore).find(item => daysBefore >= item.daysBefore);
  return rule?.percent ?? 0;
}

export function depositDueAt(settings: Pick<ReservationSettings, 'depositHours'>, createdAt: number, startsAt: number) {
  if (settings.depositHours <= 0) return null;
  return Math.min(createdAt + settings.depositHours * 3_600_000, startsAt);
}

export const normalizePhone = (value: string) => value.replace(/\D/g, '');
export const isPhone = (value: unknown): value is string => typeof value === 'string' && /^[+\d() .-]{8,40}$/.test(value.trim()) && normalizePhone(value).length >= 9;
export const isEmail = (value: unknown): value is string => typeof value === 'string' && value.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const NUMBER_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export function reservationNumber(now: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'R' + kstDate(now).slice(2).replaceAll('-', '') + '-' + Array.from(bytes, byte => NUMBER_ALPHABET[byte % NUMBER_ALPHABET.length]).join('');
}
export const isReservationNumber = (value: unknown): value is string => typeof value === 'string' && /^R\d{6}-[2-9A-HJ-NP-Z]{6}$/.test(value);

export type CustomerInfo = { name: string; phone: string; email: string; depositor: string; memo: string };
export type RefundAccount = { bank: string; account: string; holder: string };

export function readCustomer(source: Record<string, unknown>): CustomerInfo | null {
  const text = (key: string, max: number) => typeof source[key] === 'string' ? (source[key] as string).trim() : '';
  const customer = { name: text('name', 50), phone: text('phone', 40), email: text('email', 200), depositor: text('depositor', 50), memo: text('memo', 1000) };
  if (!customer.name || customer.name.length > 50 || !isPhone(customer.phone) || (customer.email && !isEmail(customer.email))
    || customer.depositor.length > 50 || customer.memo.length > 1000) return null;
  return customer;
}

export function readRefundAccount(source: Record<string, unknown>): RefundAccount | null {
  const text = (key: string) => typeof source[key] === 'string' ? (source[key] as string).trim() : '';
  const account = { bank: text('refund_bank'), account: text('refund_account'), holder: text('refund_holder') };
  if (!account.bank || account.bank.length > 50 || !/^[\d-]{6,40}$/.test(account.account) || !account.holder || account.holder.length > 50) return null;
  return account;
}

export const won = (value: number) => value.toLocaleString('ko-KR') + '원';

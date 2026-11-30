-- 예약: 프로그램(회차/하루 단위) · 휴무일 · 무통장 예약금 · 예약 이력
-- 이미 예약 테이블을 만든 사이트에서도 안전하도록 IF NOT EXISTS 로 작성한다.
-- 모듈은 기본 비활성이며 관리자 기능 구성에서 켠다. 프로그램과 계좌 정보는 운영자가 관리자에서 등록한다.
CREATE TABLE IF NOT EXISTS reservation_programs (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK(price BETWEEN 0 AND 100000000),
  deposit INTEGER NOT NULL CHECK(deposit BETWEEN 0 AND 100000000),
  duration_minutes INTEGER CHECK(duration_minutes IS NULL OR duration_minutes BETWEEN 1 AND 1440),
  booking_mode TEXT NOT NULL DEFAULT 'session' CHECK(booking_mode IN ('session','daily')),
  session_times TEXT NOT NULL DEFAULT '[]',
  capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 10000),
  min_party INTEGER NOT NULL DEFAULT 1 CHECK(min_party BETWEEN 1 AND 10000),
  max_party INTEGER NOT NULL DEFAULT 10 CHECK(max_party BETWEEN 1 AND 10000),
  weekdays INTEGER NOT NULL DEFAULT 127 CHECK(weekdays BETWEEN 0 AND 127),
  starts_on TEXT,
  ends_on TEXT,
  min_notice_hours INTEGER NOT NULL DEFAULT 24 CHECK(min_notice_hours BETWEEN 0 AND 8760),
  book_ahead_days INTEGER NOT NULL DEFAULT 60 CHECK(book_ahead_days BETWEEN 1 AND 730),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  -- 같은 공간·강사를 쓰는 프로그램끼리 같은 날짜·회차 정원을 함께 계산한다. 빈 값이면 프로그램별로 따로 센다.
  capacity_group TEXT NOT NULL DEFAULT '',
  unit_label TEXT NOT NULL DEFAULT '명'
);
CREATE INDEX IF NOT EXISTS idx_reservation_programs_public ON reservation_programs(enabled, sort_order, id);
CREATE INDEX IF NOT EXISTS idx_reservation_programs_group ON reservation_programs(capacity_group);

CREATE TABLE IF NOT EXISTS reservation_closures (
  id TEXT PRIMARY KEY,
  program_id TEXT REFERENCES reservation_programs(id) ON DELETE CASCADE,
  closed_on TEXT NOT NULL,
  session_time TEXT,
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reservation_closures_date ON reservation_closures(closed_on, program_id);

CREATE TABLE IF NOT EXISTS reservations (
  id TEXT PRIMARY KEY,
  reservation_number TEXT NOT NULL UNIQUE,
  program_id TEXT NOT NULL REFERENCES reservation_programs(id),
  program_title TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  session_time TEXT NOT NULL DEFAULT '',
  party_size INTEGER NOT NULL CHECK(party_size BETWEEN 1 AND 10000),
  unit_label TEXT NOT NULL DEFAULT '명',
  unit_price INTEGER NOT NULL,
  unit_deposit INTEGER NOT NULL,
  total_amount INTEGER NOT NULL,
  deposit_amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending_deposit','confirmed','cancel_requested','cancelled','expired','completed','no_show')),
  deposit_due_at INTEGER,
  deposited_at INTEGER,
  customer_cipher TEXT NOT NULL,
  phone_hash TEXT NOT NULL,
  refund_cipher TEXT,
  refund_amount INTEGER,
  refund_status TEXT NOT NULL DEFAULT 'none' CHECK(refund_status IN ('none','pending','completed')),
  cancel_reason TEXT NOT NULL DEFAULT '',
  internal_note TEXT NOT NULL DEFAULT '',
  consent_text TEXT NOT NULL,
  consent_at INTEGER NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  request_hash TEXT NOT NULL,
  cancelled_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reservations_slot ON reservations(program_id, visit_date, session_time, status);
CREATE INDEX IF NOT EXISTS idx_reservations_due ON reservations(status, deposit_due_at);
CREATE INDEX IF NOT EXISTS idx_reservations_visit ON reservations(visit_date, session_time);
CREATE INDEX IF NOT EXISTS idx_reservations_created ON reservations(created_at DESC, id);

CREATE TABLE IF NOT EXISTS reservation_history (
  id TEXT PRIMARY KEY,
  reservation_id TEXT NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  previous_status TEXT,
  next_status TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reservation_history_reservation ON reservation_history(reservation_id, created_at DESC);

-- 기본 예약 설정. 계좌와 동의 안내는 비워 두며, 동의 안내가 없으면 공개 예약을 받지 않는다.
INSERT INTO site_settings (setting_key, setting_value, updated_at)
VALUES (
  'reservation_settings',
  json_object(
    'depositHours', 24,
    'expiryAction', 'auto_cancel',
    'bankName', '',
    'bankAccount', '',
    'bankHolder', '',
    'consentText', '',
    'notice', '',
    'refundRules', json('[{"daysBefore":4,"percent":100},{"daysBefore":3,"percent":80},{"daysBefore":2,"percent":70},{"daysBefore":1,"percent":50},{"daysBefore":0,"percent":0}]')
  ),
  CAST(strftime('%s', 'now') AS INTEGER) * 1000
)
ON CONFLICT(setting_key) DO NOTHING;

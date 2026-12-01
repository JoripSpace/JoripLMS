import { tAdmin, adminHtml as html, adminLocale } from '../../../admin/locale.ts';
import { sessionTimes, type BookingDetails } from './domain.ts';

type Html = ReturnType<typeof html>;
const weekdayLabels = () => adminLocale() === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['일', '월', '화', '수', '목', '금', '토'];

function field(id: string, label: string, control: Html, help = '') {
  return html`<div class="field"><label for="${id}">${tAdmin(label)}</label>${control}${help ? html`<small>${tAdmin(help)}</small>` : ''}</div>`;
}

/** 상품 등록·편집 화면에 붙는 예약 정보 입력. 저장할 때 booking=1 이면 예약 상품으로 처리한다. */
export function bookingFieldsSection(details?: BookingDetails | null, panelClass = 'panel product-create-panel') {
  const mode = details?.booking_mode ?? 'session';
  const mask = details?.weekdays ?? 127;
  return html`<input type="hidden" name="booking" value="1"/>
    <section class="${panelClass}" data-booking-fields>
      <div class="panel-heading"><h3>${tAdmin('예약 정보')}</h3></div>
      <div class="field-grid">
        ${field('booking-deposit', '단위당 예약금(원)', html`<input id="booking-deposit" name="booking_deposit" type="number" min="0" max="100000000" value="${details?.deposit ?? 0}" required/>`,
          '무통장으로 미리 받는 금액입니다. 판매 가격과 같으면 전액 선입금, 0원이면 입금 없이 바로 확정됩니다. 나머지는 현장 결제로 안내합니다.')}
        ${field('booking-unit', '수량 단위', html`<input id="booking-unit" name="booking_unit_label" maxlength="10" value="${details?.unit_label ?? '명'}" required/>`, '예약 수량을 세는 단위입니다. 예: 명, 팀, 개, 실')}
        ${field('booking-mode', '예약 방식', html`<select id="booking-mode" name="booking_mode"><option value="session"${mode === 'session' ? html` selected` : ''}>${tAdmin('회차(시간대) 선택')}</option><option value="daily"${mode === 'daily' ? html` selected` : ''}>${tAdmin('하루 단위')}</option></select>`,
          '회차: 정해진 시작 시간 중에서 고릅니다. 하루 단위: 날짜만 고릅니다.')}
        ${field('booking-times', '회차 시작 시간', html`<input id="booking-times" name="booking_session_times" value="${details ? sessionTimes(details).filter(Boolean).join(', ') : '11:00, 14:00'}" placeholder="11:00, 14:00"/>`, '회차 방식일 때 쉼표로 구분해 입력합니다.')}
        ${field('booking-capacity', '정원', html`<input id="booking-capacity" name="booking_capacity" type="number" min="1" max="10000" value="${details?.capacity ?? 10}" required/>`, '수량 단위 기준입니다. 회차 방식은 회차당, 하루 단위는 하루 전체 정원입니다.')}
        ${field('booking-group', '정원 공유 그룹', html`<input id="booking-group" name="booking_capacity_group" maxlength="40" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value="${details?.capacity_group ?? ''}" placeholder="workshop"/>`,
          '같은 공간·담당자를 쓰는 상품끼리 같은 이름을 넣으면 같은 날짜·회차의 예약 수량을 함께 계산합니다. 비우면 상품별로 따로 계산합니다.')}
        ${field('booking-min', '1건 최소 수량', html`<input id="booking-min" name="booking_min_quantity" type="number" min="1" max="10000" value="${details?.min_quantity ?? 1}" required/>`)}
        ${field('booking-max', '1건 최대 수량', html`<input id="booking-max" name="booking_max_quantity" type="number" min="1" max="10000" value="${details?.max_quantity ?? 10}" required/>`)}
        ${field('booking-duration', '소요 시간(분)', html`<input id="booking-duration" name="booking_duration_minutes" type="number" min="1" max="1440" value="${details?.duration_minutes ?? ''}"/>`)}
      </div>
      <div class="field full"><label for="booking-weekday-0">${tAdmin('운영 요일')}</label><small>${tAdmin('쉬는 요일은 체크를 해제하세요. 특정 날짜만 쉬려면 휴무일을 사용합니다.')}</small></div>
      <div class="field full"><div class="order-date-range" role="group" aria-label="${tAdmin('운영 요일')}">${weekdayLabels().map((label, day) => html`<label class="button ghost small"><input id="${'booking-weekday-' + day}" type="checkbox" name="${'booking_weekday_' + day}" value="1"${mask & (1 << day) ? html` checked` : ''}/> ${label}</label>`)}</div></div>
      <div class="field-grid">
        ${field('booking-starts', '운영 시작일', html`<input id="booking-starts" name="booking_starts_on" type="date" value="${details?.starts_on ?? ''}"/>`, '비우면 제한 없이 운영합니다.')}
        ${field('booking-ends', '운영 종료일', html`<input id="booking-ends" name="booking_ends_on" type="date" value="${details?.ends_on ?? ''}"/>`, '비우면 제한 없이 운영합니다.')}
        ${field('booking-notice', '최소 예약 시점(시간 전)', html`<input id="booking-notice" name="booking_min_notice_hours" type="number" min="0" max="8760" value="${details?.min_notice_hours ?? 24}" required/>`, '이용 시작 몇 시간 전까지 예약을 받을지 정합니다.')}
        ${field('booking-ahead', '예약 가능 범위(일)', html`<input id="booking-ahead" name="booking_book_ahead_days" type="number" min="1" max="730" value="${details?.book_ahead_days ?? 60}" required/>`, '오늘부터 며칠 뒤까지 예약을 받을지 정합니다.')}
      </div>
    </section>`;
}

/** 저장 시 예약 정보를 상품에 붙인다. 서비스 상품일 때만 들어간다. */
export function bookingDetailsStatement(db: D1Database, productId: string, details: BookingDetails, now = Date.now()) {
  return db.prepare(`INSERT INTO product_booking_details(product_id,deposit,duration_minutes,booking_mode,session_times,capacity,capacity_group,unit_label,
      min_quantity,max_quantity,weekdays,starts_on,ends_on,min_notice_hours,book_ahead_days,updated_at)
    SELECT id,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? FROM products WHERE id=? AND catalog_type='service'
    ON CONFLICT(product_id) DO UPDATE SET deposit=excluded.deposit,duration_minutes=excluded.duration_minutes,booking_mode=excluded.booking_mode,
      session_times=excluded.session_times,capacity=excluded.capacity,capacity_group=excluded.capacity_group,unit_label=excluded.unit_label,
      min_quantity=excluded.min_quantity,max_quantity=excluded.max_quantity,weekdays=excluded.weekdays,starts_on=excluded.starts_on,ends_on=excluded.ends_on,
      min_notice_hours=excluded.min_notice_hours,book_ahead_days=excluded.book_ahead_days,updated_at=excluded.updated_at`)
    .bind(details.deposit, details.duration_minutes, details.booking_mode, details.session_times, details.capacity, details.capacity_group, details.unit_label,
      details.min_quantity, details.max_quantity, details.weekdays, details.starts_on, details.ends_on, details.min_notice_hours, details.book_ahead_days, now, productId);
}

import { tAdmin, adminHtml as html, adminLocale, formatAdminWon as won } from '../../admin/locale.ts';
import { adminListFilters, adminListHeading, adminSearchField, adminToggle, formatDate, pagination } from '../../admin/ui.ts';
import {
  reservationStatusLabels, reservationStatuses, reservationTransitions, sessionTimes,
  type ClosureRow, type CustomerInfo, type DayAvailability, type ProgramRow, type RefundAccount, type ReservationSettings, type ReservationStatus,
} from './domain.ts';
import type { ReservationRow } from './service.ts';

type Html = ReturnType<typeof html>;
const base = '/admin/reservations';
const english = () => adminLocale() === 'en';
const weekdayLabels = () => english() ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['일', '월', '화', '수', '목', '금', '토'];
/** 수량 표시. 기본 단위(명)는 영어 화면에서 people 로 바꾼다. */
const quantity = (count: number, unit = '명') => unit === '명' && english() ? `${count} ${count === 1 ? 'person' : 'people'}` : `${count}${unit}`;
const statusTone: Record<ReservationStatus, string> = {
  pending_deposit: 'pending', confirmed: 'on', cancel_requested: 'pending', cancelled: 'off', expired: 'off', completed: 'on', no_show: 'off',
};
const refundLabels = { none: '', pending: '환불 대기', completed: '환불 완료' } as const;
const slotStateLabels = { open: '예약 가능', full: '마감', closed: '휴무', unavailable: '예약 기간 아님' } as const;
export const slotLabel = (time: string) => time || tAdmin('하루 단위');

export const errorMessages: Record<string, string> = {
  invalid_input: '입력값을 확인해 주세요.',
  invalid_program: '예약 상품 정보를 확인해 주세요. 회차 방식은 시간(HH:MM)을 하나 이상 입력하고, 예약금은 단가 이하여야 합니다.',
  duplicate_slug: '이미 사용 중인 주소 이름입니다.',
  version_conflict: '다른 곳에서 먼저 수정됐습니다. 새로고침한 뒤 다시 저장해 주세요.',
  invalid_settings: '예약 설정을 확인해 주세요. 환불 규정은 "일수:환불비율" 형식으로 한 줄에 하나씩 입력합니다.',
  invalid_closure: '휴무 날짜와 시간을 확인해 주세요.',
  capacity_exceeded: '해당 회차 정원이 차서 다시 확정할 수 없습니다.',
  invalid_transition: '현재 상태에서는 선택한 상태로 바꿀 수 없습니다.',
  invalid_refund: '환불 금액은 0원 이상, 예약금 이하로 입력해 주세요.',
  status_changed: '다른 곳에서 예약 상태가 바뀌었습니다. 새로고침해 주세요.',
  no_change: '바뀐 내용이 없습니다.',
};

export function notice(query: { saved?: string; error?: string }) {
  if (query.error) return html`<p class="notice" role="alert">${tAdmin(errorMessages[query.error] ?? errorMessages.invalid_input)}</p>`;
  return query.saved ? html`<p class="form-message" role="status">${tAdmin('저장했습니다.')}</p>` : '';
}

export function statusBadge(status: ReservationStatus) {
  return html`<span class="${'publish-state ' + statusTone[status]}">${tAdmin(reservationStatusLabels[status])}</span>`;
}

function field(id: string, label: string, control: Html, help = '', full = false) {
  return html`<div class="${full ? 'field full' : 'field'}">${label ? html`<label for="${id}">${tAdmin(label)}</label>` : ''}${control}${help ? html`<small>${tAdmin(help)}</small>` : ''}</div>`;
}

function section(title: string, description: string, body: Html) {
  return html`<section class="settings-section settings-fields-section"><div class="settings-section-heading"><div><h3>${tAdmin(title)}</h3>${description ? html`<p>${tAdmin(description)}</p>` : ''}</div></div>${body}</section>`;
}

function breadcrumb(current: string, parent = { href: base, label: '예약 관리' }) {
  return html`<div class="admin-breadcrumb"><a href="${parent.href}">${tAdmin(parent.label)}</a><span>/</span><span>${tAdmin(current)}</span></div>`;
}

export type ReservationListFilters = { status: string; program: string; date: string; q: string; page: number };

export function reservationList(rows: ReservationRow[], programs: ProgramRow[], filters: ReservationListFilters, total: number, counts: Partial<Record<ReservationStatus, number>>, pageSize: number) {
  const query = (status: string) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ status, program: filters.program, date: filters.date, q: filters.q })) if (value) params.set(key, value);
    const search = params.toString();
    return base + (search ? '?' + search : '');
  };
  const filtered = Boolean(filters.status || filters.program || filters.date || filters.q);
  const chips = html`<div class="filter-chips">
    <a class="${'filter-chip' + (filters.status ? '' : ' active')}" href="${query('')}">${tAdmin('전체')}</a>
    ${reservationStatuses.map(status => html`<a class="${'filter-chip' + (filters.status === status ? ' active' : '')}" href="${query(status)}">${tAdmin(reservationStatusLabels[status])}${counts[status] ? html` ${counts[status]}` : ''}</a>`)}
  </div>`;
  const filterFields = html`${filters.status ? html`<input type="hidden" name="status" value="${filters.status}"/>` : ''}
    <select name="program" aria-label="${tAdmin('예약 상품')}"><option value="">${tAdmin('전체 상품')}</option>${programs.map(program => html`<option value="${program.id}"${program.id === filters.program ? html` selected` : ''}>${program.title}</option>`)}</select>
    <label class="date-filter">${tAdmin('이용일')}<input type="date" name="date" value="${filters.date}"/></label>`;
  return html`${adminListHeading('예약 신청 목록', '접수된 예약 신청을 확인하고 무통장 입금 확인, 확정, 취소·환불을 처리합니다.', total)}
    <section class="panel admin-list-panel">
      ${chips}
      ${adminListFilters(base, adminSearchField('reservation-search', filters.q, tAdmin('예약번호 검색'), tAdmin('예약 검색')), filterFields, filtered ? base : '')}
      ${rows.length ? html`<div class="admin-table-wrap"><table class="admin-table">
        <thead><tr><th class="admin-title-cell">예약</th><th>이용 일시</th><th>수량</th><th>예약금</th><th>상태</th><th>접수일</th></tr></thead>
        <tbody>${rows.map(row => html`<tr>
          <td data-label="예약" class="admin-title-cell"><a class="table-title" href="${base + '/' + row.id}"><strong>${row.reservation_number}</strong><small>${row.program_title}</small></a></td>
          <td data-label="이용 일시">${row.visit_date} ${slotLabel(row.session_time)}</td>
          <td data-label="수량">${quantity(row.party_size, row.unit_label)}</td>
          <td data-label="예약금">${won(row.deposit_amount)}</td>
          <td data-label="상태">${statusBadge(row.status)}${row.refund_status !== 'none' ? html`<br/><small class="muted">${tAdmin(refundLabels[row.refund_status])}</small>` : ''}${row.status === 'pending_deposit' && row.deposit_due_at ? html`<br/><small class="muted">${tAdmin('입금 기한')} ${formatDate(row.deposit_due_at)}</small>` : ''}</td>
          <td data-label="접수일">${formatDate(row.created_at)}</td>
        </tr>`)}</tbody></table></div>` : html`<div class="empty admin-empty"><strong>${tAdmin(filtered ? '조건에 맞는 예약이 없습니다.' : '아직 접수된 예약 신청이 없습니다.')}</strong><p>${tAdmin(filtered ? '검색어나 필터를 바꾸거나 초기화해 보세요.' : '예약 상품에서 예약 받기를 켜면 홈페이지에서 예약 신청을 받을 수 있습니다.')}</p>${filtered ? html`<a class="button ghost small" href="${base}">${tAdmin('필터 초기화')}</a>` : ''}</div>`}
      ${pagination(base, { page: filters.page, total, pageSize, status: filters.status, program: filters.program, date: filters.date, q: filters.q })}
    </section>`;
}

const actorLabel = (actor: string) => actor === 'customer' ? tAdmin('예약자') : actor === 'system' ? tAdmin('자동 처리') : actor;

type HistoryItem = { previous_status: ReservationStatus | null; next_status: ReservationStatus; actor_id: string; note: string; created_at: number };

function processForm(row: ReservationRow) {
  const next = reservationTransitions[row.status];
  const refundPending = row.status === 'cancelled' && row.refund_status === 'pending';
  if (!next.length && !refundPending) return html`<p class="muted">${tAdmin('더 처리할 단계가 없는 예약입니다.')}</p>`;
  const refundable = Boolean(row.deposited_at) || row.status === 'cancel_requested';
  return html`<form method="post" action="${base + '/' + row.id + '/status'}">
    ${field('rsv-status', '변경할 상태', html`<select id="rsv-status" name="status" required>${refundPending ? html`<option value="cancelled">${tAdmin('취소 유지 (환불만 처리)')}</option>` : ''}${next.map(status => html`<option value="${status}">${tAdmin(reservationStatusLabels[status])}</option>`)}</select>`,
      row.status === 'pending_deposit' ? '통장에서 예약금 입금을 확인했다면 예약 확정으로 바꾸세요.' : '')}
    ${refundable ? html`${field('rsv-refund', '환불 금액(원)', html`<input id="rsv-refund" type="number" name="refund_amount" min="0" max="${row.deposit_amount}" value="${row.refund_amount ?? ''}"/>`, '취소할 때만 적용됩니다. 예약금 이하로 입력합니다.')}
      <div class="field">${adminToggle('refund_completed', false, '환불 송금을 마쳤습니다')}</div>` : ''}
    ${field('rsv-note', '내부 메모', html`<textarea id="rsv-note" name="note" maxlength="1000">${row.internal_note}</textarea>`, '예약자에게 보이지 않습니다.')}
    <button class="button small full-button" type="submit">${tAdmin('처리 저장')}</button>
  </form>`;
}

export function reservationDetail(row: ReservationRow, secrets: { customer: CustomerInfo; refund: RefundAccount | null }, history: HistoryItem[]) {
  const { customer, refund } = secrets;
  const showRefund = row.status === 'cancel_requested' || row.refund_status !== 'none' || Boolean(row.cancel_reason);
  return html`${breadcrumb('예약 상세')}
    <div class="admin-page-heading"><div><h2>${row.reservation_number}</h2><p>${row.program_title} · ${row.visit_date} ${slotLabel(row.session_time)} · ${quantity(row.party_size, row.unit_label)}</p></div><div class="admin-heading-actions">${statusBadge(row.status)}</div></div>
    <div class="inquiry-detail">
      <div>
        <section class="panel"><div class="panel-heading"><div><h3>${tAdmin('예약 정보')}</h3></div></div><dl class="contact-list">
          <div><dt>${tAdmin('예약 상품')}</dt><dd>${row.program_title}</dd></div>
          <div><dt>${tAdmin('이용 일시')}</dt><dd>${row.visit_date} ${slotLabel(row.session_time)}</dd></div>
          <div><dt>${tAdmin('수량')}</dt><dd>${quantity(row.party_size, row.unit_label)}</dd></div>
          <div><dt>${tAdmin('이용 금액')}</dt><dd>${won(row.total_amount)} <span class="muted">(${tAdmin('단가')} ${won(row.unit_price)})</span></dd></div>
          <div><dt>${tAdmin('예약금')}</dt><dd><strong>${won(row.deposit_amount)}</strong> <span class="muted">(${tAdmin('단위당')} ${won(row.unit_deposit)})</span></dd></div>
          <div><dt>${tAdmin('현장 잔금')}</dt><dd>${won(row.total_amount - row.deposit_amount)}</dd></div>
          <div><dt>${tAdmin('입금 기한')}</dt><dd>${row.deposit_due_at ? formatDate(row.deposit_due_at) : '—'}</dd></div>
          <div><dt>${tAdmin('입금 확인')}</dt><dd>${row.deposited_at ? formatDate(row.deposited_at) : '—'}</dd></div>
          <div><dt>${tAdmin('접수일')}</dt><dd>${formatDate(row.created_at)}</dd></div>
        </dl></section>
        ${showRefund ? html`<section class="panel"><div class="panel-heading"><div><h3>${tAdmin('취소·환불')}</h3></div></div><dl class="contact-list">
          <div><dt>${tAdmin('취소 사유')}</dt><dd>${row.cancel_reason || '—'}</dd></div>
          <div><dt>${tAdmin('환불 금액')}</dt><dd>${row.refund_amount === null ? '—' : won(row.refund_amount)}${row.refund_status !== 'none' ? html` <span class="muted">${tAdmin(refundLabels[row.refund_status])}</span>` : ''}</dd></div>
          <div><dt>${tAdmin('환불 계좌')}</dt><dd>${refund ? `${refund.bank} ${refund.account} (${refund.holder})` : '—'}</dd></div>
        </dl></section>` : ''}
        <section class="panel"><div class="panel-heading"><div><h3>${tAdmin('처리 이력')}</h3></div></div><ol class="status-history">${history.map(item => html`<li><strong>${item.previous_status ? tAdmin(reservationStatusLabels[item.previous_status]) + ' → ' : ''}${tAdmin(reservationStatusLabels[item.next_status])}</strong><span>${formatDate(item.created_at)} · ${actorLabel(item.actor_id)}${item.note ? ' · ' + item.note : ''}</span></li>`)}</ol></section>
      </div>
      <aside>
        <section class="panel"><div class="panel-heading"><div><h3>${tAdmin('처리')}</h3></div></div>${processForm(row)}</section>
        <section class="panel"><div class="panel-heading"><div><h3>${tAdmin('예약자')}</h3></div></div><dl class="contact-list">
          <div><dt>${tAdmin('이름')}</dt><dd>${customer.name}</dd></div>
          <div><dt>${tAdmin('연락처')}</dt><dd><a class="text-link" href="${'tel:' + customer.phone.replace(/[^\d+]/g, '')}">${customer.phone}</a></dd></div>
          <div><dt>${tAdmin('이메일')}</dt><dd>${customer.email ? html`<a class="text-link" href="${'mailto:' + customer.email}">${customer.email}</a>` : '—'}</dd></div>
          <div><dt>${tAdmin('입금자명')}</dt><dd>${customer.depositor || customer.name}</dd></div>
          <div><dt>${tAdmin('요청사항')}</dt><dd>${customer.memo || '—'}</dd></div>
        </dl></section>
      </aside>
    </div>`;
}

export function scheduleView(date: string, programs: Array<{ program: ProgramRow; day: DayAvailability; reservations: ReservationRow[] }>, prev: string, next: string) {
  // 정원 공유 그룹은 한 덩어리로 보여 줘야 같은 예약 수량이 상품마다 반복되지 않는다.
  const groups = new Map<string, { titles: string[]; unit: string; enabled: boolean; day: DayAvailability; reservations: ReservationRow[] }>();
  for (const { program, day, reservations } of programs) {
    const key = program.capacity_group || 'program:' + program.id;
    const group = groups.get(key);
    if (group) {
      group.titles.push(program.title);
      group.enabled ||= Boolean(program.enabled);
      group.reservations.push(...reservations);
    } else groups.set(key, { titles: [program.title], unit: program.unit_label, enabled: Boolean(program.enabled), day, reservations: [...reservations] });
  }
  const dateNav = html`<a class="button ghost small" href="${base + '/schedule?date=' + prev}">${tAdmin('← 이전 날')}</a><a class="button ghost small" href="${base + '/schedule?date=' + next}">${tAdmin('다음 날 →')}</a>`;
  return html`${adminListHeading('예약 현황', '날짜별로 회차마다 예약된 수량과 남은 정원을 봅니다. 입금 대기 예약도 자리를 차지하고, 정원 공유 그룹은 그룹 전체로 계산합니다.', null, dateNav)}
    <section class="panel admin-list-panel">
      <form class="admin-list-filters" method="get" action="${base}/schedule"><label class="date-filter">${tAdmin('날짜')}<input type="date" name="date" value="${date}" required/></label><button class="button ghost small" type="submit">${tAdmin('이동')}</button></form>
      ${groups.size ? html`<div class="admin-table-wrap"><table class="admin-table">
        <thead><tr><th class="admin-title-cell">예약 상품</th><th>회차</th><th>예약/정원</th><th>상태</th><th class="admin-title-cell">예약</th></tr></thead>
        <tbody>${[...groups.values()].flatMap(group => group.day.slots.map((slot, index) => html`<tr>
          <td data-label="예약 상품" class="admin-title-cell">${index === 0 ? html`<div class="table-title"><strong>${group.titles.join(' · ')}</strong>${group.titles.length > 1 ? html`<small>${tAdmin('정원 공유')}</small>` : group.enabled ? '' : html`<small>${tAdmin('예약 닫힘')}</small>`}</div>` : ''}</td>
          <td data-label="회차">${slotLabel(slot.time)}</td>
          <td data-label="예약/정원">${slot.booked} / ${quantity(slot.capacity, group.unit)}</td>
          <td data-label="상태"><span class="${'publish-state ' + (slot.state === 'open' ? 'on' : slot.state === 'full' ? 'pending' : 'off')}">${tAdmin(slotStateLabels[slot.state])}</span></td>
          <td data-label="예약" class="admin-title-cell">${group.reservations.filter(row => row.session_time === slot.time).map(row => html`<div class="table-title"><a class="text-link" href="${base + '/' + row.id}">${row.reservation_number}</a><small>${row.program_title} · ${quantity(row.party_size, row.unit_label)} · ${tAdmin(reservationStatusLabels[row.status])}</small></div>`)}</td>
        </tr>`))}</tbody></table></div>` : html`<div class="empty admin-empty"><strong>${tAdmin('등록된 예약 상품이 없습니다.')}</strong></div>`}
    </section>`;
}

export function programList(programs: ProgramRow[]) {
  return html`${adminListHeading('예약 상품', '체험·수업·객실·상담처럼 예약받을 상품과 회차·정원·금액을 관리합니다.', programs.length, html`<a class="button" href="${base}/programs/new">${tAdmin('상품 추가')}</a>`)}
    <section class="panel admin-list-panel">${programs.length ? html`<div class="admin-table-wrap"><table class="admin-table">
      <thead><tr><th class="admin-title-cell">예약 상품</th><th>단가 / 예약금</th><th>예약 방식</th><th>정원</th><th>상태</th><th><span class="skip">관리</span></th></tr></thead>
      <tbody>${programs.map(program => html`<tr>
        <td data-label="예약 상품" class="admin-title-cell"><a class="table-title" href="${base + '/programs/' + program.id}"><strong>${program.title}</strong><small>${program.summary || program.slug}</small></a></td>
        <td data-label="단가 / 예약금">${won(program.price)} / ${won(program.deposit)}</td>
        <td data-label="예약 방식">${program.booking_mode === 'daily' ? tAdmin('하루 단위') : sessionTimes(program).join(', ')}</td>
        <td data-label="정원">${quantity(program.capacity, program.unit_label)}${program.booking_mode === 'session' ? tAdmin(' / 회차') : tAdmin(' / 일')}${program.capacity_group ? html`<br/><small class="muted">${tAdmin('공유 그룹')} ${program.capacity_group}</small>` : ''}</td>
        <td data-label="상태"><span class="${'publish-state ' + (program.enabled ? 'on' : 'off')}">${tAdmin(program.enabled ? '예약 받는 중' : '예약 닫힘')}</span></td>
        <td data-label="관리"><a class="button ghost small" href="${base + '/programs/' + program.id}">${tAdmin('편집')}</a></td>
      </tr>`)}</tbody></table></div>` : html`<div class="empty admin-empty"><strong>${tAdmin('등록된 예약 상품이 없습니다.')}</strong><p>${tAdmin('상품을 추가하면 홈페이지에서 날짜와 회차를 골라 예약할 수 있습니다.')}</p><a class="button small" href="${base}/programs/new">${tAdmin('상품 추가')}</a></div>`}</section>`;
}

export type ProgramStats = { upcoming: number; pending: number };

export function programEditor(program?: ProgramRow, stats?: ProgramStats) {
  const mode = program?.booking_mode ?? 'session';
  const mask = program?.weekdays ?? 127;
  const formId = 'reservation-program-form';
  const enabled = Boolean(program?.enabled);
  return html`${breadcrumb(program ? '상품 편집' : '상품 추가', { href: base + '/programs', label: '예약 상품' })}
    <div class="admin-editor-heading"><div><h2>${program?.title || tAdmin('새 예약 상품 등록')}</h2><p class="muted">${tAdmin('단가와 예약금, 회차와 정원, 예약 가능 기간을 정합니다.')}</p></div>
      <div class="admin-editor-heading-actions"><button class="button" type="submit" form="${formId}">${tAdmin(program ? '변경사항 저장' : '등록하기')}</button></div></div>
    <section class="panel editor-panel"><form id="${formId}" class="admin-editor-form" method="post" action="${program ? base + '/programs/' + program.id : base + '/programs'}">
      <input type="hidden" name="version" value="${program?.updated_at ?? 0}"/>
      <div class="admin-editor-layout">
        <div class="admin-editor-main">
          ${section('기본 정보', '', html`
            ${field('rsv-title', '상품 이름', html`<input id="rsv-title" name="title" maxlength="120" value="${program?.title ?? ''}" required/>`)}
            ${field('rsv-summary', '짧은 설명', html`<input id="rsv-summary" name="summary" maxlength="500" value="${program?.summary ?? ''}"/>`, '예약 화면의 상품 이름 아래에 보입니다.')}
            <div class="field-grid">
              ${field('rsv-price', '단가(원)', html`<input id="rsv-price" type="number" name="price" min="0" max="100000000" value="${program?.price ?? ''}" required/>`, '수량 단위 1개(예: 1명, 1팀) 기준 이용 금액입니다.')}
              ${field('rsv-deposit', '단위당 예약금(원)', html`<input id="rsv-deposit" type="number" name="deposit" min="0" max="100000000" value="${program?.deposit ?? ''}" required/>`, '무통장으로 미리 받는 금액입니다. 단가와 같으면 전액 선입금, 0원이면 입금 없이 바로 확정됩니다. 나머지는 현장 결제로 안내합니다.')}
              ${field('rsv-duration', '소요 시간(분)', html`<input id="rsv-duration" type="number" name="duration_minutes" min="1" max="1440" value="${program?.duration_minutes ?? ''}"/>`)}
              ${field('rsv-unit', '수량 단위', html`<input id="rsv-unit" name="unit_label" maxlength="10" value="${program?.unit_label ?? '명'}" required/>`, '예약 수량을 세는 단위입니다. 예: 명, 팀, 개, 실')}
            </div>`)}
          ${section('회차와 정원', '', html`<div class="field-grid">
            ${field('rsv-mode', '예약 방식', html`<select id="rsv-mode" name="booking_mode"><option value="session"${mode === 'session' ? html` selected` : ''}>${tAdmin('회차(시간대) 선택')}</option><option value="daily"${mode === 'daily' ? html` selected` : ''}>${tAdmin('하루 단위')}</option></select>`, '회차: 정해진 시작 시간 중에서 고릅니다. 하루 단위: 날짜만 고릅니다.')}
            ${field('rsv-times', '회차 시작 시간', html`<input id="rsv-times" name="session_times" value="${program ? sessionTimes(program).filter(Boolean).join(', ') : '11:00, 14:00'}" placeholder="11:00, 14:00"/>`, '회차 방식일 때 쉼표로 구분해 입력합니다.')}
            ${field('rsv-capacity', '정원', html`<input id="rsv-capacity" type="number" name="capacity" min="1" max="10000" value="${program?.capacity ?? 12}" required/>`, '수량 단위 기준입니다. 회차 방식은 회차당, 하루 단위는 하루 전체 정원입니다.')}
            ${field('rsv-group', '정원 공유 그룹', html`<input id="rsv-group" name="capacity_group" maxlength="40" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value="${program?.capacity_group ?? ''}" placeholder="workshop"/>`, '같은 공간·담당자를 쓰는 상품끼리 같은 이름을 넣으면 같은 날짜·회차의 예약 수량을 함께 계산합니다. 비우면 상품별로 따로 계산합니다.')}
            ${field('rsv-min', '1건 최소 수량', html`<input id="rsv-min" type="number" name="min_party" min="1" max="10000" value="${program?.min_party ?? 1}" required/>`)}
            ${field('rsv-max', '1건 최대 수량', html`<input id="rsv-max" type="number" name="max_party" min="1" max="10000" value="${program?.max_party ?? 10}" required/>`)}
          </div>`)}
          ${section('예약 가능 기간', '', html`<div class="field full"><label for="rsv-weekday-0">${tAdmin('운영 요일')}</label><small>${tAdmin('쉬는 요일은 체크를 해제하세요. 특정 날짜만 쉬려면 휴무일을 사용합니다.')}</small></div>
            <div class="field full"><div class="order-date-range" role="group" aria-label="${tAdmin('운영 요일')}">${weekdayLabels().map((label, day) => html`<label class="button ghost small"><input id="${'rsv-weekday-' + day}" type="checkbox" name="weekdays" value="${day}"${mask & (1 << day) ? html` checked` : ''}/> ${label}</label>`)}</div></div>
            <div class="field-grid">
              ${field('rsv-starts', '운영 시작일', html`<input id="rsv-starts" type="date" name="starts_on" value="${program?.starts_on ?? ''}"/>`, '비우면 제한 없이 운영합니다.')}
              ${field('rsv-ends', '운영 종료일', html`<input id="rsv-ends" type="date" name="ends_on" value="${program?.ends_on ?? ''}"/>`, '비우면 제한 없이 운영합니다.')}
              ${field('rsv-notice', '최소 예약 시점(시간 전)', html`<input id="rsv-notice" type="number" name="min_notice_hours" min="0" max="8760" value="${program?.min_notice_hours ?? 24}" required/>`, '이용 시작 몇 시간 전까지 예약을 받을지 정합니다.')}
              ${field('rsv-ahead', '예약 가능 범위(일)', html`<input id="rsv-ahead" type="number" name="book_ahead_days" min="1" max="730" value="${program?.book_ahead_days ?? 60}" required/>`, '오늘부터 며칠 뒤까지 예약을 받을지 정합니다.')}
            </div>`)}
        </div>
        <aside class="admin-inspector">
          <section class="panel editor-status-panel">
            ${field('rsv-enabled', '예약 상태', html`<select id="rsv-enabled" name="enabled"><option value="1"${enabled ? html` selected` : ''}>${tAdmin('예약 받는 중')}</option><option value="0"${enabled ? '' : html` selected`}>${tAdmin('예약 닫힘')}</option></select>`,
              '예약 닫힘이면 홈페이지 예약 화면에서 이 상품이 사라집니다. 이미 받은 예약은 그대로 남습니다.')}
            <p class="field-hint">${tAdmin('예약 설정에 개인정보 동의 안내가 있어야 홈페이지에서 예약할 수 있습니다.')}</p>
          </section>
          <section class="panel"><div class="panel-heading"><h3>${tAdmin('표시 설정')}</h3></div>
            ${field('rsv-slug', '주소 이름', html`<input id="rsv-slug" name="slug" maxlength="80" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value="${program?.slug ?? ''}" required/>`, '영문 소문자·숫자·하이픈. 예약 화면 주소에 쓰입니다.')}
            ${field('rsv-sort', '표시 순서', html`<input id="rsv-sort" type="number" name="sort_order" value="${program?.sort_order ?? 0}"/>`, '작은 숫자가 먼저 보입니다.')}
          </section>
          ${program && stats ? html`<section class="panel"><div class="panel-heading"><h3>${tAdmin('예약 현황')}</h3></div>
            <dl class="contact-list">
              <div><dt>${tAdmin('다가오는 예약')}</dt><dd><a class="text-link" href="${base + '?program=' + encodeURIComponent(program.id)}">${stats.upcoming}${tAdmin('건')}</a></dd></div>
              <div><dt>${tAdmin('입금 대기')}</dt><dd><a class="text-link" href="${base + '?status=pending_deposit&program=' + encodeURIComponent(program.id)}">${stats.pending}${tAdmin('건')}</a></dd></div>
            </dl></section>` : ''}
        </aside>
      </div>
    </form></section>`;
}

export function closureView(closures: Array<ClosureRow & { program_title: string | null }>, programs: ProgramRow[], today: string) {
  return html`${adminListHeading('휴무일', '특정 날짜나 회차의 예약을 막습니다. 이미 받은 예약은 그대로 유지됩니다.', closures.length)}
    <section class="panel editor-panel"><form method="post" action="${base}/closures">
      ${section('휴무 추가', '쉬는 요일이 정해져 있다면 예약 상품의 운영 요일을 사용하세요.', html`<div class="field-grid">
        ${field('rsv-closed-on', '날짜', html`<input id="rsv-closed-on" type="date" name="closed_on" min="${today}" required/>`)}
        ${field('rsv-closed-program', '대상 상품', html`<select id="rsv-closed-program" name="program_id"><option value="">${tAdmin('모든 상품')}</option>${programs.map(program => html`<option value="${program.id}">${program.title}</option>`)}</select>`)}
        ${field('rsv-closed-time', '회차 시간', html`<input id="rsv-closed-time" name="session_time" pattern="([01]\\d|2[0-3]):[0-5]\\d" placeholder="14:00"/>`, '비우면 하루 전체를 막습니다.')}
        ${field('rsv-closed-note', '메모', html`<input id="rsv-closed-note" name="note" maxlength="200" placeholder="${tAdmin('예: 정기 휴무')}"/>`)}
      </div>`)}
      <div class="form-actions"><button class="button" type="submit">${tAdmin('휴무 추가')}</button></div>
    </form></section>
    <section class="panel admin-list-panel">${closures.length ? html`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>날짜</th><th>대상</th><th>회차</th><th class="admin-title-cell">메모</th><th><span class="skip">관리</span></th></tr></thead><tbody>
      ${closures.map(item => html`<tr><td data-label="날짜">${item.closed_on}</td><td data-label="대상">${item.program_title ?? tAdmin('모든 상품')}</td><td data-label="회차">${item.session_time ?? tAdmin('하루 전체')}</td><td data-label="메모" class="admin-title-cell">${item.note || '—'}</td>
        <td data-label="관리"><form method="post" action="${base + '/closures/' + item.id + '/delete'}"><button class="button ghost small" type="submit">${tAdmin('삭제')}</button></form></td></tr>`)}
    </tbody></table></div>` : html`<div class="empty admin-empty"><strong>${tAdmin('예정된 휴무가 없습니다.')}</strong></div>`}</section>`;
}

export function settingsView(settings: ReservationSettings) {
  return html`${adminListHeading('예약 설정', '입금 기한, 계좌, 환불 규정과 동의 안내를 정합니다.', null)}
    <section class="panel editor-panel"><form method="post" action="${base}/settings">
      ${section('입금 기한', '무통장 예약금을 언제까지 받을지와 기한이 지났을 때의 처리를 정합니다.', html`<div class="field-grid">
        ${field('rsv-deposit-hours', '입금 기한(시간)', html`<input id="rsv-deposit-hours" type="number" name="depositHours" min="0" max="720" value="${settings.depositHours}" required/>`, '예약 후 몇 시간 안에 입금해야 하는지 정합니다. 이용 시작이 더 빠르면 시작 시각까지입니다. 0이면 기한이 없습니다.')}
        ${field('rsv-expiry', '기한이 지나면', html`<select id="rsv-expiry" name="expiryAction"><option value="auto_cancel"${settings.expiryAction === 'auto_cancel' ? html` selected` : ''}>${tAdmin('자동 취소하고 자리 풀기')}</option><option value="manual"${settings.expiryAction === 'manual' ? html` selected` : ''}>${tAdmin('자리 유지, 관리자가 직접 처리')}</option></select>`)}
      </div>`)}
      ${section('입금 계좌', '예약 완료 화면과 예약 조회 화면에 안내합니다.', html`<div class="field-grid">
        ${field('rsv-bank', '은행', html`<input id="rsv-bank" name="bankName" maxlength="50" value="${settings.bankName}"/>`)}
        ${field('rsv-holder', '예금주', html`<input id="rsv-holder" name="bankHolder" maxlength="50" value="${settings.bankHolder}"/>`)}
        ${field('rsv-account', '계좌번호', html`<input id="rsv-account" name="bankAccount" maxlength="50" value="${settings.bankAccount}"/>`, '', true)}
      </div>`)}
      ${section('취소·환불', '예약자가 직접 취소할 때 이용일까지 남은 일수에 따라 예약금 환불 비율을 계산합니다. 비운 줄은 저장하지 않습니다.', html`${Array.from({ length: 6 }, (_, index) => settings.refundRules[index]).map((rule, index) => html`<div class="field-grid">
        ${field('rsv-refund-days-' + index, index ? '' : '이용일 기준 며칠 전부터', html`<input id="${'rsv-refund-days-' + index}" type="number" name="refund_days" min="0" max="365" value="${rule?.daysBefore ?? ''}" aria-label="${tAdmin('이용일 기준 며칠 전부터')}"/>`)}
        ${field('rsv-refund-percent-' + index, index ? '' : '예약금 환불 비율(%)', html`<input id="${'rsv-refund-percent-' + index}" type="number" name="refund_percent" min="0" max="100" value="${rule?.percent ?? ''}" aria-label="${tAdmin('예약금 환불 비율(%)')}"/>`)}
      </div>`)}<p class="field-hint">${tAdmin('예: 4일 전부터 100%, 3일 전부터 80% … 0일 전(당일) 0%. 가장 가까운 규정을 적용합니다.')}</p>`)}
      ${section('안내 문구', '', html`
        ${field('rsv-consent', '개인정보 수집·이용 동의 안내', html`<textarea id="rsv-consent" name="consentText" maxlength="5000">${settings.consentText}</textarea>`, '비어 있으면 홈페이지에서 예약을 받지 않습니다.')}
        ${field('rsv-page-notice', '예약 화면 안내', html`<textarea id="rsv-page-notice" name="notice" maxlength="3000">${settings.notice}</textarea>`, '예약 화면 맨 위에 보입니다. 비워도 됩니다.')}`)}
      <div class="form-actions"><button class="button" type="submit">${tAdmin('설정 저장')}</button></div>
    </form></section>`;
}

import { tAdmin, adminHtml as html, adminLocale, formatAdminWon as won } from '../../admin/locale.ts';
import { adminListHeading, formatDate } from '../../admin/ui.ts';
import {
  reservationStatusLabels, reservationStatuses, reservationTransitions, sessionTimes,
  type ClosureRow, type CustomerInfo, type DayAvailability, type ProgramRow, type RefundAccount, type ReservationSettings, type ReservationStatus,
} from './domain.ts';
import type { ReservationRow } from './service.ts';

export const reservationTabs = [
  { href: '/admin/reservations', label: '예약 목록' },
  { href: '/admin/reservations/schedule', label: '일정표' },
  { href: '/admin/reservations/programs', label: '체험 관리' },
  { href: '/admin/reservations/closures', label: '휴무일' },
  { href: '/admin/reservations/settings', label: '예약 설정' },
] as const;

const english = () => adminLocale() === 'en';
const weekdayLabels = () => english() ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['일', '월', '화', '수', '목', '금', '토'];
const people = (count: number) => english() ? `${count} ${count === 1 ? 'person' : 'people'}` : `${count}명`;
const statusTone: Record<ReservationStatus, string> = {
  pending_deposit: 'warning', confirmed: 'on', cancel_requested: 'warning', cancelled: 'off', expired: 'off', completed: 'on', no_show: 'off',
};
export const slotLabel = (time: string) => time || tAdmin('하루 단위');
const refundLabels = { none: '', pending: '환불 대기', completed: '환불 완료' } as const;

export const errorMessages: Record<string, string> = {
  invalid_input: '입력값을 확인해 주세요.',
  invalid_program: '체험 정보를 확인해 주세요. 회차 방식은 시간(HH:MM)을 하나 이상 입력하고, 예약금은 체험 금액 이하여야 합니다.',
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

export function tabs(active: string) {
  return html`<nav class="admin-tabs" aria-label="예약 메뉴">${reservationTabs.map(tab => html`<a class="${'button ' + (tab.href === active ? '' : 'ghost ') + 'small'}" href="${tab.href}"${tab.href === active ? html` aria-current="page"` : ''}>${tAdmin(tab.label)}</a>`)}</nav>`;
}

export function notice(query: { saved?: string; error?: string }) {
  if (query.error) return html`<p class="notice error" role="alert">${tAdmin(errorMessages[query.error] ?? errorMessages.invalid_input)}</p>`;
  return query.saved ? html`<p class="notice" role="status">${tAdmin('저장했습니다.')}</p>` : '';
}

export function statusBadge(status: ReservationStatus) {
  return html`<span class="${'publish-state ' + statusTone[status]}">${tAdmin(reservationStatusLabels[status])}</span>`;
}

export function reservationList(rows: ReservationRow[], programs: ProgramRow[], filters: { status: string; program: string; date: string; q: string }) {
  return html`<form class="panel admin-list-filters" method="get" action="/admin/reservations">
      <label class="field">예약번호<input type="search" name="q" value="${filters.q}" maxlength="20" placeholder="R261130-XXXXXX"/></label>
      <label class="field">상태<select name="status"><option value="">전체</option>${reservationStatuses.map(status => html`<option value="${status}"${status === filters.status ? html` selected` : ''}>${tAdmin(reservationStatusLabels[status])}</option>`)}</select></label>
      <label class="field">체험<select name="program"><option value="">전체</option>${programs.map(program => html`<option value="${program.id}"${program.id === filters.program ? html` selected` : ''}>${program.title}</option>`)}</select></label>
      <label class="field">방문일<input type="date" name="date" value="${filters.date}"/></label>
      <button class="button ghost small" type="submit">조회</button>
      <a class="admin-filter-reset" href="/admin/reservations">필터 초기화</a>
    </form>
    <section class="panel admin-list-panel">${rows.length ? html`<div class="admin-table-wrap"><table class="admin-table">
      <thead><tr><th>예약번호</th><th>체험</th><th>방문 일시</th><th>인원</th><th>예약금</th><th>상태</th><th>접수일</th></tr></thead>
      <tbody>${rows.map(row => html`<tr>
        <td data-label="예약번호"><a href="${'/admin/reservations/' + row.id}"><strong>${row.reservation_number}</strong></a></td>
        <td data-label="체험">${row.program_title}</td>
        <td data-label="방문 일시">${row.visit_date} ${slotLabel(row.session_time)}</td>
        <td data-label="인원">${people(row.party_size)}</td>
        <td data-label="예약금">${won(row.deposit_amount)}</td>
        <td data-label="상태">${statusBadge(row.status)}${row.refund_status !== 'none' ? html` <small>${tAdmin(refundLabels[row.refund_status])}</small>` : ''}${row.status === 'pending_deposit' && row.deposit_due_at ? html`<br/><small>기한 ${formatDate(row.deposit_due_at)}</small>` : ''}</td>
        <td data-label="접수일">${formatDate(row.created_at)}</td>
      </tr>`)}</tbody></table></div>` : html`<div class="empty admin-empty"><strong>예약이 없습니다.</strong><p>조건을 바꾸거나 체험 관리에서 예약을 열어 주세요.</p></div>`}</section>`;
}

export function reservationDetail(row: ReservationRow, secrets: { customer: CustomerInfo; refund: RefundAccount | null }, history: Array<{ previous_status: ReservationStatus | null; next_status: ReservationStatus; actor_id: string; note: string; created_at: number }>, canManage: boolean) {
  const { customer, refund } = secrets;
  const next = reservationTransitions[row.status];
  const refundPending = row.status === 'cancelled' && row.refund_status === 'pending';
  return html`<div class="admin-page-heading"><div><h2>${row.reservation_number}</h2><p class="muted">${row.program_title} · ${row.visit_date} ${slotLabel(row.session_time)}</p></div><div class="admin-heading-actions">${statusBadge(row.status)}<a class="button ghost" href="/admin/reservations">목록으로</a></div></div>
    <div class="field-grid">
      <section class="panel"><h3>예약 정보</h3><dl>
        <dt>인원</dt><dd>${people(row.party_size)}</dd>
        <dt>체험 금액</dt><dd>${won(row.total_amount)} (1인 ${won(row.unit_price)})</dd>
        <dt>예약금</dt><dd>${won(row.deposit_amount)} (1인 ${won(row.unit_deposit)})</dd>
        <dt>현장 잔금</dt><dd>${won(row.total_amount - row.deposit_amount)}</dd>
        <dt>입금 기한</dt><dd>${row.deposit_due_at ? formatDate(row.deposit_due_at) : '—'}</dd>
        <dt>입금 확인</dt><dd>${row.deposited_at ? formatDate(row.deposited_at) : '—'}</dd>
        <dt>접수일</dt><dd>${formatDate(row.created_at)}</dd>
      </dl></section>
      <section class="panel"><h3>예약자</h3><dl>
        <dt>이름</dt><dd>${customer.name}</dd>
        <dt>연락처</dt><dd><a href="${'tel:' + customer.phone.replace(/[^\d+]/g, '')}">${customer.phone}</a></dd>
        <dt>이메일</dt><dd>${customer.email || '—'}</dd>
        <dt>입금자명</dt><dd>${customer.depositor || customer.name}</dd>
        <dt>요청사항</dt><dd style="white-space:pre-wrap">${customer.memo || '—'}</dd>
      </dl></section>
    </div>
    ${row.status === 'cancel_requested' || row.refund_status !== 'none' || row.cancel_reason ? html`<section class="panel"><h3>취소·환불</h3><dl>
      <dt>취소 사유</dt><dd>${row.cancel_reason || '—'}</dd>
      <dt>환불 금액</dt><dd>${row.refund_amount === null ? '—' : won(row.refund_amount)} ${row.refund_status !== 'none' ? html`<small>${tAdmin(refundLabels[row.refund_status])}</small>` : ''}</dd>
      <dt>환불 계좌</dt><dd>${refund ? `${refund.bank} ${refund.account} (${refund.holder})` : '—'}</dd>
    </dl></section>` : ''}
    ${canManage && (next.length || refundPending) ? html`<form class="panel" method="post" action="${'/admin/reservations/' + row.id + '/status'}">
      <h3>처리</h3>
      <div class="field-grid">
        <label class="field">변경할 상태<select name="status" required>${refundPending ? html`<option value="cancelled">취소 유지 (환불만 처리)</option>` : ''}${next.map(status => html`<option value="${status}">${tAdmin(reservationStatusLabels[status])}</option>`)}</select></label>
        ${row.deposited_at || row.status === 'cancel_requested' ? html`<label class="field">환불 금액(원)<input type="number" name="refund_amount" min="0" max="${row.deposit_amount}" value="${row.refund_amount ?? ''}"/><small>취소할 때만 적용됩니다. 예약금 ${won(row.deposit_amount)} 이하.</small></label>
        <label class="field"><span><input type="checkbox" name="refund_completed" value="1"/> 환불 송금을 마쳤습니다</span></label>` : ''}
        <label class="field full">내부 메모<textarea name="note" maxlength="1000" rows="2">${row.internal_note}</textarea></label>
      </div>
      <div class="form-actions"><button class="button" type="submit">처리 저장</button></div>
    </form>` : ''}
    <section class="panel"><h3>처리 이력</h3>${history.map(item => html`<p>${item.previous_status ? tAdmin(reservationStatusLabels[item.previous_status]) + ' → ' : ''}${tAdmin(reservationStatusLabels[item.next_status])} · ${item.actor_id} · ${formatDate(item.created_at)}${item.note ? html` · <small>${item.note}</small>` : ''}</p>`)}</section>`;
}

export function scheduleView(date: string, programs: Array<{ program: ProgramRow; day: DayAvailability; reservations: ReservationRow[] }>, prev: string, next: string) {
  return html`${adminListHeading('일정표', '날짜별 회차 정원과 예약 현황입니다. 입금 대기 예약도 자리를 차지하고, 정원 공유 그룹은 그룹 전체 인원으로 계산합니다.', null)}
    <form class="panel admin-list-filters" method="get" action="/admin/reservations/schedule">
      <a class="button ghost small" href="${'/admin/reservations/schedule?date=' + prev}">← 이전 날</a>
      <label class="field">날짜<input type="date" name="date" value="${date}" required/></label>
      <button class="button ghost small" type="submit">이동</button>
      <a class="button ghost small" href="${'/admin/reservations/schedule?date=' + next}">다음 날 →</a>
    </form>
    ${programs.length ? programs.map(({ program, day, reservations }) => html`<section class="panel"><h3>${program.title}${program.enabled ? '' : html` <small>(예약 닫힘)</small>`}</h3>
      <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>회차</th><th>예약/정원</th><th>상태</th><th>예약</th></tr></thead><tbody>
      ${day.slots.map(slot => html`<tr><td data-label="회차">${slotLabel(slot.time)}</td><td data-label="예약/정원">${slot.booked} / ${people(slot.capacity)}</td>
        <td data-label="상태">${tAdmin({ open: '예약 가능', full: '마감', closed: '휴무', unavailable: '예약 기간 아님' }[slot.state])}</td>
        <td data-label="예약">${reservations.filter(row => row.session_time === slot.time).map(row => html`<a href="${'/admin/reservations/' + row.id}">${row.reservation_number}</a> ${people(row.party_size)} ${statusBadge(row.status)}<br/>`)}</td></tr>`)}
      </tbody></table></div></section>`) : html`<div class="empty admin-empty"><strong>등록된 체험이 없습니다.</strong></div>`}`;
}

export function programList(programs: ProgramRow[]) {
  return html`${adminListHeading('체험 관리', '예약받을 체험과 회차·정원을 관리합니다.', programs.length, html`<a class="button" href="/admin/reservations/programs/new">체험 추가</a>`)}
    <section class="panel admin-list-panel">${programs.length ? html`<div class="admin-table-wrap"><table class="admin-table">
      <thead><tr><th>체험</th><th>금액 / 예약금</th><th>예약 방식</th><th>정원</th><th>상태</th><th>관리</th></tr></thead>
      <tbody>${programs.map(program => html`<tr>
        <td data-label="체험"><div class="table-title"><strong>${program.title}</strong><small>${program.slug}</small></div></td>
        <td data-label="금액 / 예약금">${won(program.price)} / ${won(program.deposit)}</td>
        <td data-label="예약 방식">${program.booking_mode === 'daily' ? tAdmin('하루 단위') : sessionTimes(program).join(', ')}</td>
        <td data-label="정원">${people(program.capacity)}${program.booking_mode === 'session' ? tAdmin(' / 회차') : tAdmin(' / 일')}${program.capacity_group ? html`<br/><small>${tAdmin('공유 그룹')} ${program.capacity_group}</small>` : ''}</td>
        <td data-label="상태"><span class="${'publish-state ' + (program.enabled ? 'on' : 'off')}">${tAdmin(program.enabled ? '예약 받는 중' : '예약 닫힘')}</span></td>
        <td data-label="관리"><a class="button ghost small" href="${'/admin/reservations/programs/' + program.id}">편집</a></td>
      </tr>`)}</tbody></table></div>` : html`<div class="empty admin-empty"><strong>등록된 체험이 없습니다.</strong></div>`}</section>`;
}

export function programEditor(program?: ProgramRow) {
  const mode = program?.booking_mode ?? 'session';
  const mask = program?.weekdays ?? 127;
  return html`<div class="admin-breadcrumb"><a href="/admin/reservations/programs">체험 관리</a><span>/</span><span>${program ? tAdmin('체험 편집') : tAdmin('체험 추가')}</span></div>
    <form method="post" action="${program ? '/admin/reservations/programs/' + program.id : '/admin/reservations/programs'}">
      <input type="hidden" name="version" value="${program?.updated_at ?? 0}"/>
      <div class="admin-page-heading"><h2>${program?.title || tAdmin('체험 추가')}</h2><div class="admin-heading-actions"><button class="button" type="submit">저장</button></div></div>
      <section class="panel"><h3>기본 정보</h3><div class="field-grid">
        <label class="field">체험 이름<input name="title" maxlength="120" value="${program?.title ?? ''}" required/></label>
        <label class="field">주소 이름<input name="slug" maxlength="80" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value="${program?.slug ?? ''}" required/><small>영문 소문자·숫자·하이픈. 예약 화면 주소에 쓰입니다.</small></label>
        <label class="field full">짧은 설명<input name="summary" maxlength="500" value="${program?.summary ?? ''}"/></label>
        <label class="field">1인 체험 금액(원)<input type="number" name="price" min="0" max="100000000" value="${program?.price ?? ''}" required/></label>
        <label class="field">1인 예약금(원)<input type="number" name="deposit" min="0" max="100000000" value="${program?.deposit ?? ''}" required/><small>무통장으로 미리 받는 금액입니다. 나머지는 현장 결제로 안내합니다. 0원이면 입금 없이 바로 확정됩니다.</small></label>
        <label class="field">소요 시간(분)<input type="number" name="duration_minutes" min="1" max="1440" value="${program?.duration_minutes ?? ''}"/></label>
        <label class="field">표시 순서<input type="number" name="sort_order" value="${program?.sort_order ?? 0}"/></label>
      </div></section>
      <section class="panel"><h3>예약 방식과 정원</h3><div class="field-grid">
        <label class="field">예약 방식<select name="booking_mode">
          <option value="session"${mode === 'session' ? html` selected` : ''}>회차(시간대) 선택</option>
          <option value="daily"${mode === 'daily' ? html` selected` : ''}>하루 단위</option>
        </select><small>회차: 정해진 시작 시간 중에서 고릅니다. 하루 단위: 날짜만 고릅니다.</small></label>
        <label class="field">회차 시작 시간<input name="session_times" value="${program ? sessionTimes(program).filter(Boolean).join(', ') : '11:00, 14:00'}" placeholder="11:00, 14:00"/><small>회차 방식일 때 쉼표로 구분해 입력합니다.</small></label>
        <label class="field">정원(명)<input type="number" name="capacity" min="1" max="10000" value="${program?.capacity ?? 12}" required/><small>회차 방식은 회차당, 하루 단위는 하루 전체 정원입니다.</small></label>
        <label class="field">정원 공유 그룹<input name="capacity_group" maxlength="40" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value="${program?.capacity_group ?? ''}" placeholder="예: workshop"/><small>같은 공간에서 진행하는 체험끼리 같은 이름을 넣으면 같은 날짜·회차의 예약 인원을 함께 계산합니다. 비우면 체험별로 따로 계산합니다.</small></label>
        <label class="field">1건 최소 인원<input type="number" name="min_party" min="1" max="10000" value="${program?.min_party ?? 1}" required/></label>
        <label class="field">1건 최대 인원<input type="number" name="max_party" min="1" max="10000" value="${program?.max_party ?? 10}" required/></label>
      </div></section>
      <section class="panel"><h3>예약 가능 기간</h3><div class="field-grid">
        <fieldset class="field full"><legend>운영 요일</legend>${weekdayLabels().map((label, day) => html`<label><input type="checkbox" name="weekdays" value="${day}"${mask & (1 << day) ? html` checked` : ''}/> ${label}</label> `)}</fieldset>
        <label class="field">운영 시작일<input type="date" name="starts_on" value="${program?.starts_on ?? ''}"/></label>
        <label class="field">운영 종료일<input type="date" name="ends_on" value="${program?.ends_on ?? ''}"/></label>
        <label class="field">최소 예약 시점(시간 전)<input type="number" name="min_notice_hours" min="0" max="8760" value="${program?.min_notice_hours ?? 24}" required/><small>체험 시작 몇 시간 전까지 예약을 받을지 정합니다.</small></label>
        <label class="field">예약 가능 범위(일)<input type="number" name="book_ahead_days" min="1" max="730" value="${program?.book_ahead_days ?? 60}" required/><small>오늘부터 며칠 뒤까지 예약을 받을지 정합니다.</small></label>
        <label class="field"><span><input type="checkbox" name="enabled" value="1"${program?.enabled ? html` checked` : ''}/> 예약 받기</span><small>예약 설정에 개인정보 동의 안내가 있어야 홈페이지에서 예약할 수 있습니다.</small></label>
      </div></section>
    </form>`;
}

export function closureView(closures: Array<ClosureRow & { program_title: string | null }>, programs: ProgramRow[], today: string) {
  return html`${adminListHeading('휴무일', '특정 날짜나 회차의 예약을 막습니다. 이미 받은 예약은 그대로 유지됩니다.', closures.length)}
    <form class="panel" method="post" action="/admin/reservations/closures"><h3>휴무 추가</h3><div class="field-grid">
      <label class="field">날짜<input type="date" name="closed_on" min="${today}" required/></label>
      <label class="field">대상 체험<select name="program_id"><option value="">모든 체험</option>${programs.map(program => html`<option value="${program.id}">${program.title}</option>`)}</select></label>
      <label class="field">회차 시간<input name="session_time" pattern="([01]\\d|2[0-3]):[0-5]\\d" placeholder="비우면 하루 전체"/></label>
      <label class="field">메모<input name="note" maxlength="200" placeholder="예: 정기 휴무"/></label>
    </div><div class="form-actions"><button class="button" type="submit">휴무 추가</button></div></form>
    <section class="panel admin-list-panel">${closures.length ? html`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>날짜</th><th>대상</th><th>회차</th><th>메모</th><th>관리</th></tr></thead><tbody>
      ${closures.map(item => html`<tr><td data-label="날짜">${item.closed_on}</td><td data-label="대상">${item.program_title ?? tAdmin('모든 체험')}</td><td data-label="회차">${item.session_time ?? tAdmin('하루 전체')}</td><td data-label="메모">${item.note}</td>
        <td data-label="관리"><form method="post" action="${'/admin/reservations/closures/' + item.id + '/delete'}"><button class="button ghost small" type="submit">삭제</button></form></td></tr>`)}
    </tbody></table></div>` : html`<div class="empty admin-empty"><strong>예정된 휴무가 없습니다.</strong></div>`}</section>`;
}

export function settingsView(settings: ReservationSettings) {
  return html`${adminListHeading('예약 설정', '입금 기한, 계좌, 환불 규정과 동의 안내를 정합니다.', null)}
    <form method="post" action="/admin/reservations/settings">
      <section class="panel"><h3>무통장 입금</h3><div class="field-grid">
        <label class="field">입금 기한(시간)<input type="number" name="depositHours" min="0" max="720" value="${settings.depositHours}" required/><small>예약 후 몇 시간 안에 입금해야 하는지 정합니다. 체험 시작이 더 빠르면 시작 시각까지입니다. 0이면 기한이 없습니다.</small></label>
        <label class="field">기한이 지나면<select name="expiryAction">
          <option value="auto_cancel"${settings.expiryAction === 'auto_cancel' ? html` selected` : ''}>자동 취소하고 자리 풀기</option>
          <option value="manual"${settings.expiryAction === 'manual' ? html` selected` : ''}>자리 유지, 관리자가 직접 처리</option>
        </select></label>
        <label class="field">은행<input name="bankName" maxlength="50" value="${settings.bankName}"/></label>
        <label class="field">계좌번호<input name="bankAccount" maxlength="50" value="${settings.bankAccount}"/></label>
        <label class="field">예금주<input name="bankHolder" maxlength="50" value="${settings.bankHolder}"/></label>
      </div></section>
      <section class="panel"><h3>취소·환불</h3><div class="field-grid">
        <label class="field full">환불 규정<textarea name="refundRules" rows="5" required>${settings.refundRules.map(rule => `${rule.daysBefore}:${rule.percent}`).join('\n')}</textarea><small>"체험일 기준 남은 일수:예약금 환불 비율(%)"을 한 줄에 하나씩 입력합니다. 예: 4:100 (4일 전까지 전액), 0:0 (당일 환불 없음)</small></label>
      </div></section>
      <section class="panel"><h3>안내 문구</h3><div class="field-grid">
        <label class="field full">개인정보 수집·이용 동의 안내<textarea name="consentText" maxlength="5000" rows="5">${settings.consentText}</textarea><small>비어 있으면 홈페이지에서 예약을 받지 않습니다.</small></label>
        <label class="field full">예약 화면 안내<textarea name="notice" maxlength="3000" rows="3">${settings.notice}</textarea></label>
      </div></section>
      <div class="form-actions"><button class="button" type="submit">설정 저장</button></div>
    </form>`;
}

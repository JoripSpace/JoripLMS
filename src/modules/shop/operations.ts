import { html } from 'hono/html';
import { adminLayout, formatDate } from '../../site.ts';
import type { ShopSettings } from './settings.ts';

const won = (value: number) => `${new Intl.NumberFormat('ko-KR').format(value)}원`;

export type ShopDashboardMetrics = {
  todayOrders: number;
  todaySales: number;
  pendingPayments: number;
  preparing: number;
  refundRequests: number;
  lowStock: number;
  failedPayments: number;
  rejectedWebhooks: number;
};

export function shopDashboardPage(metrics: ShopDashboardMetrics, settings: ShopSettings, paymentSecretConfigured: boolean) {
  const checklist = [
    { label: '쇼핑몰 기본 정보', done: Boolean(settings.storeName && settings.businessName) },
    { label: '사업자 정보', done: Boolean(settings.representativeName && settings.businessRegistrationNumber) },
    { label: '배송 정책', done: settings.shippingFee > 0 || settings.freeShippingThreshold > 0 },
    { label: '약관·개인정보·환불 정책', done: Boolean(settings.termsUrl && settings.privacyUrl && settings.refundPolicyUrl) },
    { label: 'PG Webhook Secret', done: paymentSecretConfigured },
    { label: '운영 상태', done: settings.operatingStatus === 'open' },
  ];
  const complete = checklist.filter((item) => item.done).length;
  const card = (label: string, value: string | number, href: string) => html`<a class="panel stat-card" href=${href}><span>${label}</span><strong>${value}</strong></a>`;
  return adminLayout('쇼핑 대시보드', html`
    <div class="admin-page-heading"><div><h2>쇼핑 대시보드</h2><p class="muted">주문 처리와 운영 준비 상태를 한곳에서 확인합니다.</p></div><span class=${`publish-state ${settings.operatingStatus === 'open' ? 'on' : 'off'}`}>${settings.operatingStatus === 'open' ? '운영 중' : settings.operatingStatus === 'paused' ? '주문 일시 중지' : '준비 중'}</span></div>
    <div class="dashboard-grid stats-grid">
      ${card('오늘 주문', metrics.todayOrders, '/admin/shop/orders')}
      ${card('오늘 결제', won(metrics.todaySales), '/admin/shop/payments')}
      ${card('결제 대기', metrics.pendingPayments, '/admin/shop/orders')}
      ${card('상품 준비', metrics.preparing, '/admin/shop/orders')}
      ${card('환불 요청', metrics.refundRequests, '/admin/shop/refunds')}
      ${card('재고 부족', metrics.lowStock, '/admin/shop/inventory')}
    </div>
    <div class="dashboard-columns">
      <section class="panel"><div class="panel-heading"><h3>처리할 작업</h3></div><dl class="contact-list"><div><dt>결제 실패</dt><dd><a href="/admin/shop/payments">${metrics.failedPayments}건</a></dd></div><div><dt>거절된 Webhook</dt><dd><a href="/admin/shop/payments">${metrics.rejectedWebhooks}건</a></dd></div><div><dt>환불 요청</dt><dd><a href="/admin/shop/refunds">${metrics.refundRequests}건</a></dd></div></dl></section>
      <section class="panel"><div class="panel-heading"><h3>운영 준비</h3><span class="panel-count">${complete}/${checklist.length}</span></div><div class="history-list">${checklist.map((item) => html`<div><strong>${item.done ? '완료' : '확인 필요'} · ${item.label}</strong>${item.done ? '' : html`<a href="/admin/shop/settings">설정하기</a>`}</div>`)}</div></section>
    </div>
  `, '/admin/shop/dashboard');
}

export function shopSettingsPage(settings: ShopSettings) {
  const checked = (value: boolean) => value ? html` checked` : '';
  return adminLayout('쇼핑몰 설정', html`
    <div class="admin-page-heading"><div><h2>쇼핑몰 설정</h2><p class="muted">사업자 정보, 주문, 세금, 배송과 정책 기본값을 관리합니다.</p></div><a class="button ghost small" href="/admin/shop/payments">결제·PG 설정</a></div>
    <section class="panel editor-panel"><form data-shop-settings>
      <section class="settings-section"><div class="settings-section-heading"><div><h3>운영 기본값</h3><p class="muted">운영 중으로 전환하기 전 체크리스트를 모두 확인하세요.</p></div></div>
        <div class="field-grid"><div class="field"><label>쇼핑몰 이름</label><input name="storeName" value=${settings.storeName} maxlength="100"/></div><div class="field"><label>운영 상태</label><select name="operatingStatus"><option value="preparing"${settings.operatingStatus === 'preparing' ? html` selected` : ''}>준비 중</option><option value="open"${settings.operatingStatus === 'open' ? html` selected` : ''}>운영 중</option><option value="paused"${settings.operatingStatus === 'paused' ? html` selected` : ''}>주문 일시 중지</option></select></div><div class="field"><label>주문번호 prefix</label><input name="orderPrefix" value=${settings.orderPrefix} pattern="[A-Z0-9-]{1,12}" required/></div><div class="field"><label>최소 주문금액</label><input name="minimumOrderAmount" type="number" min="0" max="1000000000" value=${String(settings.minimumOrderAmount)} required/></div></div>
        <div class="field-grid"><div class="field"><label>국가</label><select name="countryCode"><option value="KR">대한민국</option></select></div><div class="field"><label>통화</label><select name="currency"><option value="KRW">KRW (원)</option></select></div><div class="field"><label>시간대</label><select name="timezone"><option value="Asia/Seoul">Asia/Seoul</option></select></div></div>
        <label class="toggle-row"><input name="pricesIncludeTax" type="checkbox"${checked(settings.pricesIncludeTax)}/><span>상품 가격에 부가세 포함</span></label><label class="toggle-row"><input name="guestCheckout" type="checkbox"${checked(settings.guestCheckout)}/><span>비회원 주문 허용 (공개 결제 구현 전에는 저장만 하며 실제로 허용하지 않음)</span></label><label class="toggle-row"><input name="showOutOfStock" type="checkbox"${checked(settings.showOutOfStock)}/><span>품절 상품 노출</span></label>
      </section>
      <section class="settings-section"><div class="settings-section-heading"><div><h3>사업자·고객센터</h3></div></div><div class="field-grid"><div class="field"><label>상호명</label><input name="businessName" value=${settings.businessName} maxlength="100"/></div><div class="field"><label>대표자명</label><input name="representativeName" value=${settings.representativeName} maxlength="80"/></div><div class="field"><label>사업자등록번호</label><input name="businessRegistrationNumber" value=${settings.businessRegistrationNumber} maxlength="20"/></div><div class="field"><label>통신판매업 신고번호</label><input name="ecommerceRegistrationNumber" value=${settings.ecommerceRegistrationNumber} maxlength="40"/></div></div><div class="field"><label>사업장 주소</label><input name="businessAddress" value=${settings.businessAddress} maxlength="250"/></div><div class="field-grid"><div class="field"><label>고객센터 전화</label><input name="supportPhone" value=${settings.supportPhone} maxlength="30"/></div><div class="field"><label>고객센터 이메일</label><input name="supportEmail" type="email" value=${settings.supportEmail} maxlength="254"/></div><div class="field"><label>개인정보보호 책임자</label><input name="privacyOfficer" value=${settings.privacyOfficer} maxlength="80"/></div></div></section>
      <section class="settings-section"><div class="settings-section-heading"><div><h3>배송·재고</h3><p class="muted">주문 금액은 이 설정으로 서버에서 다시 계산합니다.</p></div></div><div class="field-grid"><div class="field"><label>기본 배송비</label><input name="shippingFee" type="number" min="0" max="10000000" value=${String(settings.shippingFee)} required/></div><div class="field"><label>무료배송 기준</label><input name="freeShippingThreshold" type="number" min="0" max="1000000000" value=${String(settings.freeShippingThreshold)} required/></div><div class="field"><label>미결제 재고 예약(분)</label><input name="holdStockMinutes" type="number" min="5" max="1440" value=${String(settings.holdStockMinutes)} required/></div><div class="field"><label>배송 후 자동완료(일)</label><input name="autoCompleteDays" type="number" min="1" max="90" value=${String(settings.autoCompleteDays)} required/></div></div><label class="toggle-row"><input name="blockInsufficientStock" type="checkbox"${checked(settings.blockInsufficientStock)}/><span>재고 부족 주문 차단</span></label></section>
      <section class="settings-section"><div class="settings-section-heading"><div><h3>정책 연결</h3><p class="muted">HTTPS URL 또는 사이트 내부 경로를 입력하세요.</p></div></div><div class="field"><label>이용약관</label><input name="termsUrl" value=${settings.termsUrl} maxlength="500" placeholder="/terms"/></div><div class="field"><label>개인정보처리방침</label><input name="privacyUrl" value=${settings.privacyUrl} maxlength="500" placeholder="/privacy"/></div><div class="field"><label>취소·환불 정책</label><input name="refundPolicyUrl" value=${settings.refundPolicyUrl} maxlength="500" placeholder="/refund-policy"/></div></section>
      <input type="hidden" name="paymentProvider" value=${settings.paymentProvider}/><div class="form-actions"><button class="button" type="submit">변경사항 저장</button><div class="form-message" data-form-message></div></div>
    </form></section>
  `, '/admin/shop/settings');
}

export type PaymentEventRow = { provider: string; provider_event_id: string; event_type: string; amount: number; status: string; rejection_reason: string | null; created_at: number };

export type VariantAdminRow = { id:string; product_id:string; product_name:string; sku:string|null; option_values_json:string; price_adjustment:number; stock_quantity:number; reserved_quantity:number; status:string };
export type VariantProductRow = { id:string; name:string; stock_quantity:number };
export type ShippingMethodRow = { id:string; zone_id:string; zone_name:string; postal_patterns_json:string; method_type:string; name:string; fee_amount:number; free_over_amount:number|null; enabled:number };

export function variantsPage(products:VariantProductRow[], variants:VariantAdminRow[], message = '') {
  return adminLayout('상품 옵션', html`
    <div class="admin-page-heading"><div><h2>상품 옵션</h2><p class="muted">색상·사이즈 같은 조합별 SKU, 가격과 재고를 관리합니다.</p></div><a class="button ghost small" href="/admin/shop">상품 목록</a></div>
    ${message ? html`<p class="notice compact-notice">${message}</p>` : ''}
    <section class="panel editor-panel"><div class="panel-heading"><h3>옵션 조합 추가</h3></div>${products.length ? html`<form method="post" action="/admin/shop/variants"><div class="field-grid"><div class="field"><label>상품</label><select name="productId" required><option value="">선택</option>${products.map(product=>html`<option value=${product.id}>${product.name} · 총 재고 ${product.stock_quantity}</option>`)}</select></div><div class="field"><label>옵션 조합</label><input name="options" maxlength="500" placeholder="색상=검정, 사이즈=M" required/><small>이름=값 형식으로 쉼표로 구분합니다.</small></div><div class="field"><label>SKU</label><input name="sku" maxlength="80"/></div><div class="field"><label>가격 증감</label><input name="priceAdjustment" type="number" min="-1000000000" max="1000000000" value="0" required/></div><div class="field"><label>재고</label><input name="stockQuantity" type="number" min="0" max="1000000" value="0" required/></div><div class="field"><label>상태</label><select name="status"><option value="active">판매 중</option><option value="sold_out">품절</option></select></div></div><div class="form-actions"><button class="button" type="submit">옵션 추가</button></div></form>` : html`<div class="empty admin-empty"><strong>먼저 상품을 등록해 주세요.</strong></div>`}</section>
    <section class="panel admin-list-panel"><div class="panel-heading"><h3>옵션 목록</h3><span class="panel-count">${variants.length}</span></div>${variants.length ? html`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>상품</th><th>옵션</th><th>SKU</th><th>가격 증감</th><th>판매 가능 / 재고</th><th>상태</th><th></th></tr></thead><tbody>${variants.map(variant=>{const label=Object.entries(JSON.parse(variant.option_values_json) as Record<string,string>).map(([key,value])=>`${key}: ${value}`).join(' / ');return html`<tr><td>${variant.product_name}</td><td>${label}</td><td>${variant.sku??'-'}</td><td>${variant.price_adjustment?won(variant.price_adjustment):'-'}</td><td>${variant.stock_quantity-variant.reserved_quantity} / ${variant.stock_quantity}</td><td>${variant.status}</td><td>${variant.status==='archived'?'보관됨':html`<form method="post" action=${`/admin/shop/variants/${variant.id}/archive`}><button class="text-link" type="submit">보관</button></form>`}</td></tr>`;})}</tbody></table></div>` : html`<div class="empty admin-empty"><strong>등록된 옵션이 없습니다.</strong><p>옵션이 없는 상품은 기본 가격과 재고로 판매됩니다.</p></div>`}</section>
  `, '/admin/shop/variants');
}

export function shippingPage(methods:ShippingMethodRow[], message='') {
  const methodLabel:Record<string,string>={flat_rate:'고정 배송비',free_shipping:'무료배송',local_pickup:'방문수령'};
  return adminLayout('배송 설정',html`
    <div class="admin-page-heading"><div><h2>배송</h2><p class="muted">우편번호 권역별 배송 방법과 무료배송 기준을 설정합니다.</p></div><a class="button ghost small" href="/admin/shop/settings">기본 설정</a></div>${message?html`<p class="notice compact-notice">${message}</p>`:''}
    <section class="panel editor-panel"><div class="panel-heading"><h3>배송 방법 추가</h3></div><form method="post" action="/admin/shop/shipping"><div class="field-grid"><div class="field"><label>권역 이름</label><input name="zoneName" maxlength="80" placeholder="전국 또는 제주" required/></div><div class="field"><label>우편번호 prefix</label><input name="postalPrefixes" maxlength="500" placeholder="비우면 전국, 여러 개는 쉼표 구분"/></div><div class="field"><label>배송 방법</label><select name="methodType"><option value="flat_rate">고정 배송비</option><option value="free_shipping">무료배송</option><option value="local_pickup">방문수령</option></select></div><div class="field"><label>표시 이름</label><input name="name" maxlength="80" placeholder="일반 배송" required/></div><div class="field"><label>배송비</label><input name="feeAmount" type="number" min="0" max="10000000" value="0" required/></div><div class="field"><label>무료배송 기준</label><input name="freeOverAmount" type="number" min="0" max="1000000000" value="0"/><small>0이면 사용하지 않습니다.</small></div></div><div class="form-actions"><button class="button" type="submit">배송 방법 추가</button></div></form></section>
    <section class="panel admin-list-panel"><div class="panel-heading"><h3>배송 권역·방법</h3><span class="panel-count">${methods.length}</span></div>${methods.length?html`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>권역</th><th>우편번호</th><th>방법</th><th>배송비</th><th>무료 기준</th><th>상태</th><th></th></tr></thead><tbody>${methods.map(method=>html`<tr><td>${method.zone_name}</td><td>${(JSON.parse(method.postal_patterns_json) as string[]).join(', ')||'전국'}</td><td>${method.name} · ${methodLabel[method.method_type]}</td><td>${won(method.fee_amount)}</td><td>${method.free_over_amount?won(method.free_over_amount):'-'}</td><td>${method.enabled?'사용':'중지'}</td><td>${method.enabled?html`<form method="post" action=${`/admin/shop/shipping/${method.id}/disable`}><button class="text-link" type="submit">중지</button></form>`:'-'}</td></tr>`)}</tbody></table></div>`:html`<div class="empty admin-empty"><strong>등록된 배송 권역이 없습니다.</strong><p>기본 설정의 배송비가 적용됩니다.</p></div>`}</section>
  `,'/admin/shop/shipping');
}

export function paymentsPage(settings: ShopSettings, secretConfigured: boolean, events: PaymentEventRow[]) {
  return adminLayout('결제·PG', html`
    <div class="admin-page-heading"><div><h2>결제·PG</h2><p class="muted">결제 연결 상태와 Webhook 처리 결과를 확인합니다.</p></div><a class="button ghost small" href="/admin/shop/settings">쇼핑몰 설정</a></div>
    <section class="panel"><div class="panel-heading"><div><h3>Webhook 개발 연결</h3><p class="muted">실제 PG 계약 전 주문·결제 상태 흐름을 검증하는 provider입니다.</p></div><span class=${`publish-state ${secretConfigured ? 'on' : 'off'}`}>${secretConfigured ? 'Secret 설정됨' : 'Secret 미설정'}</span></div><dl class="contact-list"><div><dt>Provider</dt><dd>${settings.paymentProvider}</dd></div><div><dt>환경</dt><dd>테스트</dd></div><div><dt>Webhook URL</dt><dd><code>/api/payments/webhook</code></dd></div><div><dt>Secret</dt><dd>${secretConfigured ? 'PAYMENT_WEBHOOK_SECRET 등록됨' : 'PAYMENT_WEBHOOK_SECRET를 JoripSpace Secret에 등록해야 함'}</dd></div></dl><p class="notice compact-notice">비밀값 원문은 DB, HTML, API 응답에 저장하거나 표시하지 않습니다. 구현되지 않은 PG는 활성화할 수 없습니다.</p></section>
    <section class="panel admin-list-panel"><div class="panel-heading"><h3>최근 Webhook 이벤트</h3><span class="panel-count">${events.length}</span></div>${events.length ? html`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>시간</th><th>Provider</th><th>이벤트</th><th>금액</th><th>상태</th><th>거절 사유</th></tr></thead><tbody>${events.map((event) => html`<tr><td>${formatDate(event.created_at)}</td><td>${event.provider}</td><td>${event.event_type}</td><td>${won(event.amount)}</td><td>${event.status}</td><td>${event.rejection_reason ?? '-'}</td></tr>`)}</tbody></table></div>` : html`<div class="empty admin-empty"><strong>수신된 결제 이벤트가 없습니다.</strong><p>Secret을 설정하고 테스트 결제를 진행하면 이곳에 이력이 표시됩니다.</p></div>`}</section>
  `, '/admin/shop/payments');
}

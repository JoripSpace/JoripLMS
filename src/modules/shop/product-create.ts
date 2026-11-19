import { html } from 'hono/html';
import { courseCatalogCreateHref } from '../../admin/modules.ts';
import { adminLayout } from '../../admin/ui.ts';

export const productKinds = [
  { key: 'physical', label: '배송 상품', description: '구매자에게 실물 상품을 발송합니다.', example: '교재, 굿즈, 문제집' },
  { key: 'digital', label: '다운로드 상품', description: '구매자가 파일을 내려받습니다.', example: 'PDF 교재, 음원, 자료집' },
  { key: 'service', label: '서비스', description: '배송 없이 서비스를 제공합니다.', example: '학습 상담, 첨삭, 코칭' },
  { key: 'vod', label: 'VOD 강좌', description: '영상·차시와 수강 기간이 있는 강좌를 판매합니다.', example: '녹화 강의, 강좌 패키지' },
] as const;

function steps(current: number) {
  return html`<ol class="product-create-steps" aria-label="상품 등록 단계">${['상품 유형','상품 정보','검토 및 등록'].map((name, index) => html`
    <li data-product-step-number="${index+1}"${index+1===current?html` aria-current="step"`:''}><span>${index+1}</span>${name}</li>`)}</ol>`;
}

export function productTypePage(showVod: boolean) {
  return adminLayout('상품 등록',html`
    <div class="admin-breadcrumb"><a href="/admin/shop">상품 목록</a><span>/</span><span>상품 등록</span></div>
    <div class="admin-page-heading"><div><h2>상품 등록</h2><p>구매자가 무엇을 받는지 먼저 선택하세요.</p></div></div>
    ${steps(1)}
    <section class="panel product-kind-list" aria-labelledby="product-kind-title">
      <h3 id="product-kind-title">어떤 상품을 등록하나요?</h3>
      ${productKinds.filter(kind=>kind.key!=='vod'||showVod).map(kind=>html`
        <a href="${kind.key==='vod'?courseCatalogCreateHref:'/admin/shop/products/new?type='+kind.key}">
          <div><strong>${kind.label}</strong><span>${kind.description}</span></div>
          <small>${kind.example}</small><span aria-hidden="true">›</span>
        </a>`)}
    </section>`,'/admin/shop/products/new');
}

export function productCreatePage(kind: typeof productKinds[number], categories: {id:string;name:string}[]) {
  const digital = kind.key==='digital';
  const physical = kind.key==='physical';
  return adminLayout('상품 정보 입력',html`
    <div class="admin-breadcrumb"><a href="/admin/shop">상품 목록</a><span>/</span><a href="/admin/shop/products/new">상품 등록</a></div>
    <div class="admin-page-heading"><div><h2 data-create-heading tabindex="-1">상품 정보 입력</h2><p data-create-description>상품 정보와 판매 조건을 입력하세요.</p></div></div>
    ${steps(2)}
    <form class="product-create-grid" data-product-create>
      <input type="hidden" name="product_type" value="${kind.key==='service'?'no_shipping':kind.key}"/>
      ${physical?'':html`<input type="hidden" name="stock_quantity" value="0"/><input type="hidden" name="requires_shipping" value="0"/>`}
      <div class="product-create-fields" data-product-inputs>
        <section class="panel product-create-panel">
          <div class="panel-heading"><h3>상품 기본 정보</h3><span class="product-kind-badge">${kind.label}</span></div>
          <div class="field"><label for="new-product-name">상품명</label><input id="new-product-name" name="name" required minlength="2" maxlength="150"/></div>
          <div class="field-grid">
            <div class="field"><label for="new-product-sku">SKU <small>(선택)</small></label><input id="new-product-sku" name="sku" maxlength="80"/></div>
            <div class="field"><label for="new-product-category">카테고리 <small>(선택)</small></label><select id="new-product-category" name="category_ids"><option value="">미지정</option>${categories.map(category=>html`<option value="${category.id}">${category.name}</option>`)}</select></div>
          </div>
          <div class="field"><label for="new-product-description">${kind.key==='service'?'서비스 제공 안내':'상품 설명'} <small>(선택)</small></label><textarea id="new-product-description" name="description" rows="3" maxlength="10000"${kind.key==='service'?html` placeholder="예: 주문 확인 후 이메일로 상담 일정을 안내합니다."`:''}></textarea></div>
        </section>
        <section class="panel product-create-panel">
          <div class="panel-heading"><h3>판매 설정</h3></div>
          <div class="field"><label for="new-product-price">판매 가격 (원)</label><input id="new-product-price" name="price" type="number" min="0" max="1000000000" required/></div>
        </section>
        ${physical?html`<section class="panel product-create-panel"><div class="panel-heading"><h3>재고·배송</h3></div>
          <div class="field-grid">
            <div class="field"><label for="new-product-stock">초기 재고 (개)</label><input id="new-product-stock" name="stock_quantity" type="number" min="0" max="1000000" required/></div>
            <div class="field"><label for="new-product-shipping">배송 분류 <small>(선택)</small></label><input id="new-product-shipping" name="shipping_class" maxlength="80"/></div>
          </div></section>`:''}
        ${digital?html`<section class="panel product-create-panel"><div class="panel-heading"><h3>다운로드 파일</h3></div>
          <div class="field"><label for="new-product-digital">PDF 또는 ZIP 파일 <small>최대 10MB</small></label><input id="new-product-digital" name="digital_file" type="file" accept=".pdf,.zip"/>
            <small>파일을 연결하면 바로 판매를 시작할 수 있습니다.</small></div>
          <div class="field"><label for="new-product-duration">다운로드 가능 기간 (일)</label><input id="new-product-duration" name="duration_days" type="number" min="1" max="3650" placeholder="비우면 기간 제한 없음"/></div>
          </section>`:''}
        <details class="panel product-create-panel"><summary>상품 주소 직접 설정</summary><div class="field">
          <label for="new-product-slug">상품 주소 (영문)</label><input id="new-product-slug" name="slug" maxlength="100" pattern="[a-z0-9-]+" placeholder="비우면 자동 생성"/>
        </div></details>
        <div class="form-actions product-create-actions"><a class="button ghost" href="/admin/shop/products/new">이전 단계</a><button class="button" type="submit">검토하기</button></div>
      </div>
      <aside class="panel product-create-panel product-create-summary" data-product-summary aria-label="등록 요약">
        <h3>등록 요약</h3><dl><dt>상품 유형</dt><dd>${kind.label}</dd><dt>상품명</dt><dd data-product-value="name">입력 전</dd><dt>판매 가격</dt><dd data-product-value="price">—</dd><dt>판매 상태</dt><dd>판매 준비</dd></dl>
      </aside>
      <section class="panel product-create-panel" data-product-review hidden>
        <div class="panel-heading"><h3>입력 내용</h3></div>
        <dl data-product-review-values></dl>
        <button class="button ghost" type="button" data-product-review-back>입력 내용 수정</button>
      </section>
      <section class="panel product-create-panel product-create-summary" data-product-publish hidden>
        <div class="panel-heading"><h3>판매 상태</h3></div>
        <label class="product-publish-choice"><input type="radio" name="status" value="draft" checked/><span><strong>판매 준비</strong><small>목록에 등록하고 나중에 판매를 시작합니다.</small></span></label>
        <label class="product-publish-choice"><input type="radio" name="status" value="active"${digital?html` disabled`:''}/><span><strong>판매 시작</strong><small data-product-sale-hint>${digital?'파일을 연결해야 판매할 수 있습니다.':'등록 즉시 판매 중으로 전환합니다.'}</small></span></label>
        <button class="button" type="submit" data-product-submit>상품 등록</button>
      </section>
    </form>
    <noscript><p class="notice">상품을 등록하려면 브라우저에서 자바스크립트를 켜 주세요.</p></noscript>`,'/admin/shop/products/new');
}

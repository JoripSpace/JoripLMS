export const ADMIN_PRODUCT_CREATE_JS = String.raw`
const productCreation = one('[data-product-create]');
if (productCreation) {
  const form = productCreation;
  const inputs = one('[data-product-inputs]', form);
  const summary = one('[data-product-summary]', form);
  const review = one('[data-product-review]', form);
  const publish = one('[data-product-publish]', form);
  const heading = one('[data-create-heading]');
  const description = one('[data-create-description]');
  const submit = one('[data-product-submit]', form);
  const active = one('[name=status][value=active]', form);
  const file = one('[name=digital_file]', form);
  const money = new Intl.NumberFormat('ko-KR');
  const value = name => form.elements.namedItem(name)?.value ?? '';
  const price = () => value('price') === '' ? '—' : money.format(Number(value('price'))) + '원';
  let saving = false;

  const reflect = () => {
    one('[data-product-value=name]', summary).textContent = value('name').trim() || '입력 전';
    one('[data-product-value=price]', summary).textContent = price();
    if (file) {
      active.disabled = !file.files.length;
      if (active.disabled && active.checked) one('[name=status][value=draft]', form).checked = true;
      one('[data-product-sale-hint]', form).textContent = active.disabled
        ? '파일을 연결해야 판매할 수 있습니다.'
        : '등록 즉시 판매 중으로 전환합니다.';
    }
    submit.textContent = active.checked ? '판매 시작' : '상품 등록';
  };

  const inputTitle = heading.textContent;
  const setStep = reviewing => {
    inputs.hidden = summary.hidden = reviewing;
    review.hidden = publish.hidden = !reviewing;
    heading.textContent = reviewing ? '검토 및 등록' : inputTitle;
    description.textContent = reviewing ? '상품 정보와 판매 상태를 확인하세요.' : '상품 정보와 판매 조건을 입력하세요.';
    all('[data-product-step-number]').forEach(step => {
      if (Number(step.dataset.productStepNumber) === (reviewing ? 2 : 1)) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    heading.focus();
    heading.scrollIntoView({block:'nearest'});
  };

  const reviewValues = () => {
    const fields = [
      ['상품명', value('name')],
      ['SKU', value('sku') || '등록 시 자동 생성'],
      ['카테고리', form.elements.namedItem('category_ids').selectedOptions[0]?.textContent ?? '미지정'],
      ['판매 가격', price()],
    ];
    if (value('product_type') === 'physical') fields.push(['초기 재고', value('stock_quantity') + '개'], ['배송 분류', value('shipping_class') || '미지정']);
    if (file) fields.push(['다운로드 파일', file.files[0]?.name ?? '연결 전'], ['다운로드 기간', value('duration_days') ? value('duration_days') + '일' : '기간 제한 없음']);
    const descriptionText = richTextContent(value('description'));
    if (descriptionText) fields.push(['상품 설명', descriptionText]);
    const values = one('[data-product-review-values]', form);
    values.replaceChildren(...fields.flatMap(([label, text]) => {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = text;
      return [term, detail];
    }));
  };

  form.addEventListener('input', reflect);
  form.addEventListener('change', reflect);
  form.addEventListener('invalid', event => {
    const details = event.target.closest('details');
    if (details) details.open = true;
  }, true);
  one('[data-product-review-back]', form).addEventListener('click', () => setStep(false));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (saving) return;
    all('[data-rich-editor]', form).forEach(editor => editor._richSync?.());
    if (review.hidden) {
      reflect();
      if (value('name').trim().length < 2) {
        showFormErrorModal(form, '상품명을 2자 이상 입력해 주세요.');
        return;
      }
      if (file?.files[0]?.size > 10 * 1024 * 1024) {
        showFormErrorModal(form, '다운로드 파일은 10MB 이하여야 합니다.');
        return;
      }
      reviewValues();
      setStep(true);
      return;
    }
    saving = true;
    submit.disabled = true;
    showFormStatusModal(form, '상품을 등록하고 있습니다.');
    try {
      const result = await request('/api/admin/shop/products', {method:'POST', body:new FormData(form)});
      if (!result.id) throw new Error('등록한 상품을 찾을 수 없습니다.');
      setAdminDirty(form, false);
      location.assign('/admin/shop?product=' + encodeURIComponent(result.id) + '&created=1&type=' + encodeURIComponent(form.dataset.catalogType));
    } catch (error) {
      saving = false;
      submit.disabled = false;
      showFormErrorModal(form, error.message);
    }
  });
  reflect();
}

const newProductRow = one('[data-product-created]');
if (newProductRow) {
  const url = new URL(location.href);
  url.searchParams.delete('created');
  history.replaceState(history.state, '', url);
  one('.table-title', newProductRow)?.focus();
  showFormStatusModal(null, '상품을 등록했습니다.', 'success');
}
if (one('[data-course-created]')) {
  const url = new URL(location.href);
  url.searchParams.delete('created');
  history.replaceState(history.state, '', url);
  one('#course-panel-lessons summary')?.focus();
  showFormStatusModal(null, '강의를 등록했습니다. 첫 차시의 제목과 영상 주소를 입력하세요.', 'success');
}
`;

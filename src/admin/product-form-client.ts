export const ADMIN_PRODUCT_FORM_JS = String.raw`
const productEditorForm = one('[data-product-form]');
if (productEditorForm) {
  const form = productEditorForm;
  const id = form.dataset.id;
  const submit = one('[data-product-submit]');
  const file = one('[name=digital_file]', form);
  const saleHint = one('[data-product-sale-hint]', form);
  const stock = form.elements.namedItem('stock_quantity');
  const originalStock = one('[data-product-original-stock]', form);
  let saving = false;

  // A download product can be put on sale only once a file is attached.
  const syncSaleWithFile = attached => {
    if (!saleHint) return;
    const status = one('[name=status]', form);
    const active = one('option[value=active]', status);
    active.disabled = !attached;
    if (active.disabled && status.value === 'active') status.value = 'draft';
    saleHint.hidden = attached;
  };
  if (file) {
    file.addEventListener('change', () => syncSaleWithFile(file.files.length > 0));
    syncSaleWithFile(file.files.length > 0);
  }

  const downloadForm = one('[data-product-download-form]');
  if (downloadForm) {
    const downloadSubmit = one('[data-digital-submit]');
    downloadForm.addEventListener('submit', async event => {
      event.preventDefault();
      const replacement = one('#digital-file');
      if (replacement?.files[0]?.size > 10 * 1024 * 1024) {
        showFormErrorModal(null, '다운로드 파일은 10MB 이하여야 합니다.');
        return;
      }
      downloadSubmit.disabled = true;
      showFormStatusModal(null, '다운로드 설정을 저장하고 있습니다.');
      try {
        const result = await request(downloadForm.action, {method:'POST', body:new FormData(downloadForm)});
        if (result.fileName) {
          one('[data-digital-file-name]').textContent = result.fileName;
          replacement.value = '';
          syncSaleWithFile(true);
        }
        showFormStatusModal(null, result.message || '다운로드 설정을 저장했습니다.', 'success');
      } catch (error) {
        showFormErrorModal(null, error.message);
      } finally {
        downloadSubmit.disabled = false;
      }
    });
  }

  form.addEventListener('invalid', event => {
    const details = event.target.closest('details');
    if (details) details.open = true;
  }, true);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (saving) return;
    if (form.elements.namedItem('name').value.trim().length < 2) {
      showFormErrorModal(form, '상품명을 2자 이상 입력해 주세요.');
      return;
    }
    if (file?.files[0]?.size > 10 * 1024 * 1024) {
      showFormErrorModal(form, '다운로드 파일은 10MB 이하여야 합니다.');
      return;
    }
    all('[data-rich-editor]', form).forEach(editor => editor._richSync?.());
    saving = true;
    submit.disabled = true;
    try {
      const body = new FormData(form);
      if (id) {
        const data = Object.fromEntries(body);
        data.category_ids = body.getAll('category_ids');
        const result = await request('/api/admin/shop/products/' + encodeURIComponent(id), {method:'PATCH', body:JSON.stringify(data)});
        // Show the stored stock, which already reflects orders placed while the page was open.
        if (typeof result.stock === 'number' && stock && originalStock) stock.value = originalStock.value = String(result.stock);
        message(form, '상품을 저장했습니다.', 'success');
        return;
      }
      showFormStatusModal(form, '상품을 등록하고 있습니다.');
      const result = await request('/api/admin/shop/products', {method:'POST', body});
      if (!result.id) throw new Error('등록한 상품을 찾을 수 없습니다.');
      setAdminDirty(form, false);
      location.assign('/admin/shop?product=' + encodeURIComponent(result.id) + '&created=1&type=' + encodeURIComponent(form.dataset.catalogType));
    } catch (error) {
      if (id) message(form, error.message, 'error');
      else showFormErrorModal(form, error.message);
    } finally {
      saving = false;
      submit.disabled = false;
    }
  });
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

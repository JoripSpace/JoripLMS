export const ADMIN_ORDER_JS = String.raw`
all('[data-admin-order-scope]').forEach(scope => {
  const toggle = one('[data-admin-order-toggle]', scope);
  const help = one('[data-admin-order-help]', scope);
  const status = one('[data-admin-order-status]', help);
  const controls = all('[data-admin-order-controls]', scope);
  const rows = all('[data-admin-order-id]', scope);
  const key = 'cms-admin-order:' + scope.dataset.adminOrderScope;
  let pending = false;
  let dragged = null;

  const setMode = enabled => {
    toggle.setAttribute('aria-pressed', String(enabled));
    controls.forEach(control => control.hidden = !enabled);
    help.hidden = !enabled;
    sessionStorage.setItem(key, enabled ? '1' : '0');
  };
  setMode(sessionStorage.getItem(key) === '1');
  toggle.addEventListener('click', () => setMode(toggle.getAttribute('aria-pressed') !== 'true'));
  const movedId = sessionStorage.getItem(key + ':moved');
  if (movedId) {
    sessionStorage.removeItem(key + ':moved');
    const movedRow = rows.find(row => row.dataset.adminOrderId === movedId);
    const position = movedRow && one('[data-admin-order-position]', movedRow);
    (position && !position.closest('[hidden]') ? position : toggle).focus();
    status.textContent = '순서를 저장했습니다.';
  }

  const move = async (control, payload, button) => {
    if (pending) return;
    pending = true;
    const restoreFocus = document.activeElement === button;
    toggle.disabled = true;
    button.disabled = true;
    status.textContent = '순서를 저장하는 중입니다.';
    try {
      await request(control.dataset.endpoint, {method:'POST', body:JSON.stringify(payload)});
      sessionStorage.setItem(key + ':moved', control.closest('[data-admin-order-id]').dataset.adminOrderId);
      location.reload();
    } catch (error) {
      pending = false;
      toggle.disabled = false;
      button.disabled = false;
      if (restoreFocus && document.activeElement === document.body) button.focus();
      status.textContent = '순서를 저장하지 못했습니다. 다시 시도해 주세요.';
      notify(error.message, 'error');
    }
  };
  controls.forEach(control => {
    const input = one('[data-admin-order-position]', control);
    const save = one('[data-admin-order-save]', control);
    const savePosition = () => {
      if (input.reportValidity() && input.value !== input.defaultValue) move(control, {position:input.valueAsNumber}, save);
    };
    save.addEventListener('click', savePosition);
    input.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      savePosition();
    });
    all('[data-admin-order-move]', control).forEach(button => {
      button.addEventListener('click', () => move(control, {direction:button.dataset.adminOrderMove}, button));
    });
    const handle = one('.post-drag-handle', control);
    handle.addEventListener('dragstart', event => {
      if (pending) { event.preventDefault(); return; }
      dragged = handle.closest('[data-admin-order-id]');
      dragged.classList.add('is-dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', dragged.dataset.adminOrderId);
    });
    handle.addEventListener('dragend', () => {
      rows.forEach(row => row.classList.remove('is-dragging', 'drop-before', 'drop-after'));
      dragged = null;
    });
  });
  rows.forEach(row => {
    row.addEventListener('dragover', event => {
      if (!dragged || row === dragged) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      const before = event.clientY < row.getBoundingClientRect().top + row.offsetHeight / 2;
      row.classList.toggle('drop-before', before);
      row.classList.toggle('drop-after', !before);
    });
    row.addEventListener('dragleave', event => {
      if (!row.contains(event.relatedTarget)) row.classList.remove('drop-before', 'drop-after');
    });
    row.addEventListener('drop', event => {
      if (!dragged || row === dragged) return;
      event.preventDefault();
      const placement = event.clientY < row.getBoundingClientRect().top + row.offsetHeight / 2 ? 'before' : 'after';
      const source = one('[data-admin-order-controls]', dragged);
      const targetId = JSON.parse(row.dataset.adminOrderId);
      move(source, {targetId, placement}, one('[data-admin-order-save]', source));
    });
  });
});
`;

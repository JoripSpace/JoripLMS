export const ADMIN_MODULES_JS = String.raw`
const modulesForm = one('[data-admin-modules]');
if (modulesForm) {
  const switches = new Map(all('[data-module-toggle]', modulesForm).map(input => [input.value, input]));
  const submit = one('button[type="submit"]', modulesForm);
  const status = one('[data-module-feedback]', modulesForm);
  const label = input => input.dataset.moduleLabel;
  const requirements = input => (input.dataset.moduleRequires || '').split(' ').filter(Boolean);
  const updateRow = input => {
    const row = input.closest('[data-module-row]');
    row.classList.toggle('enabled', input.checked);
    row.classList.toggle('disabled', !input.checked);
    one('[data-module-state]', row).dataset.state = input.checked ? 'enabled' : 'disabled';
  };
  const enableDependencies = (input, enabled) => {
    for (const id of requirements(input)) {
      const dependency = switches.get(id);
      if (!dependency || dependency.checked) continue;
      dependency.checked = true;
      enabled.push(label(dependency));
      updateRow(dependency);
      enableDependencies(dependency, enabled);
    }
  };

  for (const input of switches.values()) {
    input.addEventListener('change', () => {
      status.textContent = '';
      if (input.checked) {
        const enabled = [];
        enableDependencies(input, enabled);
        if (enabled.length) status.textContent = label(input) + '에 필요한 기능도 선택했습니다. ' + enabled.join(', ');
      } else {
        const dependent = [...switches.values()].filter(item => item.checked && requirements(item).includes(input.value));
        if (dependent.length) {
          input.checked = true;
          status.textContent = '‘' + label(input) + '’ 기능을 끄려면 ' + dependent.map(label).join(', ') + '부터 꺼 주세요.';
        }
      }
      updateRow(input);
    });
  }

  modulesForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    status.textContent = '기능 구성을 저장하고 있습니다.';
    const modules = [...switches.values()].filter(input => input.checked).map(input => input.value);
    for (const input of switches.values()) input.disabled = true;
    try {
      await request('/api/admin/modules', { method: 'POST', body: JSON.stringify({ modules }) });
      status.textContent = '기능 구성을 저장했습니다.';
      location.reload();
    } catch (error) {
      status.textContent = error.message;
      submit.disabled = false;
      for (const input of switches.values()) input.disabled = false;
    }
  });
}
`;

export const ADMIN_COURSE_PASS_JS = String.raw`
const coursePassForm = one('[data-course-pass-form]');
if (coursePassForm) {
  let saving = false;
  const search = one('[data-pass-course-search]', coursePassForm);
  const options = all('[data-pass-course]', coursePassForm);
  search?.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    options.forEach(option => {
      option.hidden = !option.dataset.passCourse.toLowerCase().includes(query) && !one('input', option).checked;
    });
    one('[data-pass-no-results]', coursePassForm).hidden = options.some(option => !option.hidden);
  });
  if (coursePassForm.hasAttribute('data-created')) {
    message(coursePassForm, '수강권을 등록했습니다.', 'success');
    const url = new URL(location.href);
    url.searchParams.delete('created');
    history.replaceState(null, '', url);
  }
  coursePassForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (saving) return;
    all('[data-rich-editor]', coursePassForm).forEach(editor => editor._richSync?.());
    const formData = new FormData(coursePassForm);
    const courseIds = formData.getAll('course_ids');
    if (courseIds.length < 2 || courseIds.length > 50) {
      showFormErrorModal(coursePassForm, '유료 강의를 2개 이상, 50개 이하로 선택해 주세요.');
      return;
    }
    const id = coursePassForm.dataset.id;
    const submit = event.submitter;
    saving = true;
    if (submit) submit.disabled = true;
    showFormStatusModal(coursePassForm, '수강권을 저장하고 있습니다.');
    try {
      const result = await request('/api/admin/shop/passes/' + (id ? encodeURIComponent(id) : 'new'), {
        method: id ? 'PATCH' : 'POST',
        body: JSON.stringify({ ...Object.fromEntries(formData), course_ids: courseIds }),
      });
      if (!id) {
        setAdminDirty(coursePassForm, false);
        location.assign('/admin/shop/passes/' + encodeURIComponent(result.id) + '?created=1');
      } else {
        message(coursePassForm, '수강권을 저장했습니다.', 'success');
      }
    } catch (error) {
      showFormErrorModal(coursePassForm, error.message);
    } finally {
      saving = false;
      if (submit) submit.disabled = false;
    }
  });
}
`;

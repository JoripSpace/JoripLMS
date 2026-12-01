import type { Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { requireEnabledModule, requireModulePage, requirePagePermission } from '../../admin/access.ts';
import { auditFor } from '../../admin/audit.ts';
import { tAdmin, adminHtml as html, withAdminLocale } from '../../admin/locale.ts';
import { courseCatalogEditorHref, coursePassHref, coursePassListHref } from '../../admin/modules.ts';
import { adminLayout, richDocumentEditor } from '../../admin/ui.ts';
import { integerValue, optionalTextValue, readJson, requiredText } from '../../lib/validation.ts';
import { randomHex } from '../../security.ts';
import type { AppEnv } from '../../types.ts';
import { richTextLength, sanitizeRichText } from '../posts/rich-text.ts';

export const coursePassNamesSql = (courseIds: string) => `(SELECT json_group_array(name) FROM (
  SELECT DISTINCT pass_product.id,pass_product.name FROM course_products pass_link
  JOIN product_vod_details pass_detail ON pass_detail.product_id=pass_link.product_id AND pass_detail.is_pass=1
  JOIN products pass_product ON pass_product.id=pass_link.product_id
  WHERE pass_link.course_id IN (${courseIds}) ORDER BY pass_product.name,pass_product.id
))`;

export function courseTitleWithPasses(title: string, names?: string) {
  const passes: string[] = names ? JSON.parse(names) : [];
  if (!passes.length) return html`<strong>${title}</strong>`;
  return html`<span class="course-pass-title"><strong>${title}</strong>${passes.map(name =>
    html`<span class="course-pass-list-label">${tAdmin('수강권')} · ${name}</span>`)}</span>`;
}

const statuses = { draft: '판매 준비', active: '판매 중', archived: '보관' } as const;
type Pass = { id: string; name: string; description: string; price: number; status: keyof typeof statuses; duration_days: number | null };
type CourseOption = { id: string; title: string; included: number; eligible: number };

function passPage(courses: CourseOption[], pass?: Pass) {
  const heading = pass ? '수강권 편집' : '수강권 등록';
  const formId = 'course-pass-form';
  return adminLayout(tAdmin(heading), html`
    <div class="admin-breadcrumb"><a href=${coursePassListHref}>수강권 목록</a><span aria-hidden="true">/</span><span>${tAdmin(heading)}</span></div>
    <div class="admin-editor-heading"><div><h2>${tAdmin(heading)}</h2><p class="muted">선택한 강의를 한 번의 결제로 수강할 수 있게 합니다.</p></div>
      <div class="admin-editor-heading-actions product-editor-actions">
        <a class="button ghost" href=${coursePassListHref}>목록으로</a>
        <button class="button" type="submit" form=${formId}>${tAdmin(pass ? '변경사항 저장' : '수강권 등록')}</button>
      </div></div>
    <form id=${formId} class="product-registration product-pass-form" method="post" data-course-pass-form data-id="${pass?.id ?? ''}">
      <section class="panel editor-panel">
        <div class="panel-heading"><h3>포함 강의</h3></div>
        <div class="field course-pass-picker">
          <label for="pass-course-search">강의 검색</label>
          <ul class="course-pass-tags" data-pass-tags aria-label="선택한 강의">
            ${courses.filter(course => course.included).map(course => html`<li data-pass-tag>
              <input type="hidden" name="course_ids" value="${course.id}"/>
              <a href="${courseCatalogEditorHref(course.id) + '&tab=lessons'}">${course.title}</a>
              ${course.eligible ? '' : html`<small>판매 불가</small>`}
              <button type="button" data-pass-remove aria-label="${course.title + ' · ' + tAdmin('선택 해제')}">×</button>
            </li>`)}
          </ul>
          <input id="pass-course-search" type="search" maxlength="100" autocomplete="off" placeholder="강의명으로 검색" data-pass-course-search/>
          <ul class="course-pass-results" data-pass-results hidden>
            ${courses.filter(course => course.eligible).map(course => html`<li hidden><button type="button" data-pass-option
              data-id="${course.id}" data-lesson-url="${courseCatalogEditorHref(course.id) + '&tab=lessons'}">${course.title}</button></li>`)}
          </ul>
          <p class="muted" data-pass-no-results role="status" hidden>선택할 수 있는 강의가 없습니다.</p>
          <template data-pass-tag-template><li data-pass-tag><input type="hidden" name="course_ids"/><a></a>
            <button type="button" data-pass-remove aria-label="선택 해제">×</button></li></template>
        </div>
      </section>
      <section class="panel editor-panel">
        <div class="panel-heading"><h3>수강권 정보</h3></div>
        <div class="field"><label for="pass-name">수강권 이름</label><input id="pass-name" name="name" value="${pass?.name ?? ''}" required minlength="2" maxlength="150"/></div>
        <div class="field-grid">
          <div class="field"><label for="pass-price">판매 가격 (원)</label><input id="pass-price" name="price" type="number" min="0" max="1000000000" value="${pass?.price ?? ''}" required/></div>
          <div class="field"><label for="pass-duration">수강 기간 (일)</label><input id="pass-duration" name="duration_days" type="number" min="1" max="3650" value="${pass?.duration_days ?? ''}" aria-describedby="pass-duration-note"/><small id="pass-duration-note">비워 두면 강의별 수강 기간을 적용합니다. 변경한 구성과 기간은 새 주문부터 적용됩니다.</small></div>
          <div class="field"><label for="pass-status">판매 상태</label><select id="pass-status" name="status">${Object.entries(statuses).filter(([key]) => pass || key !== 'archived').map(([key, label]) => html`<option value="${key}"${key === (pass?.status ?? 'draft') ? html` selected` : ''}>${tAdmin(label)}</option>`)}</select></div>
        </div>
        <div class="field"><label for="pass-description">상품 설명</label>${richDocumentEditor(pass?.description, 'description', 'pass-description', '상품 설명')}</div>
        ${pass ? html`<a class="text-link" href=${'/admin/shop/products/' + encodeURIComponent(pass.id) + '?type=vod&details=1'}>상품 세부 설정</a>` : ''}
      </section>
    </form>`, pass ? coursePassListHref : coursePassHref());
}

const passCheck = 'EXISTS (SELECT 1 FROM product_vod_details v WHERE v.product_id=p.id AND v.is_pass=1)';

export async function coursePassHasUnavailableCourses(db: D1Database, id: string) {
  return Boolean(await db.prepare(`SELECT p.id FROM products p WHERE p.id=? AND p.catalog_type='vod' AND ${passCheck}
    AND EXISTS (SELECT 1 FROM course_products cp JOIN courses c ON c.id=cp.course_id
      WHERE cp.product_id=p.id AND (c.status<>'published' OR c.access_type<>'paid'))`).bind(id).first());
}

async function renderCoursePass(c: Context<AppEnv>, id?: string) {
  const denied = await requireModulePage(c, 'shop') || await requireModulePage(c, 'lms')
    || await requirePagePermission(c, 'shop.manage') || await requirePagePermission(c, 'lms.manage');
  if (denied) return denied;
  const db = c.env.DB;
  const pass = id ? await db.prepare(`SELECT p.id,p.name,p.description,p.price,p.status,v.duration_days
    FROM products p JOIN product_vod_details v ON v.product_id=p.id
    WHERE p.id=? AND p.catalog_type='vod' AND ${passCheck}`).bind(id).first<Pass>() : undefined;
  if (id && !pass) return c.notFound();
  const { results } = await db.prepare(`SELECT c.id,c.title,cp.course_id IS NOT NULL AS included,(c.access_type='paid' AND c.status='published') AS eligible
    FROM courses c LEFT JOIN course_products cp ON cp.course_id=c.id AND cp.product_id=?
    WHERE (c.access_type='paid' AND c.status='published') OR cp.course_id IS NOT NULL
    ORDER BY included DESC,c.title,c.id`).bind(id ?? '').all<CourseOption>();
  return c.html(withAdminLocale(c.get('adminLocale'), () => passPage(results, pass ?? undefined)));
}

export function registerCoursePassPages(app: Hono<AppEnv>) {
  app.get(coursePassHref(), c => renderCoursePass(c));
  app.get('/admin/shop/passes/:id', c => renderCoursePass(c, c.req.param('id')));
}

async function saveCoursePass(c: Context<AppEnv>, existingId?: string) {
  const denied = requireEnabledModule(c, 'shop') || requireEnabledModule(c, 'lms');
  if (denied) return denied;
  const db = c.env.DB;
  const data = await readJson(c.req);
  const name = requiredText(data.name, 2, 150);
  const description = optionalTextValue(data.description, 30_000);
  const price = (typeof data.price === 'number' || (typeof data.price === 'string' && data.price.trim())) ? integerValue(data.price, 0, 1_000_000_000) : null;
  const useCourseDuration = data.duration_days === '' || data.duration_days == null;
  const duration = useCourseDuration ? null : integerValue(data.duration_days, 1, 3650);
  const status = String(data.status ?? '');
  const rawIds = data.course_ids;
  const id = existingId ?? randomHex(16);
  if (!name || description === null || price === null || (!useCourseDuration && duration === null)
    || !Object.hasOwn(statuses, status) || (!existingId && status === 'archived')) {
    return c.json({ error: 'invalid_pass', message: tAdmin('수강권 이름, 가격, 기간과 판매 상태를 확인해 주세요.', c.get('adminLocale')) }, 400);
  }
  const formatted = sanitizeRichText(description).replace(/<img\b[^>]*>/gi, '');
  if (richTextLength(formatted) > 10_000) return c.json({ error: 'invalid_description', message: tAdmin('상품 설명은 10,000자 이하로 입력해 주세요.', c.get('adminLocale')) }, 400);
  const ids = Array.isArray(rawIds) && rawIds.length <= 50 && rawIds.every(value => typeof value === 'string' && value.length > 0 && value.length <= 128)
    ? [...new Set<string>(rawIds)] : [];
  if (!ids.length) return c.json({ error: 'invalid_courses', message: tAdmin('포함할 강의를 선택해 주세요.', c.get('adminLocale')) }, 400);
  if (existingId && !await db.prepare(`SELECT p.id FROM products p WHERE p.id=? AND p.catalog_type='vod' AND ${passCheck}`).bind(id).first()) {
    return c.json({ error: 'not_found', message: tAdmin('수강권을 찾을 수 없습니다.', c.get('adminLocale')) }, 404);
  }
  const { results: selected } = await db.prepare(`SELECT c.id,c.status,c.access_type,cp.course_id IS NOT NULL AS included
    FROM courses c LEFT JOIN course_products cp ON cp.course_id=c.id AND cp.product_id=? WHERE c.id IN (${ids.map(() => '?').join(',')})`)
    .bind(id, ...ids).all<{ id: string; status: string; access_type: string; included: number }>();
  if (selected.length !== ids.length || selected.some(course => !course.included && (course.access_type !== 'paid' || course.status !== 'published'))) {
    return c.json({ error: 'invalid_courses', message: tAdmin('포함할 수 없는 강의가 있습니다. 목록을 다시 확인해 주세요.', c.get('adminLocale')) }, 400);
  }
  if (status === 'active' && selected.some(course => course.status !== 'published' || course.access_type !== 'paid')) {
    return c.json({ error: 'courses_not_published', message: tAdmin('판매를 시작하려면 포함 강의를 모두 유료 공개 상태로 설정해 주세요.', c.get('adminLocale')) }, 400);
  }
  const now = Date.now();
  await db.batch([
    existingId
      ? db.prepare("UPDATE products SET name=?,description=?,price=?,status=?,updated_at=? WHERE id=? AND catalog_type='vod'").bind(name, formatted, price, status, now, id)
      : db.prepare("INSERT INTO products(id,sku,slug,name,description,price,status,catalog_type,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'vod',?,?)")
        .bind(id, 'PASS-' + id.slice(0, 12).toUpperCase(), 'pass-' + id, name, formatted, price, status, now, now),
    db.prepare('UPDATE product_vod_details SET duration_days=?,is_pass=1 WHERE product_id=?').bind(duration, id),
    ...(existingId ? [db.prepare(`DELETE FROM course_products WHERE product_id=? AND course_id NOT IN (${ids.map(() => '?').join(',')})`).bind(id, ...ids)] : []),
    ...ids.map(courseId => db.prepare('INSERT INTO course_products(course_id,product_id,created_at) VALUES(?,?,?) ON CONFLICT(course_id,product_id) DO NOTHING').bind(courseId, id, now)),
    auditFor(c, existingId ? 'product.update' : 'product.create', 'product', id, { type: 'vod', courseIds: ids, duration, status }),
  ]);
  return c.json({ ok: true, id }, existingId ? 200 : 201);
}

export function registerCoursePassApi(app: Hono<AppEnv>) {
  app.use('/api/admin/shop/passes/*', bodyLimit({ maxSize: 128 * 1024 }));
  app.post('/api/admin/shop/passes/new', c => saveCoursePass(c));
  app.patch('/api/admin/shop/passes/:id', c => saveCoursePass(c, c.req.param('id')));
}

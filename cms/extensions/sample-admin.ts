import type { Context, Hono } from 'hono';
import { html } from 'hono/html';
import { adminAuthPage, adminLayout, adminListHeading } from '../../src/admin/ui.ts';
import {
  consumeRateLimit, isSameOrigin, issueAdminSession, randomHex, rateLimitKey, sampleAdminUsername,
} from '../../src/security.ts';
import type { AppEnv } from '../../src/types.ts';
import { sampleCourseId, sampleCourseSlug } from './sample-preview.ts';

const listPath = '/admin/lms';
const operationsPath = '/admin/demo/operations';
const reviewsPath = '/admin/lms/reviews';
const samplePages = new Set(['/admin', '/admin/demo', listPath, operationsPath, reviewsPath]);
const demoCoursePath = /^\/admin\/lms\/courses\/demo-[a-z0-9-]+$/;

// The demo cookie never authenticates general admin routes, even for read requests.
export function allowsSampleAdminSession(path: string, method: string) {
  return ((method === 'GET' || method === 'HEAD') && (samplePages.has(path) || demoCoursePath.test(path)))
    || (method === 'POST' && (path === '/admin/demo' || path === '/api/admin/logout'));
}

export function sampleAdminNavigation(path: string) {
  return html`<nav class="admin-nav" aria-label="관리자 메뉴">
    <a class="${path === operationsPath || path === reviewsPath ? 'admin-nav-parent' : 'admin-nav-parent is-active'}" href=${listPath}>강의 목록</a>
    <a class="${path === reviewsPath ? 'admin-nav-parent is-active' : 'admin-nav-parent'}" href=${reviewsPath}>수강 후기</a>
    <a class="${path === operationsPath ? 'admin-nav-parent is-active' : 'admin-nav-parent'}" href=${operationsPath}>콘텐츠와 주문</a>
  </nav>`;
}

function sampleCourse(db: D1Database) {
  return db.prepare(
    "SELECT title,subject,level,instructor FROM courses WHERE id=? AND slug=? AND status='published' AND access_type='free'",
  ).bind(sampleCourseId, sampleCourseSlug).first<{ title: string; subject: string; level: string; instructor: string }>();
}

function isSampleAdmin(c: Context<AppEnv>) {
  return c.get('adminActor')?.username === sampleAdminUsername;
}

export function registerSampleAdmin(app: Hono<AppEnv>) {
  app.get('/admin/demo', c => {
    if (c.env.JORIPLMS_SAMPLE_PREVIEW !== '1') return c.notFound();
    const actor = c.get('adminActor');
    if (actor) return c.redirect(isSampleAdmin(c) ? listPath : '/admin', 303);
    return c.html(adminAuthPage('관리자 체험', '관리자 화면에서 강의, 콘텐츠와 주문 현황을 둘러볼 수 있습니다.', html`
      <form method="post" action="/admin/demo">
        <button class="button" type="submit">체험 관리자로 로그인</button>
        <a class="text-link" href="/account/courses">수강생 화면</a>
      </form>`));
  });

  app.post('/admin/demo', async c => {
    if (c.env.JORIPLMS_SAMPLE_PREVIEW !== '1') return c.notFound();
    if (!isSameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    const actor = c.get('adminActor');
    if (actor) return c.redirect(isSampleAdmin(c) ? listPath : '/admin', 303);
    const db = c.env.DB;
    if (!await consumeRateLimit(db, await rateLimitKey(c, 'sample-admin'), 15, 60_000)) {
      return c.text('잠시 후 관리자 체험을 다시 열어 주세요.', 429);
    }
    if (!c.get('enabledModuleIds').has('lms') || !await sampleCourse(db)) {
      return c.text('강의가 준비되면 다시 열어 주세요.', 503);
    }
    const now = Date.now();
    // The public demo uses only the session-issuing route and has no usable password.
    const account = await db.prepare(`INSERT INTO admin_accounts
      (username,password_salt,password_hash,updated_at,role,display_name,status,setup_completed,created_at)
      VALUES (?,?,?,?,'viewer','체험 관리자','active',1,?)
      ON CONFLICT(username) DO UPDATE SET username=excluded.username
        WHERE admin_accounts.role='viewer' AND admin_accounts.status='active'
      RETURNING password_hash`)
      .bind(sampleAdminUsername, randomHex(16), randomHex(), now, now).first<{ password_hash: string }>();
    if (!account || !await issueAdminSession(c, sampleAdminUsername, account.password_hash)) {
      return c.text('체험 관리자 계정을 사용할 수 없습니다.', 503);
    }
    return c.redirect(listPath, 303);
  });

  app.get('/admin', (c, next) => isSampleAdmin(c) ? c.redirect(listPath, 303) : next());

  app.get(listPath, async (c, next) => {
    if (!isSampleAdmin(c)) return next();
    if (!c.get('enabledModuleIds').has('lms')) return c.notFound();
    const { results: courses } = await c.env.DB.prepare(`SELECT id,title,access_type FROM courses
      WHERE id LIKE 'demo-%' AND status='published' ORDER BY created_at DESC,id`).all<{ id: string; title: string; access_type: string }>();
    return c.html(adminLayout('강의 목록', html`
      ${adminListHeading('강의 목록', '강의와 차시를 읽기 전용으로 둘러볼 수 있습니다.', courses.length)}
      <section class="panel admin-list-panel"><div class="admin-table-wrap">
        <table class="admin-table"><thead><tr><th>강의</th><th>상태</th><th>수강 방식</th></tr></thead>
        <tbody>${courses.map(course => html`<tr><td data-label="강의"><a class="table-title" href="${listPath}/courses/${course.id}">${course.title}</a></td>
          <td data-label="상태"><span class="publish-state on">공개</span></td>
          <td data-label="수강 방식">${course.access_type === 'paid' ? '유료' : '무료'}</td></tr>`)}</tbody></table>
      </div></section>`, listPath));
  });

  app.get(`${listPath}/courses/:id`, async (c, next) => {
    if (!isSampleAdmin(c)) return next();
    if (!c.get('enabledModuleIds').has('lms')) return c.notFound();
    const courseId = c.req.param('id');
    const { results: rows } = await c.env.DB.prepare(`SELECT c.slug,c.title,c.subject,c.level,c.instructor,l.title AS lesson_title
      FROM courses c LEFT JOIN lessons l ON l.course_id=c.id AND l.status='published' AND l.archived=0
      WHERE c.id=? AND c.id LIKE 'demo-%' AND c.status='published'
      ORDER BY l.sort_order,l.id`)
      .bind(courseId).all<{
        slug: string; title: string; subject: string; level: string; instructor: string; lesson_title: string | null;
      }>();
    const [course] = rows;
    if (!course) return c.notFound();
    return c.html(adminLayout(course.title, html`
      <div class="admin-breadcrumb"><a href=${listPath}>강의 목록</a><span>/</span><span>${course.title}</span></div>
      ${adminListHeading(course.title, [course.subject, course.level, course.instructor].filter(Boolean).join(' · '), null,
        html`<a class="button ghost" href=${'/courses/' + course.slug}>수강생 화면에서 보기</a>`)}
      <section class="panel editor-panel"><h3>영상·차시</h3>
        <ol class="admin-instruction-list">${rows.flatMap(row => row.lesson_title === null ? [] : html`<li>${row.lesson_title}</li>`)}</ol>
      </section>`, c.req.path));
  });

  app.get(operationsPath, async c => {
    if (!isSampleAdmin(c)) return c.redirect('/admin/demo', 303);
    const db = c.env.DB;
    const [{ results: posts }, { results: products }, { results: forms }, orders] = await Promise.all([
      db.prepare(`SELECT title FROM posts WHERE slug IN ('lms-course-release','lms-study-guide','lms-design-checklist')
        AND status='published' AND deleted_at IS NULL ORDER BY published_at DESC,id`).all<{ title: string }>(),
      db.prepare(`SELECT name,price FROM products WHERE slug IN ('component-workshop','ui-starter-pass')
        AND status='active' ORDER BY price`).all<{ name: string; price: number }>(),
      db.prepare(`SELECT f.title,(SELECT COUNT(*) FROM form_submissions s WHERE s.form_id=f.id) AS total
        FROM forms f WHERE f.slug IN ('learning-inquiry','team-training') AND f.enabled=1 ORDER BY f.slug`)
        .all<{ title: string; total: number }>(),
      db.prepare(`SELECT COUNT(*) AS total FROM orders
        WHERE user_id LIKE 'joriplms-sample-learner-%' AND workflow_status IN ('paid','completed')`).first<{ total: number }>(),
    ]);
    return c.html(adminLayout('콘텐츠와 주문', html`
      ${adminListHeading('콘텐츠와 주문', '공개 콘텐츠, 판매 중인 수강권과 접수 현황을 확인할 수 있습니다.', null)}
      <section class="panel editor-panel"><h3>공지와 학습 자료</h3><ul>${posts.map(post => html`<li>${post.title}</li>`)}</ul><a href="/notices">공개 게시판 보기</a></section>
      <section class="panel editor-panel"><h3>수강권과 주문</h3><ul>${products.map(product => html`<li>${product.name} · ${product.price.toLocaleString('ko-KR')}원</li>`)}</ul><p>결제 완료 ${orders?.total ?? 0}건</p><a href="/shop">수강권 보기</a></section>
      <section class="panel editor-panel"><h3>문의 및 신청</h3><ul>${forms.map(form => html`<li>${form.title} · ${form.total}건</li>`)}</ul><a href="/contact">공개 신청 화면 보기</a></section>
    `, operationsPath));
  });
}

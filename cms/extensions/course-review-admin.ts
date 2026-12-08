import type { Context, Hono } from 'hono';
import { html, raw } from 'hono/html';
import { auditFor } from '../../src/admin/audit.ts';
import { requireApiPermission, requireModulePage, requirePagePermission } from '../../src/admin/access.ts';
import { hasPermission } from '../../src/admin/permissions.ts';
import { adminLayout, adminListFilters, adminListHeading, adminSearchField, formatAdminDate, pagination } from '../../src/admin/ui.ts';
import { staticCache } from '../../src/lib/static-cache.ts';
import { adminLocale } from '../../src/admin/locale.ts';
import { isSameOrigin } from '../../src/security.ts';
import type { AppEnv } from '../../src/types.ts';
import { maskName } from './course-engagement.ts';

export const reviewAdminPath = '/admin/lms/reviews';
const bulkPath = '/api/admin/lms/reviews/bulk';
const cssPath = '/assets/joriplms-admin.css';
const cssType = 'text/css; charset=utf-8';
const pageSize = 20;
const replyLimit = 1000;
const recentWindow = 7 * 24 * 60 * 60 * 1000;
const reviewId = /^[a-z0-9-]{1,64}$/;
const statusLabels: Record<string, string> = { published: '공개', hidden: '숨김' };
const replyLabels: Record<string, string> = { waiting: '답글 대기', answered: '답글 완료' };

type Ctx = Context<AppEnv>;
type ReviewRow = {
  id: string; rating: number; body: string; status: string; created_at: number; reply_body: string | null; reply_at: number | null;
  user_name: string | null; course_id: string; course_title: string; course_slug: string;
};
type Summary = { total: number; average: number | null; recent: number; waiting: number; hidden: number };
type Filters = { q: string; status: string; rating: string; course: string; reply: string; page: number };

const styles = `
.review-admin-stars{color:#f5a400;letter-spacing:1px;white-space:nowrap}
.review-admin-stars span{color:#d5dbe5}
.review-admin-body{display:grid;gap:.35rem;max-width:56ch}
.review-admin-body p{margin:0;white-space:pre-line;overflow-wrap:anywhere}
.review-admin-reply{margin:.15rem 0 0;padding:.55rem .7rem;border-left:3px solid #c9d7f2;border-radius:0 8px 8px 0;background:#f5f8fd;font-size:.88rem}
.review-admin-reply strong{display:block;margin-bottom:.15rem;font-size:.78rem;color:#3d5a91}
.review-admin-reply-form summary{cursor:pointer;font-size:.84rem;font-weight:700;color:#1f56c8}
.review-admin-reply-form form{display:grid;gap:.45rem;margin-top:.45rem}
.review-admin-reply-form textarea{width:100%;min-height:84px;padding:.55rem .65rem;border:1px solid #cdd6e3;border-radius:8px;font:inherit;resize:vertical}
.review-admin-reply-form .button{justify-self:start}
.review-admin-meta{display:grid;gap:.1rem}
.review-admin-meta small{color:#6b7a90}
.review-admin-distribution{display:flex;flex-wrap:wrap;gap:.35rem .9rem;margin:.2rem 0 0;padding:0;list-style:none;font-size:.84rem;color:#5d6b80}
.review-admin-distribution a{text-decoration:none}
.review-admin-distribution a:hover{text-decoration:underline}
`;
let cssVersion: Promise<string> | undefined;
const version = () => cssVersion ??= crypto.subtle.digest('SHA-1', new TextEncoder().encode(styles))
  .then(bytes => Array.from(new Uint8Array(bytes).slice(0, 5), byte => byte.toString(16).padStart(2, '0')).join(''));

// The managed admin navigation has no extension slot, so the review link is added next to the learner menu.
export function withReviewNavigation(navigation: string, path: string) {
  const active = path === reviewAdminPath;
  const link = `<a data-admin-nav-link data-module-id=lms class="admin-subnav-link${active ? ' is-active' : ''}" href=${reviewAdminPath} aria-current=${active ? 'page' : ''}><span>${adminLocale() === 'en' ? 'Course reviews' : '수강 후기'}</span></a>`;
  return navigation.replace(/(<a [^>]*href=\/admin\/lms\/learning[^>]*>[\s\S]*?<\/a>)/, `$1${link}`);
}

function readFilters(c: Ctx): Filters {
  const pick = (name: string, allowed: string[]) => {
    const value = c.req.query(name) ?? '';
    return allowed.includes(value) ? value : '';
  };
  return {
    q: (c.req.query('q') ?? '').trim().slice(0, 100),
    status: pick('status', Object.keys(statusLabels)),
    rating: pick('rating', ['1', '2', '3', '4', '5']),
    course: (c.req.query('course') ?? '').slice(0, 64),
    reply: pick('reply', Object.keys(replyLabels)),
    page: Math.min(10000, Math.max(1, Number.parseInt(c.req.query('page') ?? '', 10) || 1)),
  };
}

function whereClause(filters: Filters) {
  const conditions: string[] = [];
  const values: unknown[] = [];
  if (filters.q) {
    conditions.push("(r.body LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR c.title LIKE ? ESCAPE '\\')");
    const like = `%${filters.q.replace(/[\\%_]/g, char => '\\' + char)}%`;
    values.push(like, like, like);
  }
  if (filters.status) { conditions.push('r.status=?'); values.push(filters.status); }
  if (filters.rating) { conditions.push('r.rating=?'); values.push(Number(filters.rating)); }
  if (filters.course) { conditions.push('r.course_id=?'); values.push(filters.course); }
  if (filters.reply === 'waiting') conditions.push("r.reply_body IS NULL AND r.status='published'");
  if (filters.reply === 'answered') conditions.push('r.reply_body IS NOT NULL');
  return { sql: conditions.length ? 'WHERE ' + conditions.join(' AND ') : '', values };
}

const stars = (rating: number) => html`<span class="review-admin-stars" role="img" aria-label="${rating}점">${'★'.repeat(rating)}<span>${'★'.repeat(5 - rating)}</span></span>`;

function reviewRow(row: ReviewRow, canManage: boolean, returnTo: string) {
  return html`<tr>
    ${canManage ? html`<td data-label="선택"><input class="admin-row-check" type="checkbox" value="${row.id}" data-admin-row-select aria-label="후기 선택"></td>` : ''}
    <td data-label="후기" class="admin-title-cell"><div class="review-admin-body">${stars(row.rating)}<p>${row.body}</p>
      ${row.reply_body ? html`<div class="review-admin-reply"><strong>운영자 답글 · ${formatAdminDate(row.reply_at)}</strong>${row.reply_body}</div>` : ''}
      ${canManage ? html`<details class="review-admin-reply-form"><summary>${row.reply_body ? '답글 수정' : '답글 달기'}</summary>
        <form method="post" action="${reviewAdminPath}/${row.id}/reply"><input type="hidden" name="returnTo" value="${returnTo}">
          <label class="skip" for="reply-${row.id}">운영자 답글</label>
          <textarea id="reply-${row.id}" name="reply" maxlength="${replyLimit}" placeholder="수강생에게 보일 답글을 입력하세요. 비우고 저장하면 답글을 지웁니다.">${row.reply_body ?? ''}</textarea>
          <button class="button small" type="submit">답글 저장</button></form></details>` : ''}
    </div></td>
    <td data-label="강의" class="admin-title-cell"><a class="table-action" href="${reviewAdminPath}?course=${encodeURIComponent(row.course_id)}">${row.course_title}</a>
      <small><a href="/courses/${encodeURIComponent(row.course_slug)}#reviews">공개 화면</a></small></td>
    <td data-label="작성자"><div class="review-admin-meta"><strong>${row.user_name || '수강생'}</strong><small>공개 이름 ${maskName(row.user_name)}</small></div></td>
    <td data-label="상태"><span class="publish-state ${row.status === 'published' ? 'on' : 'off'}">${statusLabels[row.status] ?? row.status}</span></td>
    <td data-label="작성일">${formatAdminDate(row.created_at)}</td>
  </tr>`;
}

function reviewPage(rows: ReviewRow[], summary: Summary, distribution: number[], courses: Array<{ id: string; title: string }>, filters: Filters, total: number, canManage: boolean, notice: string, returnTo: string) {
  const filtered = Boolean(filters.q || filters.status || filters.rating || filters.course || filters.reply);
  const select = (name: string, label: string, current: string, options: Array<[string, string]>) => html`<select name="${name}" aria-label="${label}">
    <option value="">${label} 전체</option>${options.map(([value, text]) => html`<option value="${value}"${value === current ? raw(' selected') : ''}>${text}</option>`)}</select>`;
  return html`<div class="admin-breadcrumb"><a href="/admin/lms">강의 관리</a><span>/</span><span>수강 후기</span></div>
    ${adminListHeading('수강 후기', '수강생이 남긴 별점과 후기를 확인하고 숨기거나 답글을 남깁니다.', summary.total)}
    ${notice ? html`<p class="form-alert success" role="status">${notice}</p>` : ''}
    <div class="stats dashboard-status-stats">
      <a class="stat stat-link" href="${reviewAdminPath}"><span class="stat-label">평균 평점</span><strong>${summary.average === null ? '-' : summary.average.toFixed(1)}</strong><small>공개 후기 ${summary.total - summary.hidden}개 기준</small></a>
      <a class="stat stat-link" href="${reviewAdminPath}?reply=waiting"><span class="stat-label">답글 대기</span><strong>${summary.waiting}</strong><small>답글이 없는 공개 후기</small></a>
      <a class="stat stat-link" href="${reviewAdminPath}"><span class="stat-label">최근 7일</span><strong>${summary.recent}</strong><small>새로 등록된 후기</small></a>
      <a class="stat stat-link" href="${reviewAdminPath}?status=hidden"><span class="stat-label">숨김</span><strong>${summary.hidden}</strong><small>공개 화면에서 제외</small></a>
    </div>
    <ul class="review-admin-distribution" aria-label="별점 분포">${[5, 4, 3, 2, 1].map(score => html`<li><a href="${reviewAdminPath}?rating=${score}">${score}점 ${distribution[score - 1]}개</a></li>`)}</ul>
    <section class="panel admin-list-panel" data-admin-list>
      ${adminListFilters(reviewAdminPath, adminSearchField('review-search', filters.q, '후기 내용·작성자·강의 검색', '후기 검색'), html`
        ${select('status', '상태', filters.status, Object.entries(statusLabels))}
        ${select('rating', '별점', filters.rating, [5, 4, 3, 2, 1].map(score => [String(score), `${score}점`]))}
        ${select('reply', '답글', filters.reply, Object.entries(replyLabels))}
        ${select('course', '강의', filters.course, courses.map(course => [course.id, course.title]))}`, filtered ? reviewAdminPath : '')}
      ${canManage ? html`<form class="admin-bulk-bar" data-admin-bulk data-endpoint="${bulkPath}" hidden>
        <span class="admin-bulk-summary" role="status" aria-live="polite"><strong data-admin-selected-count>0</strong>개 후기 선택됨</span>
        <select name="action" aria-label="후기 일괄 작업"><option value="">선택 작업</option><option value="published">공개</option><option value="hidden">숨김</option></select>
        <button class="button ghost small" type="submit">적용</button></form>` : ''}
      ${rows.length ? html`<div class="admin-table-wrap"><table class="admin-table"><thead><tr>
          ${canManage ? html`<th><input class="admin-row-check" type="checkbox" data-admin-select-all aria-label="전체 선택"></th>` : ''}
          <th class="admin-title-cell">후기</th><th class="admin-title-cell">강의</th><th>작성자</th><th>상태</th><th>작성일</th></tr></thead>
        <tbody>${rows.map(row => reviewRow(row, canManage, returnTo))}</tbody></table></div>`
        : html`<div class="empty admin-empty"><strong>${filtered ? '조건에 맞는 후기가 없습니다.' : '아직 등록된 후기가 없습니다.'}</strong>
          <p>${filtered ? '검색어나 필터를 바꿔 다시 확인해 주세요.' : '수강생이 후기를 남기면 이곳에서 확인할 수 있습니다.'}</p>
          ${filtered ? html`<a class="button ghost small" href="${reviewAdminPath}">필터 초기화</a>` : ''}</div>`}
      ${pagination(reviewAdminPath, { page: filters.page, total, pageSize, q: filters.q, status: filters.status, rating: filters.rating, course: filters.course, reply: filters.reply })}
    </section>`;
}

export function registerCourseReviewAdmin(app: Hono<AppEnv>) {
  app.get(cssPath, async c => staticCache(c.req.raw, async () => c.body(styles, 200, { 'Content-Type': cssType }), {
    [cssPath]: { version: await version(), type: cssType },
  }));

  app.get(reviewAdminPath, async c => {
    const denied = await requireModulePage(c, 'lms');
    if (denied) return denied;
    const filters = readFilters(c);
    const where = whereClause(filters);
    const db = c.env.DB;
    const from = 'FROM joriplms_course_reviews r JOIN courses c ON c.id=r.course_id LEFT JOIN users u ON u.id=r.user_id';
    const [summary, distribution, courses, rows, count] = await Promise.all([
      db.prepare(`SELECT COUNT(*) total,ROUND(AVG(CASE WHEN status='published' THEN rating END),2) average,
        SUM(CASE WHEN created_at>? THEN 1 ELSE 0 END) recent,SUM(CASE WHEN status='published' AND reply_body IS NULL THEN 1 ELSE 0 END) waiting,
        SUM(CASE WHEN status='hidden' THEN 1 ELSE 0 END) hidden FROM joriplms_course_reviews`).bind(Date.now() - recentWindow)
        .first<{ total: number; average: number | null; recent: number | null; waiting: number | null; hidden: number | null }>(),
      db.prepare("SELECT rating,COUNT(*) total FROM joriplms_course_reviews WHERE status='published' GROUP BY rating").all<{ rating: number; total: number }>(),
      db.prepare('SELECT DISTINCT c.id,c.title FROM joriplms_course_reviews r JOIN courses c ON c.id=r.course_id ORDER BY c.title LIMIT 200').all<{ id: string; title: string }>(),
      db.prepare(`SELECT r.id,r.rating,r.body,r.status,r.created_at,r.reply_body,r.reply_at,u.name user_name,
          c.id course_id,c.title course_title,c.slug course_slug ${from} ${where.sql} ORDER BY r.created_at DESC,r.id LIMIT ? OFFSET ?`)
        .bind(...where.values, pageSize, (filters.page - 1) * pageSize).all<ReviewRow>(),
      db.prepare(`SELECT COUNT(*) total ${from} ${where.sql}`).bind(...where.values).first<{ total: number }>(),
    ]);
    const actor = c.get('adminActor');
    const canManage = Boolean(actor && hasPermission(actor.role, 'lms.manage'));
    const url = new URL(c.req.url);
    const notice = { reply: '답글을 저장했습니다.', removed: '답글을 지웠습니다.' }[url.searchParams.get('saved') ?? ''] ?? '';
    url.searchParams.delete('saved');
    const body = reviewPage(rows.results, {
      total: Number(summary?.total ?? 0), average: summary?.average === null || summary?.average === undefined ? null : Number(summary.average),
      recent: Number(summary?.recent ?? 0), waiting: Number(summary?.waiting ?? 0), hidden: Number(summary?.hidden ?? 0),
    }, [1, 2, 3, 4, 5].map(score => Number(distribution.results.find(row => row.rating === score)?.total ?? 0)),
    courses.results, filters, Number(count?.total ?? 0), canManage, notice, url.pathname + url.search);
    const page = adminLayout('수강 후기', body, reviewAdminPath, c.get('enabledModuleIds'))
      .replace('</head>', `<link rel="stylesheet" href="${cssPath}?v=${await version()}"></head>`);
    c.header('Cache-Control', 'private, no-store');
    return c.html(page);
  });

  app.post(bulkPath, async c => {
    if (!c.get('enabledModuleIds')?.has('lms')) return c.json({ error: 'module_disabled' }, 404);
    const denied = requireApiPermission(c, 'lms.manage');
    if (denied) return denied;
    if (!isSameOrigin(c)) return c.json({ error: 'invalid_origin' }, 403);
    const data = await c.req.json().catch(() => ({})) as { ids?: unknown; action?: unknown };
    const ids = Array.isArray(data.ids) ? [...new Set(data.ids.map(String).filter(id => reviewId.test(id)))].slice(0, 200) : [];
    const action = String(data.action ?? '');
    if (!ids.length || !Object.hasOwn(statusLabels, action)) return c.json({ error: 'invalid_input' }, 400);
    const db = c.env.DB;
    const now = Date.now();
    const results = await db.batch([
      ...ids.map(id => db.prepare('UPDATE joriplms_course_reviews SET status=?,updated_at=? WHERE id=?').bind(action, now, id)),
      ...ids.map(id => auditFor(c, `course_review.${action}`, 'course_review', id)),
    ]);
    const updated = results.slice(0, ids.length).reduce((sum, result) => sum + Number(result.meta.changes || 0), 0);
    return c.json({ ok: true, updated });
  });

  app.post(`${reviewAdminPath}/:id/reply`, async c => {
    if (!c.get('enabledModuleIds')?.has('lms')) return c.notFound();
    const denied = await requirePagePermission(c, 'lms.manage');
    if (denied) return denied;
    if (!isSameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    const id = c.req.param('id');
    if (!reviewId.test(id)) return c.notFound();
    const form = await c.req.parseBody();
    const reply = String(form.reply ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
    if ([...reply].length > replyLimit) return c.text(`답글은 ${replyLimit}자 이하로 입력해 주세요.`, 400);
    const returnTo = String(form.returnTo ?? '');
    const back = returnTo.startsWith(reviewAdminPath) && !/[\\\u0000-\u001f\u007f]/.test(returnTo) ? returnTo : reviewAdminPath;
    const actor = c.get('adminActor');
    const db = c.env.DB;
    const [result] = await db.batch([
      db.prepare('UPDATE joriplms_course_reviews SET reply_body=?,reply_at=?,reply_by=? WHERE id=?')
        .bind(reply || null, reply ? Date.now() : null, reply ? actor?.username ?? null : null, id),
      auditFor(c, reply ? 'course_review.reply' : 'course_review.reply_removed', 'course_review', id),
    ]);
    if (!result.meta.changes) return c.notFound();
    const target = new URL(back, c.req.url);
    target.searchParams.set('saved', reply ? 'reply' : 'removed');
    return c.redirect(target.pathname + target.search, 303);
  });
}

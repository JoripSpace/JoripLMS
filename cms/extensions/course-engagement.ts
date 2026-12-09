import type { Context, Hono } from 'hono';
import { enrollmentAccessSql } from '../../src/modules/lms/grants.ts';
import { consumeRateLimit, isSameOrigin, randomHex, readUserSession } from '../../src/security.ts';
import type { AppEnv } from '../../src/types.ts';

export const engagementApi = '/api/cms/v1/engagement';
export const reviewPageSize = 10;
const reviewBodyLimits = { min: 10, max: 1000 } as const;
const statsLimit = 500;
const latestLimit = 12;
const slugPattern = /^[a-z0-9-]{1,120}$/;

type Ctx = Context<AppEnv>;
export type CourseStats = { rating: number | null; reviewCount: number; wishlistCount: number; wishlisted: boolean; createdAt: number; salePrice: number | null; listPrice: number | null };
export type CourseReview = { id: string; rating: number; body: string; author: string; createdAt: number; mine: boolean; reply: { body: string; at: number } | null };
export type LatestReview = CourseReview & { courseSlug: string; courseTitle: string };
export type ReviewPage = {
  summary: { average: number | null; count: number; distribution: number[] };
  reviews: CourseReview[]; mine: CourseReview | null; canReview: boolean;
};
export type WishlistCourse = {
  id: string; slug: string; title: string; description: string; image_key: string | null; access_type: string;
  subject: string; level: string; instructor: string; duration_days: number | null; price_label: string;
};
type ReviewRow = { id: string; rating: number; body: string; name: string | null; created_at: number; user_id: string; reply_body: string | null; reply_at: number | null };

// The price of the course's own product on sale, matching the public course price; passes are excluded.
const ownProduct = (column: 'p.price' | 'p.compare_at_price') => `(SELECT ${column} FROM course_products cp JOIN products p ON p.id=cp.product_id AND p.status='active'
  LEFT JOIN product_vod_details v ON v.product_id=p.id WHERE cp.course_id=c.id AND p.catalog_type='vod' AND COALESCE(v.is_pass,0)=0 ORDER BY cp.created_at,p.id LIMIT 1)`;

// Public reviews show a masked name so learners are not identified by their full name.
export function maskName(name: string | null) {
  const chars = [...(name ?? '').trim()];
  if (!chars.length) return '수강생';
  if (chars.length <= 2) return chars[0] + '*';
  return chars[0] + '*'.repeat(chars.length - 2) + chars[chars.length - 1];
}

export function reviewInput(value: unknown) {
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const rating = Number(input.rating);
  const body = typeof input.body === 'string' ? input.body.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim() : '';
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return null;
  if ([...body].length < reviewBodyLimits.min || [...body].length > reviewBodyLimits.max) return null;
  return { rating, body };
}

const toReview = (row: ReviewRow, actorId?: string): CourseReview =>
  ({ id: row.id, rating: row.rating, body: row.body, author: maskName(row.name), createdAt: row.created_at, mine: row.user_id === actorId,
    reply: row.reply_body ? { body: row.reply_body, at: Number(row.reply_at ?? row.created_at) } : null });

async function sessionActor(c: Ctx) {
  return await (c.get('userSession') ?? readUserSession(c));
}

async function publishedCourse(c: Ctx) {
  const slug = c.req.param('slug') ?? '';
  if (!slugPattern.test(slug)) return null;
  return c.env.DB.prepare("SELECT id,slug FROM courses WHERE slug=? AND status='published'").bind(slug).first<{ id: string; slug: string }>();
}

async function canReview(db: D1Database, userId: string, courseId: string) {
  const now = Date.now();
  const row = await db.prepare(`SELECT 1 ok FROM enrollments e WHERE e.user_id=? AND e.course_id=?
    AND e.status IN ('active','completed') AND ${enrollmentAccessSql}`).bind(userId, courseId, now, now).first();
  return Boolean(row);
}

async function readJson(c: Ctx) {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

export function registerCourseEngagement(app: Hono<AppEnv>) {
  app.use(`${engagementApi}/*`, async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    if (!c.get('enabledModuleIds')?.has('lms')) return c.json({ error: 'not_found' }, 404);
    if (c.req.method === 'POST' && !isSameOrigin(c)) return c.json({ error: 'invalid_origin' }, 403);
    await next();
  });

  app.get(`${engagementApi}/courses`, async c => {
    const actor = await sessionActor(c);
    // A single slug keeps the detail page from aggregating the whole catalog.
    const slug = c.req.query('slug') ?? '';
    const one = slugPattern.test(slug);
    const { results } = await c.env.DB.prepare(`SELECT c.slug,c.created_at,r.rating,COALESCE(r.review_count,0) review_count,
        COALESCE(w.wishlist_count,0) wishlist_count,${actor ? 'EXISTS(SELECT 1 FROM joriplms_course_wishlists m WHERE m.course_id=c.id AND m.user_id=?)' : '0'} wishlisted,
        ${ownProduct('p.price')} sale_price,${ownProduct('p.compare_at_price')} list_price
      FROM courses c
      LEFT JOIN (SELECT course_id,ROUND(AVG(rating),2) rating,COUNT(*) review_count FROM joriplms_course_reviews WHERE status='published' GROUP BY course_id) r ON r.course_id=c.id
      LEFT JOIN (SELECT course_id,COUNT(*) wishlist_count FROM joriplms_course_wishlists GROUP BY course_id) w ON w.course_id=c.id
      WHERE c.status='published'${one ? ' AND c.slug=?' : ''} ORDER BY c.created_at DESC,c.id LIMIT ?`)
      .bind(...(actor ? [actor.id] : []), ...(one ? [slug] : []), statsLimit)
      .all<{ slug: string; created_at: number; rating: number | null; review_count: number; wishlist_count: number; wishlisted: number; sale_price: number | null; list_price: number | null }>();
    const data: Record<string, CourseStats> = Object.fromEntries(results.map(row => [row.slug, {
      rating: row.rating === null ? null : Number(row.rating), reviewCount: Number(row.review_count),
      wishlistCount: Number(row.wishlist_count), wishlisted: Boolean(row.wishlisted), createdAt: Number(row.created_at),
      salePrice: row.sale_price === null ? null : Number(row.sale_price), listPrice: row.list_price === null ? null : Number(row.list_price),
    }]));
    return c.json({ data });
  });

  app.get(`${engagementApi}/reviews`, async c => {
    const limit = Math.min(latestLimit, Math.max(1, Number.parseInt(c.req.query('limit') ?? '', 10) || 6));
    const { results } = await c.env.DB.prepare(`SELECT r.id,r.rating,r.body,u.name,r.created_at,r.user_id,r.reply_body,r.reply_at,c.slug course_slug,c.title course_title
      FROM joriplms_course_reviews r JOIN courses c ON c.id=r.course_id LEFT JOIN users u ON u.id=r.user_id
      WHERE r.status='published' AND c.status='published' ORDER BY r.created_at DESC,r.id LIMIT ?`)
      .bind(limit).all<ReviewRow & { course_slug: string; course_title: string }>();
    const data: LatestReview[] = results.map(row => ({ ...toReview(row), courseSlug: row.course_slug, courseTitle: row.course_title }));
    return c.json({ data });
  });

  app.get(`${engagementApi}/courses/:slug/reviews`, async c => {
    const course = await publishedCourse(c);
    if (!course) return c.json({ error: 'not_found' }, 404);
    const page = Math.min(1000, Math.max(1, Number.parseInt(c.req.query('page') ?? '', 10) || 1));
    const actor = await sessionActor(c);
    const db = c.env.DB;
    const [summary, list, mine, eligible] = await Promise.all([
      db.prepare(`SELECT rating,COUNT(*) total FROM joriplms_course_reviews WHERE course_id=? AND status='published' GROUP BY rating`)
        .bind(course.id).all<{ rating: number; total: number }>(),
      db.prepare(`SELECT r.id,r.rating,r.body,u.name,r.created_at,r.user_id,r.reply_body,r.reply_at FROM joriplms_course_reviews r LEFT JOIN users u ON u.id=r.user_id
        WHERE r.course_id=? AND r.status='published' ORDER BY r.created_at DESC,r.id LIMIT ? OFFSET ?`)
        .bind(course.id, reviewPageSize, (page - 1) * reviewPageSize).all<ReviewRow>(),
      actor ? db.prepare(`SELECT r.id,r.rating,r.body,u.name,r.created_at,r.user_id,r.reply_body,r.reply_at FROM joriplms_course_reviews r LEFT JOIN users u ON u.id=r.user_id
        WHERE r.course_id=? AND r.user_id=? AND r.status='published'`).bind(course.id, actor.id).first<ReviewRow>() : null,
      actor && !c.get('samplePreview') ? canReview(db, actor.id, course.id) : false,
    ]);
    const distribution = [1, 2, 3, 4, 5].map(score => Number(summary.results.find(row => row.rating === score)?.total ?? 0));
    const count = distribution.reduce((sum, value) => sum + value, 0);
    const average = count ? Math.round(distribution.reduce((sum, value, index) => sum + value * (index + 1), 0) / count * 10) / 10 : null;
    const data: ReviewPage = {
      summary: { average, count, distribution },
      reviews: list.results.map(row => toReview(row, actor?.id)),
      mine: mine ? toReview(mine, actor?.id) : null,
      canReview: eligible,
    };
    return c.json({ data, meta: { page, pageSize: reviewPageSize, total: count, totalPages: Math.max(1, Math.ceil(count / reviewPageSize)) } });
  });

  app.post(`${engagementApi}/courses/:slug/reviews`, async c => {
    const actor = await sessionActor(c);
    if (!actor) return c.json({ error: 'login_required' }, 401);
    if (c.get('samplePreview')) return c.json({ error: 'sample_action_unavailable' }, 403);
    const course = await publishedCourse(c);
    if (!course) return c.json({ error: 'not_found' }, 404);
    const input = reviewInput(await readJson(c));
    if (!input) return c.json({ error: 'invalid_review', message: `별점과 ${reviewBodyLimits.min}~${reviewBodyLimits.max}자 후기를 입력해 주세요.` }, 400);
    const db = c.env.DB;
    if (!await canReview(db, actor.id, course.id)) return c.json({ error: 'enrollment_required' }, 403);
    if (!await consumeRateLimit(db, `course-review:${actor.id}`, 10, 10 * 60_000)) return c.json({ error: 'rate_limited' }, 429);
    const now = Date.now();
    const result = await db.prepare(`INSERT INTO joriplms_course_reviews(id,course_id,user_id,rating,body,status,created_at,updated_at)
      VALUES(?,?,?,?,?,'published',?,?) ON CONFLICT(course_id,user_id) DO UPDATE SET rating=excluded.rating,body=excluded.body,updated_at=excluded.updated_at
      WHERE joriplms_course_reviews.status='published'`)
      .bind(randomHex(16), course.id, actor.id, input.rating, input.body, now, now).run();
    // A moderated (hidden) review is not overwritten, so report that nothing was saved.
    if (!result.meta.changes) return c.json({ error: 'review_locked' }, 409);
    return c.json({ data: { saved: true } });
  });

  app.post(`${engagementApi}/courses/:slug/reviews/delete`, async c => {
    const actor = await sessionActor(c);
    if (!actor) return c.json({ error: 'login_required' }, 401);
    const course = await publishedCourse(c);
    if (!course) return c.json({ error: 'not_found' }, 404);
    await c.env.DB.prepare("DELETE FROM joriplms_course_reviews WHERE course_id=? AND user_id=? AND status='published'")
      .bind(course.id, actor.id).run();
    return c.json({ data: { deleted: true } });
  });

  app.post(`${engagementApi}/courses/:slug/wishlist`, async c => {
    const actor = await sessionActor(c);
    if (!actor) return c.json({ error: 'login_required' }, 401);
    const course = await publishedCourse(c);
    if (!course) return c.json({ error: 'not_found' }, 404);
    const body = await readJson(c) as { wishlisted?: unknown } | null;
    if (typeof body?.wishlisted !== 'boolean') return c.json({ error: 'invalid_request' }, 400);
    const db = c.env.DB;
    if (!await consumeRateLimit(db, `course-wishlist:${actor.id}`, 60, 60_000)) return c.json({ error: 'rate_limited' }, 429);
    await (body.wishlisted
      ? db.prepare('INSERT OR IGNORE INTO joriplms_course_wishlists(user_id,course_id,created_at) VALUES(?,?,?)').bind(actor.id, course.id, Date.now())
      : db.prepare('DELETE FROM joriplms_course_wishlists WHERE user_id=? AND course_id=?').bind(actor.id, course.id)).run();
    const count = await db.prepare('SELECT COUNT(*) total FROM joriplms_course_wishlists WHERE course_id=?').bind(course.id).first<{ total: number }>();
    return c.json({ data: { wishlisted: body.wishlisted, count: Number(count?.total ?? 0) } });
  });

  app.get(`${engagementApi}/me/wishlist`, async c => {
    const actor = await sessionActor(c);
    if (!actor) return c.json({ error: 'login_required' }, 401);
    const { results } = await c.env.DB.prepare(`SELECT c.id,c.slug,c.title,'' description,c.image_key,c.access_type,c.subject,c.level,c.instructor,c.duration_days,c.price_label
      FROM joriplms_course_wishlists w JOIN courses c ON c.id=w.course_id
      WHERE w.user_id=? AND c.status='published' ORDER BY w.created_at DESC,c.id LIMIT 100`).bind(actor.id).all<WishlistCourse>();
    return c.json({ data: results });
  });
}

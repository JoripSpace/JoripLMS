import type { Context, Hono } from 'hono';
import { grantEnrollment } from '../../src/modules/lms/service.ts';
import { clearUserSession, consumeRateLimit, isSameOrigin, issueUserSession, randomHex, rateLimitKey, readUserSession } from '../../src/security.ts';
import type { AppEnv } from '../../src/types.ts';

const sampleLearnerPrefix = 'joriplms-sample-learner';
export const sampleCourseId = 'demo-design';
export const sampleCourseSlug = 'design-system-basics';

function previewDate(now = Date.now()) {
  return new Date(now + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function isSampleLearner(id: string) {
  return id === sampleLearnerPrefix || /^joriplms-sample-learner-\d{4}-\d{2}-\d{2}(?:-[a-f0-9]{32})?$/.test(id);
}

const publicMutations = new Set(['/account/logout', '/cart/items', '/cart/items/remove', '/cart/clear', '/shop/checkout', '/contact']);
const enrollmentPath = /^\/courses\/[a-z0-9-]+\/enroll$/;

function isSampleLearningPath(path: string) {
  return /^\/contact\/(?:learning-inquiry|team-training)$/.test(path)
    || /^\/courses\/[a-z0-9-]+\/(?:enroll|wishlist|lessons\/[a-z0-9-]+\/(?:progress|assessment))$/.test(path)
    || /^\/api\/cms\/v1\/engagement\/courses\/[a-z0-9-]+\/wishlist$/.test(path)
    || /^\/api\/cms\/v1\/me\/(?:enroll\/demo-[a-z0-9-]+|progress\/demo-[a-z0-9-]+\/[a-z0-9-]+|assessments\/[a-z0-9-]+\/attempts)$/.test(path)
    || /^\/api\/cms\/v1\/forms\/(?:learning-inquiry|team-training)\/submissions$/.test(path);
}

const isPrefetch = (purpose?: string) => Boolean(purpose?.includes('prefetch'));

async function openSampleCourse(c: Context<AppEnv>, destination: string, slug?: string) {
  c.header('Cache-Control', 'private, no-store');
  if (!c.get('enabledModuleIds').has('lms') || !c.get('enabledModuleIds').has('users')) {
    return c.text('미리보기 강의가 준비되면 다시 열어 주세요.', 503);
  }
  const db = c.env.DB;
  if (!await consumeRateLimit(db, await rateLimitKey(c, 'lms-preview'), 30, 60_000)) {
    return c.text('잠시 후 미리보기를 다시 열어 주세요.', 429);
  }
  const courseId = slug === undefined ? sampleCourseId : (await db.prepare(
    "SELECT id FROM courses WHERE slug=? AND status='published' AND access_type='free'",
  ).bind(slug).first<{ id: string }>())?.id;
  if (!courseId || !/^demo-[a-z0-9-]+$/.test(courseId)) return c.notFound();
  const now = Date.now();
  const date = previewDate(now);
  const visitor = randomHex(16);
  const learnerId = `${sampleLearnerPrefix}-${date}-${visitor}`;
  const sampleEmail = `learner+${visitor}@joriplms-preview.invalid`;
  const learner = await db.prepare(`INSERT INTO users (id,email,name,status,email_verified_at,created_at,updated_at)
    SELECT ?,?,?,'active',?,?,? FROM courses WHERE id=? AND slug=? AND status='published' AND access_type='free'
    RETURNING id`)
    .bind(learnerId, sampleEmail, '수강생', now, now, now, courseId, slug ?? sampleCourseSlug)
    .first<{ id: string }>();
  if (!learner) return c.text('강의가 준비되면 다시 열어 주세요.', 503);
  await grantEnrollment(db, learner.id, courseId, 'free', null, null, null);
  if (!await issueUserSession(c, learner.id, undefined, 60 * 60 * 24)) return c.text('다시 시도해 주세요.', 503);
  return c.redirect(destination, 303);
}

export function registerSamplePreview(app: Hono<AppEnv>) {
  app.use('*', async (c, next) => {
    const { path, method } = c.req;
    if (!c.req.header('Cookie')
      || path.startsWith('/assets/') || path.startsWith('/media/')
      || /^\/(?:api\/)?admin(?:\/|$)/.test(path)) return next();
    const actor = await readUserSession(c);
    if (!actor || !isSampleLearner(actor.id)) return next();
    if (c.env.JORIPLMS_SAMPLE_PREVIEW !== '1') {
      await clearUserSession(c);
      c.header('Cache-Control', 'private, no-store');
      return c.redirect('/courses', 303);
    }
    if (!actor.id.startsWith(`${sampleLearnerPrefix}-${previewDate()}-`)) {
      await clearUserSession(c);
      c.header('Cache-Control', 'private, no-store');
      if (method === 'POST' && enrollmentPath.test(path)) return next();
      const url = new URL(c.req.url);
      return path.startsWith('/api/') ? c.json({ error: 'sample_day_changed' }, 409) : c.redirect(url.pathname + url.search, 303);
    }
    c.set('samplePreview', true);
    if (method === 'GET' || method === 'HEAD') return next();
    if (method !== 'POST' || !(publicMutations.has(path) || isSampleLearningPath(path)) || !isSameOrigin(c))
      return c.json({ error: 'sample_action_unavailable' }, 403, { 'Cache-Control': 'private, no-store' });
    return next();
  });

  app.post('/courses/:slug/enroll', async (c, next) => {
    if (c.env.JORIPLMS_SAMPLE_PREVIEW !== '1' || await readUserSession(c)) return next();
    if (!isSameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    const slug = c.req.param('slug');
    return openSampleCourse(c, `/courses/${encodeURIComponent(slug)}`, slug);
  });

  app.get('/demo', async c => {
    c.header('Cache-Control', 'private, no-store');
    if (c.env?.JORIPLMS_SAMPLE_PREVIEW !== '1') return c.notFound();
    if (c.req.method === 'HEAD' || isPrefetch(c.req.header('Sec-Purpose'))) return c.body(null, 204);
    const next = c.req.query('next') ?? '';
    const destination = /^(?:\/account\/(?:courses|orders)|\/cart|\/shop(?:\/[a-z0-9-]+)?|\/courses\/[a-z0-9-]+(?:\/(?:continue|lessons\/[a-z0-9-]+))?)$/.test(next)
      ? next : '/account/courses';
    if (await readUserSession(c)) return c.redirect(destination, 303);
    return openSampleCourse(c, destination);
  });
}

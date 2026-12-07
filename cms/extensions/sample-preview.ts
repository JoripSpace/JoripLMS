import type { Context, Hono } from 'hono';
import { grantEnrollment } from '../../src/modules/lms/service.ts';
import { clearUserSession, consumeRateLimit, issueUserSession, rateLimitKey, readUserSession } from '../../src/security.ts';
import type { AppEnv } from '../../src/types.ts';

const sampleLearnerPrefix = 'joriplms-sample-learner';
export const sampleCourseId = 'demo-design';
export const sampleCourseSlug = 'design-system-basics';

function previewDate(now = Date.now()) {
  return new Date(now + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function isSampleLearner(id: string) {
  return id === sampleLearnerPrefix || /^joriplms-sample-learner-\d{4}-\d{2}-\d{2}$/.test(id);
}

// The preview learner may save progress and take lesson assessments; assessment attempts are
// limited to the sample course because the learner is enrolled in nothing else.
function isSampleLearningPath(path: string) {
  const segments = path.split('/');
  return (segments.length === 6 && segments[1] === 'courses' && segments[2] === sampleCourseSlug
      && segments[3] === 'lessons' && segments[4] !== '' && (segments[5] === 'progress' || segments[5] === 'assessment'))
    || (segments.length === 8 && segments[1] === 'api' && segments[2] === 'cms' && segments[3] === 'v1'
      && segments[4] === 'me' && segments[5] === 'progress' && segments[6] === sampleCourseId && segments[7] !== '')
    || (segments.length === 8 && segments[1] === 'api' && segments[2] === 'cms' && segments[3] === 'v1'
      && segments[4] === 'me' && segments[5] === 'assessments' && segments[6] !== '' && segments[7] === 'attempts');
}

const isPrefetch = (purpose?: string) => Boolean(purpose?.includes('prefetch'));

async function openSampleCourse(c: Context<AppEnv>) {
  c.header('Cache-Control', 'private, no-store');
  if (!c.get('enabledModuleIds').has('lms') || !c.get('enabledModuleIds').has('users')) {
    return c.text('미리보기 강의가 준비되면 다시 열어 주세요.', 503);
  }
  const db = c.env.DB;
  if (!await consumeRateLimit(db, await rateLimitKey(c, 'lms-preview'), 30, 60_000)) {
    return c.text('잠시 후 미리보기를 다시 열어 주세요.', 429);
  }
  const now = Date.now();
  const date = previewDate(now);
  const learnerId = `${sampleLearnerPrefix}-${date}`;
  const sampleEmail = `learner+${date}@joriplms-preview.invalid`;
  // Return the account and check the daily grant in the same DB call.
  const learner = await db.prepare(`INSERT INTO users (id,email,name,status,email_verified_at,created_at,updated_at)
    SELECT ?,?,?,'active',?,?,? FROM courses WHERE id=? AND slug=? AND status='published' AND access_type='free'
    ON CONFLICT(id) DO UPDATE SET id=excluded.id
      WHERE users.email=excluded.email AND users.status='active' AND users.password_hash IS NULL
    RETURNING id, EXISTS (
      SELECT 1 FROM course_access_grants WHERE user_id=? AND course_id=? AND source_type='free' AND source_id=?
    ) AS has_grant`)
    .bind(learnerId, sampleEmail, '체험 수강생', now, now, now, sampleCourseId, sampleCourseSlug,
      learnerId, sampleCourseId, `${learnerId}:${sampleCourseId}`)
    .first<{ id: string; has_grant: number }>();
  if (!learner) return c.text('미리보기 강의나 계정이 준비되면 다시 열어 주세요.', 503);
  if (!learner.has_grant) await grantEnrollment(db, learner.id, sampleCourseId, 'free', null, null, null);
  if (!await issueUserSession(c, learner.id, undefined, 60 * 60)) return c.text('미리보기를 다시 열어 주세요.', 503);
  return c.redirect('/account/courses', 303);
}

export function registerSamplePreview(app: Hono<AppEnv>) {
  // Opening the site root during the preview signs the visitor in as the sample learner.
  app.get('/', async (c, next) => {
    if (c.env?.JORIPLMS_SAMPLE_PREVIEW !== '1' || c.req.method === 'HEAD'
      || isPrefetch(c.req.header('Sec-Purpose')) || await readUserSession(c)) return next();
    return openSampleCourse(c);
  });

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
    if (actor.id !== `${sampleLearnerPrefix}-${previewDate()}`) {
      await clearUserSession(c);
      c.header('Cache-Control', 'private, no-store');
      return path.startsWith('/api/') ? c.json({ error: 'sample_day_changed' }, 409) : c.redirect('/demo', 303);
    }
    c.set('samplePreview', true);
    if (method !== 'GET' && method !== 'HEAD' && !(method === 'POST' && (path === '/account/logout' || isSampleLearningPath(path)))) {
      return c.json({ error: 'sample_action_unavailable' }, 403, { 'Cache-Control': 'private, no-store' });
    }
    return next();
  });

  app.get('/demo', async c => {
    c.header('Cache-Control', 'private, no-store');
    if (c.env?.JORIPLMS_SAMPLE_PREVIEW !== '1') return c.notFound();
    if (c.req.method === 'HEAD' || isPrefetch(c.req.header('Sec-Purpose'))) return c.body(null, 204);
    if (await readUserSession(c)) return c.redirect('/account/courses', 303);
    return openSampleCourse(c);
  });
}

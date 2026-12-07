import type { Hono } from 'hono';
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

export function registerSamplePreview(app: Hono<AppEnv>) {
  // Opening the site root during the preview signs the visitor in as the sample learner.
  app.get('/', async (c, next) => {
    if (c.env?.JORIPLMS_SAMPLE_PREVIEW !== '1' || isPrefetch(c.req.header('Sec-Purpose'))) return next();
    if (c.req.header('Cookie') && await readUserSession(c)) return next();
    c.header('Cache-Control', 'private, no-store');
    return c.redirect('/demo', 302);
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
    if (!c.get('enabledModuleIds').has('lms') || !c.get('enabledModuleIds').has('users')) {
      return c.text('미리보기 강의가 준비되면 다시 열어 주세요.', 503);
    }
    if (await readUserSession(c)) return c.redirect('/account/courses', 303);
    if (!await consumeRateLimit(c.env.DB, await rateLimitKey(c, 'lms-preview'), 30, 60_000)) {
      return c.text('잠시 후 미리보기를 다시 열어 주세요.', 429);
    }

    const db = c.env.DB;
    const course = await db.prepare("SELECT id FROM courses WHERE id=? AND slug=? AND status='published' AND access_type='free'")
      .bind(sampleCourseId, sampleCourseSlug).first<{ id: string }>();
    if (!course) return c.text('미리보기 강의가 준비되면 다시 열어 주세요.', 503);

    const now = Date.now();
    const date = previewDate(now);
    const sampleLearnerId = `${sampleLearnerPrefix}-${date}`;
    const sampleEmail = `learner+${date}@joriplms-preview.invalid`;
    await db.prepare("INSERT INTO users (id, email, name, status, email_verified_at, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?, ?) ON CONFLICT(id) DO NOTHING")
      .bind(sampleLearnerId, sampleEmail, '체험 수강생', now, now, now).run();
    const guest = await db.prepare("SELECT id FROM users WHERE id=? AND email=? AND status='active' AND password_hash IS NULL")
      .bind(sampleLearnerId, sampleEmail).first<{ id: string }>();
    if (!guest) return c.text('미리보기 계정이 준비되면 다시 열어 주세요.', 503);

    await grantEnrollment(db, guest.id, course.id, 'free', null, null, null);
    if (!await issueUserSession(c, guest.id, undefined, 60 * 60)) return c.text('미리보기를 다시 열어 주세요.', 503);
    return c.redirect('/account/courses', 303);
  });
}

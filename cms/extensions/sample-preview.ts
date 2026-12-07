import type { Hono } from 'hono';
import { grantEnrollment } from '../../src/modules/lms/service.ts';
import { clearUserSession, consumeRateLimit, issueUserSession, rateLimitKey, readUserSession } from '../../src/security.ts';
import type { AppEnv } from '../../src/types.ts';

const sampleLearnerId = 'joriplms-sample-learner';
const sampleEmail = 'learner@joriplms-preview.invalid';
const sampleCourseId = 'demo-design';

export function registerSamplePreview(app: Hono<AppEnv>) {
  app.use('*', async (c, next) => {
    const { path, method } = c.req;
    if (!c.req.header('Cookie')
      || path.startsWith('/assets/') || path.startsWith('/media/')
      || /^\/(?:api\/)?admin(?:\/|$)/.test(path)) return next();
    const actor = await readUserSession(c);
    if (actor?.id !== sampleLearnerId) return next();
    if (c.env.JORIPLMS_SAMPLE_PREVIEW !== '1') {
      await clearUserSession(c);
      c.header('Cache-Control', 'private, no-store');
      return c.redirect('/courses', 303);
    }
    c.set('samplePreview', true);
    if (method !== 'GET' && method !== 'HEAD' && path !== '/account/logout') {
      return c.json({ error: 'sample_read_only' }, 403, { 'Cache-Control': 'private, no-store' });
    }
    return next();
  });

  app.get('/demo', async c => {
    c.header('Cache-Control', 'private, no-store');
    if (c.env?.JORIPLMS_SAMPLE_PREVIEW !== '1') return c.notFound();
    if (c.req.method === 'HEAD' || c.req.header('Sec-Purpose')?.includes('prefetch')) return c.body(null, 204);
    if (!c.get('enabledModuleIds').has('lms') || !c.get('enabledModuleIds').has('users')) {
      return c.text('미리보기 강의가 준비되면 다시 열어 주세요.', 503);
    }
    if (await readUserSession(c)) return c.redirect('/account/courses', 303);
    if (!await consumeRateLimit(c.env.DB, await rateLimitKey(c, 'lms-preview'), 30, 60_000)) {
      return c.text('잠시 후 미리보기를 다시 열어 주세요.', 429);
    }

    const db = c.env.DB;
    const course = await db.prepare("SELECT id FROM courses WHERE id=? AND slug='design-system-basics' AND status='published' AND access_type='free'")
      .bind(sampleCourseId).first<{ id: string }>();
    if (!course) return c.text('미리보기 강의가 준비되면 다시 열어 주세요.', 503);

    const now = Date.now();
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

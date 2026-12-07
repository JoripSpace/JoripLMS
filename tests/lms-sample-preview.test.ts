import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import worker from '../src/index.ts';
import { memoryD1 } from './support/sqlite.ts';

test('the template preview saves sample progress and starts fresh at midnight in Seoul', async t => {
  let now = Date.parse('2026-12-07T14:59:59.900Z');
  t.mock.method(Date, 'now', () => now);
  const { db, sqlite, close } = memoryD1();
  const origin = 'https://preview.example.test';
  const context = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext;
  const env = { DB: db, SESSION_HASH_SALT: 'sample-preview-test-salt' };
  const previewEnv = { ...env, JORIPLMS_SAMPLE_PREVIEW: '1' };
  const request = (path: string, init?: RequestInit, enabled = true) =>
    worker.fetch(new Request(origin + path, init), enabled ? previewEnv : env, context);
  try {
    assert.equal((await request('/demo', undefined, false)).status, 404);
    assert.equal((await request('/demo', { headers: { 'Sec-Purpose': 'prefetch' } })).status, 204);
    assert.equal((await request('/demo', { method: 'HEAD' })).status, 204);
    assert.equal((await request('/demo')).status, 503);
    assert.equal(sqlite.prepare('SELECT COUNT(*) total FROM users').get()?.total, 0);
    sqlite.exec(readFileSync('frontend/demo.sql', 'utf8'));
    const root = await request('/');
    assert.equal(root.status, 302);
    assert.equal(root.headers.get('location'), '/demo');
    assert.equal((await request('/', { headers: { 'Sec-Purpose': 'prefetch' } })).status, 200);
    assert.equal((await request('/', undefined, false)).status, 200);

    const opened = await request('/demo');
    assert.equal(opened.status, 303);
    assert.equal(opened.headers.get('location'), '/account/courses');
    assert.match(opened.headers.get('cache-control') ?? '', /no-store/);
    const session = opened.headers.get('set-cookie') ?? '';
    assert.match(session, /^__Host-user_session=/);
    assert.match(session, /Max-Age=3600/i);
    assert.match(session, /HttpOnly/i);
    const Cookie = session.split(';')[0];
    const openedAgain = await request('/demo', { headers: { Cookie } });
    assert.equal(openedAgain.headers.get('set-cookie'), null);
    assert.equal(sqlite.prepare('SELECT COUNT(*) total FROM enrollments').get()?.total, 1);
    const signedInRoot = await request('/', { headers: { Cookie } });
    assert.equal(signedInRoot.status, 200);
    assert.match(await signedInRoot.text(), /템플릿 미리보기/);

    const dashboard = await request('/account/courses', { headers: { Cookie } });
    assert.equal(dashboard.status, 200);
    assert.match(await dashboard.text(), /템플릿 미리보기[\s\S]*디자인 시스템 기초/);

    const lessonPath = '/courses/design-system-basics/lessons/demo-design-components';
    const lesson = await request(lessonPath, { headers: { Cookie } });
    assert.equal(lesson.status, 200);
    const lessonHtml = await lesson.text();
    assert.match(lessonHtml, /컴포넌트 설계/);
    assert.match(lessonHtml, /완료하고 다음 차시/);
    const saved = await request(lessonPath + '/progress', { method: 'POST', headers: { Cookie, Origin: origin } });
    assert.equal(saved.status, 303);
    assert.match(await (await request('/account/courses', { headers: { Cookie } })).text(), /1 \/ 2 완료/);
    for (const path of ['/api/cms/v1/me/progress/another-course/demo-design-components', '/courses/web-publishing-basics/enroll']) {
      const blocked = await request(path, { method: 'POST', headers: { Cookie, Origin: origin } });
      assert.equal(blocked.status, 403);
      assert.deepEqual(await blocked.json(), { error: 'sample_action_unavailable' });
    }
    const admin = await request('/admin', { headers: { Cookie } });
    assert.equal(admin.status, 302);
    assert.match(admin.headers.get('location') ?? '', /^\/admin\/login/);

    now += 100;
    const staleSave = await request('/api/cms/v1/me/progress/demo-design/demo-design-patterns', {
      method: 'POST', headers: { Cookie, Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true, lastPosition: null }),
    });
    assert.equal(staleSave.status, 409);
    assert.deepEqual(await staleSave.json(), { error: 'sample_day_changed' });
    assert.equal(sqlite.prepare('SELECT COUNT(*) total FROM lesson_progress').get()?.total, 1);

    const tomorrow = await request('/demo');
    const tomorrowCookie = tomorrow.headers.get('set-cookie')!.split(';')[0];
    assert.equal(tomorrow.status, 303);
    assert.match(await (await request('/account/courses', { headers: { Cookie: tomorrowCookie } })).text(), /0 \/ 2 완료/);

    const disabled = await request('/account/courses', { headers: { Cookie: tomorrowCookie } }, false);
    assert.equal(disabled.headers.get('location'), '/courses');
    assert.equal(sqlite.prepare('SELECT COUNT(*) total FROM user_sessions').get()?.total, 0);
  } finally {
    close();
  }
});

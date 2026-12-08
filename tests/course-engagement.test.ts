import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Hono } from 'hono';
import worker from '../src/index.ts';
import { maskName, reviewInput } from '../cms/extensions/course-engagement.ts';
import { hashPassword, issueAdminSession } from '../src/security.ts';
import type { AppEnv } from '../src/types.ts';
import { memoryD1 } from './support/sqlite.ts';

const origin = 'https://example.test';
const context = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext;

async function setup(preview = false) {
  const { db, sqlite, close } = memoryD1();
  const env = { DB: db, SESSION_HASH_SALT: 'engagement-test-salt', ...(preview ? { JORIPLMS_SAMPLE_PREVIEW: '1' } : {}) };
  const request = (path: string, init?: RequestInit) => worker.fetch(new Request(origin + path, init), env, context);
  sqlite.exec("INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES('account_captcha_member_login','0',1) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value");
  return { sqlite, close, request };
}

async function signIn(sqlite: ReturnType<typeof memoryD1>['sqlite'], request: (path: string, init?: RequestInit) => Promise<Response>, id: string, name: string) {
  const password = 'fixture-example-password';
  const { salt, hash } = await hashPassword(password);
  sqlite.prepare("INSERT INTO users(id,email,name,status,password_salt,password_hash,created_at,updated_at,email_verified_at) VALUES(?,?,?,'active',?,?,1,1,1)")
    .run(id, `${id}@example.test`, name, salt, hash);
  const session = await request('/account/login', { method: 'POST', headers: { Origin: origin }, body: new URLSearchParams({ email: `${id}@example.test`, password }) });
  return session.headers.get('set-cookie')!.split(';')[0];
}

test('review input and public names are validated and masked', () => {
  assert.equal(maskName('김민지'), '김*지');
  assert.equal(maskName('이준'), '이*');
  assert.equal(maskName(''), '수강생');
  assert.deepEqual(reviewInput({ rating: 5, body: '  정말 도움이 되는 강의였어요  ' }), { rating: 5, body: '정말 도움이 되는 강의였어요' });
  assert.equal(reviewInput({ rating: 6, body: '정말 도움이 되는 강의였어요' }), null);
  assert.equal(reviewInput({ rating: 4, body: '짧아요' }), null);
  assert.equal(reviewInput({ rating: 4, body: 'x'.repeat(1001) }), null);
});

test('enrolled learners review and wishlist courses while others are turned away', async t => {
  const { sqlite, close, request } = await setup();
  t.after(close);
  sqlite.exec(`INSERT INTO courses(id,slug,title,description,status,access_type,subject,level,instructor,created_at,updated_at) VALUES
    ('course-a','design','디자인 시스템','디자인 기초','published','free','디자인','입문','한서윤',1,1),
    ('course-b','code','웹 개발','개발 시작','published','free','개발','초급','김도현',2,2);
    INSERT INTO lessons(id,course_id,title,content,sort_order,status,is_required,is_preview,video_url,duration_seconds,created_at,updated_at) VALUES
    ('a-1','course-a','첫 차시','본문',1,'published',1,1,'',60,1,1);`);
  const learner = await signIn(sqlite, request, 'learner', '김민지');
  const visitor = await signIn(sqlite, request, 'visitor', '이서준');
  const post = (path: string, cookie: string, data: Record<string, string>, headers: Record<string, string> = {}) =>
    request(path, { method: 'POST', headers: { Cookie: cookie, Origin: origin, ...headers }, body: new URLSearchParams(data) });
  const review = { rating: '5', body: '<script>alert(1)</script> 차근차근 따라 하기 좋았어요' };

  assert.equal((await post('/courses/design/reviews', learner, review, { Origin: 'https://evil.test' })).status, 403);
  const denied = await post('/courses/design/reviews', learner, review);
  assert.equal(denied.headers.get('location'), '/courses/design?review=forbidden#reviews');
  assert.match(await (await request('/courses/design', { headers: { Cookie: learner } })).text(), /수강을 시작하면 후기를 남길 수 있습니다/);

  assert.equal((await post('/courses/design/enroll', learner, {})).status, 303);
  assert.equal((await post('/courses/design/reviews', learner, { rating: '0', body: review.body })).headers.get('location'), '/courses/design?review=invalid#reviews');
  assert.equal((await post('/courses/design/reviews', learner, review)).headers.get('location'), '/courses/design?review=saved#reviews');
  assert.equal((await post('/courses/design/reviews', learner, { rating: '4', body: '두 번째 의견으로 수정했습니다' })).status, 303);
  assert.deepEqual(sqlite.prepare('SELECT rating,body FROM joriplms_course_reviews').all().map(row => ({ ...row })), [{ rating: 4, body: '두 번째 의견으로 수정했습니다' }]);
  sqlite.prepare("UPDATE joriplms_course_reviews SET body=? WHERE user_id='learner'").run(review.body);

  const detail = await (await request('/courses/design')).text();
  assert.match(detail, /김\*지/);
  assert.doesNotMatch(detail, /김민지/);
  assert.doesNotMatch(detail, /<script>alert/);
  assert.match(detail, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(detail, /5점 만점에 4\.0점/);
  assert.match(detail, /수강생만 후기를 남길 수 있습니다/);
  assert.match(await (await request('/courses/design', { headers: { Cookie: learner } })).text(), /내 후기 수정/);
  assert.match(await (await request('/')).text(), /수강생 후기[\s\S]*디자인 시스템/);

  const json = await post('/courses/code/wishlist', visitor, { wishlisted: '1', returnTo: '/courses' }, { Accept: 'application/json' });
  assert.deepEqual(await json.json(), { data: { wishlisted: true, count: 1 } });
  const redirected = await post('/courses/code/wishlist', visitor, { wishlisted: '1', returnTo: '//evil.test' });
  assert.equal(redirected.headers.get('location'), '/courses/code');
  const controlCharacter = await post('/courses/code/wishlist', visitor, { wishlisted: '1', returnTo: '/\t/evil.test' });
  assert.equal(controlCharacter.headers.get('location'), '/courses/code');
  assert.equal(sqlite.prepare('SELECT COUNT(*) total FROM joriplms_course_wishlists').get()?.total, 1);
  const account = await (await request('/account/courses', { headers: { Cookie: visitor } })).text();
  assert.match(account, /찜한 강의[\s\S]*웹 개발/);
  assert.match(account, /aria-pressed="true"/);
  await post('/courses/code/wishlist', visitor, { wishlisted: '0', returnTo: '/courses' });
  assert.match(await (await request('/account/courses', { headers: { Cookie: visitor } })).text(), /찜한 강의가 없습니다/);
  const anonymous = await request('/courses/code/wishlist', { method: 'POST', headers: { Origin: origin }, body: new URLSearchParams({ wishlisted: '1', returnTo: '/courses' }) });
  assert.equal(anonymous.headers.get('location'), '/account/login?returnTo=%2Fcourses');

  sqlite.exec("UPDATE joriplms_course_reviews SET status='hidden'");
  assert.equal((await post('/courses/design/reviews', learner, review)).headers.get('location'), '/courses/design?review=failed#reviews');
  sqlite.exec("UPDATE joriplms_course_reviews SET status='published'");
  assert.equal((await post('/courses/design/reviews/delete', learner, {})).headers.get('location'), '/courses/design?review=deleted#reviews');
  assert.equal(sqlite.prepare('SELECT COUNT(*) total FROM joriplms_course_reviews').get()?.total, 0);
});

test('preview visitors can wishlist but not publish reviews', async t => {
  const { sqlite, close, request } = await setup(true);
  t.after(close);
  sqlite.exec(readFileSync('frontend/demo.sql', 'utf8'));
  sqlite.exec(readFileSync('frontend/demo-showcase.sql', 'utf8'));
  const cookie = (await request('/demo')).headers.get('set-cookie')!.split(';')[0];
  const post = (path: string, data: Record<string, string>) =>
    request(path, { method: 'POST', headers: { Cookie: cookie, Origin: origin }, body: new URLSearchParams(data) });

  const detail = await (await request('/courses/design-system-basics', { headers: { Cookie: cookie } })).text();
  assert.match(detail, /체험 계정에서는 후기를 작성할 수 없습니다/);
  assert.match(detail, /5점 만점에 4\.8점/);
  const blocked = await post('/courses/design-system-basics/reviews', { rating: '5', body: '체험 중에 남기는 후기입니다' });
  assert.equal(blocked.status, 403);
  assert.equal(sqlite.prepare("SELECT COUNT(*) total FROM joriplms_course_reviews WHERE user_id LIKE 'joriplms-sample-learner%'").get()?.total, 0);
  assert.equal((await post('/courses/figma-auto-layout/wishlist', { wishlisted: '1', returnTo: '/' })).headers.get('location'), '/');
  assert.equal(sqlite.prepare("SELECT COUNT(*) total FROM joriplms_course_wishlists WHERE course_id='demo-figma'").get()?.total, 3);

  const home = await (await request('/')).text();
  assert.match(home, /업무에서 바로 쓰는<br>디자인과 개발/);
  assert.match(home, /<span class="chip chip-best">BEST<\/span>/);
  assert.match(home, /<span class="chip chip-new">NEW<\/span>/);
  assert.match(home, /AI 활용 인기 강의|디자인<\/span> 인기 강의/);
  const script = home.match(/src="(\/assets\/joriplms\.js\?v=[a-f0-9]{10})"/)?.[1];
  assert.ok(script);
  const asset = await request(script);
  assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  assert.match(asset.headers.get('content-type') ?? '', /javascript/);
});

test('admins moderate reviews and reply, viewers only read', async t => {
  const { db, sqlite, close } = memoryD1();
  t.after(close);
  const env = { DB: db, STORAGE: {} as R2Bucket, SESSION_HASH_SALT: 'review-admin-salt', DATA_ENCRYPTION_KEY: 'test' };
  const session = async (username: string) => {
    const login = new Hono<AppEnv>();
    login.get('/', async c => { await issueAdminSession(c, username); return c.text('ok'); });
    return (await login.fetch(new Request(origin), env, context)).headers.get('set-cookie')!.split(';')[0];
  };
  sqlite.exec(`INSERT INTO admin_accounts(username,password_salt,password_hash,updated_at,role,status,setup_completed) VALUES
      ('admin','fixture','fixture',1,'super_admin','active',1),('viewer','fixture','fixture',1,'viewer','active',1);
    INSERT INTO users(id,email,name,status,created_at,updated_at) VALUES('learner','learner@example.test','김민지','active',1,1);
    INSERT INTO courses(id,slug,title,description,status,access_type,subject,level,instructor,created_at,updated_at)
      VALUES('course-a','design','디자인 시스템','','published','free','디자인','입문','한서윤',1,1);
    INSERT INTO joriplms_course_reviews(id,course_id,user_id,rating,body,status,created_at,updated_at)
      VALUES('review-1','course-a','learner',2,'예시가 더 있었으면 좋겠어요','published',${Date.now()},${Date.now()});`);
  const admin = await session('admin');
  const viewer = await session('viewer');
  const request = (path: string, cookie: string, init: RequestInit = {}) =>
    worker.fetch(new Request(origin + path, { ...init, headers: { cookie, origin, ...init.headers } }), env, context);

  const page = await request('/admin/lms/reviews', admin);
  assert.equal(page.status, 200);
  const pageHtml = await page.text();
  assert.match(pageHtml, /예시가 더 있었으면 좋겠어요/);
  assert.match(pageHtml, /data-admin-bulk/);
  assert.match(pageHtml, /href=\/admin\/lms\/reviews aria-current=page><span>수강 후기<\/span>/);
  assert.match(await (await request('/admin/lms/reviews?rating=5', admin)).text(), /조건에 맞는 후기가 없습니다/);
  const viewerHtml = await (await request('/admin/lms/reviews', viewer)).text();
  assert.match(viewerHtml, /예시가 더 있었으면 좋겠어요/);
  assert.doesNotMatch(viewerHtml, /data-admin-bulk|답글 달기/);

  const reply = (cookie: string, text: string) => request('/admin/lms/reviews/review-1/reply', cookie, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ reply: text, returnTo: '/admin/lms/reviews?rating=2' }),
  });
  assert.equal((await reply(viewer, '권한 없는 답글')).status, 403);
  const saved = await reply(admin, '의견 감사합니다. 예시를 보강했어요.');
  assert.equal(saved.headers.get('location'), '/admin/lms/reviews?rating=2&saved=reply');
  assert.match(await (await worker.fetch(new Request(origin + '/courses/design'), env, context)).text(), /운영자 답글[\s\S]*예시를 보강했어요/);

  const bulk = (cookie: string, action: string) => request('/api/admin/lms/reviews/bulk', cookie, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: ['review-1'], action }),
  });
  assert.equal((await bulk(viewer, 'hidden')).status, 403);
  assert.equal((await bulk(admin, 'deleted')).status, 400);
  assert.deepEqual(await (await bulk(admin, 'hidden')).json(), { ok: true, updated: 1 });
  assert.doesNotMatch(await (await worker.fetch(new Request(origin + '/courses/design'), env, context)).text(), /예시가 더 있었으면/);
  assert.equal(sqlite.prepare("SELECT COUNT(*) total FROM audit_logs WHERE action LIKE 'course_review.%'").get()?.total, 2);
});

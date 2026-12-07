import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.ts';
import { hashPassword } from '../src/security.ts';
import { memoryD1 } from './support/sqlite.ts';

test('JoripLMS renders CMS courses and keeps progress private while advancing to the next lesson', async () => {
  const { db, sqlite, close } = memoryD1();
  const origin = 'https://example.test';
  const env = { DB: db, SESSION_HASH_SALT: 'lms-test-salt' };
  const ctx = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext;
  const request = (path: string, init?: RequestInit) => worker.fetch(new Request(origin + path, init), env, ctx);
  try {
    sqlite.exec("INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES('account_captcha_member_login','0',1) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value");
    const password = 'fixture-example-password';
    const { salt, hash } = await hashPassword(password);
    sqlite.prepare("INSERT INTO users(id,email,name,status,password_salt,password_hash,created_at,updated_at,email_verified_at) VALUES(?,?,?,'active',?,?,1,1,1)")
      .run('lms-user', 'learner@example.test', '수강생', salt, hash);
    sqlite.exec(`INSERT INTO courses(id,slug,title,description,status,access_type,subject,level,instructor,created_at,updated_at) VALUES
      ('course-a','design','디자인 시스템','<p>디자인 <strong>기초</strong></p>','published','free','디자인','입문','한서윤',2,2),
      ('course-b','code','웹 개발','개발 시작','published','free','개발','초급','김도현',1,1),
      ('course-draft','hidden','숨겨진 강의','','draft','free','디자인','입문','한서윤',3,3);
      INSERT INTO lessons(id,course_id,title,content,sort_order,status,is_required,is_preview,video_url,duration_seconds,created_at,updated_at) VALUES
      ('preview','course-a','무료 차시','샘플 소개',1,'published',0,1,'https://vimeo.com/123456',120,1,1),
      ('lesson-one','course-a','첫 차시','<p>수강생만 보는 본문</p>',2,'published',1,0,'',60,1,1),
      ('lesson-two','course-a','다음 차시','두 번째 본문',3,'published',1,0,'',90,1,1);`);

    const home = await request('/');
    assert.equal(home.status, 200);
    const homeHtml = await home.text();
    assert.match(homeHtml, /디자인 시스템/);
    assert.match(homeHtml, /웹 개발/);
    assert.doesNotMatch(homeHtml, /숨겨진 강의/);
    const footer = homeHtml.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
    assert.ok(footer);
    for (const path of ['/courses', '/account/courses', '/terms', '/privacy']) {
      assert.ok(footer.includes(`href="${path}"`), `Missing footer link: ${path}`);
    }
    for (const path of ['/terms', '/privacy']) assert.equal((await request(path)).status, 200);
    const cssUrl = homeHtml.match(/href="(\/assets\/joriplms\.css\?v=[a-f0-9]{10})"/)?.[1];
    assert.ok(cssUrl);
    const css = await request(cssUrl);
    assert.equal(css.headers.get('cache-control'), 'public, max-age=31536000, immutable');
    const conditional = await request(cssUrl, { headers: { 'If-None-Match': 'W/' + css.headers.get('etag') } });
    assert.equal(conditional.status, 304);
    assert.equal(await conditional.text(), '');
    assert.doesNotMatch((await request('/assets/joriplms.css?v=wrong')).headers.get('cache-control') ?? '', /immutable/);

    const filtered = await request('/courses?' + new URLSearchParams({ q: '디자인', subject: '디자인', level: '입문' }));
    const filteredHtml = await filtered.text();
    assert.match(filteredHtml, /디자인 시스템/);
    assert.doesNotMatch(filteredHtml, /웹 개발/);
    assert.match(await (await request('/courses?q=no-match')).text(), /검색 조건에 맞는 강의가 없습니다/);

    const detail = await request('/courses/design');
    assert.match(await detail.text(), /무료 미리보기/);
    const preview = await request('/courses/design/lessons/preview');
    assert.equal(preview.status, 200);
    assert.match(preview.headers.get('content-security-policy') ?? '', /frame-src .*https:\/\/player\.vimeo\.com/);
    assert.match(await preview.text(), /player\.vimeo\.com/);
    const lessonPath = '/courses/design/lessons/lesson-one';
    const privatePage = await request(lessonPath);
    const loginPath = privatePage.headers.get('location');
    assert.equal(privatePage.status, 302);
    assert.equal(new URL(loginPath!, origin).searchParams.get('returnTo'), lessonPath);
    assert.doesNotMatch(await privatePage.text(), /수강생만 보는 본문/);

    const loginPage = await request(loginPath!);
    const loginHtml = await loginPage.text();
    assert.match(loginHtml, /JoripLMS/);
    assert.match(loginHtml, /action="\/account\/login\?returnTo=/);
    const session = await request(loginPath!, {
      method: 'POST', headers: { Origin: origin },
      body: new URLSearchParams({ email: 'learner@example.test', password }),
    });
    assert.equal(session.status, 303);
    assert.equal(session.headers.get('location'), lessonPath);
    const cookie = session.headers.get('set-cookie')!.split(';')[0];
    const get = (path: string) => request(path, { headers: { Cookie: cookie } });
    const post = (path: string, requestOrigin = origin) => request(path, { method: 'POST', headers: { Cookie: cookie, Origin: requestOrigin } });
    assert.equal((await get('/account/login?returnTo=' + encodeURIComponent('//elsewhere.test/'))).headers.get('location'), '/account');
    assert.equal((await get(lessonPath)).status, 403);
    assert.equal((await post('/courses/design/enroll', 'https://elsewhere.test')).status, 403);
    assert.equal((await post('/courses/design/enroll')).status, 303);
    assert.equal((await post('/courses/design/enroll')).status, 303);
    assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM enrollments').get()?.count, 1);

    const enrolled = await get(lessonPath);
    assert.match(enrolled.headers.get('cache-control') ?? '', /private, no-store/);
    assert.match(await enrolled.text(), /수강생만 보는 본문/);
    assert.equal((await post(lessonPath + '/progress', 'https://elsewhere.test')).status, 403);
    const progress = await post(lessonPath + '/progress');
    assert.equal(progress.status, 303);
    assert.equal(progress.headers.get('location'), '/courses/design/lessons/lesson-two');
    assert.match(await (await get('/account/courses')).text(), /1 \/ 2 완료/);
    assert.match(await (await get(lessonPath)).text(), /학습 완료/);
    assert.equal((await request('/admin/setup')).status, 404);
    assert.equal((await request('/api/admin/setup', { method: 'POST', headers: { Origin: origin } })).status, 403);
  } finally {
    close();
  }
});

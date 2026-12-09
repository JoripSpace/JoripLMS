import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import worker from '../src/index.ts';
import { demoBrandUrl } from '../frontend/demo-images.ts';
import { memoryD1 } from './support/sqlite.ts';

test('the template preview saves sample progress and starts fresh at midnight in Seoul', async t => {
  let now = Date.parse('2026-12-07T14:59:59.900Z');
  t.mock.method(Date, 'now', () => now);
  const { db, sqlite, close } = memoryD1();
  const prepare = t.mock.method(db, 'prepare');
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
    sqlite.exec(readFileSync('frontend/demo-showcase.sql', 'utf8'));
    const root = await request('/');
    assert.equal(root.status, 200);
    assert.equal(root.headers.get('set-cookie'), null);
    const home = await root.text();
    const promos = [...home.matchAll(/<article class="hero-slide promo-slide [\s\S]*?<\/article>/g)].map(match => match[0]);
    assert.equal(promos.length, 3);
    assert.match(promos[0], /\/assets\/demo\/promo-design-system-([a-f0-9]{10})\.webp\?v=\1\b/);
    assert.match(promos[0], /alt="흔들리지 않는 UI, 규칙부터 세우세요[^"]*무료로 시작하기"/);
    assert.match(promos[1], /href="\/courses\/ai-prompt-for-work"[\s\S]*promo-ai-prompts-[a-f0-9]{10}\.webp/);
    assert.match(promos[2], /href="\/courses\/spreadsheet-dashboard"[\s\S]*promo-spreadsheet-[a-f0-9]{10}\.webp/);
    assert.match(home, /지금 추천하는 강의[\s\S]*수강생 후기[\s\S]*공지사항/);
    assert.match(home, /<nav class="quick-nav"[\s\S]*?href="\/shop"/);
    assert.doesNotMatch(home, /샘플|템플릿 미리보기/);
    const catalog = await (await request('/courses')).text();
    const coverFiles = [...catalog.matchAll(/src=\/assets\/demo\/(course-cover-[a-z0-9-]+-([a-f0-9]{10})\.webp)\?v=\2\b/g)];
    assert.equal(new Set(coverFiles.map(match => match[1])).size, 14);
    assert.equal((catalog.match(/class="card course-tile"/g) ?? []).length, 14);
    assert.match(await (await request('/courses/design-system-basics')).text(), /course-cover-design-system-basics-[a-f0-9]{10}\.webp/);
    assert.equal((await request('/', { headers: { 'Sec-Purpose': 'prefetch' } })).status, 200);
    assert.equal((await request('/', undefined, false)).status, 200);

    const opened = await request('/demo');
    assert.equal(opened.status, 303);
    assert.equal(opened.headers.get('location'), '/account/courses');
    assert.match(opened.headers.get('cache-control') ?? '', /no-store/);
    const session = opened.headers.get('set-cookie') ?? '';
    assert.match(session, /^__Host-user_session=/);
    assert.match(session, /Max-Age=86400/i);
    assert.match(session, /HttpOnly/i);
    const Cookie = session.split(';')[0];
    const openedAgain = await request('/demo', { headers: { Cookie } });
    assert.equal(openedAgain.headers.get('set-cookie'), null);
    assert.equal(sqlite.prepare('SELECT COUNT(*) total FROM enrollments').get()?.total, 1);
    const signedInRoot = await request('/', { headers: { Cookie } });
    assert.equal(signedInRoot.status, 200);
    assert.match(await signedInRoot.text(), /무료로 시작하기/);

    prepare.mock.resetCalls();
    const dashboard = await request('/account/courses', { headers: { Cookie } });
    assert.equal(dashboard.status, 200);
    assert.match(await dashboard.text(), /내 강의[\s\S]*디자인 시스템 기초/);
    const queries = prepare.mock.calls.map(call => call.arguments[0]);
    assert.equal(queries.filter(sql => sql.includes("setting_key='enabled_modules'")).length, 1);
    assert.equal(queries.filter(sql => sql.includes('FROM user_sessions s')).length, 1);
    assert.equal(queries.filter(sql => sql.startsWith('UPDATE user_sessions')).length, 0);

    const lessonPath = '/courses/design-system-basics/lessons/demo-design-components';
    const lesson = await request(lessonPath, { headers: { Cookie } });
    assert.equal(lesson.status, 200);
    const lessonHtml = await lesson.text();
    assert.match(lessonHtml, /컴포넌트 설계/);
    assert.match(lessonHtml, /<iframe[^>]*src="https:\/\/player\.vimeo\.com\/video\/76979871\?/);
    assert.match(lessonHtml, /완료하고 다음 차시/);
    const saved = await request(lessonPath + '/progress', { method: 'POST', headers: { Cookie, Origin: origin } });
    assert.equal(saved.status, 303);
    assert.match(await (await request('/account/courses', { headers: { Cookie } })).text(), /1 \/ 2 완료/);
    for (const path of ['/api/cms/v1/me/progress/another-course/demo-design-components', '/account/profile']) {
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

test('the demo collects an inquiry and grants a purchased bundle to its own visitor only', async t => {
  const { db, sqlite, close } = memoryD1();
  t.after(close);
  sqlite.exec(readFileSync('frontend/demo.sql', 'utf8'));
  const origin = 'https://preview.example.test';
  const env = { DB: db, SESSION_HASH_SALT: 'demo-commerce-test-salt', DATA_ENCRYPTION_KEY: 'demo-commerce-test-key', JORIPLMS_SAMPLE_PREVIEW: '1' };
  const context = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext;
  const request = (path: string, init?: RequestInit) => worker.fetch(new Request(origin + path, init), env, context);
  const signIn = async () => (await request('/demo')).headers.get('set-cookie')!.split(';')[0];
  const alice = await signIn();
  const bob = await signIn();
  const post = (path: string, cookie: string, data: Record<string, string>) =>
    request(path, { method: 'POST', headers: { Cookie: cookie, Origin: origin }, body: new URLSearchParams(data) });

  assert.match(await (await request('/notices')).text(), /새 강의, 컴포넌트 실무와 웹 제작 실습/);
  assert.match(await (await request('/help')).text(), /결제하면 바로 수강할 수 있나요/);
  assert.match(await (await request('/contact/learning-inquiry')).text(), /<option value="영상 재생">영상 재생<\/option>/);
  assert.match(await (await request('/shop/ui-starter-pass')).text(), /웹 제작 실습[\s\S]*39,000원/);
  const protectedLesson = '/courses/component-workshop/lessons/demo-components-states';
  assert.equal((await request(protectedLesson, { headers: { Cookie: alice } })).status, 403);

  const item = await post('/cart/items', alice, { productId: '91bfc350811a4b6da9be843b75dfb017', quantity: '1' });
  assert.equal(item.headers.get('location'), '/cart');
  assert.match(await (await request('/cart', { headers: { Cookie: alice } })).text(), /39,000원/);
  assert.match(await (await request('/cart', { headers: { Cookie: bob } })).text(), /장바구니가 비어 있습니다/);
  const checkout = await post('/shop/checkout', alice, { idempotencyKey: 'demo-checkout-idempotent' });
  const order = checkout.headers.get('location') ?? '';
  assert.match(order, /^\/account\/orders\/[a-f0-9]{32}$/);
  assert.match(await (await request(order, { headers: { Cookie: alice } })).text(), /결제 완료[\s\S]*실제 청구 금액은 0원/);
  assert.equal((await request(order, { headers: { Cookie: bob } })).status, 404);
  assert.match(await (await request('/account/courses', { headers: { Cookie: alice } })).text(), /웹 제작 실습/);
  assert.equal((await request(protectedLesson, { headers: { Cookie: alice } })).status, 200);
  assert.equal((await request(protectedLesson, { headers: { Cookie: bob } })).status, 403);
  assert.equal(sqlite.prepare("SELECT count(*) count FROM payments WHERE status='paid' AND environment='test'").get()?.count, 1);
  await post('/shop/checkout', alice, { idempotencyKey: 'demo-checkout-idempotent' });
  assert.equal(sqlite.prepare('SELECT count(*) count FROM orders').get()?.count, 1);

  const contact = await post('/contact/learning-inquiry', alice, {
    version: '1', key: 'demo-inquiry-idempotent', topic: '영상 재생', consent: 'yes',
  });
  assert.equal(contact.status, 200);
  assert.match(await contact.text(), /접수 완료/);
  assert.equal(sqlite.prepare('SELECT count(*) count FROM form_submissions').get()?.count, 1);
});

test('demo images use the hash of the served WebP for immutable caching', async () => {
  assert.ok(demoBrandUrl);
  const assetUrl = new URL(demoBrandUrl, 'https://preview.example.test');
  const file = assetUrl.pathname.split('/').at(-1);
  const contents = readFileSync(`frontend/demo-assets/${file}`);
  const request = (url: URL, init?: RequestInit, body = new Uint8Array(contents)) =>
    worker.fetch(new Request(url, init), {
      STORAGE: {
        async get(key: string) {
          return key === `site/demo/${file}` ? new Response(body).blob() : null;
        },
      },
    }, { waitUntil() {}, passThroughOnException() {} });

  const response = await request(assetUrl);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/webp');
  assert.match(response.headers.get('cache-control') ?? '', /immutable/);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), new Uint8Array(contents));
  const etag = response.headers.get('etag');
  assert.ok(etag);
  const notModified = await request(assetUrl, { headers: { 'If-None-Match': `W/${etag}` } });
  assert.equal(notModified.status, 304);
  assert.equal(await notModified.text(), '');

  const stale = new URL(assetUrl);
  stale.searchParams.set('v', 'stale');
  assert.doesNotMatch((await request(stale)).headers.get('cache-control') ?? '', /immutable/);
  assert.equal((await request(assetUrl, undefined, new Uint8Array([0]))).status, 404);
});

test('demo admin sessions can view published demo courses and do not replace normal admin setup', async t => {
  let now = Date.parse('2026-12-07T12:00:00Z');
  t.mock.method(Date, 'now', () => now);
  const { db, sqlite, close } = memoryD1();
  t.after(close);
  sqlite.exec(readFileSync('frontend/demo.sql', 'utf8'));
  sqlite.exec("UPDATE lessons SET status='draft' WHERE id='demo-design-patterns'");
  const origin = 'https://preview.example.test';
  const context = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext;
  const env = { DB: db, SESSION_HASH_SALT: 'sample-admin-test-salt', ADMIN_SETUP_TOKEN: 'a'.repeat(48) };
  const request = (path: string, init?: RequestInit, enabled = true) =>
    worker.fetch(new Request(origin + path, init), enabled ? { ...env, JORIPLMS_SAMPLE_PREVIEW: '1' } : env, context);

  assert.equal((await request('/admin/demo', undefined, false)).status, 404);
  assert.match(await (await request('/admin/demo')).text(), /체험 관리자로 로그인/);
  assert.equal((await request('/admin/demo', { method: 'POST' })).status, 403);
  assert.equal(sqlite.prepare('SELECT COUNT(*) total FROM admin_sessions').get()?.total, 0);
  const signIn = () => request('/admin/demo', { method: 'POST', headers: { Origin: origin } });
  const login = await signIn();
  assert.equal(login.headers.get('location'), '/admin/lms');
  assert.match(login.headers.get('cache-control') ?? '', /no-store/);
  const session = login.headers.get('set-cookie')!;
  assert.match(session, /^__Host-sample_admin_session=/);
  assert.match(session, /Max-Age=3600/i);
  assert.match(session, /HttpOnly/i);
  const Cookie = session.split(';')[0];
  const headers = { Cookie, Origin: origin };
  assert.deepEqual({ ...sqlite.prepare('SELECT role,display_name FROM admin_accounts').get() }, {
    role: 'viewer', display_name: '체험 관리자',
  });
  assert.equal((await request('/admin', { headers })).headers.get('location'), '/admin/lms');

  const list = await request('/admin/lms', { headers });
  assert.equal(list.status, 200);
  const listHtml = await list.text();
  assert.match(listHtml, /강의 목록[\s\S]*디자인 시스템 기초/);
  assert.match(listHtml, /웹 퍼블리싱 입문/);
  assert.doesNotMatch(listHtml, /강의 등록/);
  const detail = await request('/admin/lms/courses/demo-design', { headers });
  assert.equal(detail.status, 200);
  const detailHtml = await detail.text();
  assert.match(detailHtml, /컴포넌트 설계/);
  assert.doesNotMatch(detailHtml, /패턴과 변형 관리/);

  for (const path of ['/admin/lms/courses/another-course', '/admin/lms/learning', '/admin/settings', '/admin/dashboard']) {
    assert.match((await request(path, { headers })).headers.get('location') ?? '', /^\/admin\/login/);
  }
  assert.equal((await request('/api/admin/lms/courses/demo-design', { method: 'DELETE', headers })).status, 401);
  assert.equal((await request('/api/admin/media/policy', {
    headers: { Cookie: Cookie.replace('__Host-sample_admin_session=', '__Host-admin_session=') },
  })).status, 401);
  assert.match((await request('/admin/lms', { headers }, false)).headers.get('location') ?? '', /^\/admin\/login/);
  assert.equal((await request('/admin/setup', { headers })).status, 200);
  assert.equal((await request('/api/admin/setup', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      setupToken: env.ADMIN_SETUP_TOKEN, username: 'real-admin', displayName: '운영 관리자',
      password: 'test-password-only', passwordConfirm: 'test-password-only',
    }),
  })).status, 200);

  const logout = await request('/api/admin/logout', { method: 'POST', headers });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get('set-cookie') ?? '', /^__Host-sample_admin_session=;/);
  assert.match((await request('/admin/lms', { headers })).headers.get('location') ?? '', /^\/admin\/login/);
  const nextCookie = (await signIn()).headers.get('set-cookie')!.split(';')[0];
  now += 3_600_001;
  assert.match((await request('/admin/lms', { headers: { Cookie: nextCookie } })).headers.get('location') ?? '', /^\/admin\/login/);
});

test('the scaled demo storefront shows baked thumbnails, storefront titles and full curricula', async t => {
  const { db, sqlite, close } = memoryD1();
  t.after(close);
  // The store data is applied twice to prove it can be re-run against production.
  for (const file of ['demo.sql', 'demo-showcase.sql', 'demo-scale.sql', 'demo-store.sql', 'demo-store.sql']) sqlite.exec(readFileSync(`frontend/${file}`, 'utf8'));
  const env = { DB: db, SESSION_HASH_SALT: 'demo-scale-test-salt', DATA_ENCRYPTION_KEY: 'demo-scale-test-key', JORIPLMS_SAMPLE_PREVIEW: '1' };
  const context = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext;
  const base = 'https://preview.example.test';
  const request = (path: string, init?: RequestInit) => worker.fetch(new Request(base + path, init), env, context);
  const storefront = await (await request('/courses')).text();
  const thumbFiles = [...storefront.matchAll(/src=\/assets\/demo\/(course-thumb-[a-z0-9-]+-([a-f0-9]{10})\.webp)\?v=\2\b/g)];
  assert.equal(new Set(thumbFiles.map(match => match[1])).size, 14);
  assert.doesNotMatch(storefront, /tile-caption/);
  assert.match(storefront, /디자인 시스템 기초 : 팀이 함께 쓰는 UI 규칙 만들기/);
  const detail = await (await request('/courses/design-system-basics')).text();
  assert.match(detail, /class="detail-facts"[\s\S]*10개 차시/);
  assert.match(detail, /PART 3[\s\S]*이런 분께 추천해요|이런 분께 추천해요[\s\S]*PART 3/);
  assert.match(detail, /<strong>4\.\d<\/strong><span>\(2\d\d\)<\/span>/);
  const home = await (await request('/')).text();
  const carousel = home.match(/<section class="hero-carousel promo-carousel"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(carousel, /aria-label="4 \/ 5"[\s\S]*?연말 수강권 할인[\s\S]*?href="\/shop">수강권 보기/);
  assert.match(carousel, /aria-label="5 \/ 5"[\s\S]*?수강을 시작하는 방법[\s\S]*?href="\/notices\/lms-study-guide">공지 보기/);
  assert.match(carousel, /class="message-art" src="\/assets\/demo\/promo-year-end-art-([a-f0-9]{10})\.webp\?v=\1"/);
  assert.match(carousel, /class="message-art" src="\/assets\/demo\/promo-notice-art-([a-f0-9]{10})\.webp\?v=\1"/);
  assert.doesNotMatch(home, /class="(?:event-strip|announcement)"/);
  assert.doesNotMatch(home, /TOP 8|class="ranking"/);
  // Banners are finished images with a phone variant; the copy lives in the image and its description.
  assert.equal([...home.matchAll(/<source media="\(max-width: 640px\)" srcset="\/assets\/demo\/promo-[a-z-]+-m-([a-f0-9]{10})\.webp\?v=\1"/g)].length, 3);
  assert.match(home, /alt="흔들리지 않는 UI, 규칙부터 세우세요/);
  assert.doesNotMatch(home, /class="hero-copy"/);
  assert.match(home, /class="tile-sale"><em><span class="sr-only">할인율 <\/span>34%<\/em><strong class="tile-price">39,000원<\/strong><s><span class="sr-only">정가 <\/span>59,000원<\/s>/);
  assert.match(home, /사업자등록번호 000-00-00000/);
  assert.match(home, /href="\/assets\/demo\/suit-variable-([a-f0-9]{10})\.woff2\?v=\1"/);
  assert.match(storefront, /class="hot-keywords"/);
  assert.equal((sqlite.prepare("SELECT COUNT(*) n FROM courses WHERE status='published' AND access_type='free'").get() as { n: number }).n, 3);
  assert.equal((sqlite.prepare("SELECT COUNT(*) n FROM products WHERE catalog_type='vod'").get() as { n: number }).n, 12);

  sqlite.exec(readFileSync('frontend/demo-practical-courses.sql', 'utf8'));
  const expandedHome = await (await request('/')).text();
  const recommendations = expandedHome.match(/aria-labelledby="ranked-heading"[\s\S]*?<\/section>/)?.[0] ?? '';
  const featured = [...recommendations.matchAll(/class="tile-link" href="\/courses\/([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(featured).size, 8);
  assert.deepEqual([featured[1], featured[3]], ['marketplace-operations', 'auction-practice']);
  assert.ok(featured.includes('ai-prompt-for-work'));

  const paid = await (await request('/courses/work-automation')).text();
  assert.match(paid, /class="side-price"><s><span class="sr-only">정가 <\/span>89,000원<\/s>\s*<p><em><span class="sr-only">할인율 <\/span>34%<\/em><strong class="price">59,000원<\/strong>/);
  assert.match(paid, /class="story-visual" src="\/assets\/demo\/course-story-work-automation-([a-f0-9]{10})\.webp\?v=\1"/);
  assert.match(paid, /수강 전과 후, 이렇게 달라져요[\s\S]*완강하면 남는 것/);
  assert.match(paid, /href="\/shop\/work-automation">수강 신청하기/);
  assert.doesNotMatch(detail, /side-price|href="\/shop\/design-system-basics"/);

  const freePath = '/courses/web-publishing-basics';
  const freeDetail = await (await request(freePath)).text();
  assert.match(freeDetail, /class="mobile-cta"[\s\S]*action="\/courses\/web-publishing-basics\/enroll">/);
  const anonymousEnroll = (path: string, requestOrigin = base) =>
    request(`${path}/enroll`, { method: 'POST', headers: { Origin: requestOrigin } });
  const userCount = () => sqlite.prepare('SELECT COUNT(*) n FROM users').get()?.n;
  const beforeEnroll = userCount();
  assert.equal((await anonymousEnroll(freePath, 'https://elsewhere.test')).status, 403);
  assert.equal((await anonymousEnroll('/courses/work-automation')).status, 404);
  assert.equal(userCount(), beforeEnroll);
  const enrolled = await anonymousEnroll(freePath);
  assert.equal(enrolled.status, 303);
  assert.equal(enrolled.headers.get('location'), freePath);
  const freeCookie = enrolled.headers.get('set-cookie')!.split(';')[0];
  const again = await request(freePath + '/enroll', { method: 'POST', headers: { Origin: base, Cookie: freeCookie } });
  assert.equal(again.headers.get('location'), freePath);
  assert.equal(again.headers.get('set-cookie'), null);
  const registered = await (await request(freePath, { headers: { Cookie: freeCookie } })).text();
  assert.equal(registered.split('>학습 시작하기</a>').length - 1, 2);
  assert.doesNotMatch(registered, /무료 수강 등록|첫 차시 보기/);
  const myFreeCourses = await (await request('/api/cms/v1/me/courses', { headers: { Cookie: freeCookie } })).json() as { data: { slug: string }[] };
  assert.deepEqual(myFreeCourses.data.map(course => course.slug), ['web-publishing-basics']);
  const firstLesson = await request(freePath + '/continue', { headers: { Cookie: freeCookie } });
  assert.match(firstLesson.headers.get('location') ?? '', /^\/courses\/web-publishing-basics\/lessons\//);

  // A visitor can buy a single course product and is enrolled without a real charge.
  const Cookie = (await request('/demo?next=%2Fshop%2Fwork-automation')).headers.get('set-cookie')!.split(';')[0];
  const post = (path: string, data: Record<string, string>) =>
    request(path, { method: 'POST', headers: { Cookie, Origin: base }, body: new URLSearchParams(data) });
  assert.equal((await post('/cart/items', { productId: 'not-a-product', quantity: '1' })).headers.get('location'), '/cart?error=unavailable');
  // A product that also unlocks an unpublished course is not for sale to demo visitors.
  sqlite.exec("UPDATE courses SET status='draft' WHERE slug='figma-auto-layout'");
  assert.equal((await post('/cart/items', { productId: 'd8248e0227ab16dc8f1e3f7f4c7261a8', quantity: '1' })).headers.get('location'), '/cart?error=unavailable');
  const added = await post('/cart/items', { productId: '5b7723683167336470c568ed6f34a6a7', quantity: '1' });
  assert.ok(added.status === 303 || added.status === 302 || added.status === 200, `cart status ${added.status}`);
  const checkout = await post('/shop/checkout', {});
  assert.match(checkout.headers.get('location') ?? '', /^\/account\/orders\/.+/);
  const owned = await (await request('/courses/work-automation', { headers: { Cookie } })).text();
  assert.doesNotMatch(owned, /수강 신청하기<\/a>/);
  assert.match(owned, /class="side-progress"/);
});

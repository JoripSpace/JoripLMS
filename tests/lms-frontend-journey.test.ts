import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.ts';
import { hashPassword } from '../src/security.ts';
import { memoryD1 } from './support/sqlite.ts';

test('JoripLMS guides learners through access, resuming and lesson assessments', async () => {
  const { db, sqlite, close } = memoryD1();
  const origin = 'https://example.test';
  const env = { DB: db, SESSION_HASH_SALT: 'lms-journey-salt' };
  const ctx = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext;
  const request = (path: string, init?: RequestInit) => worker.fetch(new Request(origin + path, init), env, ctx);
  try {
    sqlite.exec("INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES('account_captcha_member_login','0',1) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value");
    const password = 'fixture-example-password';
    const { salt, hash } = await hashPassword(password);
    sqlite.prepare("INSERT INTO users(id,email,name,status,password_salt,password_hash,created_at,updated_at,email_verified_at) VALUES(?,?,?,'active',?,?,1,1,1)")
      .run('lms-user', 'learner@example.test', '수강생', salt, hash);
    sqlite.exec(`INSERT INTO courses(id,slug,title,description,status,access_type,subject,level,instructor,created_at,updated_at) VALUES
      ('course-a','design','디자인 시스템','디자인 기초','published','free','디자인','입문','한서윤',5,5),
      ('course-b','code','웹 개발','개발 시작','published','free','개발','초급','김도현',4,4),
      ('course-c','data','데이터 분석','분석 시작','published','free','데이터','중급','이지연',3,3),
      ('course-paid','pro','실무 프로젝트','유료 과정','published','paid','개발','중급','박지훈',2,2);
      INSERT INTO lessons(id,course_id,title,content,sort_order,status,is_required,is_preview,video_url,duration_seconds,created_at,updated_at) VALUES
      ('a-1','course-a','첫 차시','첫 본문',1,'published',1,0,'',60,1,1),
      ('a-2','course-a','평가 차시','둘째 본문',2,'published',1,0,'',60,1,1),
      ('a-3','course-a','마지막 차시','셋째 본문',3,'published',1,0,'',60,1,1),
      ('p-1','course-paid','공개 소개','소개',1,'published',0,1,'',60,1,1),
      ('p-2','course-paid','유료 본문','본문',2,'published',1,0,'',60,1,1);
      INSERT INTO lesson_assessments(id,lesson_id,title,status,pass_percent,max_attempts,required_to_pass,created_at,updated_at)
        VALUES('quiz','a-2','확인 퀴즈','published',100,3,1,1,1);
      INSERT INTO lesson_assessment_questions(id,assessment_id,prompt,question_type,explanation,sort_order)
        VALUES('q1','quiz','버튼은 몇 가지 상태가 있나요?','single','기본과 비활성 두 가지입니다.',1);
      INSERT INTO lesson_assessment_options(id,question_id,option_text,is_correct,sort_order)
        VALUES('q1-a','q1','두 가지',1,1),('q1-b','q1','한 가지',0,2);`);

    const home = await request('/');
    const homeHtml = await home.text();
    assert.match(homeHtml, /class="home-hero"/);
    assert.match(homeHtml, /무료 강의 시작/);
    assert.equal(home.headers.get('set-cookie'), null);
    assert.equal((await request('/demo')).status, 404);
    const catalogHtml = await (await request('/courses')).text();
    assert.match(catalogHtml, /class="featured"/);
    assert.equal(catalogHtml.match(/href="\/courses\/design"/g)?.length, 1, 'the featured course is not repeated in the catalog');

    const filteredHtml = await (await request('/courses?subject=' + encodeURIComponent('디자인'))).text();
    assert.match(filteredHtml, /<select name="subject">/);
    for (const subject of ['개발', '데이터']) assert.match(filteredHtml, new RegExp(`<option value="${subject}">`));
    assert.match(filteredHtml, /<option value="디자인" selected>/);

    sqlite.exec(`UPDATE site_settings SET setting_value='["dashboard","users","lms","media"]' WHERE setting_key='enabled_modules'`);
    const paidHtml = await (await request('/courses/pro')).text();
    assert.match(paidHtml, /이미 수강 권한이 있다면 로그인해 주세요/);
    assert.match(paidHtml, /href="\/account\/login\?returnTo=%2Fcourses%2Fpro"/);
    assert.match(paidHtml, /class="locked"/);
    const previewHtml = await (await request('/courses/pro/lessons/p-1')).text();
    assert.match(previewHtml, /전체 2차시를 학습하려면 수강 등록이 필요합니다/);

    const session = await request('/account/login', {
      method: 'POST', headers: { Origin: origin },
      body: new URLSearchParams({ email: 'learner@example.test', password }),
    });
    const cookie = session.headers.get('set-cookie')!.split(';')[0];
    const get = (path: string) => request(path, { headers: { Cookie: cookie } });
    const post = (path: string, body?: URLSearchParams) => request(path, { method: 'POST', headers: { Cookie: cookie, Origin: origin }, body });

    assert.match(await (await get('/courses/pro')).text(), /운영자에게 문의/);
    assert.equal((await get('/courses/design/continue')).headers.get('location'), '/courses/design');
    assert.equal((await post('/courses/design/enroll')).status, 303);
    assert.match(await (await get('/courses/design')).text(), /href="\/courses\/design\/continue">학습 시작하기</);
    assert.match(await (await get('/courses')).text(), /수강 중 · 0%/);
    assert.equal((await get('/courses/design/continue')).headers.get('location'), '/courses/design/lessons/a-1');

    await post('/courses/design/lessons/a-1/progress');
    await post('/courses/design/lessons/a-2/progress');
    const account = await (await get('/account/courses')).text();
    assert.match(account, /이어서 학습하기/);
    assert.equal((await get('/courses/design/continue')).headers.get('location'), '/courses/design/lessons/a-2', 'an unpassed assessment keeps the lesson pending');

    const quiz = await (await get('/courses/design/lessons/a-2')).text();
    assert.match(quiz, /name="answer-q1" value="q1-a" required/);
    const wrong = await post('/courses/design/lessons/a-2/assessment', new URLSearchParams({ 'answer-q1': 'q1-b' }));
    assert.equal(wrong.status, 303);
    assert.equal(wrong.headers.get('location'), '/courses/design/lessons/a-2#assessment');
    const failed = await (await get('/courses/design/lessons/a-2')).text();
    assert.match(failed, /미통과 · 0점/);
    assert.match(failed, /다시 응시하기/);
    assert.equal((await post('/courses/design/lessons/a-2/assessment', new URLSearchParams({ 'answer-q1': 'q1-a' }))).status, 303);
    const passed = await (await get('/courses/design/lessons/a-2')).text();
    assert.match(passed, /통과 · 100점/);
    assert.doesNotMatch(passed, /다시 응시하기/);
    assert.equal((await get('/courses/design/continue')).headers.get('location'), '/courses/design/lessons/a-3');
    const elsewhere = await request('/courses/design/lessons/a-2/assessment', { method: 'POST', headers: { Cookie: cookie, Origin: 'https://elsewhere.test' } });
    assert.equal(elsewhere.status, 403);
  } finally {
    close();
  }
});

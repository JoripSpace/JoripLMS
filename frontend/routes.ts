import type { Context, Hono } from 'hono';
import { html, raw } from 'hono/html';
import { createCmsClient } from '../src/cms/client.ts';
import type { CmsCourse, CmsEnrollment, CmsLessonSummary } from '../src/cms/contracts.ts';
import type { AppEnv } from '../src/types.ts';
import { staticCache } from '../src/lib/static-cache.ts';
import { styles } from './styles.ts';

type PageContext = Context<AppEnv>;
const catalogPath = '/courses';
const accountPath = '/account/courses';
const cssPath = '/assets/joriplms.css';
const cssType = 'text/css; charset=utf-8';
let cssVersion: Promise<string> | undefined;
function styleVersion() {
  cssVersion ??= crypto.subtle.digest('SHA-1', new TextEncoder().encode(styles))
    .then(bytes => Array.from(new Uint8Array(bytes).slice(0, 5), byte => byte.toString(16).padStart(2, '0')).join(''));
  return cssVersion;
}
const coursePath = (slug: string) => `/courses/${encodeURIComponent(slug)}`;
const lessonPath = (slug: string, id: string) => `${coursePath(slug)}/lessons/${encodeURIComponent(id)}`;
const loginPath = (returnTo: string) => '/account/login?' + new URLSearchParams({ returnTo });
const statusLabel: Record<string, string> = { active: '수강 중', completed: '완료', expired: '만료', scheduled: '수강 예정', cancelled: '등록 취소' };
const canLearn = (course?: CmsEnrollment) => course?.state === 'active' || course?.state === 'completed';
const minutes = (seconds: number) => seconds > 0 ? `${Math.ceil(seconds / 60)}분` : '';

function layout(title: string, section: 'catalog' | 'account' | 'lesson', signedIn: boolean, body: ReturnType<typeof html>, version?: string, samplePreview = false) {
  return html`<!doctype html><html lang="ko"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} | JoripLMS</title><link rel="stylesheet" href="${version ? cssPath + '?v=' + version : cssPath}">
    </head><body class="page-${section}"><a href="#main" class="skip">본문으로 건너뛰기</a>
    <header><div class="topbar">
      <a class="brand" href="/"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>JoripLMS</a>
      <nav aria-label="주 메뉴"><a href="${catalogPath}" aria-current="${section === 'catalog' ? 'page' : 'false'}">강의 탐색</a>
      <a href="${accountPath}" aria-current="${section === 'account' ? 'page' : 'false'}">내 강의</a></nav>
      <a class="button outline account" href="${signedIn ? '/account' : '/account/login'}">${signedIn ? '내 계정' : '로그인'}</a>
    </div></header><main class="wrap" id="main">
      ${samplePreview ? html`<p class="sample-notice"><strong>템플릿 미리보기</strong> 체험 계정에서는 학습 기록을 저장하지 않습니다.</p>` : ''}
      ${body}
    </main>
    <footer class="site-footer"><div class="footer-inner">
      <a class="footer-brand" href="/">JoripLMS</a>
      <nav aria-label="하단 메뉴">
        <a href="${catalogPath}">강의 탐색</a><a href="${accountPath}">내 강의</a>
        <a href="/terms">이용약관</a><a href="/privacy">개인정보처리방침</a>
      </nav>
    </div></footer></body></html>`;
}

export function learningShell(title: string, content: ReturnType<typeof html>, signedIn = false) {
  return layout(title, 'account', signedIn, html`<section class="account-shell">${content}</section>`);
}

function cover(course: Pick<CmsCourse, 'image_key' | 'slug' | 'subject'>, featured = false) {
  const key = course.image_key;
  const variant = course.subject === '디자인' ? 'design' : course.subject === '개발' ? 'code' : 'data';
  return /^site\/[a-z0-9/_-]+\.(?:jpe?g|png|webp|gif)$/i.test(key ?? '')
    ? html`<img class="cover" src="/media/${key}" alt="" loading="${featured ? 'eager' : 'lazy'}">`
    : html`<div class="cover artwork art-${variant}" aria-hidden="true"><span><i></i><i></i><i></i></span></div>`;
}

function price(course: CmsCourse) {
  return course.access_type === 'free' ? '무료' : course.price_label || '수강권 필요';
}

function courseCard(course: CmsCourse) {
  return html`<article class="card"><a href="${coursePath(course.slug)}" class="card-link">
    ${cover(course)}<div class="card-body">
      <div class="course-meta"><span>${[course.subject, course.level].filter(Boolean).join(' · ')}</span><span>${typeof course.lesson_count === 'number' ? `${course.lesson_count}차시` : ''}</span></div>
      <h3>${course.title}</h3><p>${course.description}</p>
      <div class="card-footer"><span>${course.instructor}</span><strong>${price(course)}</strong></div>
    </div>
    </a></article>`;
}

function featuredCourse(course: CmsCourse) {
  return html`<section class="featured" aria-label="대표 강의">
    <div class="featured-copy">
      <span class="feature-label">${[course.subject, course.level].filter(Boolean).join(' · ') || '대표 강의'}</span>
      <h2>${course.title}</h2><p>${course.description}</p>
      <a class="button" href="${coursePath(course.slug)}">강의 자세히 보기</a>
    </div>
    <div class="featured-media">${cover(course, true)}</div>
  </section>`;
}

function filterField(name: string, label: string, selected: string, values: string[]) {
  const options = [...new Set([selected, ...values].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'));
  return html`<label class="filter-field"><span>${label}</span><input name="${name}" list="${name}-options"
    value="${selected}" maxlength="100" placeholder="전체"><datalist id="${name}-options">
    ${options.map(value => html`<option value="${value}"></option>`)}</datalist></label>`;
}

async function respond(c: PageContext, title: string, section: 'catalog' | 'account' | 'lesson', signedIn: boolean, body: ReturnType<typeof html>, status: 200 | 403 | 404 | 503 = 200) {
  c.header('Cache-Control', 'private, no-store');
  return c.html(layout(title, section, signedIn, body, await styleVersion(), c.get('samplePreview')), status);
}

function errorPage(c: PageContext, section: 'catalog' | 'account' | 'lesson', status: 403 | 404 | 503, title: string, message: string, href = catalogPath, action = '강의 탐색') {
  return respond(c, title, section, false, html`<div class="empty"><h1>${title}</h1><p>${message}</p>
    <a class="button" href="${href}">${action}</a></div>`, status);
}

function noCourses(filtered: boolean) {
  return html`<div class="empty"><h2>${filtered ? '검색 조건에 맞는 강의가 없습니다' : '공개된 강의가 없습니다'}</h2>
    <p>${filtered ? '검색어를 바꾸거나 필터를 초기화해 보세요.' : '강의가 공개되면 이곳에서 확인할 수 있습니다.'}</p>
    ${filtered ? html`<a class="button outline" href="${catalogPath}">필터 초기화</a>` : ''}</div>`;
}

function progressLabel(enrollment?: CmsEnrollment) {
  return enrollment ? `${enrollment.completed_count} / ${enrollment.required_count} 완료` : '미리보기';
}

function syllabus(slug: string, lessons: CmsLessonSummary[], selectedId: string, enrolled: boolean, completed: boolean) {
  return html`<ol class="syllabus">${lessons.map((lesson, index) => {
    const current = lesson.id === selectedId;
    const summary = html`<span class="lesson-index">${current && completed ? '✓' : index + 1}</span>
      <span>${lesson.title} ${lesson.is_preview ? html`<small>미리보기</small>` : ''}</span>
      <span class="meta duration">${minutes(lesson.duration_seconds)}</span>`;
    return html`<li class="${current ? 'selected' : ''}">${enrolled || lesson.is_preview
      ? html`<a aria-current="${current ? 'step' : 'false'}" href="${lessonPath(slug, lesson.id)}">${summary}</a>`
      : html`<div class="lesson-row">${summary}</div>`}</li>`;
  })}</ol>`;
}

export function registerLearningFrontend(app: Hono<AppEnv>) {
  // Use the public CMS API on the same Worker without a network request to itself.
  async function requestCms(c: PageContext, url: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    const cookie = c.req.header('Cookie');
    if (cookie) headers.set('Cookie', cookie);
    const origin = c.req.header('Origin');
    if (origin && init.method === 'POST') headers.set('Origin', origin);
    return app.request(url, { ...init, headers }, c.env);
  }

  const client = (c: PageContext) => createCmsClient({
    baseUrl: new URL(c.req.url).origin,
    fetch: (url, init) => requestCms(c, String(url), init),
  });
  const post = (c: PageContext, path: string, data?: Record<string, unknown>) =>
    requestCms(c, new URL('/api/cms/v1' + path, c.req.url).href, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data ?? {}),
    });
  const isStatus = (error: unknown, status: number) =>
    error instanceof Error && error.message === `cms_request_failed:${status}`;
  const unavailable = (c: PageContext, section: 'catalog' | 'account' | 'lesson') =>
    errorPage(c, section, 503, '강의 정보를 불러올 수 없습니다', '잠시 후 다시 시도해 주세요.');
  async function myCourses(c: PageContext) {
    if (!c.req.header('Cookie')) return null;
    try {
      return (await client(c).myCourses()).data;
    } catch (error) {
      if (isStatus(error, 401)) return null;
      throw error;
    }
  }

  app.get(cssPath, async c => staticCache(c.req.raw, async () => c.body(styles, 200, { 'Content-Type': cssType }), {
    [cssPath]: { version: await styleVersion(), type: cssType },
  }));

  const catalog = async (c: PageContext) => {
    const q = (c.req.query('q') ?? '').trim().slice(0, 100);
    const subject = (c.req.query('subject') ?? '').trim().slice(0, 100);
    const level = (c.req.query('level') ?? '').trim().slice(0, 100);
    const page = Math.min(10000, Math.max(1, Number.parseInt(c.req.query('page') ?? '', 10) || 1));
    try {
      const [result, mine] = await Promise.all([client(c).courses({ q, subject, level, page }), myCourses(c)]);
      const href = (number: number) => catalogPath + '?' + new URLSearchParams({ q, subject, level, page: String(number) });
      const filtered = Boolean(q || subject || level);
      const featured = !filtered && page === 1 ? result.data[0] : undefined;
      return respond(c, '강의 탐색', 'catalog', Boolean(mine), html`<h1 class="catalog-title">강의 탐색</h1>
        ${featured ? featuredCourse(featured) : ''}
        <section class="catalog" aria-labelledby="catalog-heading">
          <div class="results-heading"><h2 id="catalog-heading">${filtered ? '검색 결과' : '전체 강의'}</h2><span>총 ${result.meta.total}개</span></div>
          <form action="${catalogPath}" method="get" class="catalog-controls">
          <div class="search"><label class="sr-only" for="course-query">강의 제목 검색</label>
            <input id="course-query" name="q" type="search" maxlength="100" placeholder="강의 제목 검색" value="${q}">
            <button class="button">검색</button></div>
          <div class="filters" aria-label="강의 필터">
            ${filterField('subject', '주제', subject, result.data.map(course => course.subject))}
            ${filterField('level', '난이도', level, result.data.map(course => course.level))}
            <button class="button outline">필터 적용</button>
            ${filtered ? html`<a class="reset-filters" href="${catalogPath}">초기화</a>` : ''}
          </div></form>
            ${result.data.length ? html`<div class="cards">${result.data.map(courseCard)}</div>`
              : noCourses(filtered || page > 1)}
            ${result.meta.totalPages > 1 ? html`<nav class="pager" aria-label="목록 페이지">
              ${page > 1 ? html`<a href="${href(page - 1)}">이전</a>` : ''}
              <span>${page} / ${result.meta.totalPages}</span>
              ${page < result.meta.totalPages ? html`<a href="${href(page + 1)}">다음</a>` : ''}
            </nav>` : ''}
        </section>`);
    } catch {
      return unavailable(c, 'catalog');
    }
  };
  app.get('/', catalog);
  app.get(catalogPath, catalog);

  app.get('/courses/:slug', async c => {
    const slug = c.req.param('slug');
    try {
      const [{ data: course }, mine] = await Promise.all([client(c).course(slug), myCourses(c)]);
      const enrollment = mine?.find(item => item.slug === slug);
      const enrolled = canLearn(enrollment);
      const preview = course.lessons.find(lesson => lesson.is_preview);
      const first = course.lessons[0];
      return respond(c, course.title, 'catalog', Boolean(mine), html`<a class="back" href="${catalogPath}">← 강의 탐색</a>
        <div class="detail-grid"><section>
          <div class="meta">${[course.subject, course.level, course.instructor].filter(Boolean).join(' / ')}</div>
          <h1>${course.title}</h1>
          <div class="prose">${course.descriptionHtml ? raw(course.descriptionHtml) : course.description}</div>
          <div class="section-heading"><h2>커리큘럼</h2><span class="meta">${course.lessons.length}차시 ${minutes(course.lessons.reduce((sum, item) => sum + item.duration_seconds, 0))}</span></div>
          ${course.lessons.length ? syllabus(slug, course.lessons, '', enrolled, false) : html`<p>공개된 차시가 없습니다.</p>`}
        </section><aside class="card detail-side">${cover(course)}<div class="card-body actions">
          <strong class="price">${price(course)}</strong>
          ${enrolled && first ? html`<a class="button" href="${lessonPath(slug, first.id)}">학습하기</a>`
            : course.access_type === 'free' && !enrolled && !c.get('samplePreview') ? (mine ? html`<form method="post" action="${coursePath(slug)}/enroll"><button class="button">무료 수강 등록</button></form>`
              : html`<a class="button" href="${loginPath(coursePath(slug))}">로그인 후 수강 등록</a>`) : ''}
          ${preview ? html`<a class="button outline" href="${lessonPath(slug, preview.id)}">무료 미리보기</a>` : ''}
        </div></aside></div>`);
    } catch (error) {
      return isStatus(error, 404) ? errorPage(c, 'catalog', 404, '강의를 찾을 수 없습니다', '강의가 비공개이거나 주소가 변경되었을 수 있습니다.') : unavailable(c, 'catalog');
    }
  });

  app.post('/courses/:slug/enroll', async c => {
    const slug = c.req.param('slug');
    if (c.req.header('Origin') !== new URL(c.req.url).origin) return c.text('요청 출처를 확인해 주세요.', 403);
    try {
      const { data: course } = await client(c).course(slug);
      const result = await post(c, `/me/enroll/${encodeURIComponent(course.id)}`);
      if (result.status === 401) return c.redirect(loginPath(coursePath(slug)), 303);
      if (!result.ok) {
        return result.status === 404 || result.status === 403
          ? errorPage(c, 'catalog', 403, '수강 등록을 할 수 없습니다', '이 강의의 수강 조건을 상세 화면에서 확인해 주세요.', coursePath(slug), '강의로 돌아가기')
          : unavailable(c, 'catalog');
      }
      return c.redirect(coursePath(slug), 303);
    } catch (error) {
      return isStatus(error, 404) ? errorPage(c, 'catalog', 404, '강의를 찾을 수 없습니다', '강의 탐색에서 공개 강의를 확인해 주세요.') : unavailable(c, 'catalog');
    }
  });

  app.get(accountPath, async c => {
    try {
      const mine = await myCourses(c);
      if (!mine) return c.redirect(loginPath(accountPath));
      return respond(c, '내 강의', 'account', true, html`<h1>내 강의</h1>
        ${mine.length ? html`<div class="cards enrolled">${mine.map(course => html`<article class="card">
          ${cover(course)}<div class="card-body"><div class="meta">${statusLabel[course.state] ?? '수강 정보'}</div>
          <h2>${course.title}</h2><p>${progressLabel(course)}</p>
          <progress aria-label="${course.title} 학습 진도" max="${Math.max(1, course.required_count)}" value="${course.completed_count}"></progress>
          <a class="button outline" href="${coursePath(course.slug)}">강의 상세</a></div></article>`)}</div>`
          : html`<div class="empty"><h2>수강 중인 강의가 없습니다</h2><a class="button" href="${catalogPath}">강의 둘러보기</a></div>`}`);
    } catch {
      return unavailable(c, 'account');
    }
  });

  app.get('/courses/:slug/lessons/:id', async c => {
    const { slug, id } = c.req.param();
    const cms = client(c);
    try {
      const [{ data: lesson }, course, mine] = await Promise.all([
        cms.lesson(slug, id),
        cms.course(slug).then(result => result.data).catch(error => {
          if (isStatus(error, 404)) return null;
          throw error;
        }),
        myCourses(c),
      ]);
      const enrollment = mine?.find(item => item.slug === slug);
      const lessons = course?.lessons ?? [];
      const index = lessons.findIndex(item => item.id === id);
      const previous = index > 0 ? lessons[index - 1] : null;
      const next = index >= 0 ? lessons[index + 1] : null;
      const previousHref = previous && (lesson.canSaveProgress || previous.is_preview) ? lessonPath(slug, previous.id) : '';
      const nextHref = next && (lesson.canSaveProgress || next.is_preview) ? lessonPath(slug, next.id) : '';
      const detailHref = course ? coursePath(slug) : accountPath;
      return respond(c, lesson.title, 'lesson', Boolean(mine), html`
        <div class="lesson-bar"><a class="back" href="${detailHref}">← ${lesson.courseTitle}</a><span class="meta">${lesson.isPreview && !lesson.canSaveProgress ? '무료 미리보기' : minutes(lesson.durationSeconds)}</span></div>
        <div class="learning-grid"><article class="learning-main">
          <h1>${lesson.title}</h1>
          ${lesson.videoUrl ? html`<iframe class="player" title="${lesson.title} 영상" src="${lesson.videoUrl}" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>` : ''}
          ${lesson.bodyHtml ? html`<section class="prose notes"><h2>차시 노트</h2>${raw(lesson.bodyHtml)}</section>` : ''}
          ${lesson.assessment ? html`<section class="notes"><h2>${lesson.assessment.title}</h2>
            <p>${lesson.assessment.latestAttempt?.passed ? '평가를 통과했습니다.' : '이 차시에는 평가가 포함되어 있습니다.'}</p></section>` : ''}
          <div class="lesson-actions">
            ${previousHref ? html`<a class="button outline" href="${previousHref}">← 이전 차시</a>` : ''}
            ${lesson.canSaveProgress && !lesson.progress?.completed_at && !c.get('samplePreview')
              ? html`<form method="post" action="${lessonPath(slug, id)}/progress"><button class="button">${nextHref ? '완료하고 다음 차시' : '학습 완료'}</button></form>`
              : html`${lesson.progress?.completed_at ? html`<span class="meta">✓ 학습 완료</span>` : ''}${nextHref ? html`<a class="button" href="${nextHref}">다음 차시 →</a>` : ''}`}
            ${!lesson.canSaveProgress ? html`<a class="button outline" href="${detailHref}">강의 상세</a>` : ''}
          </div>
        </article><details class="curriculum" open><summary>커리큘럼</summary>
          <div class="curriculum-status"><span>${progressLabel(enrollment)}</span>
            ${enrollment ? html`<progress aria-label="강의 학습 진도" max="${Math.max(1, enrollment.required_count)}" value="${enrollment.completed_count}"></progress>` : ''}</div>
          ${syllabus(slug, lessons, id, lesson.canSaveProgress, Boolean(lesson.progress?.completed_at))}
        </details></div>`);
    } catch (error) {
      if (isStatus(error, 401)) return c.redirect(loginPath(lessonPath(slug, id)));
      if (isStatus(error, 403)) return errorPage(c, 'lesson', 403, '수강 권한이 필요합니다', '수강 등록 여부와 수강 기간을 확인해 주세요.', coursePath(slug), '강의 상세');
      if (isStatus(error, 404)) return errorPage(c, 'lesson', 404, '차시를 찾을 수 없습니다', '강의 상세에서 공개된 차시를 확인해 주세요.', coursePath(slug), '강의 상세');
      return unavailable(c, 'lesson');
    }
  });

  app.post('/courses/:slug/lessons/:id/progress', async c => {
    const { slug, id } = c.req.param();
    if (c.req.header('Origin') !== new URL(c.req.url).origin) return c.text('요청 출처를 확인해 주세요.', 403);
    try {
      const cms = client(c);
      const { data: lesson } = await cms.lesson(slug, id);
      if (!lesson.canSaveProgress) return errorPage(c, 'lesson', 403, '수강 권한이 필요합니다', '수강 등록 여부와 수강 기간을 확인해 주세요.', coursePath(slug), '강의 상세');
      const result = await post(c, `/me/progress/${encodeURIComponent(lesson.courseId)}/${encodeURIComponent(id)}`, {
        completed: true,
        lastPosition: lesson.progress?.last_position ?? null,
      });
      if (result.status === 401) return c.redirect(loginPath(lessonPath(slug, id)), 303);
      if (result.status === 403) return errorPage(c, 'lesson', 403, '진도를 저장할 수 없습니다', '수강 권한을 확인해 주세요.', lessonPath(slug, id), '차시로 돌아가기');
      if (!result.ok) return unavailable(c, 'lesson');
      const course = await cms.course(slug).catch(() => null);
      const index = course?.data.lessons.findIndex(item => item.id === id) ?? -1;
      const next = index < 0 ? null : course?.data.lessons[index + 1];
      return c.redirect(lessonPath(slug, next?.id ?? id), 303);
    } catch (error) {
      if (isStatus(error, 401)) return c.redirect(loginPath(lessonPath(slug, id)), 303);
      if (isStatus(error, 403)) return errorPage(c, 'lesson', 403, '수강 권한이 필요합니다', '수강 등록 여부와 수강 기간을 확인해 주세요.', coursePath(slug), '강의 상세');
      if (isStatus(error, 404)) return errorPage(c, 'lesson', 404, '차시를 찾을 수 없습니다', '강의 상세에서 공개된 차시를 확인해 주세요.', coursePath(slug), '강의 상세');
      return unavailable(c, 'lesson');
    }
  });
}

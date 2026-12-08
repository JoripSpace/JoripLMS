import type { Context, Hono } from 'hono';
import { html, raw } from 'hono/html';
import { createCmsClient } from '../src/cms/client.ts';
import { internalCmsRequests } from '../src/cms/internal-request.ts';
import type { CmsEnrollment, CmsLearningLesson } from '../src/cms/contracts.ts';
import type { AppEnv } from '../src/types.ts';
import { staticCache } from '../src/lib/static-cache.ts';
import { styles } from './styles.ts';
import { script } from './script.ts';
import { registerDemoImages } from './demo-images.ts';
import { demoHomeExtras, registerDemoPages } from './demo-pages.ts';
import { bestSlugs, courseTile, price, rankCourses, ratingLine, wishlistButton } from './course-ui.ts';
import { engagementClient, readReviewNotice, registerEngagementRoutes } from './engagement.ts';
import { homePage, subjectHref, subjectsOf } from './home.ts';
import { reviewSection } from './reviews.ts';
import {
  accessActions, accountPath, assessmentSection, canLearn, catalogPath, continuePath, coursePath, cssPath, emptyState,
  demoPath, enrolledCard, filterSelect, layout, learnerActions, lessonPath, loginPath, minutes, pager,
  progressBar, progressLabel, scriptPath, syllabus, cover, type AssetVersions, type Html, type Section,
} from './views.ts';

type PageContext = Context<AppEnv>;
const cssType = 'text/css; charset=utf-8';
const jsType = 'text/javascript; charset=utf-8';
const continueBatchSize = 6;
const homeReviewLimit = 3;
const digest = (text: string) => crypto.subtle.digest('SHA-1', new TextEncoder().encode(text))
  .then(bytes => Array.from(new Uint8Array(bytes).slice(0, 5), byte => byte.toString(16).padStart(2, '0')).join(''));
let assetVersions: Promise<AssetVersions> | undefined;
function versions() {
  assetVersions ??= Promise.all([digest(styles), digest(script)]).then(([css, js]) => ({ css, js }));
  return assetVersions;
}

export function learningShell(title: string, content: Html, signedIn = false) {
  return layout(title, 'account', signedIn, html`<section class="account-shell">${content}</section>`);
}

async function respond(c: PageContext, title: string, section: Section, signedIn: boolean, body: Html, status: 200 | 400 | 403 | 404 | 409 | 503 = 200) {
  c.header('Cache-Control', 'private, no-store');
  return c.html(layout(title, section, signedIn, body, await versions(), c.env?.JORIPLMS_SAMPLE_PREVIEW === '1'), status);
}

function errorPage(c: PageContext, section: Section, status: 400 | 403 | 404 | 409 | 503, title: string, message: string, href = catalogPath, action = '강의 탐색') {
  return respond(c, title, section, false, html`<div class="empty"><h1>${title}</h1><p>${message}</p>
    <a class="button" href="${href}">${action}</a></div>`, status);
}

const lessonDone = (lesson: CmsLearningLesson) =>
  Boolean(lesson.progress?.completed_at) && (!lesson.assessment || Boolean(lesson.assessment.latestAttempt?.passed));

export function registerLearningFrontend(app: Hono<AppEnv>) {
  registerDemoImages(app);
  // Use the public CMS API on the same Worker without a network request to itself.
  async function requestCms(c: PageContext, url: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    const cookie = c.req.header('Cookie');
    if (cookie) headers.set('Cookie', cookie);
    const origin = c.req.header('Origin');
    if (origin && init.method === 'POST') headers.set('Origin', origin);
    const request = new Request(url, { ...init, headers });
    internalCmsRequests.set(request, { enabledModuleIds: c.get('enabledModuleIds'), userSession: c.get('userSession') });
    return app.request(request, undefined, c.env);
  }

  const client = (c: PageContext) => createCmsClient({
    baseUrl: new URL(c.req.url).origin,
    fetch: (url, init) => requestCms(c, String(url), init),
  });
  registerDemoPages(app, { client, requestCms, respond });
  registerEngagementRoutes(app, requestCms);
  const engagement = (c: PageContext) => engagementClient(requestCms, c);
  const post = (c: PageContext, path: string, data?: Record<string, unknown>) =>
    requestCms(c, new URL('/api/cms/v1' + path, c.req.url).href, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data ?? {}),
    });
  const isStatus = (error: unknown, status: number) =>
    error instanceof Error && error.message === `cms_request_failed:${status}`;
  const sameOrigin = (c: PageContext) => c.req.header('Origin') === new URL(c.req.url).origin;
  const shopEnabled = (c: PageContext) => Boolean(c.get('enabledModuleIds')?.has('shop'));
  const unavailable = (c: PageContext, section: Section) =>
    errorPage(c, section, 503, '강의 정보를 불러올 수 없습니다', '잠시 후 다시 시도해 주세요.');
  const noAccess = (c: PageContext, slug: string) =>
    errorPage(c, 'lesson', 403, '수강 권한이 필요합니다', '수강 등록 여부와 수강 기간을 확인해 주세요.', coursePath(slug), '강의 상세');
  const lessonMissing = (c: PageContext, slug: string) =>
    errorPage(c, 'lesson', 404, '차시를 찾을 수 없습니다', '강의 상세에서 공개된 차시를 확인해 주세요.', coursePath(slug), '강의 상세');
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
    [cssPath]: { version: (await versions()).css, type: cssType },
  }));
  app.get(scriptPath, async c => staticCache(c.req.raw, async () => c.body(script, 200, { 'Content-Type': jsType }), {
    [scriptPath]: { version: (await versions()).js, type: jsType },
  }));

  app.get('/', async c => {
    try {
      const cms = client(c);
      const [result, mine, stats, reviews, extras] = await Promise.all([
        cms.courses(), myCourses(c), engagement(c).stats(), engagement(c).latestReviews(homeReviewLimit),
        c.env?.JORIPLMS_SAMPLE_PREVIEW === '1' ? demoHomeExtras(c, cms) : undefined,
      ]);
      return respond(c, extras ? '디자인과 개발을 배우는 곳' : '강의 홈', 'home', Boolean(mine),
        homePage({ courses: result.data, stats, mine, reviews, extras }));
    } catch {
      return unavailable(c, 'home');
    }
  });

  app.get(catalogPath, async c => {
    const q = (c.req.query('q') ?? '').trim().slice(0, 100);
    const subject = (c.req.query('subject') ?? '').trim().slice(0, 100);
    const level = (c.req.query('level') ?? '').trim().slice(0, 100);
    const page = Math.min(10000, Math.max(1, Number.parseInt(c.req.query('page') ?? '', 10) || 1));
    const filtered = Boolean(q || subject || level);
    try {
      const cms = client(c);
      // Filter choices come from the unfiltered first page so narrowing the list never hides other subjects.
      const [result, mine, unfiltered, stats] = await Promise.all([
        cms.courses({ q, subject, level, page }), myCourses(c),
        filtered || page > 1 ? cms.courses({}).catch(() => null) : null, engagement(c).stats(),
      ]);
      const choices = (unfiltered ?? result).data;
      const best = bestSlugs(choices, stats);
      const enrollments = new Map((mine ?? []).map(item => [item.slug, item]));
      const href = (number: number) => catalogPath + '?' + new URLSearchParams({ q, subject, level, page: String(number) });
      const returnTo = catalogPath + new URL(c.req.url).search;
      // Without a search the page is ordered by popularity; a search keeps the CMS order.
      const listed = filtered ? result.data : rankCourses(result.data, stats);
      return respond(c, '강의 탐색', 'catalog', Boolean(mine), html`<h1 class="catalog-title">${subject || '강의 탐색'}</h1>
        <nav class="subject-tabs" aria-label="주제">
          <a href="${catalogPath}" aria-current="${subject ? 'false' : 'page'}">전체</a>
          ${subjectsOf(choices).map(item => html`<a href="${subjectHref(item.subject)}" aria-current="${item.subject === subject ? 'page' : 'false'}">${item.subject}</a>`)}
        </nav>
        <section class="catalog" aria-labelledby="catalog-heading">
          <div class="results-heading"><h2 id="catalog-heading">${filtered ? '검색 결과' : '인기순 전체 강의'}</h2><span>총 ${result.meta.total}개</span></div>
          <form action="${catalogPath}" method="get" class="catalog-controls" role="search">
            <div class="search"><label class="sr-only" for="course-query">강의 제목 검색</label>
              <input id="course-query" name="q" type="search" maxlength="100" placeholder="강의 제목 검색" value="${q}"></div>
            ${filterSelect('subject', '주제', subject, choices.map(course => course.subject))}
            ${filterSelect('level', '난이도', level, choices.map(course => course.level))}
            <button class="button">검색</button>
            ${filtered ? html`<a class="reset-filters" href="${catalogPath}">초기화</a>` : ''}
          </form>
          ${listed.length ? html`<div class="cards tile-grid">${listed.map(course => courseTile(course, {
            stats: stats[course.slug], enrollment: enrollments.get(course.slug), best: best.has(course.slug), returnTo,
          }))}</div>`
            : emptyState(filtered || page > 1 ? '검색 조건에 맞는 강의가 없습니다' : '공개된 강의가 없습니다',
              filtered || page > 1 ? '검색어를 바꾸거나 필터를 초기화해 보세요.' : '강의가 공개되면 이곳에서 확인할 수 있습니다.',
              filtered ? html`<a class="button outline" href="${catalogPath}">필터 초기화</a>` : undefined)}
          ${pager(page, result.meta.totalPages, href)}
        </section>`);
    } catch {
      return unavailable(c, 'catalog');
    }
  });

  app.get('/courses/:slug', async c => {
    const slug = c.req.param('slug');
    try {
      const reviewPage = Math.min(1000, Math.max(1, Number.parseInt(c.req.query('reviews') ?? '', 10) || 1));
      const [{ data: course }, mine, stats, reviews] = await Promise.all([
        client(c).course(slug), myCourses(c), engagement(c).stats(slug), engagement(c).reviews(slug, reviewPage),
      ]);
      const fullSite = c.env.JORIPLMS_SAMPLE_PREVIEW === '1';
      const enrollment = mine?.find(item => item.slug === slug);
      const learning = Boolean(enrollment && canLearn(enrollment));
      const preview = course.lessons.find(lesson => lesson.is_preview);
      const courseStats = stats[slug];
      const totalTime = minutes(course.lessons.reduce((sum, item) => sum + item.duration_seconds, 0));
      const facts = [`${course.lessons.length}차시`, totalTime && `총 ${totalTime}`, course.duration_days ? `수강 기간 ${course.duration_days}일` : '']
        .filter(Boolean);
      const reviewCount = reviews?.data.summary.count ?? 0;
      return respond(c, course.title, 'catalog', Boolean(mine), html`<nav class="crumbs" aria-label="현재 위치"><a href="${catalogPath}">강의 탐색</a>
          ${course.subject ? html`<span aria-hidden="true">›</span><a href="${subjectHref(course.subject)}">${course.subject}</a>` : ''}</nav>
        <div class="detail-grid"><section>
          <div class="meta">${[course.subject, course.level, course.instructor].filter(Boolean).join(' / ')}</div>
          <h1>${course.title}</h1>
          <div class="detail-summary">${ratingLine(courseStats)}${reviewCount ? html`<a class="text-link" href="#reviews">후기 ${reviewCount}개</a>` : ''}
            <span>찜 ${courseStats?.wishlistCount ?? 0}</span></div>
          <nav class="detail-tabs" aria-label="강의 정보"><a href="#intro">강의 소개</a><a href="#curriculum">커리큘럼 <small>${course.lessons.length}</small></a>
            ${reviews ? html`<a href="#reviews">수강 후기 <small>${reviewCount}</small></a>` : ''}</nav>
          <section class="detail-panel" id="intro" aria-label="강의 소개"><div class="prose">${course.descriptionHtml ? raw(course.descriptionHtml) : course.description}</div></section>
          <section class="detail-panel" id="curriculum" aria-labelledby="curriculum-heading">
            <div class="section-heading"><h2 id="curriculum-heading">커리큘럼</h2><span class="meta">${course.lessons.length}차시 ${totalTime}</span></div>
            ${course.lessons.length ? syllabus(slug, course.lessons, '', learning, false) : html`<p>공개된 차시가 없습니다.</p>`}
            ${fullSite ? html`<div class="course-help"><a class="text-link" href="/contact/learning-inquiry">이 강의에 대해 문의하기</a></div>` : ''}
          </section>
          ${reviewSection(reviews?.data ?? null, {
            slug, page: reviewPage, totalPages: reviews?.meta.totalPages ?? 1, signedIn: Boolean(mine), samplePreview: Boolean(c.get('samplePreview')),
            loginHref: fullSite ? demoPath(coursePath(slug)) : loginPath(coursePath(slug)), notice: readReviewNotice(c.req.query('review')),
          })}
        </section><aside class="card detail-side" id="course-actions">${cover(course)}<div class="card-body actions">
          <strong class="price">${price(course)}</strong>
          <ul class="facts">${facts.map(fact => html`<li>${fact}</li>`)}</ul>
          ${learning && enrollment ? html`${learnerActions(course, enrollment)}
            ${preview ? html`<a class="button outline" href=${lessonPath(slug, preview.id)}>첫 차시 보기</a>` : ''}`
            : accessActions(course, enrollment, { signedIn: Boolean(mine), shopEnabled: shopEnabled(c), fullSite, preview })}
          ${wishlistButton(slug, courseStats, coursePath(slug), 'wide')}
        </div></aside></div>
        <div class="mobile-cta"><div><strong>${price(course)}</strong><span>${facts[0]}</span></div>
          <a class="button" href="${learning ? continuePath(slug) : '#course-actions'}">${learning ? '이어서 학습하기' : '수강 신청하기'}</a></div>`);
    } catch (error) {
      return isStatus(error, 404) ? errorPage(c, 'catalog', 404, '강의를 찾을 수 없습니다', '강의가 비공개이거나 주소가 변경되었을 수 있습니다.') : unavailable(c, 'catalog');
    }
  });

  app.post('/courses/:slug/enroll', async c => {
    const slug = c.req.param('slug');
    if (!sameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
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

  // Resume at the first lesson the learner has not finished, checking lessons in order in small batches.
  app.get('/courses/:slug/continue', async c => {
    const slug = c.req.param('slug');
    try {
      const cms = client(c);
      const [{ data: course }, mine] = await Promise.all([cms.course(slug), myCourses(c)]);
      if (!mine) return c.redirect(loginPath(c.req.path));
      const lessons = course.lessons;
      const enrollment = mine.find(item => item.slug === slug);
      if (!enrollment || !canLearn(enrollment) || !lessons.length) return c.redirect(coursePath(slug));
      // A course not yet started or already finished opens at the first lesson without scanning progress.
      if (enrollment.completed_count === 0 || enrollment.state === 'completed'
        || (enrollment.required_count > 0 && enrollment.completed_count >= enrollment.required_count)) {
        return c.redirect(lessonPath(slug, lessons[0].id));
      }
      for (let start = 0; start < lessons.length; start += continueBatchSize) {
        const batch = lessons.slice(start, start + continueBatchSize);
        const details = await Promise.all(batch.map(lesson => cms.lesson(slug, lesson.id).then(result => result.data).catch(error => {
          if (isStatus(error, 403) || isStatus(error, 404)) return null;
          throw error;
        })));
        const pending = details.findIndex(detail => detail && !lessonDone(detail));
        if (pending >= 0) return c.redirect(lessonPath(slug, batch[pending].id));
      }
      return c.redirect(lessonPath(slug, lessons[0].id));
    } catch (error) {
      return isStatus(error, 404) ? errorPage(c, 'catalog', 404, '강의를 찾을 수 없습니다', '강의 탐색에서 공개 강의를 확인해 주세요.') : unavailable(c, 'account');
    }
  });

  app.get(accountPath, async c => {
    try {
      const mine = await myCourses(c);
      if (!mine) return c.redirect(c.env.JORIPLMS_SAMPLE_PREVIEW === '1' ? demoPath(accountPath) : loginPath(accountPath));
      const [wishlist, stats] = await Promise.all([engagement(c).wishlist(), engagement(c).stats()]);
      const visible = mine.filter(course => course.state !== 'cancelled');
      const order = (course: CmsEnrollment) => ['active', 'scheduled', 'completed', 'expired'].indexOf(course.state);
      const sorted = [...visible].sort((a, b) => order(a) - order(b));
      const enrollments = new Map(visible.map(item => [item.slug, item]));
      return respond(c, '내 강의', 'account', true, html`<div class="section-heading"><h1>내 강의</h1>${shopEnabled(c) ? html`<a class="text-link" href="/account/orders">주문 내역</a>` : ''}</div>
        ${sorted.length ? html`<div class="cards enrolled">${sorted.map(enrolledCard)}</div>`
          : emptyState('수강 중인 강의가 없습니다', '관심 있는 강의를 찾아 수강을 시작해 보세요.', html`<a class="button" href="${catalogPath}">강의 둘러보기</a>`)}
        ${wishlist ? html`<section class="home-section" id="wishlist" aria-labelledby="wishlist-heading">
          <div class="section-heading"><h2 id="wishlist-heading">찜한 강의</h2><span class="meta">${wishlist.length}개</span></div>
          ${wishlist.length ? html`<div class="cards tile-grid">${wishlist.map(course => courseTile(course, {
            stats: stats[course.slug], enrollment: enrollments.get(course.slug), returnTo: accountPath + '#wishlist',
          }))}</div>` : emptyState('찜한 강의가 없습니다', '마음에 드는 강의의 하트를 눌러 모아 두세요.', html`<a class="button outline" href="${catalogPath}">강의 둘러보기</a>`)}
        </section>` : ''}`);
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
      const upsell = !lesson.canSaveProgress && course ? html`<section class="upsell" aria-label="수강 안내">
          <div><strong>전체 ${lessons.length}차시를 학습하려면 수강 등록이 필요합니다</strong>
          <p>미리보기 차시만 열려 있습니다. 수강을 시작하면 진도가 저장됩니다.</p></div>
          <div class="upsell-actions">${accessActions(course, enrollment, { signedIn: Boolean(mine), shopEnabled: shopEnabled(c), fullSite: c.env.JORIPLMS_SAMPLE_PREVIEW === '1' })}</div>
        </section>` : '';
      return respond(c, lesson.title, 'lesson', Boolean(mine), html`
        <div class="lesson-bar"><a class="back" href="${detailHref}">← ${lesson.courseTitle}</a><span class="meta">${lesson.isPreview && !lesson.canSaveProgress ? '무료 미리보기' : minutes(lesson.durationSeconds)}</span></div>
        <div class="learning-grid"><article class="learning-main">
          <h1>${lesson.title}</h1>
          ${lesson.videoUrl ? html`<iframe class="player" title="${lesson.title} 영상" src="${lesson.videoUrl}" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>` : ''}
          ${lesson.bodyHtml ? html`<section class="prose notes"><h2>차시 노트</h2>${raw(lesson.bodyHtml)}</section>` : ''}
          ${lesson.assessment ? assessmentSection(`${lessonPath(slug, id)}/assessment`, lesson.assessment) : ''}
          <div class="lesson-actions">
            ${previousHref ? html`<a class="button outline" href="${previousHref}">← 이전 차시</a>` : ''}
            ${lesson.canSaveProgress && !lesson.progress?.completed_at
              ? html`<form method="post" action="${lessonPath(slug, id)}/progress"><button class="button">${nextHref ? '완료하고 다음 차시' : '학습 완료'}</button></form>`
              : html`${lesson.progress?.completed_at ? html`<span class="done">✓ 학습 완료</span>` : ''}${nextHref ? html`<a class="button" href="${nextHref}">다음 차시 →</a>` : ''}`}
          </div>
          ${upsell}
        </article><details class="curriculum" open><summary>커리큘럼</summary>
          <div class="curriculum-status"><span>${progressLabel(enrollment)}</span>
            ${enrollment ? progressBar(enrollment, '강의 학습 진도') : ''}</div>
          ${syllabus(slug, lessons, id, lesson.canSaveProgress, Boolean(lesson.progress?.completed_at))}
        </details></div>`);
    } catch (error) {
      if (isStatus(error, 401)) return c.redirect(loginPath(lessonPath(slug, id)));
      if (isStatus(error, 403)) return noAccess(c, slug);
      if (isStatus(error, 404)) return lessonMissing(c, slug);
      return unavailable(c, 'lesson');
    }
  });

  app.post('/courses/:slug/lessons/:id/progress', async c => {
    const { slug, id } = c.req.param();
    if (!sameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    try {
      const cms = client(c);
      const { data: lesson } = await cms.lesson(slug, id);
      if (!lesson.canSaveProgress) return noAccess(c, slug);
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
      if (isStatus(error, 403)) return noAccess(c, slug);
      if (isStatus(error, 404)) return lessonMissing(c, slug);
      return unavailable(c, 'lesson');
    }
  });

  app.post('/courses/:slug/lessons/:id/assessment', async c => {
    const { slug, id } = c.req.param();
    if (!sameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    const back = lessonPath(slug, id) + '#assessment';
    try {
      const { data: lesson } = await client(c).lesson(slug, id);
      if (!lesson.canSaveProgress || !lesson.assessment) return noAccess(c, slug);
      const form = await c.req.parseBody({ all: true });
      const answers = Object.fromEntries(lesson.assessment.questions.map(question => {
        const value = form[`answer-${question.id}`];
        return [question.id, (Array.isArray(value) ? value : value === undefined ? [] : [value]).filter((item): item is string => typeof item === 'string')];
      }));
      const result = await post(c, `/me/assessments/${encodeURIComponent(lesson.assessment.id)}/attempts`, { answers });
      if (result.status === 401) return c.redirect(loginPath(lessonPath(slug, id)), 303);
      if (result.status === 403) return noAccess(c, slug);
      if (result.status === 400) return errorPage(c, 'lesson', 400, '답안을 확인해 주세요', '모든 문항에 답을 선택한 뒤 다시 제출해 주세요.', back, '평가로 돌아가기');
      if (result.status === 409) return errorPage(c, 'lesson', 409, '평가를 제출할 수 없습니다', '응시 가능 횟수를 모두 사용했거나 평가가 준비 중입니다.', back, '차시로 돌아가기');
      if (!result.ok) return unavailable(c, 'lesson');
      return c.redirect(back, 303);
    } catch (error) {
      if (isStatus(error, 401)) return c.redirect(loginPath(lessonPath(slug, id)), 303);
      if (isStatus(error, 403)) return noAccess(c, slug);
      if (isStatus(error, 404)) return lessonMissing(c, slug);
      return unavailable(c, 'lesson');
    }
  });
}

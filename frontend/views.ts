import { html, raw } from 'hono/html';
import type { CmsCourseDetail, CmsEnrollment, CmsLearningAssessment, CmsLessonSummary } from '../src/cms/contracts.ts';
import { courseCover } from './course-ui.ts';
import { demoBrandUrl, demoFontUrl } from './demo-images.ts';

export type Html = ReturnType<typeof html>;
export type Section = 'home' | 'catalog' | 'account' | 'lesson' | 'shop' | 'lounge' | 'guide' | 'help';

export const catalogPath = '/courses';
export const accountPath = '/account/courses';
export const cssPath = '/assets/joriplms.css';
export const scriptPath = '/assets/joriplms.js';
export type AssetVersions = { css: string; js: string };
export const coursePath = (slug: string) => `/courses/${encodeURIComponent(slug)}`;
export const continuePath = (slug: string) => `${coursePath(slug)}/continue`;
export const lessonPath = (slug: string, id: string) => `${coursePath(slug)}/lessons/${encodeURIComponent(id)}`;
export const loginPath = (returnTo: string) => '/account/login?' + new URLSearchParams({ returnTo });
export const demoPath = (next = accountPath) => '/demo?' + new URLSearchParams({ next });
export const canLearn = (course?: CmsEnrollment) => course?.state === 'active' || course?.state === 'completed';
export const minutes = (seconds: number) => seconds > 0 ? `${Math.ceil(seconds / 60)}분` : '';

const statusLabel: Record<string, string> = { active: '수강 중', completed: '수료', expired: '기간 만료', scheduled: '수강 예정', cancelled: '등록 취소' };
const dateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' });
const formatDate = (value: number | null) => value ? dateFormat.format(new Date(value)) : '';
const lockIcon = raw('<svg class="lock" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2h.5A1.5 1.5 0 0 1 13.5 8.5v5A1.5 1.5 0 0 1 12 15H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 7zm1.5 0h4V5a2 2 0 0 0-4 0z"/></svg>');

export function layout(title: string, section: Section, signedIn: boolean, body: Html, versions?: AssetVersions, fullSite = false) {
  return html`<!doctype html><html lang="ko"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} | JoripLMS</title><link rel="icon" type="image/webp" href=${demoBrandUrl}>
    <link rel="preload" as="font" type="font/woff2" crossorigin href="${demoFontUrl}">
    <link rel="stylesheet" href="${versions ? cssPath + '?v=' + versions.css : cssPath}">
    <script src="${versions ? scriptPath + '?v=' + versions.js : scriptPath}" defer></script>
    </head><body class="page-${section}"><a href="#main" class="skip">본문으로 건너뛰기</a>
    ${fullSite ? html`<aside class="demo-strip" aria-label="데모 안내"><b>DEMO</b>
      <span>모든 기능을 자유롭게 체험하세요. <span class="demo-strip-more">학습 진도는 매일 00:00(KST)에 초기화됩니다.</span></span>
      <a href="/admin/demo">관리자 체험하기 <span aria-hidden="true">→</span></a></aside>` : ''}
    <header><div class="topbar">
      <a class="brand" href="/"><img class="brand-mark" src=${demoBrandUrl} width="32" height="32" alt="">JoripLMS</a>
      <nav aria-label="주 메뉴"><a href="${catalogPath}" aria-current="${section === 'catalog' ? 'page' : 'false'}">강의 탐색</a>
        ${fullSite ? html`<a href="/shop" aria-current="${section === 'shop' ? 'page' : 'false'}">수강권</a>
          <a href="/lounge" aria-current="${section === 'lounge' ? 'page' : 'false'}">학습 라운지</a>
          <a href="/guide" aria-current="${section === 'guide' ? 'page' : 'false'}">이용 안내</a>`
          : html`<a href="${accountPath}" aria-current="${section === 'account' ? 'page' : 'false'}">내 강의</a>`}
      </nav>
      <form class="top-search" action="${catalogPath}" method="get" role="search"><label class="sr-only" for="top-search">강의 검색</label>
        <input id="top-search" name="q" type="search" maxlength="100" placeholder="배우고 싶은 강의를 검색해 보세요">
        <button class="top-search-go" type="submit" aria-label="검색"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></form>
      ${fullSite ? html`<div class="top-actions"><a class="button outline account" href="${signedIn ? accountPath : demoPath()}">내 강의</a><a class="cart-link" href="/cart">장바구니</a></div>`
        : html`<a class="button outline account" href="${signedIn ? '/account' : '/account/login'}">${signedIn ? '내 계정' : '로그인'}</a>`}
    </div></header><main class="wrap" id="main">
      ${body}
    </main>
    ${fullSite ? html`<footer class="site-footer site-footer-full"><div class="footer-inner">
      <div class="footer-about">
        <a class="footer-brand" href="/"><img class="brand-mark" src=${demoBrandUrl} width="32" height="32" alt="">JoripLMS</a>
        <p>일하는 사람을 위한 디자인·개발·AI 실무 강의.<br>오늘 배워서 내일 바로 쓰는 것만 담았습니다.</p>
        <dl class="footer-support"><dt>고객센터</dt><dd><a href="/contact">1:1 수강 문의</a></dd>
          <dt>운영 시간</dt><dd>평일 10:00 – 18:00 (점심 12:00 – 13:00)</dd></dl>
      </div>
      <nav class="footer-menu" aria-label="하단 메뉴">
        <div><h2>강의</h2><a href="${catalogPath}">전체 강의</a><a href="/shop">수강권</a><a href="${accountPath}">내 강의</a></div>
        <div><h2>학습 지원</h2><a href="/notices">공지사항</a><a href="/lounge">학습 라운지</a><a href="/help">자주 묻는 질문</a><a href="/guide">이용 안내</a></div>
        <div><h2>문의</h2><a href="/contact">수강 문의</a><a href="/contact/team-training">기업·단체 교육</a></div>
      </nav>
      <div class="footer-legal">
        <p><a href="/terms">이용약관</a><a href="/privacy"><strong>개인정보처리방침</strong></a></p>
        <p class="footer-biz"><span>(주)조립러닝</span><span>대표 홍길동</span><span>사업자등록번호 000-00-00000</span><span>통신판매업신고 제0000-서울강남-00000호</span>
          <span>서울특별시 강남구 테헤란로 000, 0층</span><span>개인정보보호책임자 홍길동</span><span>help@joriplms.example</span></p>
        <p>이 사이트는 JoripLMS 템플릿의 데모입니다. 사업자 정보·강의·후기·수강생 정보는 모두 예시이며 실제 결제는 이루어지지 않습니다.</p>
        <p>© ${new Date().getFullYear()} JoripLMS. Built on JoripSpace.</p>
      </div>
    </div></footer><a class="float-help" href="/contact">수강 문의</a>` : html`<footer class="site-footer"><div class="footer-inner">
      <a class="footer-brand" href="/"><img class="brand-mark" src=${demoBrandUrl} width="32" height="32" alt="">JoripLMS</a>
      <nav aria-label="하단 메뉴"><a href="${catalogPath}">강의 탐색</a><a href="${accountPath}">내 강의</a>
        <a href="/terms">이용약관</a><a href="/privacy">개인정보처리방침</a>
      </nav>
    </div></footer>`}</body></html>`;
}

export const cover = courseCover;

export function filterSelect(name: string, label: string, selected: string, values: string[]) {
  const options = [...new Set([selected, ...values].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'));
  return html`<label class="filter-field"><span>${label}</span><select name="${name}">
    <option value="">전체</option>
    ${options.map(value => html`<option value="${value}"${value === selected ? raw(' selected') : ''}>${value}</option>`)}
  </select></label>`;
}

export function pager(page: number, totalPages: number, href: (page: number) => string) {
  if (totalPages <= 1) return '';
  const pages = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, totalPages])]
    .filter(number => number >= 1 && number <= totalPages).sort((a, b) => a - b);
  return html`<nav class="pager" aria-label="목록 페이지">
    ${page > 1 ? html`<a href="${href(page - 1)}" rel="prev">이전</a>` : ''}
    ${pages.map((number, index) => html`${index && number - pages[index - 1] > 1 ? html`<span class="gap" aria-hidden="true">…</span>` : ''}${number === page
      ? html`<span class="current" aria-current="page">${number}</span>` : html`<a href="${href(number)}">${number}</a>`}`)}
    ${page < totalPages ? html`<a href="${href(page + 1)}" rel="next">다음</a>` : ''}
  </nav>`;
}

export function emptyState(title: string, message: string, action?: Html) {
  return html`<div class="empty"><h2>${title}</h2><p>${message}</p>${action ?? ''}</div>`;
}

export function progressLabel(enrollment?: CmsEnrollment) {
  return enrollment ? `${enrollment.completed_count} / ${enrollment.required_count} 완료` : '미리보기';
}

export function progressBar(enrollment: CmsEnrollment, label: string) {
  return html`<progress aria-label="${label}" max="${Math.max(1, enrollment.required_count)}" value="${enrollment.completed_count}"></progress>`;
}

export function continueLabel(enrollment: CmsEnrollment) {
  if (enrollment.state === 'completed' || (enrollment.required_count > 0 && enrollment.completed_count >= enrollment.required_count)) return '복습하기';
  return enrollment.completed_count > 0 ? '이어서 학습하기' : '학습 시작하기';
}

export function syllabus(slug: string, lessons: CmsLessonSummary[], selectedId: string, enrolled: boolean, completed: boolean) {
  return html`<ol class="syllabus">${lessons.map((lesson, index) => {
    const current = lesson.id === selectedId;
    const open = enrolled || Boolean(lesson.is_preview);
    const summary = html`<span class="lesson-index">${current && completed ? '✓' : index + 1}</span>
      <span>${lesson.title} ${lesson.is_preview && !enrolled ? html`<small>미리보기</small>` : ''}</span>
      <span class="meta duration">${open ? '' : html`${lockIcon}<span class="sr-only">수강 등록 후 열림</span>`}${minutes(lesson.duration_seconds)}</span>`;
    return html`<li class="${current ? 'selected' : open ? '' : 'locked'}">${open
      ? html`<a aria-current="${current ? 'step' : 'false'}" href="${lessonPath(slug, lesson.id)}">${summary}</a>`
      : html`<div class="lesson-row">${summary}</div>`}</li>`;
  })}</ol>`;
}

export type AccessOptions = { signedIn: boolean; shopEnabled: boolean; fullSite?: boolean; preview?: CmsLessonSummary; purchaseHref?: string };

export function freeEnrollmentAction(slug: string, options: Pick<AccessOptions, 'signedIn' | 'fullSite'>) {
  return options.signedIn || options.fullSite
    ? html`<form method="post" action="${coursePath(slug)}/enroll"><button class="button">무료 수강 등록</button></form>`
    : html`<a class="button" href="${loginPath(coursePath(slug))}">로그인 후 수강 등록</a>`;
}

// The call to action for a learner who cannot study the course yet, shared by the detail and preview screens.
export function accessActions(course: CmsCourseDetail, enrollment: CmsEnrollment | undefined, options: AccessOptions) {
  const slug = course.slug;
  const previewLink = options.preview ? html`<a class="button outline" href="${lessonPath(slug, options.preview.id)}">무료 미리보기</a>` : '';
  if (enrollment?.state === 'scheduled') {
    return html`<p class="notice">${enrollment.starts_at ? `${formatDate(enrollment.starts_at)}부터 학습할 수 있습니다.` : '수강 시작일 이후 학습할 수 있습니다.'}</p>${previewLink}`;
  }
  if (enrollment?.state === 'expired' && course.access_type === 'free') {
    return html`<p class="notice">${enrollment.expires_at ? `${formatDate(enrollment.expires_at)}에 ` : ''}수강 기간이 끝났습니다. 연장은 운영자에게 문의해 주세요.</p>${previewLink}`;
  }
  const expired = enrollment?.state === 'expired'
    ? html`<p class="notice">${enrollment.expires_at ? `${formatDate(enrollment.expires_at)}에 수강 기간이 끝났습니다.` : '수강 기간이 끝났습니다.'}</p>` : '';
  if (course.access_type === 'free') return html`${freeEnrollmentAction(slug, options)}${previewLink}`;
  if (options.purchaseHref && options.shopEnabled) {
    return html`${expired}<a class="button" href="${options.purchaseHref}">수강 신청하기</a>${previewLink}`;
  }
  const guide = options.signedIn
    ? html`<p class="notice">결제하거나 수강권을 등록하면 전체 차시를 학습할 수 있습니다.${options.shopEnabled ? '' : ' 수강 등록은 운영자에게 문의해 주세요.'}</p>`
    : html`<p class="notice">이미 수강 권한이 있다면 로그인해 주세요.</p>`;
  return html`${expired}${guide}
    ${options.signedIn ? '' : html`<a class="button" href="${loginPath(coursePath(slug))}">로그인</a>`}
    ${options.shopEnabled ? html`<a class="button${options.signedIn ? '' : ' outline'}" href="/shop">수강권 보러 가기</a>` : ''}
    ${previewLink}`;
}

export function learnerActions(course: CmsCourseDetail, enrollment: CmsEnrollment) {
  return html`<div class="side-progress"><span>${progressLabel(enrollment)}</span>${progressBar(enrollment, '강의 학습 진도')}</div>
    ${course.lessons.length ? html`<a class="button" href="${continuePath(course.slug)}">${continueLabel(enrollment)}</a>` : ''}
    ${enrollment.expires_at ? html`<p class="meta">${formatDate(enrollment.expires_at)}까지 수강</p>` : ''}`;
}

export function enrolledCard(course: CmsEnrollment) {
  const learnable = canLearn(course);
  const period = course.state === 'scheduled' && course.starts_at ? `${formatDate(course.starts_at)} 시작`
    : course.state === 'expired' && course.expires_at ? `${formatDate(course.expires_at)} 종료`
    : learnable && course.expires_at ? `${formatDate(course.expires_at)}까지` : '';
  return html`<article class="card enrolled-card">
    <a class="cover-link" href="${coursePath(course.slug)}" tabindex="-1" aria-hidden="true">${cover(course)}</a>
    <div class="card-body"><div class="course-meta"><span class="status state-${course.state}">${statusLabel[course.state] ?? '수강 정보'}</span><span>${period}</span></div>
      <h2><a href="${coursePath(course.slug)}">${course.title}</a></h2><p>${progressLabel(course)}</p>
      ${progressBar(course, `${course.title} 학습 진도`)}
      <div class="card-actions">${learnable ? html`<a class="button" href="${continuePath(course.slug)}">${continueLabel(course)}</a>` : ''}
        <a class="button outline" href="${coursePath(course.slug)}">강의 상세</a></div>
    </div></article>`;
}

export function assessmentSection(action: string, assessment: CmsLearningAssessment) {
  const latest = assessment.latestAttempt;
  const attempts = assessment.maxAttempts === null ? `${assessment.attemptsUsed}회 응시` : `${assessment.attemptsUsed} / ${assessment.maxAttempts}회 응시`;
  const result = latest ? html`<div class="assessment-result ${latest.passed ? 'passed' : 'failed'}">
      <strong>${latest.passed ? '통과' : '미통과'} · ${latest.score}점</strong><span>통과 기준 ${assessment.passPercent}점 · ${attempts}</span>
    </div>
    ${latest.review.length ? html`<details class="assessment-review"><summary>최근 응시 결과 보기</summary><ol>${latest.review.map(item => html`<li class="${item.correct ? 'correct' : 'incorrect'}">
      <div class="question-prompt">${item.promptHtml ? raw(item.promptHtml) : item.prompt}</div>
      <p class="meta">${item.correct ? '정답' : `오답 · 정답: ${item.options.filter(option => option.isCorrect).map(option => option.text).join(', ')}`}</p>
      ${item.explanationHtml || item.explanation ? html`<div class="explanation">${item.explanationHtml ? raw(item.explanationHtml) : item.explanation}</div>` : ''}
    </li>`)}</ol></details>` : ''}` : html`<p class="meta">통과 기준 ${assessment.passPercent}점${assessment.maxAttempts === null ? '' : ` · 최대 ${assessment.maxAttempts}회 응시`}</p>`;
  const form = latest?.passed ? '' : !assessment.canSubmit
    ? html`<p class="notice">응시 가능 횟수를 모두 사용했습니다.</p>`
    : assessment.questions.length ? html`<form class="assessment-form" method="post" action="${action}">
      <ol>${assessment.questions.map(question => html`<li><fieldset aria-labelledby="question-${question.id}">
        <div class="question-prompt" id="question-${question.id}">${question.promptHtml ? raw(question.promptHtml) : question.prompt}${question.type === 'multiple' ? html` <small>복수 선택</small>` : ''}</div>
        ${question.options.map(option => html`<label class="choice"><input type="${question.type === 'multiple' ? 'checkbox' : 'radio'}"
          name="answer-${question.id}" value="${option.id}"${question.type === 'single' ? raw(' required') : ''}><span>${option.text}</span></label>`)}
      </fieldset></li>`)}</ol>
      <button class="button">${latest ? '다시 응시하기' : '제출하기'}</button></form>` : '';
  return html`<section class="notes assessment" id="assessment"><h2>${assessment.title}</h2>${result}${form}</section>`;
}

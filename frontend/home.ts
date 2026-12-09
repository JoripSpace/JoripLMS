import { html, raw } from 'hono/html';
import type { CmsCourse, CmsEnrollment } from '../src/cms/contracts.ts';
import type { LatestReview } from '../cms/extensions/course-engagement.ts';
import { bestSlugs, courseCover, courseTile, isNew, rail, rankCourses, type StatsMap } from './course-ui.ts';
import { reviewBand } from './reviews.ts';
import { accountPath, canLearn, catalogPath, continuePath, coursePath, progressBar, progressLabel, type Html } from './views.ts';

type QuickLink = { href: string; label: string; icon: IconName };
// Banner images carry their own copy, so `headline` and `description` are only read out as the image description.
type Promotion = {
  courseSlug: string; image: string; mobileImage: string; tone: 'blue' | 'oat' | 'lavender' | 'teal'; description: string; headline: string;
  href?: string;
};
type BannerMessage = { label: string; title: string; description?: string; href: string; action: string; image: string; tone: 'blue' | 'teal' };
export type HomeExtras = {
  bannerMessages?: BannerMessage[]; promotions?: Promotion[]; afterRanked?: Html; footer?: Html;
};
export type HomeData = {
  courses: CmsCourse[]; stats: StatsMap; mine: CmsEnrollment[] | null; reviews: LatestReview[]; extras?: HomeExtras;
};

const heroLimit = 5;
const rankedLimit = 8;
const subjectRailLimit = 3;
const subjectRailMinimum = 2;
const continueLimit = 3;
const quickLinkLimit = 9;
const railRow = 4;

const icons = {
  all: '<path d="M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z"/>',
  design: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.7-1.3-.7-2.1 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.4"/><circle cx="10.5" cy="7" r="1.4"/><circle cx="15" cy="7.5" r="1.4"/>',
  code: '<path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15"/>',
  data: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  ai: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M6.3 17.7l2.1-2.1M15.6 8.4l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
  career: '<path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7"/>',
  rocket: '<path d="M12 15c-1.5-1-2.5-2-3-3 1.5-5 5-8 10-8 0 5-3 8.5-8 10z"/><circle cx="14.5" cy="9.5" r="1.5"/><path d="M9 12H5l2.5-3.5H11M12 15v4l3.5-2.5V13M6.5 17.5 4 20"/>',
  home: '<path d="M3 11 12 4l9 7M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/>',
} as const;
export type IconName = keyof typeof icons;

const icon = (name: IconName) => raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`);

function subjectIcon(subject: string): IconName {
  if (/디자인|design|ux|ui/i.test(subject)) return 'design';
  if (/개발|코딩|웹|code|dev/i.test(subject)) return 'code';
  if (/데이터|업무|분석|data|엑셀/i.test(subject)) return 'data';
  if (/ai|인공지능/i.test(subject)) return 'ai';
  if (/커리어|취업|career/i.test(subject)) return 'career';
  if (/창업|부업|사업|쇼핑몰|startup/i.test(subject)) return 'rocket';
  if (/부동산|재테크|투자|돈|경제/i.test(subject)) return 'home';
  return 'book';
}

export function subjectsOf(courses: CmsCourse[]) {
  const counts = new Map<string, number>();
  for (const course of courses) if (course.subject) counts.set(course.subject, (counts.get(course.subject) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')).map(([subject, count]) => ({ subject, count }));
}

export const subjectHref = (subject: string) => `${catalogPath}?${new URLSearchParams({ subject })}`;

function heroSlide(course: CmsCourse, index: number, total: number) {
  return html`<article class="hero-slide" aria-roledescription="slide" aria-label="${index + 1} / ${total}">
    <div class="hero-copy">${course.subject ? html`<span class="hero-topic">${course.subject}</span>` : ''}
      <h2>${course.title}</h2><p>${course.description}</p>
      <a class="hero-cta" href="${coursePath(course.slug)}">강의 자세히 보기</a></div>
    <div class="hero-media">${courseCover(course, index === 0)}</div>
  </article>`;
}

function promotionSlide(course: CmsCourse, promo: Promotion, index: number, total: number) {
  return html`<article class="hero-slide promo-slide promo-${promo.tone}" aria-roledescription="slide" aria-label="${index + 1} / ${total}">
    <a class="promo-link" href="${promo.href ?? coursePath(course.slug)}"><picture>
      <source media="(max-width: 640px)" srcset="${promo.mobileImage}" width="780" height="560">
      <img src="${promo.image}" alt="${promo.headline} — ${promo.description}" width="2112" height="504" loading="${index === 0 ? 'eager' : 'lazy'}" ${index === 0 ? raw('fetchpriority="high"') : ''}>
    </picture></a>
  </article>`;
}

function messageSlide(message: BannerMessage, index: number, total: number) {
  return html`<article class="hero-slide message-slide promo-${message.tone}" aria-roledescription="slide" aria-label="${index + 1} / ${total}">
    <div class="message-copy">
      <span class="hero-label">${message.label}</span>
      <h2>${message.title}</h2>
      ${message.description ? html`<p>${message.description}</p>` : ''}
      <a class="button" href="${message.href}">${message.action}</a>
    </div>
    <img class="message-art" src="${message.image}" alt="" width="1050" height="700" fetchpriority="low" decoding="async">
  </article>`;
}

function heroCarousel(slides: Html[], promotions: boolean) {
  return html`<section class="hero-carousel${promotions ? ' promo-carousel' : ''}" aria-roledescription="carousel" aria-label="추천 강의 배너" data-carousel>
    <div class="hero-track" data-carousel-track>${slides}</div>
    ${slides.length > 1 ? html`<div class="hero-controls" data-carousel-controls hidden>
      <button type="button" class="hero-toggle" data-carousel-toggle aria-label="자동 넘김 멈춤"><span aria-hidden="true">❚❚</span></button>
      <span class="hero-count" aria-live="polite"><span data-carousel-index>1</span> / ${slides.length}</span>
      <button type="button" data-carousel-prev aria-label="이전 배너">‹</button><button type="button" data-carousel-next aria-label="다음 배너">›</button>
    </div>` : ''}
  </section>`;
}

function quickNav(links: QuickLink[]) {
  return html`<nav class="quick-nav" aria-label="빠른 메뉴">${links.slice(0, quickLinkLimit).map(link => html`<a href="${link.href}">
    <span class="quick-icon qtone-${link.icon}">${icon(link.icon)}</span><span>${link.label}</span></a>`)}</nav>`;
}

function continueLearning(enrollments: CmsEnrollment[]) {
  const active = enrollments.filter(item => canLearn(item) && item.state !== 'completed'
    && !(item.required_count > 0 && item.completed_count >= item.required_count)).slice(0, continueLimit);
  if (!active.length) return '';
  return html`<section class="home-section" aria-labelledby="continue-heading">
    <div class="section-heading"><h2 id="continue-heading">이어서 학습하기</h2><a class="text-link" href="${accountPath}">내 강의 <span aria-hidden="true">›</span></a></div>
    <div class="continue-list">${active.map(item => html`<a class="continue-card" href="${continuePath(item.slug)}">
      <span class="continue-thumb">${courseCover(item)}</span>
      <span class="continue-body"><strong>${item.title}</strong><span class="meta">${progressLabel(item)}</span>${progressBar(item, `${item.title} 학습 진도`)}</span>
      <span class="continue-go">${item.completed_count ? '이어서 학습' : '학습 시작'} <span aria-hidden="true">→</span></span></a>`)}</div>
  </section>`;
}

function varietyFirst(courses: CmsCourse[]) {
  const topics = new Set<string>();
  const first: CmsCourse[] = [];
  const remaining: CmsCourse[] = [];
  for (const course of courses) {
    if (topics.has(course.subject)) remaining.push(course);
    else first.push(course);
    topics.add(course.subject);
  }
  return [...first, ...remaining];
}

function recommendations(ranked: CmsCourse[], newest: CmsCourse[], stats: StatsMap) {
  const recent = newest.filter(course => isNew(stats[course.slug])).slice(0, rankedLimit);
  const popular = varietyFirst(ranked.filter(course => !recent.includes(course))).slice(0, railRow);
  const popularTopics = new Set(popular.map(course => course.subject));
  const fresh = varietyFirst([
    ...recent.filter(course => !popularTopics.has(course.subject)),
    ...recent.filter(course => popularTopics.has(course.subject)),
  ]).slice(0, railRow);
  const mixed: CmsCourse[] = [];
  for (let index = 0; index < railRow; index++) {
    if (popular[index]) mixed.push(popular[index]);
    if (fresh[index]) mixed.push(fresh[index]);
  }
  return [...mixed, ...ranked.filter(course => !mixed.includes(course))].slice(0, rankedLimit);
}

function finder(subjects: { subject: string; count: number }[]) {
  return html`<section class="finder" aria-labelledby="finder-heading"><div>
      <h2 id="finder-heading">나에게 맞는 강의를 찾고 계신가요?</h2><p>관심 주제를 고르면 바로 강의를 모아 보여드려요.</p></div>
    <div class="finder-chips">${subjects.map(item => html`<a class="finder-chip" href="${subjectHref(item.subject)}">${item.subject}<span>${item.count}</span></a>`)}
      <a class="finder-chip all" href="${catalogPath}">전체 강의 보기</a></div>
  </section>`;
}

export function homePage({ courses, stats, mine, reviews, extras = {} }: HomeData) {
  const enrollments = new Map((mine ?? []).map(item => [item.slug, item]));
  const best = bestSlugs(courses, stats);
  const ranked = rankCourses(courses, stats);
  const tile = (course: CmsCourse) =>
    courseTile(course, { stats: stats[course.slug], enrollment: enrollments.get(course.slug), best: best.has(course.slug), returnTo: '/' });
  const subjects = subjectsOf(courses);
  const promotions = (extras.promotions ?? []).flatMap(promo => {
    const course = courses.find(item => item.slug === promo.courseSlug);
    return course ? [{ course, promo }] : [];
  });
  const heroCourses = ranked.slice(0, heroLimit);
  const messages = extras.bannerMessages ?? [];
  const courseSlideCount = promotions.length || heroCourses.length;
  const slideCount = courseSlideCount + messages.length;
  const courseSlides = promotions.length
    ? promotions.map(({ course, promo }, index) => promotionSlide(course, promo, index, slideCount))
    : heroCourses.map((course, index) => heroSlide(course, index, slideCount));
  const slides = [...courseSlides, ...messages.map((message, index) => messageSlide(message, courseSlideCount + index, slideCount))];
  const links: QuickLink[] = [
    { href: catalogPath, label: '전체 강의', icon: 'all' },
    ...subjects.map(item => ({ href: subjectHref(item.subject), label: item.subject, icon: subjectIcon(item.subject) })),
  ];
  const byNewest = [...courses].sort((a, b) => (stats[b.slug]?.createdAt ?? 0) - (stats[a.slug]?.createdAt ?? 0));
  const featured = recommendations(ranked, byNewest, stats);
  const subjectRails = subjects.filter(item => item.count >= subjectRailMinimum).slice(0, subjectRailLimit);
  return html`<h1 class="sr-only">강의 홈</h1>
    ${slides.length ? heroCarousel(slides, Boolean(promotions.length || messages.length)) : ''}
    ${quickNav(links)}
    ${mine ? continueLearning(mine) : ''}
    ${featured.length ? rail('ranked-heading', '지금 추천하는 강의', featured.map(tile),
      { href: catalogPath, label: '전체 강의' }) : ''}
    ${subjects.length > 1 ? finder(subjects) : ''}
    ${subjectRails.map((item, index) => rail(`subject-heading-${index}`, html`<span class="accent">${item.subject}</span> 인기 강의`,
      rankCourses(courses.filter(course => course.subject === item.subject), stats).map(course => tile(course)),
      { href: subjectHref(item.subject), label: '더 보기' }))}
    ${extras.afterRanked ?? ''}
    ${reviewBand(reviews, html`<p>나도 할 수 있을까 고민된다면<br>먼저 배운 수강생들의 이야기를 들어보세요.</p>`)}
    ${byNewest.length > 1 ? rail('newest-heading', '새로 올라온 강의', byNewest.slice(0, rankedLimit).map(tile), { href: catalogPath, label: '전체 강의' }) : ''}
    ${extras.footer ?? ''}`;
}

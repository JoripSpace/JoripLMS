import { html, raw } from 'hono/html';
import type { CmsCourse, CmsEnrollment } from '../src/cms/contracts.ts';
import type { LatestReview } from '../cms/extensions/course-engagement.ts';
import { bestSlugs, courseCover, courseTile, rail, rankCourses, type StatsMap } from './course-ui.ts';
import { reviewBand } from './reviews.ts';
import { accountPath, canLearn, catalogPath, continuePath, coursePath, progressBar, progressLabel, type Html } from './views.ts';

export type QuickLink = { href: string; label: string; icon: IconName };
// Banner images carry their own copy, so `headline` and `description` are only read out as the image description.
type Promotion = {
  courseSlug: string; image: string; mobileImage: string; tone: 'blue' | 'oat' | 'lavender' | 'teal'; description: string; headline: string;
  href?: string;
};
type BannerMessage = { label: string; title: string; description?: string; href: string; action: string };
export type HomeExtras = {
  bannerMessages?: BannerMessage[]; promotions?: Promotion[]; links?: QuickLink[]; afterRanked?: Html; footer?: Html;
};
export type HomeData = {
  courses: CmsCourse[]; stats: StatsMap; mine: CmsEnrollment[] | null; reviews: LatestReview[]; extras?: HomeExtras;
};

const heroLimit = 5;
const rankedLimit = 8;
const subjectRailLimit = 3;
const subjectRailMinimum = 2;
const continueLimit = 3;
const quickLinkLimit = 10;
const rankingLimit = 8;
const rankingMinimum = 4;
const railRow = 4;

const icons = {
  all: '<path d="M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z"/>',
  design: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.7-1.3-.7-2.1 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.4"/><circle cx="10.5" cy="7" r="1.4"/><circle cx="15" cy="7.5" r="1.4"/>',
  code: '<path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15"/>',
  data: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  ai: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M6.3 17.7l2.1-2.1M15.6 8.4l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
  career: '<path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5 3.5-5 3.5z"/>',
  heart: '<path d="M12 20.3 4.7 13.2a4.9 4.9 0 0 1 7-7l.3.3.3-.3a4.9 4.9 0 0 1 7 7z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3zM14 4v16"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  guide: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
} as const;
export type IconName = keyof typeof icons;

const icon = (name: IconName) => raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`);

function subjectIcon(subject: string): IconName {
  if (/디자인|design|ux|ui/i.test(subject)) return 'design';
  if (/개발|코딩|웹|code|dev/i.test(subject)) return 'code';
  if (/데이터|업무|분석|data|엑셀/i.test(subject)) return 'data';
  if (/ai|인공지능/i.test(subject)) return 'ai';
  if (/커리어|취업|career/i.test(subject)) return 'career';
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
  return html`<article class="hero-slide message-slide promo-blue" aria-roledescription="slide" aria-label="${index + 1} / ${total}">
    <div class="message-copy">
      <span class="hero-label">${message.label}</span>
      <h2>${message.title}</h2>
      ${message.description ? html`<p>${message.description}</p>` : ''}
      <a class="button" href="${message.href}">${message.action}</a>
    </div>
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
  return html`<nav class="quick-nav" aria-label="빠른 메뉴">${links.slice(0, quickLinkLimit).map((link, index) => html`<a href="${link.href}">
    <span class="quick-icon tone-${index % 6}">${icon(link.icon)}</span><span>${link.label}</span></a>`)}</nav>`;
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

function ranking(courses: CmsCourse[], stats: StatsMap) {
  // Only rank by learner volume once enough courses have reviews; otherwise the list would just repeat the catalogue order.
  const top = courses.filter(course => (stats[course.slug]?.reviewCount ?? 0) > 0)
    .sort((a, b) => (stats[b.slug]?.reviewCount ?? 0) - (stats[a.slug]?.reviewCount ?? 0)).slice(0, rankingLimit);
  if (top.length < rankingMinimum) return '';
  return html`<section class="home-section" aria-labelledby="ranking-heading">
    <div class="section-heading"><h2 id="ranking-heading">수강생이 많이 찾는 <span class="accent">TOP ${top.length}</span></h2>
      <a class="text-link" href="${catalogPath}">전체 강의 <span aria-hidden="true">›</span></a></div>
    <ol class="ranking">${top.map((course, index) => html`<li><a href="${coursePath(course.slug)}">
      <span class="ranking-no">${index + 1}</span>${courseCover(course)}
      <span class="ranking-text"><strong>${course.title}</strong><span>${[course.subject, course.instructor].filter(Boolean).join(' · ')}</span></span></a></li>`)}</ol>
  </section>`;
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
  const tile = (course: CmsCourse, rank?: number) =>
    courseTile(course, { stats: stats[course.slug], enrollment: enrollments.get(course.slug), best: best.has(course.slug), rank, returnTo: '/' });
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
    { href: accountPath, label: '내 강의', icon: 'play' },
    { href: `${accountPath}#wishlist`, label: '찜한 강의', icon: 'heart' },
    ...(reviews.length ? [{ href: '#home-reviews', label: '수강 후기', icon: 'star' as const }] : []),
    ...(extras.links ?? []),
  ];
  // The first row of the popular rail is left out of the newest rail so the page does not open both with the same courses.
  const featured = new Set(ranked.slice(0, railRow).map(course => course.slug));
  const byNewest = [...courses].sort((a, b) => (stats[b.slug]?.createdAt ?? 0) - (stats[a.slug]?.createdAt ?? 0));
  const fresh = byNewest.filter(course => !featured.has(course.slug));
  const newest = fresh.length >= railRow ? fresh : byNewest;
  const subjectRails = subjects.filter(item => item.count >= subjectRailMinimum).slice(0, subjectRailLimit);
  return html`<h1 class="sr-only">강의 홈</h1>
    ${slides.length ? heroCarousel(slides, Boolean(promotions.length || messages.length)) : ''}
    ${quickNav(links)}
    ${mine ? continueLearning(mine) : ''}
    ${ranked.length ? rail('ranked-heading', '지금 가장 주목받는 강의', ranked.slice(0, rankedLimit).map((course, index) => tile(course, index + 1)),
      { href: catalogPath, label: '전체 강의' }) : ''}
    ${subjects.length > 1 ? finder(subjects) : ''}
    ${ranking(courses, stats)}
    ${subjectRails.map((item, index) => rail(`subject-heading-${index}`, html`<span class="accent">${item.subject}</span> 인기 강의`,
      rankCourses(courses.filter(course => course.subject === item.subject), stats).map(course => tile(course)),
      { href: subjectHref(item.subject), label: '더 보기' }))}
    ${extras.afterRanked ?? ''}
    ${reviewBand(reviews, html`<p>나도 할 수 있을까 고민된다면<br>먼저 배운 수강생들의 이야기를 들어보세요.</p>`)}
    ${newest.length > 1 ? rail('newest-heading', '새로 올라온 강의', newest.slice(0, rankedLimit).map(course => tile(course)), { href: catalogPath, label: '전체 강의' }) : ''}
    ${extras.footer ?? ''}`;
}

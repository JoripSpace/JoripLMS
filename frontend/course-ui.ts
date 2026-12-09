import { html, raw } from 'hono/html';
import type { CmsCourse, CmsEnrollment } from '../src/cms/contracts.ts';
import type { CourseStats } from '../cms/extensions/course-engagement.ts';
import { demoImageUrl } from './demo-images.ts';
import { coursePath, type Html } from './views.ts';

export type StatsMap = Record<string, CourseStats>;
type CoverCourse = Pick<CmsCourse, 'image_key' | 'slug'> & Partial<Pick<CmsCourse, 'title' | 'subject' | 'level'>>;
export type TileOptions = { stats?: CourseStats; enrollment?: CmsEnrollment; rank?: number; best?: boolean; returnTo?: string };

const newCourseWindow = 30 * 24 * 60 * 60 * 1000;
const bestMinimumReviews = 3;
const bestMinimumRating = 4.5;
const bestLimit = 3;
const toneCount = 6;
const coverKey = /^site\/[a-z0-9/_-]+\.(?:jpe?g|png|webp|gif)$/i;
const statusLabel: Record<string, string> = { completed: '수료', expired: '기간 만료', scheduled: '수강 예정' };

const heart = raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.7 13.2a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.3.3.3-.3a4.9 4.9 0 0 1 7 7z"/></svg>');
const star = raw('<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 1.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"/></svg>');

// A stable palette per slug keeps generated covers and banners from changing between visits.
export function toneFor(value: string) {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % toneCount;
}

export function courseCover(course: CoverCourse, eager = false) {
  const key = course.image_key ?? '';
  if (coverKey.test(key)) {
    return html`<img class="cover" src=${demoImageUrl(key) ?? `/media/${key}`} alt="" loading="${eager ? 'eager' : 'lazy'}">`;
  }
  const label = [course.subject, course.level].filter(Boolean).join(' · ');
  return html`<div class="cover type-cover tone-${toneFor(course.slug)}" aria-hidden="true">
    ${label ? html`<span class="type-chip">${label}</span>` : ''}<strong>${course.title ?? ''}</strong><i></i><i></i></div>`;
}

export function stars(rating: number, label = true) {
  const filled = Math.round(rating);
  return html`<span class="stars" ${label ? raw(`role="img" aria-label="5점 만점에 ${rating.toFixed(1)}점"`) : raw('aria-hidden="true"')}>
    ${[1, 2, 3, 4, 5].map(index => html`<span class="${index <= filled ? 'on' : ''}">${star}</span>`)}</span>`;
}

export function ratingLine(stats?: CourseStats) {
  if (!stats?.reviewCount || stats.rating === null) return html`<span class="tile-rating is-empty">첫 후기를 기다려요</span>`;
  return html`<span class="tile-rating">${star}<strong>${stats.rating.toFixed(1)}</strong><span>(${stats.reviewCount.toLocaleString('ko-KR')})</span></span>`;
}

export function isNew(stats?: CourseStats, now = Date.now()) {
  return Boolean(stats && stats.createdAt > now - newCourseWindow);
}

export function popularity(stats?: CourseStats) {
  if (!stats) return 0;
  return (stats.rating ?? 0) * Math.log1p(stats.reviewCount) + stats.wishlistCount * 0.3;
}

export function rankCourses<T extends Pick<CmsCourse, 'slug'>>(courses: T[], stats: StatsMap) {
  return [...courses].sort((a, b) => popularity(stats[b.slug]) - popularity(stats[a.slug])
    || (stats[b.slug]?.createdAt ?? 0) - (stats[a.slug]?.createdAt ?? 0));
}

export function bestSlugs(courses: Pick<CmsCourse, 'slug'>[], stats: StatsMap) {
  return new Set(rankCourses(courses, stats)
    .filter(course => (stats[course.slug]?.reviewCount ?? 0) >= bestMinimumReviews && (stats[course.slug]?.rating ?? 0) >= bestMinimumRating)
    .slice(0, bestLimit).map(course => course.slug));
}

export function price(course: Pick<CmsCourse, 'access_type' | 'price_label'>) {
  return course.access_type === 'free' ? '무료' : course.price_label || '수강권 필요';
}

const won = (value: number) => `${value.toLocaleString('ko-KR')}원`;
const installmentMonths = 12;

// A list price above the sale price turns the plain label into a discount line.
export function discountOf(course: Pick<CmsCourse, 'access_type'>, stats?: CourseStats) {
  const sale = stats?.salePrice ?? null;
  const list = stats?.listPrice ?? null;
  if (course.access_type === 'free' || sale === null || list === null || list <= sale || sale <= 0) return null;
  const percent = Math.round((1 - sale / list) * 100);
  if (percent < 1) return null;
  return { sale, list, percent, monthly: Math.ceil(sale / installmentMonths / 10) * 10, months: installmentMonths };
}

export function priceLine(course: Pick<CmsCourse, 'access_type' | 'price_label'>, stats?: CourseStats) {
  const discount = discountOf(course, stats);
  if (!discount) return html`<strong class="tile-price${course.access_type === 'free' ? ' is-free' : ''}">${price(course)}</strong>`;
  return html`<span class="tile-sale"><em><span class="sr-only">할인율 </span>${discount.percent}%</em><strong class="tile-price">${won(discount.sale)}</strong><s><span class="sr-only">정가 </span>${won(discount.list)}</s></span>`;
}

function chips(course: CmsCourse, options: TileOptions) {
  const items = [
    options.best ? html`<span class="chip chip-best">BEST</span>` : '',
    isNew(options.stats) ? html`<span class="chip chip-new">NEW</span>` : '',
    course.level ? html`<span class="chip">${course.level}</span>` : '',
    typeof course.lesson_count === 'number' && course.lesson_count > 0 ? html`<span class="chip">${course.lesson_count}차시</span>` : '',
  ];
  return html`<div class="chips">${items}</div>`;
}

function enrollmentBadge(enrollment?: CmsEnrollment) {
  if (!enrollment || enrollment.state === 'cancelled') return '';
  const percent = enrollment.required_count ? Math.round(enrollment.completed_count / enrollment.required_count * 100) : 0;
  const label = enrollment.state === 'active' ? `수강 중 · ${percent}%` : statusLabel[enrollment.state] ?? '';
  return label ? html`<span class="badge state-${enrollment.state}">${label}</span>` : '';
}

export function wishlistButton(slug: string, stats: CourseStats | undefined, returnTo: string, variant: 'icon' | 'wide' = 'icon') {
  const on = Boolean(stats?.wishlisted);
  const count = stats?.wishlistCount ?? 0;
  return html`<form class="wish-form wish-${variant}" method="post" action="${coursePath(slug)}/wishlist" data-wishlist>
    <input type="hidden" name="wishlisted" value="${on ? '0' : '1'}"><input type="hidden" name="returnTo" value="${returnTo}">
    <button class="wish-button" aria-pressed="${on ? 'true' : 'false'}" aria-label="${on ? '찜 해제' : '찜하기'}">${heart}${variant === 'wide'
      ? html`<span class="wish-text">${on ? '찜한 강의' : '찜하기'}</span><span class="wish-count" data-wish-count>${count}</span>` : ''}</button>
  </form>`;
}

// Covers carry their own marketing copy, so the tile keeps every piece of text below the image.
export function courseTile(course: CmsCourse, options: TileOptions = {}) {
  const href = coursePath(course.slug);
  return html`<article class="card course-tile">
    <div class="cover-frame">${courseCover(course)}${enrollmentBadge(options.enrollment)}
      ${wishlistButton(course.slug, options.stats, options.returnTo ?? '/')}</div>
    <div class="card-body">
      <h3 class="tile-title">${options.rank ? html`<span class="rank">${options.rank}</span>` : ''}<a class="tile-link" href="${href}">${course.title}</a></h3>
      <div class="tile-meta">${ratingLine(options.stats)}<span class="tile-instructor">${course.instructor}</span></div>
      <div class="tile-foot">${priceLine(course, options.stats)}${chips(course, options)}</div>
    </div>
  </article>`;
}

export function rail(id: string, title: Html | string, tiles: Html[], more?: { href: string; label: string }) {
  return html`<section class="home-section rail-section" aria-labelledby="${id}">
    <div class="section-heading"><h2 id="${id}">${title}</h2>
      <div class="rail-tools">${more ? html`<a class="text-link" href="${more.href}">${more.label} <span aria-hidden="true">›</span></a>` : ''}
        <button class="rail-button" type="button" data-rail-prev aria-label="이전 강의" hidden>‹</button>
        <button class="rail-button" type="button" data-rail-next aria-label="다음 강의" hidden>›</button></div></div>
    <div class="rail" data-rail>${tiles}</div>
  </section>`;
}

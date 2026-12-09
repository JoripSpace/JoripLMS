import { html, raw } from 'hono/html';
import type { CourseReview, LatestReview, ReviewPage } from '../cms/extensions/course-engagement.ts';
import { stars } from './course-ui.ts';
import type { ReviewNotice } from './engagement.ts';
import { coursePath, pager, type Html } from './views.ts';

const date = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' });
const noticeText: Record<ReviewNotice, string> = {
  saved: '후기를 저장했습니다. 소중한 의견 감사합니다.',
  deleted: '후기를 삭제했습니다.',
  invalid: '별점을 고르고 후기를 10자 이상 1,000자 이하로 입력해 주세요.',
  forbidden: '수강 기간 중인 강의에만 후기를 남길 수 있습니다.',
  limited: '잠시 후 다시 시도해 주세요.',
  failed: '후기를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.',
};

export type ReviewContext = { slug: string; page: number; totalPages: number; signedIn: boolean; samplePreview: boolean; loginHref: string; notice?: ReviewNotice };

function reviewItem(review: CourseReview) {
  return html`<li class="review-item"><div class="review-head">${stars(review.rating)}<strong>${review.author}</strong>
    <time datetime="${new Date(review.createdAt).toISOString()}">${date.format(review.createdAt)}</time>${review.mine ? html`<span class="chip">내 후기</span>` : ''}</div>
    <p>${review.body}</p>
    ${review.reply ? html`<div class="review-reply"><strong>운영자 답글</strong><time datetime="${new Date(review.reply.at).toISOString()}">${date.format(review.reply.at)}</time><p>${review.reply.body}</p></div>` : ''}</li>`;
}

function reviewForm(slug: string, mine: CourseReview | null) {
  const rating = mine?.rating ?? 0;
  return html`<form class="review-form" method="post" action="${coursePath(slug)}/reviews">
    <fieldset class="star-input"><legend>별점</legend><div class="star-options">
      ${[5, 4, 3, 2, 1].map(score => html`<input type="radio" id="rating-${score}" name="rating" value="${score}"${score === rating ? raw(' checked') : ''} required>
        <label for="rating-${score}" title="${score}점"><span class="sr-only">${score}점</span>★</label>`)}
    </div></fieldset>
    <label class="review-label" for="review-body">${mine ? '내 후기 수정' : '수강 후기'}</label>
    <textarea id="review-body" name="body" rows="4" minlength="10" maxlength="1000" required placeholder="강의에서 도움이 된 점을 10자 이상 남겨 주세요.">${mine?.body ?? ''}</textarea>
    <div class="review-actions"><button class="button">${mine ? '후기 수정' : '후기 등록'}</button></div>
  </form>
  ${mine ? html`<form method="post" action="${coursePath(slug)}/reviews/delete" class="review-delete"><button class="plain-button">내 후기 삭제</button></form>` : ''}`;
}

function writeArea(data: ReviewPage, context: ReviewContext) {
  if (context.samplePreview) return html`<p class="notice">체험 계정에서는 후기를 작성할 수 없습니다. 다른 수강생의 후기를 둘러보세요.</p>`;
  if (!context.signedIn) return html`<p class="notice">수강생만 후기를 남길 수 있습니다. <a class="text-link" href="${context.loginHref}">로그인</a></p>`;
  if (!data.canReview) return html`<p class="notice">수강을 시작하면 후기를 남길 수 있습니다.</p>`;
  return reviewForm(context.slug, data.mine);
}

export function reviewSection(data: ReviewPage | null, context: ReviewContext) {
  if (!data) return '';
  const { average, count, distribution } = data.summary;
  return html`<section class="detail-panel reviews" id="reviews" aria-labelledby="reviews-heading">
    <div class="section-heading"><h2 id="reviews-heading">수강 후기</h2><span class="meta">${count.toLocaleString('ko-KR')}개</span></div>
    ${context.notice ? html`<p class="notice" role="status">${noticeText[context.notice]}</p>` : ''}
    ${count && average !== null ? html`<div class="review-summary"><div class="review-score"><strong>${average.toFixed(1)}</strong>${stars(average)}
        <span>${count.toLocaleString('ko-KR')}개 후기</span></div>
      <dl class="distribution">${[5, 4, 3, 2, 1].map(score => html`<div><dt>${score}점</dt>
        <dd><meter min="0" max="${count}" value="${distribution[score - 1]}"></meter><span>${distribution[score - 1]}</span></dd></div>`)}</dl></div>`
      : html`<p class="meta">아직 등록된 후기가 없습니다. 첫 후기를 남겨 주세요.</p>`}
    ${writeArea(data, context)}
    ${data.reviews.length ? html`<ul class="review-list">${data.reviews.map(reviewItem)}</ul>` : ''}
    ${pager(context.page, context.totalPages, page => `${coursePath(context.slug)}?reviews=${page}#reviews`)}
  </section>`;
}

// Enough cards per set that one set is wider than the screen, so the loop never shows a gap.
const marqueeMinimum = 8;

function reviewCard(review: LatestReview, hidden: boolean) {
  return html`<a class="review-card" href="${coursePath(review.courseSlug)}#reviews"${hidden ? raw(' aria-hidden="true" tabindex="-1"') : ''}>
      <strong class="review-course">${review.courseTitle}</strong><p>${review.body}</p>
      <span class="review-by">${stars(review.rating)}<span>${review.author}</span><span class="review-go" aria-hidden="true">→</span></span>
    </a>`;
}

// The set is rendered twice and the track slides by exactly one set, so the loop is seamless.
// Only the first copy of each review is exposed to assistive technology and keyboard focus.
export function reviewBand(reviews: LatestReview[], intro: Html) {
  if (!reviews.length) return '';
  const repeats = Math.ceil(marqueeMinimum / reviews.length);
  const set = Array.from({ length: repeats }, () => reviews).flat();
  return html`<section class="review-band" aria-labelledby="home-reviews"><div class="review-band-intro">
      <h2 id="home-reviews">수강생 후기</h2>${intro}</div>
    <div class="review-marquee" data-marquee><div class="review-track">
      <div class="review-set">${set.map((review, index) => reviewCard(review, index >= reviews.length))}</div>
      <div class="review-set" aria-hidden="true">${set.map(review => reviewCard(review, true))}</div>
    </div></div>
  </section>`;
}

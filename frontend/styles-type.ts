// Typography and density layer, loaded last. One typeface (SUIT), a compact scale and consistent rhythm
// for the header, home, catalogue, course detail and footer.
//
// Scale: 11 legal · 12 caption · 13 meta · 14 body small · 15 body/card title · 16 emphasis · 18 sub heading · 20 section · 26 page.
import { demoFontUrl } from './demo-images.ts';

export const typeStyles = `
@font-face {
  font-family: "SUIT Variable";
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url("${demoFontUrl}") format("woff2-variations");
}
:root {
  --fs-11: 11px; --fs-15: 15px; --fs-26: 26px;
  font-family: "SUIT Variable", SUIT, Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif;
  font-size: var(--fs-15);
  line-height: 1.55;
  letter-spacing: -.012em;
  font-feature-settings: "tnum" 1;
  text-rendering: optimizeLegibility;
}
h1, h2, h3 { letter-spacing: -.03em; line-height: 1.32; }
h1 { font-size: var(--fs-26); font-weight: 800; margin-bottom: 1.1rem; }
h2 { font-size: var(--fs-20); }
h3 { font-size: var(--fs-16); }
.button { min-height: 44px; padding: .55rem 1.05rem; font-size: var(--fs-15); letter-spacing: -.015em; }
input { min-height: 42px; font-size: var(--fs-14); }
.filter-field { font-size: var(--fs-13); }
.filter-field select { min-height: 42px; font-size: var(--fs-14); }
.meta { font-size: var(--fs-13); }
.text-link { font-weight: 600; }

/* Header */
.demo-strip { min-height: 36px; padding-block: .35rem; font-size: var(--fs-13); }
.demo-strip b { font-size: var(--fs-11); }
.topbar { min-height: 60px; gap: clamp(1rem, 3vw, 2.25rem); }
.brand { gap: .45rem; font-size: var(--fs-18); letter-spacing: -.035em; }
.brand-mark { width: 26px; height: 26px; }
.topbar nav { gap: clamp(.7rem, 2.2vw, 1.6rem); }
.topbar nav a { font-size: var(--fs-15); font-weight: 600; letter-spacing: -.02em; }
.topbar nav a[aria-current="page"] { font-weight: 700; }
.top-search { flex-basis: 320px; }
.top-search input { min-height: 38px; padding-inline: .9rem; font-size: var(--fs-14); }
.top-actions { gap: .9rem; }
.topbar .account { min-height: 36px; padding: 0 .85rem; font-size: var(--fs-14); font-weight: 600; }
.cart-link { color: var(--ink); font-size: var(--fs-14); font-weight: 600; }
.wrap { padding-top: clamp(1.25rem, 2.4vw, 1.75rem); padding-bottom: 4.5rem; }

/* Home */
.promo-slide { min-height: clamp(220px, 22vw, 272px); }
.promo-slide h2 { margin-bottom: .45rem; font-size: clamp(1.4rem, 2.5vw, 2rem); font-weight: 800; letter-spacing: -.04em; line-height: 1.25; }
.promo-slide p { margin-bottom: .9rem; font-size: var(--fs-15); }
.promo-slide .hero-cta { min-height: 36px; padding: 0 .9rem; border-radius: var(--r-pill); background: rgba(21, 34, 51, .92); color: #fff; font-size: var(--fs-13); font-weight: 700; }
.promo-slide .hero-cta:hover { background: #152233; text-decoration: none; }
.hero-controls { right: .9rem; bottom: .9rem; font-size: var(--fs-12); }
.hero-controls button { width: 26px; height: 26px; font-size: var(--fs-14); }
.quick-nav { gap: .5rem .25rem; margin-top: 1.6rem; }
.quick-nav a { gap: .45rem; font-size: var(--fs-13); font-weight: 600; letter-spacing: -.02em; }
.quick-icon { width: 56px; height: 56px; border-radius: 20px; }
.quick-icon svg { width: 25px; height: 25px; stroke-width: 2; }
.home-section, .home-columns, .home-links { margin-top: clamp(2.25rem, 4vw, 3.25rem); }
.home-section .section-heading, .rail-section .section-heading, .home-columns .section-heading { align-items: center; margin-bottom: .9rem; }
.home-section .section-heading h2, .rail-section .section-heading h2, .home-columns .section-heading h2 { font-size: var(--fs-20); font-weight: 800; letter-spacing: -.035em; }
.home-section .section-heading a, .home-columns .section-heading a, .rail-tools .text-link { color: var(--muted); font-size: var(--fs-13); font-weight: 600; }
.home-section .section-heading a:hover, .home-columns .section-heading a:hover, .rail-tools .text-link:hover { color: var(--blue-hover); }
.rail-button { width: 30px; height: 30px; font-size: var(--fs-16); }
.rail { gap: 1rem; grid-auto-columns: calc((100% - 3rem) / 4); }

/* Course tiles */
.course-tile .card-body { gap: .35rem; padding: .7rem .05rem 0; }
.tile-title { gap: .45rem; font-size: var(--fs-15); font-weight: 600; line-height: 1.47; letter-spacing: -.025em; }
.tile-link { min-height: 2.94em; }
.tile-meta { gap: .4rem; font-size: var(--fs-13); line-height: 1.35; }
.tile-meta > * + *::before { margin-right: .4rem; }
.tile-instructor, .tile-rating.is-empty { font-size: var(--fs-13); }
.tile-rating svg { width: 13px; height: 13px; }
.tile-rating strong { font-weight: 700; }
.tile-foot { gap: .3rem .45rem; padding-top: .05rem; }
.tile-price { font-size: var(--fs-15); font-weight: 800; letter-spacing: -.02em; }
.chip { height: 19px; padding: 0 5px; font-size: var(--fs-11); font-weight: 700; letter-spacing: 0; }
.tile-grid { gap: 2rem 1rem; }
.wish-icon { margin: .45rem; }
.wish-icon .wish-button { width: 32px; height: 32px; }
.wish-icon .wish-button svg { width: 18px; height: 18px; }

.finder { padding: 1.25rem 1.6rem; }
.finder h2 { margin-bottom: .2rem; font-size: var(--fs-18); font-weight: 800; }
.finder p { font-size: var(--fs-14); }
.finder-chip { height: 36px; padding: 0 .85rem; font-size: var(--fs-13); }
.finder-chip span { font-size: var(--fs-12); }
.home-pass { padding: 1.6rem 2rem; border-radius: var(--r-md); }
.home-pass h2 { margin-bottom: .35rem; font-size: var(--fs-20); font-weight: 800; }
.home-pass p { font-size: var(--fs-14); }
.home-pass strong { font-size: var(--fs-18); }
.home-pass .hero-label { margin-bottom: .6rem; font-size: var(--fs-11); }
.review-band-intro h2 { font-size: var(--fs-20); font-weight: 800; }
.review-band-intro p { font-size: var(--fs-14); }
.review-card { gap: .5rem; padding: 1.05rem 1.1rem; }
.review-course { font-size: var(--fs-15); letter-spacing: -.025em; }
.review-card p { font-size: var(--fs-14); line-height: 1.6; }
.review-by { font-size: var(--fs-13); }
.review-go { width: 26px; height: 26px; }
.post-list a, .order-line { padding: .72rem .1rem; }
.post-list strong { font-size: var(--fs-14); font-weight: 600; letter-spacing: -.02em; }
.post-list small { font-size: var(--fs-13); }
.post-list time { font-size: var(--fs-12); }
.home-links { padding: .2rem .5rem; }
.home-links a { font-size: var(--fs-14); }
.float-help { padding: .65rem 1rem; font-size: var(--fs-13); }

/* Catalogue */
.catalog-title { margin-bottom: 1rem; }
.subject-tabs { gap: .4rem; margin: -.2rem 0 1.5rem; }
.subject-tabs a { height: 36px; padding: 0 .9rem; font-size: var(--fs-13); }
.results-heading h2 { font-size: var(--fs-18); font-weight: 800; }
.results-heading span { font-size: var(--fs-13); }
.catalog-controls { gap: .5rem .6rem; margin-bottom: 1.4rem; }
.catalog-controls .button { min-height: 42px; font-size: var(--fs-14); }
.pager a, .pager .current { min-width: 36px; min-height: 36px; font-size: var(--fs-14); }

/* Course detail */
.crumbs { margin-bottom: .85rem; font-size: var(--fs-13); }
.detail-head { margin-top: 1.25rem; }
.detail-labels span { height: 22px; padding: 0 .5rem; font-size: var(--fs-12); }
.detail-store h1 { margin-bottom: .5rem; font-size: clamp(1.375rem, 2.2vw, 1.75rem); letter-spacing: -.04em; }
.detail-lead { margin-bottom: .8rem; font-size: var(--fs-15); }
.detail-store .detail-summary { font-size: var(--fs-14); }
.detail-facts { margin: 1.35rem 0 1.6rem; padding: 1rem .4rem; }
.detail-facts svg { width: 20px; height: 20px; }
.detail-facts span { font-size: var(--fs-12); }
.detail-facts strong { font-size: var(--fs-15); }
.detail-store .detail-tabs { gap: 1.6rem; margin-bottom: 1.4rem; }
.detail-tabs a { padding: .75rem .1rem; font-size: var(--fs-15); letter-spacing: -.02em; }
.detail-tabs small { font-size: var(--fs-13); }
.detail-store .section-heading h2 { font-size: var(--fs-20); font-weight: 800; letter-spacing: -.035em; }
.detail-store .prose { font-size: var(--fs-15); line-height: 1.75; }
.detail-store .prose h2 { font-size: var(--fs-18); }
.detail-store .detail-panel + .detail-panel, .detail-store .detail-panel + .reviews, .detail-store .reviews + .detail-panel { margin-top: 2.75rem; }
.audience-list { gap: .5rem; }
.audience-list li { padding: .8rem 1rem .8rem 2.7rem; font-size: var(--fs-14); }
.audience-list li::before { left: .9rem; width: 18px; height: 18px; margin-top: -9px; background-size: 18px; }
.curriculum-part summary { padding: .85rem 1rem; }
.curriculum-part summary strong { font-size: var(--fs-15); }
.part-label { font-size: var(--fs-12); }
.part-meta { font-size: var(--fs-13); }
.part-lessons a, .part-lessons li > div { padding: .6rem .55rem; font-size: var(--fs-14); }
.lesson-no, .lesson-time { font-size: var(--fs-12); }
.preview-tag { height: 19px; font-size: var(--fs-11); }
.instructor-card { grid-template-columns: 72px minmax(0, 1fr); gap: 1rem; padding: 1.1rem; }
.instructor-photo { width: 72px; height: 72px; }
.instructor-card strong { font-size: var(--fs-16); }
.instructor-card small { font-size: var(--fs-12); }
.instructor-card p { font-size: var(--fs-14); }
.review-summary { padding: 1.15rem 1.4rem; }
.review-score strong { font-size: 2.1rem; }
.review-score .stars svg { width: 1rem; height: 1rem; }
.review-head { font-size: var(--fs-13); }
.review-item { padding: .9rem 0; }
.review-item p { font-size: var(--fs-14); line-height: 1.65; }
.review-reply { font-size: var(--fs-13); }
.reviews .notice { font-size: var(--fs-13); }
.detail-faq summary { padding: .95rem .2rem; font-size: var(--fs-15); }
.detail-faq p { font-size: var(--fs-14); }
.side-card { gap: .8rem; padding: 1.25rem; border-radius: var(--r-md); }
.side-title { font-size: var(--fs-13); }
.detail-store .detail-side .price { font-size: 1.6rem; }
.side-benefits { gap: .4rem; padding: .8rem 0; font-size: var(--fs-14); }
.side-card .button { min-height: 48px; font-size: var(--fs-15); }
.wish-wide .wish-button { min-height: 44px; font-size: var(--fs-14); }
.wish-button svg { width: 19px; height: 19px; }
.mobile-cta strong { font-size: var(--fs-16); }

/* Footer */
.site-footer-full .footer-inner { gap: 1.75rem clamp(1.5rem, 5vw, 4rem); padding-block: 2.5rem 1.75rem; }
.footer-brand { gap: .45rem; font-size: var(--fs-16); letter-spacing: -.035em; }
.footer-brand .brand-mark { width: 24px; height: 24px; }
.footer-about p { margin: .75rem 0 1rem; font-size: var(--fs-13); line-height: 1.65; }
.footer-support { gap: .25rem .9rem; font-size: var(--fs-13); }
.site-footer nav, .site-footer .footer-menu { font-size: var(--fs-13); }
.footer-menu div { gap: .55rem; }
.footer-menu h2 { margin-bottom: .2rem; font-size: var(--fs-13); font-weight: 700; letter-spacing: -.02em; }
.footer-legal { gap: .25rem; padding-top: 1.25rem; font-size: var(--fs-12); }
.footer-legal p:first-child { gap: 1.1rem; font-size: var(--fs-13); }

/* Home */
.page-home {
  --ink: #0a1225;
  --title: var(--ink);
  --muted: #43516a;
  --subtle: #56637a;
  --blue: #1748ed;
  --blue-hover: #1039c5;
  --line: #d7dfeb;
  --surface: #f4f7fb;
  color: var(--ink);
}
.page-home .demo-strip { background: var(--ink); color: #fff; }
.page-home .demo-strip b { background: var(--blue); }
.page-home .demo-strip a { color: #dbe5ff; }
.page-home .demo-strip a:focus-visible { outline-color: #fff; }
.page-home .topbar nav a, .page-home .quick-nav a { font-weight: 700; }
.page-home .top-search input { border-color: var(--line); background: #fff; }
.page-home .top-search input:focus { border-color: var(--blue); }
.page-home .topbar .account { border-color: var(--blue); background: var(--blue); color: #fff; }
.page-home .topbar .account:hover { border-color: var(--blue-hover); background: var(--blue-hover); }
.page-home .quick-icon { border: 1px solid var(--line); border-radius: var(--r-md); background: #fff; color: var(--blue); }
.page-home .quick-nav a:first-child .quick-icon { border-color: var(--blue); background: var(--blue); color: #fff; }
.page-home .quick-nav a:hover .quick-icon { border-color: var(--blue); }
.page-home .promo-carousel .hero-controls { border: 1px solid var(--line); background: #fff; color: var(--ink); }
.page-home .hero-slide.message-slide { background: var(--ink); color: #fff; }
.page-home .message-slide p { color: #e3ebfa; }
.page-home .message-copy a:focus-visible { outline-color: #fff; }
.page-home :is(.home-section, .home-columns) .section-heading h2 { font-size: var(--fs-24); font-weight: 850; }
.page-home :is(.home-section, .home-columns) .section-heading .text-link { color: var(--blue); font-weight: 750; }
.page-home .tile-title { font-size: var(--fs-16); font-weight: 750; }
.page-home .tile-price { font-size: var(--fs-16); }
.page-home .chip-best { background: #e8efff; color: #1642bf; }
.page-home .chip-new { background: #ffe9ed; color: #a92646; }
.page-home .finder { border: 1px solid var(--line); border-left: 4px solid var(--blue); background: #fff; }

@media (max-width: 1020px) {
  .rail { grid-auto-columns: calc((100% - 2rem) / 3); }
}
@media (max-width: 840px) {
  .rail { grid-auto-columns: calc((100% - 1rem) / 2.3); }
}
@media (max-width: 540px) {
  :root { --fs-26: 22px; }
  .topbar { min-height: 54px; }
  .brand { font-size: var(--fs-16); }
  .topbar nav a { font-size: var(--fs-13); }
  .demo-strip { font-size: var(--fs-12); }
  .rail { grid-auto-columns: 68%; }
  .tile-title { font-size: var(--fs-14); }
  .tile-price { font-size: var(--fs-14); }
  .quick-icon { width: 48px; height: 48px; border-radius: 16px; }
  .quick-nav a { font-size: var(--fs-12); }
  .home-section .section-heading h2, .rail-section .section-heading h2, .home-columns .section-heading h2, .detail-store .section-heading h2 { font-size: var(--fs-18); }
  .promo-slide h2 { font-size: clamp(1.1rem, 5.6vw, 1.35rem); }
  .promo-slide p { font-size: var(--fs-13); }
  .instructor-card { grid-template-columns: 56px minmax(0, 1fr); }
  .instructor-photo { width: 56px; height: 56px; }
  .site-footer-full .footer-inner { padding-block: 2rem 5rem; }
}
`;

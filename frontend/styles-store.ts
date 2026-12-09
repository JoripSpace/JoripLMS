// Course detail storefront and the home ranking, strip and story sections, layered after the showcase styles.
export const storeStyles = `
.detail-store { grid-template-columns: minmax(0, 1fr) 340px; gap: clamp(1.5rem, 4vw, 3.5rem); }
.detail-cover { overflow: hidden; border-radius: var(--r-md); background: var(--surface); }
.detail-cover .cover { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
.detail-head { margin-top: 1.5rem; }
.detail-labels { display: flex; flex-wrap: wrap; gap: .35rem; margin-bottom: .6rem; }
.detail-labels span { display: inline-flex; align-items: center; height: 24px; padding: 0 .55rem; border-radius: var(--r-xs); background: var(--ice); color: var(--blue-hover); font-size: var(--fs-13); font-weight: 700; }
.detail-labels span + span { background: var(--surface); color: var(--muted); }
.detail-store h1 { margin: 0 0 .55rem; font-size: clamp(1.5rem, 2.6vw, 2rem); line-height: 1.3; letter-spacing: -.03em; text-wrap: balance; }
.detail-lead { margin: 0 0 .9rem; color: var(--muted); font-size: var(--fs-16); line-height: 1.6; }
.detail-store .detail-summary { gap: .35rem .9rem; margin: 0; font-size: var(--fs-14); }
.detail-store .detail-summary > * + *::before { content: ""; display: inline-block; width: 1px; height: .75em; margin-right: .9rem; background: #d5dae3; }
.detail-rating { display: inline-flex; align-items: center; gap: .3rem; color: var(--ink); text-decoration: none; }
.detail-rating strong { font-variant-numeric: tabular-nums; }
.detail-rating > span:last-child { color: var(--muted); }
.detail-facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 1.6rem 0 2rem; padding: 1.1rem .4rem; border: 1px solid var(--line); border-radius: var(--r-md); list-style: none; }
.detail-facts li { display: grid; justify-items: center; gap: .2rem; padding: 0 .5rem; text-align: center; }
.detail-facts li + li { border-left: 1px solid var(--line); }
.detail-facts svg { width: 22px; height: 22px; margin-bottom: .2rem; fill: none; stroke: var(--blue); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.detail-facts span { color: var(--subtle); font-size: var(--fs-13); }
.detail-facts strong { color: var(--ink); font-size: var(--fs-16); font-variant-numeric: tabular-nums; }
.detail-store .detail-tabs { gap: 1.8rem; }
.detail-store .detail-panel { scroll-margin-top: 4.2rem; }
.detail-store .detail-panel + .detail-panel, .detail-store .detail-panel + .reviews, .detail-store .reviews + .detail-panel { margin-top: 3.2rem; }
.detail-store .prose { font-size: var(--fs-16); line-height: 1.75; }
.detail-store .prose h2 { margin-top: 1.8rem; font-size: var(--fs-20); }
.audience-list { display: grid; gap: .6rem; margin: 0; padding: 0; list-style: none; }
.audience-list li { position: relative; padding: .95rem 1rem .95rem 2.9rem; border-radius: var(--r-sm); background: var(--surface); font-weight: 600; }
.audience-list li::before { content: ""; position: absolute; left: 1rem; top: 50%; width: 20px; height: 20px; margin-top: -10px; border-radius: 50%; background: var(--blue) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='m5.5 10.2 3 3 6-6.4' fill='none' stroke='%23fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 20px no-repeat; }
.curriculum-parts { display: grid; gap: .6rem; }
.curriculum-part { border: 1px solid var(--line); border-radius: var(--r-md); background: #fff; }
.curriculum-part summary { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: .8rem; padding: 1rem 1.1rem; cursor: pointer; list-style: none; }
.curriculum-part summary::-webkit-details-marker { display: none; }
.curriculum-part summary::after { content: ""; grid-column: 4; width: 8px; height: 8px; border-right: 2px solid var(--subtle); border-bottom: 2px solid var(--subtle); transform: rotate(45deg) translateY(-2px); transition: transform .15s; }
.curriculum-part[open] summary::after { transform: rotate(-135deg) translateY(-2px); }
.curriculum-part summary strong { overflow: hidden; font-size: var(--fs-16); text-overflow: ellipsis; white-space: nowrap; }
.part-label { color: var(--blue); font-size: var(--fs-13); font-weight: 800; letter-spacing: .02em; }
.part-meta { color: var(--subtle); font-size: var(--fs-13); font-variant-numeric: tabular-nums; white-space: nowrap; }
.part-lessons { margin: 0; padding: 0 .5rem .5rem; list-style: none; border-top: 1px solid var(--line); }
.part-lessons a, .part-lessons li > div { display: grid; grid-template-columns: 2.1rem minmax(0, 1fr) auto; align-items: center; gap: .5rem; padding: .7rem .6rem; border-radius: var(--r-sm); color: var(--ink); font-size: var(--fs-14); text-decoration: none; }
.part-lessons a:hover { background: var(--ice); }
.part-lessons .locked > div { color: var(--muted); }
.lesson-no { color: var(--subtle); font-size: var(--fs-13); font-weight: 600; font-variant-numeric: tabular-nums; }
.lesson-name { display: flex; flex-wrap: wrap; align-items: center; gap: .2rem .45rem; min-width: 0; }
.preview-tag { display: inline-flex; align-items: center; height: 20px; padding: 0 6px; border-radius: var(--r-xs); background: var(--ice); color: var(--blue-hover); font-size: var(--fs-12); font-weight: 700; }
.lesson-time { display: inline-flex; align-items: center; gap: .3rem; color: var(--subtle); font-size: var(--fs-13); font-variant-numeric: tabular-nums; white-space: nowrap; }
.lesson-time svg { width: 15px; height: 15px; }
.lesson-time svg circle { fill: none; stroke: var(--blue); stroke-width: 1.4; }
.lesson-time svg path { fill: var(--blue); }
.lesson-time .lock { margin: 0; fill: var(--subtle); }
.instructor-card { display: grid; grid-template-columns: 88px minmax(0, 1fr); align-items: center; gap: 1.1rem; padding: 1.2rem; border: 1px solid var(--line); border-radius: var(--r-md); }
.instructor-photo { display: block; width: 88px; height: 88px; overflow: hidden; border-radius: 50%; background: var(--surface); object-fit: cover; }
.instructor-initial { display: grid; place-items: center; background: var(--ice); color: var(--blue-hover); font-size: 2rem; font-weight: 800; }
.instructor-card strong { display: flex; align-items: baseline; gap: .35rem; font-size: var(--fs-18); }
.instructor-card small { color: var(--subtle); font-size: var(--fs-13); font-weight: 600; }
.instructor-card p { margin: .3rem 0 0; color: var(--muted); font-size: var(--fs-14); line-height: 1.6; }
.detail-faq { border-top: 1px solid var(--ink); }
.detail-faq details { border-bottom: 1px solid var(--line); }
.detail-faq summary { padding: 1.05rem .2rem; font-weight: 700; cursor: pointer; list-style: none; }
.detail-faq summary::-webkit-details-marker { display: none; }
.detail-faq summary::before { content: "Q"; margin-right: .55rem; color: var(--blue); font-weight: 800; }
.detail-faq p { margin: 0 0 1.1rem; padding: .9rem 1rem; border-radius: var(--r-sm); background: var(--surface); color: var(--muted); font-size: var(--fs-14); }
.side-card { display: grid; gap: .9rem; padding: 1.4rem; border: 1px solid var(--line); border-radius: var(--r-lg); background: #fff; box-shadow: 0 10px 30px rgba(9, 18, 39, .07); }
.side-title { margin: 0; color: var(--muted); font-size: var(--fs-14); font-weight: 600; line-height: 1.45; }
.detail-store .detail-side .price { margin-top: -.4rem; font-size: 1.75rem; font-weight: 800; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.detail-store .detail-side .price.is-free { color: #0b8a5f; }
.side-benefits { display: grid; gap: .45rem; margin: 0; padding: .9rem 0; border-block: 1px solid var(--line); list-style: none; color: var(--ink); font-size: var(--fs-14); }
.side-benefits li { display: flex; align-items: center; gap: .5rem; }
.side-benefits li::before { content: ""; flex: 0 0 auto; width: 16px; height: 16px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m3.5 8.3 3 3 6-6.6' fill='none' stroke='%231f5af2' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 16px no-repeat; }
.side-card .actions { display: grid; gap: .55rem; }
.side-card .button { min-height: 50px; font-size: var(--fs-16); }

.event-strip { display: flex; align-items: center; justify-content: center; gap: .6rem; min-height: 44px; margin-bottom: .75rem; padding: .45rem 1rem; border-radius: var(--r-sm); background: linear-gradient(90deg, #0b1b4a, #1f5af2 55%, #0b1b4a); color: #fff; font-size: var(--fs-14); font-weight: 600; text-decoration: none; }
.event-strip b { padding: .1rem .5rem; border-radius: var(--r-xs); background: #ffd84d; color: #0b1b4a; font-size: var(--fs-12); font-weight: 800; }
.event-strip:hover span:last-child { text-decoration: underline; }
.ranking { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .2rem 2.5rem; margin: 0; padding: 0; list-style: none; counter-reset: rank; }
.ranking a { display: grid; grid-template-columns: 2.2rem 112px minmax(0, 1fr); align-items: center; gap: .9rem; padding: .65rem 0; text-decoration: none; }
.ranking-no { color: var(--blue); font-size: 1.6rem; font-weight: 800; font-style: italic; text-align: center; font-variant-numeric: tabular-nums; }
.ranking li:nth-child(n+4) .ranking-no { color: var(--ink); }
.ranking .cover { width: 112px; aspect-ratio: 16 / 10; border-radius: var(--r-sm); object-fit: cover; }
.ranking-text { display: grid; gap: .15rem; min-width: 0; }
.ranking-text strong { overflow: hidden; font-size: var(--fs-16); font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.ranking-text span { overflow: hidden; color: var(--subtle); font-size: var(--fs-13); text-overflow: ellipsis; white-space: nowrap; }
.ranking a:hover strong { color: var(--blue); }

.demo-strip { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: .35rem .7rem; min-height: 40px; padding: .45rem 1rem; background: #eaf1fe; color: #24324d; font-size: var(--fs-14); line-height: 1.4; text-align: center; }
.demo-strip b { padding: .12rem .5rem; border-radius: var(--r-xs); background: #3d5a9e; color: #fff; font-size: var(--fs-12); font-weight: 800; letter-spacing: .04em; }
.demo-strip a { color: var(--blue-hover); font-weight: 700; text-decoration: none; white-space: nowrap; }
.demo-strip a:hover { text-decoration: underline; }

.site-footer-full { background: #f6f7f9; }
.site-footer-full .footer-inner { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1.6fr); align-items: start; gap: 2rem clamp(1.5rem, 5vw, 4rem); padding-block: 2.8rem 2rem; }
.footer-about p { margin: .9rem 0 1.1rem; color: var(--muted); font-size: var(--fs-14); line-height: 1.65; }
.footer-support { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: .3rem 1rem; margin: 0; font-size: var(--fs-14); }
.footer-support dt { color: var(--subtle); }
.footer-support dd { margin: 0; color: var(--ink); font-weight: 600; }
.footer-support a { color: var(--blue-hover); text-decoration: none; }
.footer-support a:hover { text-decoration: underline; }
.site-footer .footer-menu { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5rem; color: var(--muted); font-size: var(--fs-14); }
.footer-menu div { display: grid; align-content: start; gap: .6rem; }
.footer-menu h2 { margin: 0 0 .25rem; color: var(--ink); font-size: var(--fs-14); font-weight: 700; }
.footer-legal { grid-column: 1 / -1; display: grid; gap: .35rem; padding-top: 1.4rem; border-top: 1px solid var(--line); color: var(--subtle); font-size: var(--fs-13); line-height: 1.6; }
.footer-legal p { margin: 0; }
.footer-legal p:first-child { display: flex; gap: 1.2rem; margin-bottom: .3rem; color: var(--muted); font-size: var(--fs-14); }
.footer-legal a { text-decoration: none; }
.footer-legal a:hover { text-decoration: underline; }
.footer-legal strong { color: var(--ink); }

/* Type scale pass: one step up for headings and the small meta text that read too thin at desktop widths. */
.home-section .section-heading h2, .rail-section .section-heading h2, .home-columns .section-heading h2 { font-size: var(--fs-22); letter-spacing: -.03em; }
.detail-store .section-heading h2 { font-size: var(--fs-22); letter-spacing: -.03em; }
.topbar nav a { font-size: var(--fs-15); }
.quick-nav a { font-size: var(--fs-15); }
.tile-title { font-size: var(--fs-16); }
.tile-meta, .tile-instructor, .tile-rating.is-empty { font-size: var(--fs-14); }
.tile-price { font-size: var(--fs-18); }
.chip { height: 22px; font-size: var(--fs-12); }
.ranking-text span { font-size: var(--fs-14); }
.announcement { font-size: var(--fs-15); }
.finder p, .review-card p { font-size: var(--fs-15); }
.post-list strong { font-size: var(--fs-15); font-weight: 600; }
.detail-lead { font-size: var(--fs-18); }
.detail-store .detail-summary { font-size: var(--fs-15); }
.detail-tabs a { font-size: var(--fs-16); }
.part-lessons a, .part-lessons li > div, .side-benefits, .instructor-card p, .detail-faq p { font-size: var(--fs-15); }
.review-item p { font-size: var(--fs-15); line-height: 1.65; }

@media (max-width: 1020px) {
  .detail-store { grid-template-columns: minmax(0, 1fr) 300px; }
}
@media (max-width: 840px) {
  .detail-store { grid-template-columns: 1fr; }
  .detail-store .detail-side { width: 100%; }
  .ranking { grid-template-columns: 1fr; }
}
@media (max-width: 840px) {
  .site-footer-full .footer-inner { grid-template-columns: 1fr; }
}
@media (max-width: 540px) {
  .demo-strip { font-size: var(--fs-13); }
  .demo-strip-more { display: none; }
  .site-footer .footer-menu { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .home-section .section-heading h2, .rail-section .section-heading h2, .home-columns .section-heading h2, .detail-store .section-heading h2 { font-size: var(--fs-20); }
  .tile-title { font-size: var(--fs-15); }
  .tile-meta, .tile-instructor { font-size: var(--fs-13); }
  .tile-price { font-size: var(--fs-16); }
  .detail-lead { font-size: var(--fs-16); }
  .detail-cover { margin-inline: calc(-1 * clamp(1rem, 3.5vw, 2rem)); border-radius: 0; }
  .detail-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 0; }
  .detail-facts li:nth-child(3) { border-left: 0; }
  .detail-store .detail-tabs { gap: 1.1rem; overflow-x: auto; scrollbar-width: none; }
  .detail-store .detail-tabs a { white-space: nowrap; }
  .instructor-card { grid-template-columns: 64px minmax(0, 1fr); }
  .instructor-photo { width: 64px; height: 64px; }
  .ranking a { grid-template-columns: 1.8rem 92px minmax(0, 1fr); gap: .7rem; }
  .ranking .cover { width: 92px; }
  .event-strip { font-size: var(--fs-13); }
}
`;

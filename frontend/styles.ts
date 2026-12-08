import { showcaseStyles } from './styles-showcase.ts';

const baseStyles = `
:root {
  color-scheme: light;
  --ink: #162138;
  --muted: #53647b;
  --blue: #1c5fdb;
  --blue-hover: #174bb1;
  --ice: #edf4ff;
  --line: #e3eaf3;
  --surface: #f5f7fb;
  --white: #fff;
  color: var(--ink);
  background: var(--white);
  font-family: Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif;
  line-height: 1.58;
  word-break: keep-all;
}
* { box-sizing: border-box; }
body { margin: 0; min-height: 100dvh; display: flex; flex-direction: column; }
a { color: inherit; text-underline-offset: .2em; }
button, input, select { font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid var(--blue); outline-offset: 3px; }
p, h1, h2, h3 { margin-top: 0; }
h1, h2, h3 { line-height: 1.25; letter-spacing: -.045em; overflow-wrap: anywhere; }
h1 { font-size: clamp(2rem, 3.7vw, 3.15rem); font-weight: 850; margin-bottom: 1.35rem; }
h2 { font-size: 1.48rem; }
h3 { font-size: 1.12rem; }
.sr-only, .skip:not(:focus) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.skip:focus { display: inline-block; padding: .65rem; }
header { border-bottom: 1px solid var(--line); }
.topbar, .wrap, .footer-inner { width: min(100%, 1200px); margin-inline: auto; padding-inline: clamp(1rem, 3.5vw, 2rem); }
.topbar { display: flex; min-height: 68px; gap: clamp(1rem, 4vw, 3rem); align-items: center; }
.brand { display: flex; align-items: center; gap: .55rem; font-size: 1.25rem; font-weight: 850; letter-spacing: -.045em; text-decoration: none; white-space: nowrap; }
.brand-mark { display: block; width: 32px; height: 32px; flex: 0 0 auto; }
.topbar nav { display: flex; align-items: center; gap: clamp(.7rem, 2.6vw, 1.7rem); }
.topbar nav a { padding-block: .5rem; color: var(--muted); font-size: .92rem; font-weight: 650; text-decoration: none; white-space: nowrap; }
.topbar nav a[aria-current="page"], .topbar nav a:hover { color: var(--blue); }
.topbar .account { margin-left: auto; }
.wrap { flex: 1; padding-top: clamp(1.65rem, 4vw, 3rem); padding-bottom: 4rem; }
.top-actions { display: flex; align-items: center; gap: .8rem; margin-left: auto; white-space: nowrap; }
.top-actions .account { margin-left: 0; }
.cart-link, .text-link { color: var(--blue-hover); font-weight: 700; }
.cart-link { font-size: .86rem; text-decoration: none; }
.cart-link:hover { text-decoration: underline; }
.section-heading h1 { margin-bottom: .8rem; }
.page-intro { margin-bottom: 1.65rem; }
.page-intro h1 { margin-bottom: .45rem; }
.page-intro p { margin: 0; max-width: 54ch; color: var(--muted); }
.page-actions { display: flex; align-items: center; flex-wrap: wrap; gap: .65rem; }
.announcement { display: flex; align-items: center; gap: .7rem; margin-bottom: 1rem; padding: .65rem .9rem; color: var(--blue-hover); background: var(--ice); border-radius: 10px; text-decoration: none; }
.announcement span:last-child { margin-left: auto; font-size: 1.3rem; }
.announcement:hover span:nth-child(2) { text-decoration: underline; }
.home-hero { display: grid; grid-template-columns: 1fr 1fr; min-height: 348px; overflow: hidden; background: var(--ice); border-radius: 22px; }
.home-hero-copy { align-self: center; padding: clamp(1.4rem, 4.6vw, 3.5rem); }
.home-hero h1 { font-size: clamp(2.1rem, 4.1vw, 3.65rem); margin-bottom: .9rem; }
.home-hero p { margin-bottom: 1.6rem; max-width: 32ch; color: var(--muted); }
.home-hero .button.outline, .home-pass .button.outline { background: white; border-color: #c3d5f0; }
.home-hero-media { min-width: 0; min-height: 0; position: relative; }
.home-hero-media .cover { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.home-section, .home-columns, .home-links { margin-top: clamp(1.9rem, 4vw, 3.6rem); }
.home-section .section-heading, .home-columns .section-heading { margin-bottom: .85rem; }
.home-section .section-heading h2, .home-columns .section-heading h2 { margin: 0; }
.home-section .section-heading a, .home-columns .section-heading a { font-size: .88rem; }
.home-pass { display: flex; align-items: center; justify-content: space-between; gap: 1.1rem; margin-top: 2.25rem; padding: clamp(1.4rem, 3.6vw, 2.5rem); background: #163869; color: white; border-radius: 16px; }
.home-pass h2 { margin-bottom: .55rem; }
.home-pass p { margin-bottom: .5rem; color: #e0eaff; }
.home-pass strong { font-size: 1.25rem; }
.home-pass .button { background: white; color: #153d76; }
.review-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
.review-grid figure { display: flex; flex-direction: column; gap: 1rem; margin: 0; padding: 1.25rem; border: 1px solid var(--line); border-top: 3px solid #bfd3f4; border-radius: 0 0 12px 12px; background: var(--surface); }
.review-grid blockquote { margin: 0; font-size: 1rem; line-height: 1.75; }
.review-grid figcaption { margin-top: auto; color: var(--muted); font-size: .88rem; }
.home-columns, .guide-panels { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(1rem, 4vw, 2.7rem); }
.home-links { display: flex; flex-wrap: wrap; padding: .35rem .75rem; border-block: 1px solid var(--line); }
.home-links a { flex: 1 1 140px; padding: .6rem .65rem; text-decoration: none; }
.post-list, .cart-items { list-style: none; padding: 0; margin: 0; }
.post-list li { border-bottom: 1px solid var(--line); }
.post-list a, .order-line { display: flex; align-items: center; justify-content: space-between; gap: .8rem; padding: .82rem .1rem; text-decoration: none; }
.post-list a:hover strong { color: var(--blue-hover); text-decoration: underline; }
.post-list small { display: block; margin-top: .2rem; color: var(--muted); }
.post-list time, .post-list a > span:last-child:not(:first-child) { flex: 0 0 auto; font-size: .83rem; color: var(--muted); }
.lounge-tabs { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem; border-bottom: 1px solid var(--line); }
.lounge-tabs a { padding: .55rem .25rem; font-weight: 700; text-decoration: none; }
.lounge-tabs a[aria-current="page"] { border-bottom: 3px solid var(--blue); color: var(--blue-hover); }
.board-search { display: flex; gap: .65rem; margin-bottom: .7rem; }
.board-search input, .contact-form select { min-width: 0; width: 100%; padding: .6rem .7rem; border: 1px solid #b9c8de; border-radius: 8px; color: var(--ink); background: white; }
.checkout-panel, .guide-panels section { padding: clamp(1.15rem, 3vw, 1.8rem); border: 1px solid var(--line); border-radius: 14px; }
.checkout-panel { align-self: start; }
.checkout-panel h1 { font-size: clamp(1.65rem, 3vw, 2.25rem); }
.checkout-panel form > .button { width: 100%; }
.checkout-panel .notice { margin: 1rem 0; }
.store-price { display: block; font-size: 1.85rem; margin-bottom: 1rem; }
.store-cover { overflow: hidden; margin-bottom: 1.5rem; border-radius: 14px; }
.store-cover .cover { width: 100%; height: auto; aspect-ratio: 2.25; object-fit: cover; }
.shop-cards { max-width: 780px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.cart-items li { display: grid; grid-template-columns: 84px minmax(0, 1fr) auto; gap: .8rem; align-items: center; padding: .6rem 0; border-bottom: 1px solid var(--line); }
.cart-items li strong { display: block; }
.cart-thumb { border-radius: 7px; overflow: hidden; }
.cart-thumb .cover { aspect-ratio: 1.5; }
.plain-button { border: 0; background: transparent; color: var(--muted); padding: .5rem; text-decoration: underline; }
.order-summary, .contact-form, .readable-post { max-width: 750px; }
.guide-panels section { background: var(--surface); }
.stacked-links { display: grid; gap: .7rem; }
.faq-list details { border-bottom: 1px solid var(--line); padding: .85rem 0; }
.faq-list summary { font-weight: 750; cursor: pointer; }
.faq-list .prose { margin: .65rem 0 0; }
.contact-form { display: grid; gap: 1rem; }
.contact-form label { display: grid; gap: .3rem; font-weight: 650; }
.contact-form .consent { display: flex; align-items: start; gap: .6rem; font-size: .9rem; }
.contact-form .button { justify-self: start; }
.course-help { margin-top: 1.25rem; }
.site-footer { border-top: 1px solid var(--line); background: var(--surface); }
.footer-inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .65rem 1.5rem; padding-block: 1.35rem; }
.footer-brand { display: inline-flex; align-items: center; gap: .55rem; font-weight: 800; letter-spacing: -.04em; text-decoration: none; }
.site-footer nav { display: flex; flex-wrap: wrap; gap: .55rem 1.1rem; font-size: .88rem; color: var(--muted); }
.site-footer nav a { text-decoration: none; }
.site-footer nav a:hover { color: var(--blue-hover); text-decoration: underline; }
.button { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: .65rem 1.1rem; border: 1px solid transparent; border-radius: 10px; background: var(--blue); color: var(--white); font-weight: 750; text-decoration: none; white-space: nowrap; }
.button:hover { background: var(--blue-hover); }
.button.outline { background: var(--ice); color: var(--blue-hover); }
.button.outline:hover { background: #deeaff; }
.catalog-title { margin-bottom: 1.25rem; }
.featured { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, .95fr); min-height: 275px; overflow: hidden; background: var(--ice); border-radius: 24px; }
.featured-copy { padding: clamp(1.35rem, 3.5vw, 2.75rem); align-self: center; }
.feature-label { color: var(--blue-hover); font-weight: 750; font-size: .88rem; }
.featured h2 { font-size: clamp(1.7rem, 3vw, 2.55rem); margin: .4rem 0 .65rem; }
.featured p { max-width: 39ch; color: var(--muted); margin-bottom: 1.2rem; overflow-wrap: anywhere; }
.featured-media { display: flex; min-width: 0; min-height: 0; }
.featured-media .cover { height: 100%; min-height: 100%; aspect-ratio: auto; border-radius: 0; }
.catalog { margin-top: clamp(1.8rem, 4vw, 3rem); }
.results-heading { display: flex; align-items: baseline; gap: .65rem; margin-bottom: .85rem; }
.results-heading h2 { margin: 0; }
.results-heading span { color: var(--muted); font-size: .87rem; }
.catalog-controls { display: flex; flex-wrap: wrap; gap: .7rem 1rem; align-items: center; margin-bottom: 1.25rem; }
.search { display: flex; flex: 1 1 280px; align-items: center; }
input { background: var(--surface); width: 100%; min-width: 0; min-height: 46px; padding: .6rem .8rem; border: 1px solid transparent; border-radius: 10px; color: var(--ink); }
input:hover { border-color: var(--line); }
input::placeholder { color: var(--muted); opacity: 1; }
.search input { padding-inline: 1rem; }
.filter-field { display: flex; min-width: 0; align-items: center; gap: .45rem; border-radius: 10px; background: var(--surface); padding-left: .65rem; font-size: .875rem; }
.filter-field span { white-space: nowrap; font-weight: 750; }
.filter-field select { min-height: 46px; min-width: 6.5rem; max-width: 12rem; padding: .55rem 2rem .55rem .35rem; border: 0; border-radius: 10px; background: transparent; color: var(--ink); cursor: pointer; appearance: none;
  background-image: linear-gradient(45deg, transparent 50%, var(--muted) 50%), linear-gradient(135deg, var(--muted) 50%, transparent 50%);
  background-position: calc(100% - 15px) 52%, calc(100% - 10px) 52%; background-size: 5px 5px; background-repeat: no-repeat; }
.filter-field:hover { box-shadow: inset 0 0 0 1px var(--line); }
.reset-filters { padding-inline: .3rem; color: var(--muted); font-size: .85rem; }
.cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(.75rem, 2vw, 1.4rem); }
.card { min-width: 0; border: 1px solid var(--line); border-radius: 17px; background: var(--white); overflow: hidden; }
.cover-frame { position: relative; }
.badge { position: absolute; top: .7rem; left: .7rem; padding: .25rem .6rem; border-radius: 999px; background: var(--blue); color: var(--white); font-size: .76rem; font-weight: 750; }
.badge.state-completed { background: #1d7a55; }
.badge.state-expired, .badge.state-scheduled { background: var(--ink); }
.card-link { display: flex; flex-direction: column; min-height: 100%; color: inherit; text-decoration: none; }
.card-link:hover h3 { color: var(--blue-hover); }
.card-link:focus-visible { outline-offset: -4px; }
.cover { display: block; width: 100%; aspect-ratio: 1.95; object-fit: cover; }
.artwork { display: grid; place-items: center; background: #e6efff; overflow: hidden; }
.artwork span { display: grid; gap: 8px; width: 105px; height: 74px; padding: 16px; border-radius: 12px; background: #2b63d8; transform: rotate(-10deg); box-shadow: 15px 13px 0 #b6ccff; }
.artwork i { width: 75%; height: 5px; align-self: center; border-radius: 5px; background: #fff; }
.artwork i:nth-child(2) { width: 45%; opacity: .72; }
.artwork i:nth-child(3) { width: 90%; opacity: .46; }
.art-design span { transform: rotate(12deg); background: #7388ee; box-shadow: -14px 14px 0 #b8c8ff; }
.art-code { background: #e8f1fd; }
.art-data { background: #e9f6f3; }
.art-data span { display: flex; align-items: end; justify-content: center; gap: 9px; background: #fff; transform: rotate(8deg); box-shadow: -12px 12px 0 #a8d8d2; }
.art-data i { align-self: end; width: 13px; height: 15px; background: #208278; }
.art-data i:nth-child(2) { width: 13px; height: 24px; }
.art-data i:nth-child(3) { width: 13px; height: 39px; }
.art-note { background: #fdf3e4; }
.art-note span { background: #fff; transform: rotate(-6deg); box-shadow: 14px 12px 0 #f3cf98; }
.art-note i { background: #c2771c; }
.card-body { padding: .95rem 1rem 1rem; }
.card-link .card-body { display: flex; flex-direction: column; flex: 1; }
.course-meta, .card-footer { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: .15rem .45rem; }
.course-meta { color: var(--muted); font-size: .78rem; font-weight: 600; }
.card-body h2, .card-body h3 { margin: .34rem 0 .4rem; }
.card-body p { color: var(--muted); font-size: .88rem; overflow-wrap: anywhere; }
.card-link p { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: .9rem; }
.card-footer { margin-top: auto; color: var(--muted); font-size: .86rem; }
.card-footer strong { color: var(--blue-hover); }
.meta { font-size: .88rem; color: var(--muted); overflow-wrap: anywhere; }
.empty { background: var(--surface); border-radius: 18px; padding: 2.35rem clamp(1rem, 4vw, 2rem); }
.empty h1, .empty h2 { margin-bottom: .65rem; }
.empty p { color: var(--muted); }
.pager { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: .35rem; margin-top: 1.6rem; }
.pager a, .pager .current { display: grid; place-items: center; min-width: 40px; min-height: 40px; padding-inline: .7rem; border-radius: 10px; text-decoration: none; font-variant-numeric: tabular-nums; }
.pager a:hover { background: var(--ice); color: var(--blue-hover); }
.pager .current { background: var(--blue); color: var(--white); font-weight: 750; }
.pager .gap { color: var(--muted); }
.back { color: var(--blue-hover); display: inline-block; font-weight: 750; margin-bottom: 1rem; text-decoration: none; }
.back:hover { text-decoration: underline; }
.detail-grid, .learning-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(250px, 320px); gap: clamp(1.25rem, 4vw, 3rem); align-items: start; }
.detail-grid h1 { margin-top: .45rem; }
.detail-side .price { font-size: 1.45rem; letter-spacing: -.04em; }
.detail-side .actions { display: grid; gap: .6rem; }
.detail-side .button, .detail-side form { width: 100%; }
.facts { display: flex; flex-wrap: wrap; gap: .3rem 0; margin: 0; padding: 0; list-style: none; color: var(--muted); font-size: .88rem; }
.facts li + li::before { content: "·"; margin-inline: .5rem; }
.side-progress { color: var(--muted); font-size: .9rem; }
.side-progress progress { margin-bottom: .2rem; }
.notice { margin: 0; padding: .75rem .85rem; border-radius: 10px; background: var(--surface); color: var(--muted); font-size: .9rem; }
.section-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: .5rem; margin-top: 2.4rem; }
.section-heading h2 { margin-bottom: .55rem; }
.syllabus { list-style: none; margin: 0; padding: 0; }
.syllabus li + li { margin-top: 3px; }
.syllabus li a, .lesson-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: .65rem; border-radius: 10px; padding: .65rem .6rem; text-decoration: none; }
.syllabus li a:hover, .syllabus .selected { background: var(--ice); border-radius: 10px; }
.syllabus .selected { color: var(--blue-hover); font-weight: 800; }
.lesson-index { display: grid; place-items: center; min-width: 1.55rem; height: 1.55rem; border-radius: 7px; background: var(--surface); color: var(--muted); font-size: .8rem; font-variant-numeric: tabular-nums; }
.selected .lesson-index { background: var(--blue); color: white; }
.syllabus small { color: var(--blue-hover); white-space: nowrap; font-weight: 650; }
.syllabus .locked { color: var(--muted); }
.syllabus .locked .lesson-index { opacity: .7; }
.lock { width: .85rem; height: .85rem; margin-right: .35rem; vertical-align: -.1em; fill: currentColor; opacity: .75; }
.duration { display: inline-flex; align-items: center; white-space: nowrap; }
.page-lesson { background: var(--surface); }
.page-lesson header { background: var(--white); }
.learning-main, .curriculum { padding: clamp(1rem, 2.5vw, 1.75rem); border-radius: 20px; background: var(--white); }
.learning-main h1 { font-size: clamp(1.7rem, 3vw, 2.25rem); margin-bottom: .95rem; }
.lesson-bar { display: flex; align-items: baseline; flex-wrap: wrap; gap: .5rem 1rem; }
.player { display: block; width: 100%; aspect-ratio: 16 / 9; background: var(--ink); border: 0; border-radius: 13px; }
.prose { max-width: 72ch; overflow-wrap: anywhere; }
.prose img, .prose video { max-width: 100%; height: auto; }
.prose iframe { max-width: 100%; }
.prose pre { overflow: auto; }
.notes { margin-top: 1.25rem; border-top: 1px solid var(--line); padding-top: 1rem; color: var(--muted); }
.notes h2 { font-size: 1.2rem; color: var(--ink); margin-bottom: .55rem; }
.lesson-actions { margin-top: 1.4rem; display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; }
.lesson-actions form { margin-left: auto; }
.done { color: #1d7a55; font-weight: 750; }
.upsell { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.5rem; padding: 1.1rem 1.2rem; border-radius: 14px; background: var(--ice); }
.upsell p { margin: .25rem 0 0; color: var(--muted); font-size: .9rem; }
.upsell-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
.upsell .notice { background: var(--white); }
.assessment-result { display: flex; flex-wrap: wrap; align-items: baseline; gap: .3rem .8rem; padding: .8rem .95rem; border-radius: 10px; background: var(--surface); }
.assessment-result.passed strong { color: #1d7a55; }
.assessment-result.failed strong { color: #b3261e; }
.assessment-review { margin-top: .7rem; }
.assessment-review summary { cursor: pointer; color: var(--blue-hover); font-weight: 700; }
.assessment-review li { margin-top: .8rem; }
.assessment-review .incorrect .meta { color: #b3261e; }
.explanation { padding-left: .8rem; border-left: 3px solid var(--line); }
.assessment-form ol { padding-left: 1.2rem; }
.assessment-form li + li { margin-top: 1rem; }
.assessment-form fieldset { margin: 0; padding: 0; border: 0; }
.assessment-form .question-prompt { color: var(--ink); font-weight: 700; }
.question-prompt > :last-child { margin-bottom: 0; }
.assessment-form .question-prompt small { color: var(--blue-hover); }
.choice { display: flex; align-items: flex-start; gap: .55rem; margin-top: .45rem; padding: .6rem .75rem; border: 1px solid var(--line); border-radius: 10px; cursor: pointer; color: var(--ink); }
.choice:hover { border-color: #b9cdf3; }
.choice:has(input:checked) { border-color: var(--blue); background: var(--ice); }
.choice input { width: auto; min-height: auto; margin-top: .3rem; accent-color: var(--blue); }
.assessment-form .button { margin-top: 1rem; }
.curriculum summary { cursor: pointer; font-weight: 800; font-size: 1.15rem; }
.curriculum-status { padding-block: .65rem; color: var(--muted); }
.enrolled-card h2 a { text-decoration: none; }
.enrolled-card h2 a:hover { color: var(--blue-hover); }
.cover-link { display: block; }
.status.state-active { color: var(--blue-hover); }
.status.state-completed { color: #1d7a55; }
.card-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
progress { display: block; width: 100%; margin: .45rem 0 .7rem; height: .58rem; accent-color: var(--blue); }
.account-shell { max-width: 580px; margin-inline: auto; }
.account-shell .panel { padding: 1.2rem; border: 1px solid var(--line); border-radius: 16px; background: var(--white); }
.account-form, .account-form .field, .account-summary { display: grid; gap: .65rem; }
.account-form { gap: .95rem; }
.account-form label { font-weight: 700; }
.account-form input[type="checkbox"] { width: auto; min-height: auto; }
.account-links { margin-top: 1rem; display: flex; flex-wrap: wrap; gap: .75rem; }
.registration-consent-row { display: flex; flex-wrap: wrap; gap: .4rem; }
.form-alert, .account-shell .notice { background: var(--ice); border-radius: 10px; padding: .8rem; }
.account-summary { margin-bottom: 1rem; }
.account-summary strong { margin-left: .5rem; }
@media (min-width: 841px) {
  .detail-side, .curriculum { position: sticky; top: 1.5rem; }
  .curriculum { max-height: calc(100dvh - 3rem); overflow: auto; }
}
@media (max-width: 840px) {
  .featured { min-height: 225px; }
  .detail-grid, .learning-grid { grid-template-columns: 1fr; }
  .detail-side { width: min(100%, 430px); }
  .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .topbar:has(.top-actions) { flex-wrap: wrap; gap: .4rem 1rem; padding-block: .55rem; }
  .topbar:has(.top-actions) nav { order: 3; width: 100%; justify-content: space-between; }
  .home-hero { min-height: 280px; }
}
@media (max-width: 540px) {
  .topbar { flex-wrap: wrap; gap: .55rem .75rem; min-height: 62px; padding-block: .5rem; }
  .topbar nav { gap: .65rem; }
  .topbar nav a { font-size: .83rem; }
  .topbar .account { min-height: 39px; padding-inline: .7rem; font-size: .83rem; }
  .brand { font-size: 1.06rem; }
  .brand-mark { width: 26px; height: 26px; }
  .featured { grid-template-columns: 1fr; border-radius: 17px; }
  .featured-media .cover { min-height: 0; height: auto; aspect-ratio: 2.35; }
  .cards { grid-template-columns: 1fr; }
  .home-hero, .home-columns, .guide-panels, .review-grid { grid-template-columns: 1fr; }
  .home-hero-media { aspect-ratio: 2.1; }
  .home-hero h1 { margin-bottom: .55rem; }
  .home-pass { flex-direction: column; align-items: flex-start; }
  .top-actions { gap: .55rem; }
  .topbar:has(.top-actions) nav { gap: .35rem; }
  .topbar:has(.top-actions) nav a { white-space: normal; }
  .post-list a { flex-wrap: wrap; }
  .filter-field { flex: 1 1 40%; }
  .filter-field select { width: 100%; max-width: none; min-width: 0; }
  .catalog-controls > .button { flex: 1 1 auto; }
  .syllabus li a, .lesson-row { gap: .5rem; }
}
@media (max-width: 340px) {
  .topbar nav { order: 3; width: 100%; }
}
`;

export const styles = baseStyles + showcaseStyles;

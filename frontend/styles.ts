import { showcaseStyles } from './styles-showcase.ts';
import { storeStyles } from './styles-store.ts';
import { typeStyles } from './styles-type.ts';
import { commerceStyles } from './styles-commerce.ts';

const baseStyles = `
:root {
  color-scheme: light;
  --ink: #091227;
  --title: #1c2a4b;
  --muted: #656f85;
  --subtle: #8790a1;
  --blue: #1f5af2;
  --blue-hover: #1546c9;
  --ice: #e8f0fe;
  --line: #e5e8ee;
  --surface: #f4f5f7;
  --white: #fff;
  --fs-12: 12px; --fs-13: 13px; --fs-14: 14px; --fs-15: 15px; --fs-16: 16px; --fs-18: 18px; --fs-22: 22px;
  --fs-20: 20px; --fs-24: 24px; --fs-32: 32px; --fs-40: 40px;
  --r-xs: 4px; --r-sm: 8px; --r-md: 12px; --r-lg: 16px; --r-pill: 999px;
  color: var(--ink);
  background: var(--white);
  font-family: Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif;
  font-size: var(--fs-16);
  line-height: 1.6;
  word-break: keep-all;
  -webkit-font-smoothing: antialiased;
}
@media (max-width: 540px) { :root { --fs-20: 18px; --fs-24: 20px; --fs-32: 26px; --fs-40: 30px; } }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100dvh; display: flex; flex-direction: column; }
a { color: inherit; text-underline-offset: .2em; }
button, input, select { font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid var(--blue); outline-offset: 3px; }
p, h1, h2, h3 { margin-top: 0; }
h1, h2, h3 { line-height: 1.3; letter-spacing: -.02em; overflow-wrap: anywhere; color: var(--ink); }
h1 { font-size: var(--fs-32); font-weight: 800; margin-bottom: 1.35rem; }
h2 { font-size: var(--fs-20); font-weight: 700; }
h3 { font-size: var(--fs-18); font-weight: 700; }
.sr-only, .skip:not(:focus) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.skip:focus { display: inline-block; padding: .65rem; }
header { border-bottom: 1px solid var(--line); }
.topbar, .wrap, .footer-inner { width: min(100%, 1200px); margin-inline: auto; padding-inline: clamp(1rem, 3.5vw, 2rem); }
.topbar { display: flex; min-height: 68px; gap: clamp(1rem, 4vw, 3rem); align-items: center; }
.brand { display: flex; align-items: center; gap: .55rem; font-size: var(--fs-20); font-weight: 800; letter-spacing: -.02em; text-decoration: none; white-space: nowrap; }
.brand-mark { display: block; width: 32px; height: 32px; flex: 0 0 auto; }
.topbar nav { display: flex; align-items: center; gap: clamp(.7rem, 2.6vw, 1.7rem); }
.topbar nav a { padding-block: .5rem; color: var(--ink); font-size: var(--fs-16); font-weight: 600; text-decoration: none; white-space: nowrap; }
.topbar nav a[aria-current="page"], .topbar nav a:hover { color: var(--blue); }
.topbar .account { margin-left: auto; }
.wrap { flex: 1; padding-top: clamp(1.65rem, 4vw, 3rem); padding-bottom: 4rem; }
.top-actions { display: flex; align-items: center; gap: .8rem; margin-left: auto; white-space: nowrap; }
.top-actions .account { margin-left: 0; }
.cart-link, .text-link { color: var(--blue); font-weight: 600; text-decoration: none; }
.text-link:hover { text-decoration: underline; }
.cart-link { font-size: var(--fs-14); text-decoration: none; }
.cart-link:hover { text-decoration: underline; }
.section-heading h1 { margin-bottom: .8rem; }
.page-intro { margin-bottom: 1.65rem; }
.page-intro h1 { margin-bottom: .45rem; }
.page-intro p { margin: 0; max-width: 54ch; color: var(--muted); }
.page-actions { display: flex; align-items: center; flex-wrap: wrap; gap: .65rem; }
.announcement { display: flex; align-items: center; gap: .7rem; margin-bottom: 1rem; padding: .7rem 1rem; color: var(--ink); background: var(--surface); border-radius: var(--r-sm); font-size: var(--fs-14); text-decoration: none; }
.announcement strong { color: var(--blue); }
.announcement span:last-child { margin-left: auto; font-size: var(--fs-20); }
.announcement:hover span:nth-child(2) { text-decoration: underline; }
.home-section, .home-columns, .home-links { margin-top: clamp(1.9rem, 4vw, 3.6rem); }
.home-section .section-heading, .home-columns .section-heading { margin-bottom: .85rem; }
.home-section .section-heading h2, .home-columns .section-heading h2 { margin: 0; }
.home-section .section-heading a, .home-columns .section-heading a { font-size: var(--fs-14); }
.home-pass { display: flex; align-items: center; justify-content: space-between; gap: 1.1rem; margin-top: 2.25rem; padding: clamp(1.4rem, 3.6vw, 2.5rem); background: var(--blue); color: white; border-radius: var(--r-lg); }
.home-pass h2 { margin-bottom: .55rem; }
.home-pass p { margin-bottom: .5rem; color: rgba(255, 255, 255, .86); }
.home-pass strong { font-size: var(--fs-20); }
.home-pass .button { background: white; color: var(--blue); }
.home-pass .button:hover { background: #eef3ff; }
.home-columns, .guide-panels { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(1rem, 4vw, 2.7rem); }
.home-links { display: flex; flex-wrap: wrap; padding: .35rem .75rem; border-block: 1px solid var(--line); }
.home-links a { flex: 1 1 140px; padding: .6rem .65rem; text-decoration: none; }
.post-list, .cart-items { list-style: none; padding: 0; margin: 0; }
.post-list li { border-bottom: 1px solid var(--line); }
.post-list a, .order-line { display: flex; align-items: center; justify-content: space-between; gap: .8rem; padding: .82rem .1rem; text-decoration: none; }
.post-list a:hover strong { color: var(--blue-hover); text-decoration: underline; }
.post-list small { display: block; margin-top: .2rem; color: var(--muted); }
.post-list time, .post-list a > span:last-child:not(:first-child) { flex: 0 0 auto; font-size: var(--fs-13); color: var(--muted); }
.lounge-tabs { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem; border-bottom: 1px solid var(--line); }
.lounge-tabs a { padding: .55rem .25rem; font-weight: 700; text-decoration: none; }
.lounge-tabs a[aria-current="page"] { border-bottom: 3px solid var(--blue); color: var(--blue-hover); }
.board-search { display: flex; gap: .65rem; margin-bottom: .7rem; }
.board-search input, .contact-form select { min-width: 0; width: 100%; padding: .6rem .7rem; border: 1px solid #d5dae3; border-radius: var(--r-sm); color: var(--ink); background: white; }
.checkout-panel, .guide-panels section { padding: clamp(1.15rem, 3vw, 1.8rem); border: 1px solid var(--line); border-radius: var(--r-md); }
.checkout-panel { align-self: start; }
.checkout-panel h1 { font-size: var(--fs-24); }
.checkout-panel form > .button { width: 100%; }
.checkout-panel .notice { margin: 1rem 0; }
.store-price { display: block; font-size: var(--fs-32); font-weight: 800; margin-bottom: 1rem; }
.store-cover { overflow: hidden; margin-bottom: 1.5rem; border-radius: var(--r-md); }
.store-cover .cover { width: 100%; height: auto; aspect-ratio: 2.25; object-fit: cover; }
.shop-cards { max-width: 780px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.cart-items li { display: grid; grid-template-columns: 84px minmax(0, 1fr) auto; gap: .8rem; align-items: center; padding: .6rem 0; border-bottom: 1px solid var(--line); }
.cart-items li strong { display: block; }
.cart-thumb { border-radius: var(--r-xs); overflow: hidden; }
.cart-thumb .cover { aspect-ratio: 1.5; }
.plain-button { border: 0; background: transparent; color: var(--muted); padding: .5rem; text-decoration: underline; }
.order-summary, .contact-form, .readable-post { max-width: 750px; }
.guide-panels section { background: var(--surface); }
.stacked-links { display: grid; gap: .7rem; }
.faq-list details { border-bottom: 1px solid var(--line); padding: .85rem 0; }
.faq-list summary { font-weight: 700; cursor: pointer; }
.faq-list .prose { margin: .65rem 0 0; }
.contact-form { display: grid; gap: 1rem; }
.contact-form label { display: grid; gap: .3rem; font-weight: 600; }
.contact-form .consent { display: flex; align-items: start; gap: .6rem; font-size: var(--fs-14); }
.contact-form .button { justify-self: start; }
.course-help { margin-top: 1.25rem; }
.site-footer { border-top: 1px solid var(--line); background: var(--surface); }
.footer-inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .65rem 1.5rem; padding-block: 1.35rem; }
.footer-brand { display: inline-flex; align-items: center; gap: .55rem; font-weight: 800; letter-spacing: -.02em; text-decoration: none; }
.site-footer nav { display: flex; flex-wrap: wrap; gap: .55rem 1.1rem; font-size: var(--fs-14); color: var(--muted); }
.site-footer nav a { text-decoration: none; }
.site-footer nav a:hover { color: var(--blue-hover); text-decoration: underline; }
.button { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: .7rem 1.2rem; border: 1px solid transparent; border-radius: var(--r-sm); background: var(--blue); color: var(--white); font-size: var(--fs-16); font-weight: 700; text-decoration: none; white-space: nowrap; }
.button:hover { background: var(--blue-hover); }
.button.outline { background: var(--ice); color: var(--blue); }
.button.outline:hover { background: #d9e6fd; }
.catalog-title { margin-bottom: 1.25rem; }
.catalog { margin-top: clamp(1.8rem, 4vw, 3rem); }
.results-heading { display: flex; align-items: baseline; gap: .65rem; margin-bottom: .85rem; }
.results-heading h2 { margin: 0; }
.results-heading span { color: var(--muted); font-size: var(--fs-14); }
.catalog-controls { display: flex; flex-wrap: wrap; gap: .7rem 1rem; align-items: center; margin-bottom: 1.25rem; }
.search { display: flex; flex: 1 1 280px; align-items: center; }
input { background: var(--surface); width: 100%; min-width: 0; min-height: 46px; padding: .6rem .8rem; border: 1px solid transparent; border-radius: var(--r-sm); color: var(--ink); }
input:hover { border-color: var(--line); }
input::placeholder { color: var(--subtle); opacity: 1; }
.search input { padding-inline: 1rem; }
.filter-field { display: flex; min-width: 0; align-items: center; gap: .45rem; border-radius: var(--r-sm); background: var(--surface); padding-left: .65rem; font-size: var(--fs-14); }
.filter-field span { white-space: nowrap; font-weight: 700; }
.filter-field select { min-height: 46px; min-width: 6.5rem; max-width: 12rem; padding: .55rem 2rem .55rem .35rem; border: 0; border-radius: var(--r-sm); background: transparent; color: var(--ink); cursor: pointer; appearance: none;
  background-image: linear-gradient(45deg, transparent 50%, var(--muted) 50%), linear-gradient(135deg, var(--muted) 50%, transparent 50%);
  background-position: calc(100% - 15px) 52%, calc(100% - 10px) 52%; background-size: 5px 5px; background-repeat: no-repeat; }
.filter-field:hover { box-shadow: inset 0 0 0 1px var(--line); }
.reset-filters { padding-inline: .3rem; color: var(--muted); font-size: var(--fs-13); }
.cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(.75rem, 2vw, 1.4rem); }
.card { min-width: 0; border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--white); overflow: hidden; }
.cover-frame { position: relative; }
.badge { position: absolute; top: .6rem; left: .6rem; padding: .15rem .5rem; border-radius: var(--r-xs); background: var(--blue); color: var(--white); font-size: var(--fs-12); font-weight: 700; }
.badge.state-completed { background: #00a76f; }
.badge.state-expired, .badge.state-scheduled { background: var(--ink); }
.card-link { display: flex; flex-direction: column; min-height: 100%; color: inherit; text-decoration: none; }
.card-link:hover h3 { color: var(--blue-hover); }
.card-link:focus-visible { outline-offset: -4px; }
.cover { display: block; width: 100%; aspect-ratio: 1.95; object-fit: cover; }
.card-body { padding: .95rem 1rem 1rem; }
.card-link .card-body { display: flex; flex-direction: column; flex: 1; }
.course-meta, .card-footer { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: .15rem .45rem; }
.course-meta { color: var(--subtle); font-size: var(--fs-13); font-weight: 500; }
.card-body h2, .card-body h3 { margin: .34rem 0 .4rem; }
.card-body p { color: var(--muted); font-size: var(--fs-14); overflow-wrap: anywhere; }
.card-link p { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: .9rem; }
.meta { font-size: var(--fs-14); color: var(--muted); overflow-wrap: anywhere; }
.empty { background: var(--surface); border-radius: var(--r-lg); padding: 2.35rem clamp(1rem, 4vw, 2rem); }
.empty h1, .empty h2 { margin-bottom: .65rem; }
.empty p { color: var(--muted); }
.pager { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: .35rem; margin-top: 1.6rem; }
.pager a, .pager .current { display: grid; place-items: center; min-width: 40px; min-height: 40px; padding-inline: .7rem; border-radius: var(--r-sm); text-decoration: none; font-variant-numeric: tabular-nums; }
.pager a:hover { background: var(--ice); color: var(--blue-hover); }
.pager .current { background: var(--blue); color: var(--white); font-weight: 700; }
.pager .gap { color: var(--muted); }
.back { color: var(--blue-hover); display: inline-block; font-weight: 700; margin-bottom: 1rem; text-decoration: none; }
.back:hover { text-decoration: underline; }
.detail-grid, .learning-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(250px, 320px); gap: clamp(1.25rem, 4vw, 3rem); align-items: start; }
.detail-grid h1 { margin-top: .45rem; }
.detail-side .price { font-size: var(--fs-24); letter-spacing: -.02em; }
.detail-side .actions { display: grid; gap: .6rem; }
.detail-side .button, .detail-side form { width: 100%; }
.facts { display: flex; flex-wrap: wrap; gap: .3rem 0; margin: 0; padding: 0; list-style: none; color: var(--muted); font-size: var(--fs-14); }
.facts li + li::before { content: "·"; margin-inline: .5rem; }
.side-progress { color: var(--muted); font-size: var(--fs-14); }
.side-progress progress { margin-bottom: .2rem; }
.notice { margin: 0; padding: .75rem .85rem; border-radius: var(--r-sm); background: var(--surface); color: var(--muted); font-size: var(--fs-14); }
.section-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: .5rem; margin-top: 2.4rem; }
.section-heading h2 { margin-bottom: .55rem; }
.syllabus { list-style: none; margin: 0; padding: 0; }
.syllabus li + li { margin-top: 3px; }
.syllabus li a, .lesson-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: .65rem; border-radius: var(--r-sm); padding: .65rem .6rem; text-decoration: none; }
.syllabus li a:hover, .syllabus .selected { background: var(--ice); border-radius: var(--r-sm); }
.syllabus .selected { color: var(--blue-hover); font-weight: 800; }
.lesson-index { display: grid; place-items: center; min-width: 1.55rem; height: 1.55rem; border-radius: var(--r-xs); background: var(--surface); color: var(--muted); font-size: var(--fs-13); font-variant-numeric: tabular-nums; }
.selected .lesson-index { background: var(--blue); color: white; }
.syllabus small { color: var(--blue-hover); white-space: nowrap; font-weight: 600; }
.syllabus .locked { color: var(--muted); }
.syllabus .locked .lesson-index { opacity: .7; }
.lock { width: .85rem; height: .85rem; margin-right: .35rem; vertical-align: -.1em; fill: currentColor; opacity: .75; }
.duration { display: inline-flex; align-items: center; white-space: nowrap; }
.page-lesson { background: var(--surface); }
.page-lesson header { background: var(--white); }
.learning-main, .curriculum { padding: clamp(1rem, 2.5vw, 1.75rem); border-radius: var(--r-lg); background: var(--white); }
.learning-main h1 { font-size: var(--fs-24); margin-bottom: .95rem; }
.lesson-bar { display: flex; align-items: baseline; flex-wrap: wrap; gap: .5rem 1rem; }
.player { display: block; width: 100%; aspect-ratio: 16 / 9; background: var(--ink); border: 0; border-radius: var(--r-md); }
.prose { max-width: 72ch; overflow-wrap: anywhere; }
.prose img, .prose video { max-width: 100%; height: auto; }
.prose iframe { max-width: 100%; }
.prose pre { overflow: auto; }
.notes { margin-top: 1.25rem; border-top: 1px solid var(--line); padding-top: 1rem; color: var(--muted); }
.notes h2 { font-size: var(--fs-20); color: var(--ink); margin-bottom: .55rem; }
.lesson-actions { margin-top: 1.4rem; display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; }
.lesson-actions form { margin-left: auto; }
.done { color: #00a76f; font-weight: 700; }
.upsell { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.5rem; padding: 1.1rem 1.2rem; border-radius: var(--r-md); background: var(--ice); }
.upsell p { margin: .25rem 0 0; color: var(--muted); font-size: var(--fs-14); }
.upsell-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
.upsell .notice { background: var(--white); }
.assessment-result { display: flex; flex-wrap: wrap; align-items: baseline; gap: .3rem .8rem; padding: .8rem .95rem; border-radius: var(--r-sm); background: var(--surface); }
.assessment-result.passed strong { color: #00a76f; }
.assessment-result.failed strong { color: #e5383b; }
.assessment-review { margin-top: .7rem; }
.assessment-review summary { cursor: pointer; color: var(--blue-hover); font-weight: 700; }
.assessment-review li { margin-top: .8rem; }
.assessment-review .incorrect .meta { color: #e5383b; }
.explanation { padding-left: .8rem; border-left: 3px solid var(--line); }
.assessment-form ol { padding-left: 1.2rem; }
.assessment-form li + li { margin-top: 1rem; }
.assessment-form fieldset { margin: 0; padding: 0; border: 0; }
.assessment-form .question-prompt { color: var(--ink); font-weight: 700; }
.question-prompt > :last-child { margin-bottom: 0; }
.assessment-form .question-prompt small { color: var(--blue-hover); }
.choice { display: flex; align-items: flex-start; gap: .55rem; margin-top: .45rem; padding: .6rem .75rem; border: 1px solid var(--line); border-radius: var(--r-sm); cursor: pointer; color: var(--ink); }
.choice:hover { border-color: #9db8f8; }
.choice:has(input:checked) { border-color: var(--blue); background: var(--ice); }
.choice input { width: auto; min-height: auto; margin-top: .3rem; accent-color: var(--blue); }
.assessment-form .button { margin-top: 1rem; }
.curriculum summary { cursor: pointer; font-weight: 800; font-size: var(--fs-18); }
.curriculum-status { padding-block: .65rem; color: var(--muted); }
.enrolled-card h2 a { text-decoration: none; }
.enrolled-card h2 a:hover { color: var(--blue-hover); }
.cover-link { display: block; }
.status.state-active { color: var(--blue-hover); }
.status.state-completed { color: #00a76f; }
.card-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
progress { display: block; width: 100%; margin: .45rem 0 .7rem; height: .58rem; accent-color: var(--blue); }
.account-shell { max-width: 580px; margin-inline: auto; }
.account-shell .panel { padding: 1.2rem; border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--white); }
.account-form, .account-form .field, .account-summary { display: grid; gap: .65rem; }
.account-form { gap: .95rem; }
.account-form label { font-weight: 700; }
.account-form input[type="checkbox"] { width: auto; min-height: auto; }
.account-links { margin-top: 1rem; display: flex; flex-wrap: wrap; gap: .75rem; }
.registration-consent-row { display: flex; flex-wrap: wrap; gap: .4rem; }
.form-alert, .account-shell .notice { background: var(--ice); border-radius: var(--r-sm); padding: .8rem; }
.account-summary { margin-bottom: 1rem; }
.account-summary strong { margin-left: .5rem; }
@media (min-width: 841px) {
  .detail-side, .curriculum { position: sticky; top: 1.5rem; }
  .curriculum { max-height: calc(100dvh - 3rem); overflow: auto; }
}
@media (max-width: 840px) {
  .detail-grid, .learning-grid { grid-template-columns: 1fr; }
  .detail-side { width: min(100%, 430px); }
  .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .topbar:has(.top-actions) { flex-wrap: wrap; gap: .4rem 1rem; padding-block: .55rem; }
  .topbar:has(.top-actions) nav { order: 3; width: 100%; justify-content: space-between; }
}
@media (max-width: 540px) {
  .topbar { flex-wrap: wrap; gap: .55rem .75rem; min-height: 62px; padding-block: .5rem; }
  .topbar nav { gap: .65rem; }
  .topbar nav a { font-size: var(--fs-13); }
  .topbar .account { min-height: 39px; padding-inline: .7rem; font-size: var(--fs-13); }
  .brand { font-size: var(--fs-16); }
  .brand-mark { width: 26px; height: 26px; }
  .cards { grid-template-columns: 1fr; }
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

export const styles = baseStyles + showcaseStyles + storeStyles + typeStyles + commerceStyles;

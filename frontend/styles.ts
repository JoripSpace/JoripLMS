export const styles = `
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
  font-family: Pretendard, "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif;
  line-height: 1.58;
  word-break: keep-all;
}
* { box-sizing: border-box; }
body { margin: 0; min-height: 100dvh; display: flex; flex-direction: column; }
a { color: inherit; text-underline-offset: .2em; }
button, input { font: inherit; }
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
.brand-mark { display: inline-flex; align-items: center; gap: 2px; width: 27px; height: 27px; padding: 5px; border-radius: 9px; background: var(--blue); }
.brand-mark i { display: block; height: 8px; width: 4px; border-radius: 2px; background: white; transform: skewY(-20deg); }
.brand-mark i:nth-child(2) { height: 11px; }
.brand-mark i:nth-child(3) { height: 15px; }
.topbar nav { display: flex; align-items: center; gap: clamp(.7rem, 2.6vw, 1.7rem); }
.topbar nav a { padding-block: .5rem; color: var(--muted); font-size: .92rem; font-weight: 650; text-decoration: none; white-space: nowrap; }
.topbar nav a[aria-current="page"], .topbar nav a:hover { color: var(--blue); }
.topbar .account { margin-left: auto; }
.wrap { flex: 1; padding-top: clamp(1.65rem, 4vw, 3rem); padding-bottom: 4rem; }
.sample-notice { margin: 0 0 1.35rem; padding: .75rem 1rem; border-radius: 10px; color: var(--blue-hover); background: var(--ice); font-size: .9rem; }
.sample-notice strong { margin-right: .45rem; }
.site-footer { border-top: 1px solid var(--line); background: var(--surface); }
.footer-inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .65rem 1.5rem; padding-block: 1.35rem; }
.footer-brand { font-weight: 800; letter-spacing: -.04em; text-decoration: none; }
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
.search { display: flex; flex: 1 1 310px; align-items: center; gap: .5rem; }
input { background: var(--surface); width: 100%; min-width: 0; min-height: 46px; padding: .6rem .8rem; border: 1px solid transparent; border-radius: 10px; color: var(--ink); }
input:hover { border-color: var(--line); }
input::placeholder { color: var(--muted); opacity: 1; }
.search input { padding-inline: 1rem; }
.filters { display: flex; gap: .45rem; flex: 0 1 auto; flex-wrap: wrap; align-items: center; }
.filter-field { display: flex; min-width: 0; align-items: center; gap: .45rem; border-radius: 10px; background: var(--surface); padding-left: .65rem; font-size: .875rem; }
.filter-field span { white-space: nowrap; font-weight: 750; }
.filter-field input { padding-inline: .35rem; width: 6rem; }
.reset-filters { padding-inline: .3rem; color: var(--muted); font-size: .85rem; }
.cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(.75rem, 2vw, 1.4rem); }
.card { min-width: 0; border: 1px solid var(--line); border-radius: 17px; background: var(--white); overflow: hidden; }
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
.pager { display: flex; align-items: center; justify-content: center; gap: 1rem; margin-top: 1.4rem; }
.back { color: var(--blue-hover); display: inline-block; font-weight: 750; margin-bottom: 1rem; text-decoration: none; }
.back:hover { text-decoration: underline; }
.detail-grid, .learning-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(250px, 320px); gap: clamp(1.25rem, 4vw, 3rem); align-items: start; }
.detail-grid h1 { margin-top: .45rem; }
.detail-side .price { font-size: 1.45rem; letter-spacing: -.04em; }
.detail-side .actions { display: grid; gap: .6rem; }
.detail-side .button { width: 100%; }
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
.duration { white-space: nowrap; }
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
.curriculum summary { cursor: pointer; font-weight: 800; font-size: 1.15rem; }
.curriculum-status { padding-block: .65rem; color: var(--muted); }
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
@media (max-width: 840px) {
  .featured { min-height: 225px; }
  .detail-grid, .learning-grid { grid-template-columns: 1fr; }
  .detail-side { width: min(100%, 430px); }
  .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 540px) {
  .topbar { flex-wrap: wrap; gap: .55rem .75rem; min-height: 62px; padding-block: .5rem; }
  .topbar nav { gap: .65rem; }
  .topbar nav a { font-size: .83rem; }
  .topbar .account { min-height: 39px; padding-inline: .7rem; font-size: .83rem; }
  .brand { font-size: 1.06rem; }
  .brand-mark { width: 23px; height: 23px; padding: 4px; }
  .featured { grid-template-columns: 1fr; border-radius: 17px; }
  .featured-media .cover { min-height: 0; height: auto; aspect-ratio: 2.35; }
  .cards { grid-template-columns: 1fr; }
  .filters { width: 100%; }
  .filters .button { font-size: .82rem; padding-inline: .6rem; }
  .filter-field input { width: 3.65rem; }
  .syllabus li a, .lesson-row { gap: .5rem; }
}
@media (max-width: 340px) {
  .topbar nav { order: 3; width: 100%; }
}
`;

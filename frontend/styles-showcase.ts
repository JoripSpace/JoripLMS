// Home, course tiles, reviews and wishlist styles layered on top of the base learner styles.
export const showcaseStyles = `
.tone-0 { --tone-soft: #e8f0fe; --tone-ink: #1f5af2; }
.tone-1 { --tone-soft: #e2f7ee; --tone-ink: #00a76f; }
.tone-2 { --tone-soft: #fff1df; --tone-ink: #f57c00; }
.tone-3 { --tone-soft: #ffebee; --tone-ink: #e5383b; }
.tone-4 { --tone-soft: #eceef2; --tone-ink: #091227; }
.tone-5 { --tone-soft: #e0f2ff; --tone-ink: #0a84ff; }
.accent { color: var(--blue); }

.top-search { flex: 0 1 300px; margin-left: auto; }
.top-search input { min-height: 40px; padding-inline: 1rem; border-radius: var(--r-sm); font-size: var(--fs-14); }
.topbar .top-search ~ .account, .topbar .top-search ~ .top-actions { margin-left: 0; }
.float-help { position: fixed; right: clamp(1rem, 2.5vw, 1.8rem); bottom: clamp(1rem, 2.5vw, 1.8rem); z-index: 15; padding: .8rem 1.15rem; border-radius: var(--r-pill); background: var(--ink); color: #fff; font-size: var(--fs-14); font-weight: 700; text-decoration: none; box-shadow: 0 6px 18px rgba(9, 18, 39, .28); }
.float-help:hover { background: var(--blue); }

.hero-carousel { --hero-bg: #152233; position: relative; }
.hero-track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; border-radius: var(--r-md); }
.hero-track::-webkit-scrollbar { display: none; }
.hero-slide { position: relative; isolation: isolate; flex: 0 0 100%; display: grid; align-items: center; min-height: clamp(246px, 24vw, 280px); overflow: hidden; background: var(--hero-bg); scroll-snap-align: start; }
.hero-copy { z-index: 1; width: min(54%, 570px); padding: clamp(1.25rem, 2.9vw, 2rem) clamp(1.4rem, 4vw, 3rem); color: #fff; }
.hero-label { display: inline-block; margin-bottom: .9rem; padding: .2rem .55rem; border-radius: var(--r-xs); background: var(--tone-ink); color: #fff; font-size: var(--fs-12); font-weight: 700; }
.hero-topic { display: block; margin-bottom: .6rem; color: #cfd9e5; font-size: var(--fs-13); font-weight: 700; }
.hero-slide h2 { margin-bottom: .55rem; color: inherit; font-size: var(--fs-32); font-weight: 800; }
.hero-slide p { max-width: 40ch; margin-bottom: 1rem; color: #e0e7ef; font-size: var(--fs-14); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.hero-copy .button { min-height: 39px; padding: .5rem .85rem; border-color: #fff; background: #fff; color: var(--hero-bg); }
.hero-copy .button:hover { border-color: #e0e7ef; background: #e0e7ef; }
.hero-cta { color: inherit; font-size: var(--fs-14); font-weight: 700; text-decoration: none; }
.hero-cta:hover { text-decoration: underline; }
.hero-copy a:focus-visible, .hero-controls button:focus-visible { outline-color: #fff; }
.hero-media { position: absolute; inset: 0 0 0 32%; }
.hero-media .cover { width: 100%; height: 100%; aspect-ratio: auto; object-fit: cover; object-position: center 8%; filter: saturate(.78); }
.hero-media .type-cover strong, .hero-media .type-chip, .hero-media .type-cover i { display: none; }
.hero-media::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, var(--hero-bg), rgba(21,34,51,.94) 18%, rgba(21,34,51,.56) 39%, rgba(21,34,51,.12) 75%); }
.hero-controls { position: absolute; z-index: 2; right: 1rem; bottom: 1rem; display: flex; align-items: center; gap: .15rem; padding: .25rem; border-radius: var(--r-pill); background: rgba(22, 33, 56, .72); color: #fff; font-size: var(--fs-13); }
.hero-controls[hidden] { display: none; }
.hero-controls button { display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: #fff; font-size: var(--fs-16); }
.hero-controls .hero-toggle { font-size: var(--fs-12); }
.hero-controls button:hover { background: rgba(255, 255, 255, .18); }
.hero-count { padding-inline: .35rem; font-variant-numeric: tabular-nums; }

.promo-slide { min-height: clamp(228px, 24vw, 290px); background: var(--promo-bg); }
.promo-blue { --promo-bg: #d0e3fa; }
.promo-oat { --promo-bg: #f2e8d7; }
.promo-lavender { --promo-bg: #e3daf4; }
.promo-teal { --promo-bg: #d0eae8; }
.promo-art { position: absolute; inset: auto 0 0 auto; height: 100%; aspect-ratio: 1400 / 626; }
.promo-art img { display: block; width: 100%; height: 100%; }
.promo-art::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, var(--promo-bg), transparent 27%); }
.promo-slide .hero-copy { width: min(59%, 610px); padding-inline-start: clamp(1.2rem, 6vw, 4.75rem); color: #152233; }
.promo-slide h2 { max-width: 15em; font-size: clamp(1.5rem, 3vw, 2.45rem); font-weight: 750; text-wrap: balance; }
.promo-slide p { margin-bottom: .8rem; color: #405065; }
.promo-slide .hero-cta { display: inline-flex; align-items: center; min-height: 36px; gap: .35rem; font-weight: 650; }
.promo-slide .hero-cta:focus-visible, .promo-carousel .hero-controls button:focus-visible { outline-color: var(--blue); }
.promo-carousel .hero-controls { color: #152233; background: rgba(255, 255, 255, .85); }
.promo-carousel .hero-controls button:hover { background: rgba(21, 34, 51, .09); }
.hero-slide.message-slide { min-height: 0; align-items: center; background: var(--promo-bg); }
.message-copy { width: 56%; padding: 1.5rem clamp(1.25rem, 6vw, 4.75rem); overflow-wrap: anywhere; }
.message-copy .hero-label { background: rgba(255, 255, 255, .7); color: var(--ink); }
.message-slide p { color: var(--ink); }
.message-art { position: absolute; inset: 0 0 0 auto; width: 44%; height: 100%; object-fit: cover; }

.quick-nav { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: .9rem .5rem; margin-top: clamp(1.6rem, 3vw, 2.2rem); }
.quick-nav a { display: grid; justify-items: center; gap: .5rem; padding: .25rem .2rem; color: var(--ink); text-align: center; text-decoration: none; }
.quick-tile { display: grid; place-content: center; width: 84px; height: 84px; border-radius: 30%; background: var(--tone-soft); color: var(--tone-ink); font-size: var(--fs-16); font-weight: 800; line-height: 1.15; letter-spacing: -.04em; transition: transform .15s; }
@supports (corner-shape: squircle) { .quick-nav .quick-tile { border-radius: 50%; corner-shape: squircle; } }
.quick-count { color: var(--muted); font-size: var(--fs-12); font-weight: 600; }
.quick-nav a:hover .quick-tile { transform: translateY(-2px); }
.qtone-all { --tone-soft: #111111; --tone-ink: #ffffff; }
.qtone-design { --tone-soft: #ffe1ee; --tone-ink: #e8005f; }
.qtone-code { --tone-soft: #dde9ff; --tone-ink: #0058f0; }
.qtone-work { --tone-soft: #d8f6e6; --tone-ink: #00954f; }
.qtone-ai { --tone-soft: #eadfff; --tone-ink: #6a24ea; }
.qtone-career { --tone-soft: #ffedd6; --tone-ink: #e86a00; }
.qtone-startup { --tone-soft: #ffe3d9; --tone-ink: #f03a00; }
.qtone-money { --tone-soft: #d5f3f5; --tone-ink: #008d9c; }
.qtone-other { --tone-soft: #fff1c7; --tone-ink: #b87c00; }

.rail-section .section-heading { margin-top: 0; margin-bottom: .85rem; }
.rail-tools { display: flex; align-items: center; gap: .35rem; }
.rail-tools .text-link { margin-right: .35rem; font-size: var(--fs-14); }
.rail-button { display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border: 1px solid var(--line); border-radius: 50%; background: #fff; color: var(--ink); font-size: var(--fs-18); line-height: 1; }
.rail-button:hover:not(:disabled) { border-color: var(--blue); color: var(--blue-hover); }
.rail-button:disabled { opacity: .35; cursor: default; }
.rail-button[hidden] { display: none; }
.rail { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 3rem) / 4); gap: 1rem; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding: .25rem .1rem .4rem; margin-inline: -.1rem; }
.rail::-webkit-scrollbar { display: none; }
.rail > * { scroll-snap-align: start; }

.course-tile { position: relative; display: flex; flex-direction: column; border: 0; border-radius: var(--r-md); background: transparent; overflow: visible; }
.course-tile .cover-frame { position: static; display: grid; grid-template-columns: minmax(0, 1fr); overflow: hidden; border-radius: var(--r-sm); background: var(--surface); box-shadow: inset 0 0 0 1px rgba(9, 18, 39, .04); }
.course-tile .cover, .course-tile .badge, .course-tile .wish-icon { grid-area: 1 / 1; }
.course-tile .cover { aspect-ratio: 16 / 10; transition: transform .35s ease; }
.course-tile img.cover { object-position: center; }
.course-tile:hover img.cover { transform: scale(1.035); }
.course-tile .card-body { display: flex; flex: 1; flex-direction: column; gap: .4rem; padding: .8rem .1rem 0; }
.tile-title { display: flex; align-items: flex-start; gap: .5rem; margin: 0; color: var(--title); font-size: var(--fs-16); font-weight: 600; line-height: 1.45; letter-spacing: -.02em; }
.tile-link { display: -webkit-box; min-height: 2.9em; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-decoration: none; }
.tile-link::after { content: ""; position: absolute; inset: 0; z-index: 1; border-radius: var(--r-sm); }
.tile-link:focus-visible { outline: none; }
.course-tile:has(.tile-link:focus-visible) { outline: 3px solid var(--blue); outline-offset: 4px; }
.course-tile:hover .tile-link { color: var(--blue); }
.tile-meta { display: flex; align-items: center; gap: .45rem; min-width: 0; font-size: var(--fs-13); font-weight: 500; line-height: 1.3; }
.tile-meta > * + *::before { content: ""; display: inline-block; width: 1px; height: .7em; margin-right: .45rem; background: #cfd5df; vertical-align: 0; }
.tile-instructor { min-width: 0; margin: 0; overflow: hidden; color: var(--subtle); font-size: var(--fs-13); text-overflow: ellipsis; white-space: nowrap; }
.tile-rating { display: inline-flex; align-items: center; gap: .2rem; color: var(--ink); font-variant-numeric: tabular-nums; white-space: nowrap; }
.tile-rating svg { width: 14px; height: 14px; fill: #ffb400; }
.tile-rating span { color: var(--subtle); }
.tile-rating.is-empty { color: var(--subtle); font-size: var(--fs-13); }
.tile-foot { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem .5rem; margin-top: auto; padding-top: .1rem; }
.tile-price { color: var(--ink); font-size: var(--fs-16); font-weight: 750; letter-spacing: -.01em; font-variant-numeric: tabular-nums; white-space: nowrap; }
.tile-price.is-free { color: #0b8a5f; }
.chips { display: flex; flex-wrap: wrap; gap: .25rem; margin: 0; }
.chip { display: inline-flex; align-items: center; height: 20px; padding: 0 6px; border-radius: var(--r-xs); background: #f2f3f5; color: var(--muted); font-size: var(--fs-12); font-weight: 600; line-height: 1; }
.chip-best { background: #e6f3ff; color: #0a6ee0; }
.chip-new { background: #ffebef; color: #e04e4a; }
.chip-free { background: #fef2e5; color: #f57c00; }
.course-tile .badge { position: static; align-self: start; justify-self: start; z-index: 2; margin: .6rem; }
.tile-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2.2rem 1.1rem; }

.type-cover { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: .4rem; padding: 7% 8%; overflow: hidden; background: var(--tone-ink); color: #fff; container-type: inline-size; }
.type-cover strong { position: relative; z-index: 1; max-width: 88%; font-size: clamp(.8rem, 8.6cqi, 2.4rem); font-weight: 800; line-height: 1.24; letter-spacing: -.03em; text-wrap: balance; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.type-chip { position: relative; z-index: 1; align-self: flex-start; margin-bottom: auto; padding: .2em .6em; border-radius: var(--r-xs); background: rgba(255, 255, 255, .2); font-size: clamp(.6rem, 4cqi, .9rem); font-weight: 700; }
.type-cover i { display: none; }

.wish-form { margin: 0; }
.wish-icon { align-self: end; justify-self: end; z-index: 2; margin: .55rem; }
.wish-button { cursor: pointer; }
.wish-button svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; }
.wish-icon .wish-button { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: var(--r-pill); background: rgba(255, 255, 255, .82); color: #334052; box-shadow: 0 2px 8px rgba(9, 18, 39, .12); }
.wish-icon .wish-button svg { width: 20px; height: 20px; }
.wish-icon .wish-button:hover { transform: scale(1.08); }
.wish-button[aria-pressed="true"] { color: #ff3b5c; }
.wish-button[aria-pressed="true"] svg { fill: currentColor; }
.wish-wide .wish-button { display: flex; width: 100%; min-height: 46px; align-items: center; justify-content: center; gap: .4rem; border: 1px solid var(--line); border-radius: var(--r-sm); background: #fff; color: var(--ink); font-weight: 700; }
.wish-wide .wish-button[aria-pressed="true"] { border-color: #f6b4bd; color: #d12f45; }
.wish-count { color: var(--muted); font-weight: 600; }

.continue-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
.continue-card { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: .35rem .9rem; align-items: center; padding: .8rem; border: 1px solid var(--line); border-radius: var(--r-md); text-decoration: none; }
.continue-card:hover { border-color: var(--blue); }
.continue-thumb { grid-row: span 2; overflow: hidden; border-radius: var(--r-sm); }
.continue-thumb .cover { aspect-ratio: 1.3; }
.continue-body { display: grid; min-width: 0; }
.continue-body strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.continue-body .meta { font-size: var(--fs-13); }
.continue-body progress { margin: .3rem 0 0; }
.continue-go { color: var(--blue-hover); font-size: var(--fs-13); font-weight: 700; }

.finder { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem 2rem; margin-top: clamp(1.9rem, 4vw, 3.4rem); padding: clamp(1.3rem, 3vw, 1.8rem) clamp(1.3rem, 3.5vw, 2.2rem); border-radius: var(--r-md); background: var(--surface); }
.finder h2 { margin-bottom: .3rem; font-size: var(--fs-20); }
.finder p { margin: 0; color: var(--muted); font-size: var(--fs-14); }
.finder-chips { display: flex; flex-wrap: wrap; gap: .45rem; }
.finder-chip { display: inline-flex; align-items: center; gap: .35rem; height: 40px; padding: 0 1rem; border: 1px solid var(--line); border-radius: var(--r-pill); background: #fff; color: var(--ink); font-size: var(--fs-14); font-weight: 600; text-decoration: none; }
.finder-chip span { color: var(--blue); font-size: var(--fs-13); font-weight: 700; }
.finder-chip:hover { border-color: var(--blue); color: var(--blue); }
.finder-chip.all { border-color: var(--blue); background: var(--blue); color: #fff; }
.finder-chip.all:hover { background: var(--blue-hover); color: #fff; }

.stars { display: inline-flex; gap: 1px; vertical-align: middle; }
.stars > span { display: inline-flex; }
.stars svg { width: .95rem; height: .95rem; fill: #d6dce6; }
.stars .on svg { fill: #ffc107; }

.review-band { display: block; margin-top: clamp(2.2rem, 5vw, 4rem); padding-block: clamp(1.8rem, 4vw, 3rem); background: var(--surface); box-shadow: 0 0 0 100vmax var(--surface); clip-path: inset(0 -100vmax); }
.review-band-intro { display: flex; flex-wrap: wrap; align-items: baseline; gap: .3rem 1rem; margin-bottom: 1.2rem; }
.review-band-intro h2 { margin-bottom: 0; }
.review-band-intro p { margin: 0; color: var(--muted); font-size: var(--fs-16); }
.review-marquee { width: 100vw; margin-inline: calc(50% - 50vw); padding-block: .3rem; overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent); }
.review-track { display: flex; width: max-content; animation: review-loop 60s linear infinite; }
.review-set { display: flex; gap: .9rem; padding-right: .9rem; }
.review-set .review-card { flex: 0 0 320px; }
.review-marquee:hover .review-track, .review-marquee:focus-within .review-track { animation-play-state: paused; }
@keyframes review-loop { to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) {
  .review-track { animation: none; }
  .review-marquee { overflow-x: auto; mask-image: none; }
  .review-set[aria-hidden] { display: none; }
}
.review-card { display: flex; flex-direction: column; gap: .6rem; padding: 1.2rem; border: 1px solid var(--line); border-radius: var(--r-md); background: #fff; text-decoration: none; transition: border-color .15s, transform .15s; }
.review-card:hover { border-color: var(--ink); transform: translateY(-2px); }
.review-course { color: var(--title); font-size: var(--fs-16); font-weight: 700; line-height: 1.4; letter-spacing: -.02em; }
.review-card p { margin: 0; color: var(--muted); font-size: var(--fs-14); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.review-by { display: flex; align-items: center; gap: .45rem; margin-top: auto; font-size: var(--fs-13); font-weight: 600; }
.review-go { display: grid; place-items: center; width: 28px; height: 28px; margin-left: auto; border: 1px solid var(--line); border-radius: 50%; }
.home-pass { margin-top: clamp(1.9rem, 4vw, 3.4rem); }
.home-pass .hero-label { background: #fff; color: var(--blue); }

.subject-tabs { display: flex; gap: .45rem; margin: -.4rem 0 1.4rem; padding-bottom: .2rem; overflow-x: auto; scrollbar-width: none; }
.subject-tabs a { flex: 0 0 auto; height: 40px; display: inline-flex; align-items: center; padding: 0 1rem; border: 1px solid var(--line); border-radius: var(--r-pill); background: #fff; color: var(--muted); font-size: var(--fs-14); font-weight: 600; text-decoration: none; }
.subject-tabs a:hover:not([aria-current="page"]) { border-color: var(--ink); color: var(--ink); }
.subject-tabs a[aria-current="page"] { border-color: var(--ink); background: var(--ink); color: #fff; }

.crumbs { display: flex; align-items: center; gap: .4rem; margin-bottom: 1rem; color: var(--muted); font-size: var(--fs-14); }
.crumbs a { text-decoration: none; }
.crumbs a:hover { color: var(--blue-hover); text-decoration: underline; }
.detail-summary { display: flex; flex-wrap: wrap; align-items: center; gap: .3rem 1rem; margin: -.6rem 0 1.4rem; color: var(--muted); font-size: var(--fs-14); }
.detail-tabs { position: sticky; top: 0; z-index: 5; display: flex; gap: 1.4rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--line); background: #fff; box-shadow: 0 -1px 0 #fff, -12px 0 0 #fff, 12px 0 0 #fff; }
.detail-tabs a { margin-bottom: -1px; padding: .85rem .1rem; border-bottom: 2px solid transparent; color: var(--muted); font-weight: 700; text-decoration: none; }
.detail-tabs a:hover, .detail-tabs a:focus-visible { border-color: var(--ink); color: var(--ink); }
.detail-tabs small { margin-left: .15rem; color: var(--blue); font-size: var(--fs-14); font-weight: 700; }
.detail-panel { scroll-margin-top: 4rem; }
.detail-panel + .detail-panel { margin-top: 2.6rem; }
.detail-panel > .section-heading { margin-top: 0; }
.detail-side .wish-form { margin-top: .1rem; }

.review-summary { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 1.2rem 2.5rem; margin-bottom: 1.2rem; padding: 1.3rem 1.5rem; border-radius: var(--r-md); background: var(--surface); }
.review-score { display: grid; justify-items: center; gap: .25rem; min-width: 120px; }
.review-score strong { font-size: var(--fs-40); font-weight: 800; line-height: 1; letter-spacing: -.02em; }
.review-score .stars svg { width: 1.15rem; height: 1.15rem; }
.review-score > span:last-child { color: var(--muted); font-size: var(--fs-13); }
.distribution { display: grid; gap: .35rem; margin: 0; }
.distribution div { display: grid; grid-template-columns: 2.4rem minmax(0, 1fr); align-items: center; gap: .6rem; color: var(--muted); font-size: var(--fs-13); }
.distribution dd { display: flex; align-items: center; gap: .6rem; margin: 0; }
.distribution dd span { min-width: 1.6rem; text-align: right; font-variant-numeric: tabular-nums; }
meter { flex: 1; width: 100%; height: .5rem; border-radius: var(--r-pill); background: #e1e7f0; }
meter::-webkit-meter-bar { height: .5rem; border: 0; border-radius: var(--r-pill); background: #e1e7f0; }
meter::-webkit-meter-optimum-value { border-radius: var(--r-pill); background: #ffc107; }
meter::-moz-meter-bar { border-radius: var(--r-pill); background: #ffc107; }
.reviews .notice { margin-bottom: 1rem; }
.review-list { margin: 1rem 0 0; padding: 0; list-style: none; }
.review-item { padding: 1rem 0; border-bottom: 1px solid var(--line); }
.review-head { display: flex; flex-wrap: wrap; align-items: center; gap: .3rem .6rem; margin-bottom: .4rem; font-size: var(--fs-14); }
.review-head time { color: var(--muted); }
.review-item p { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.review-reply { margin-top: .7rem; padding: .75rem .9rem; border-radius: var(--r-sm); background: var(--surface); font-size: var(--fs-14); }
.review-reply strong { margin-right: .5rem; color: var(--blue-hover); font-size: var(--fs-13); }
.review-reply time { color: var(--muted); font-size: var(--fs-13); }
.review-reply p { margin-top: .3rem; color: var(--ink); }
.review-form { display: grid; gap: .6rem; margin-bottom: .4rem; padding: 1.2rem; border: 1px solid var(--line); border-radius: var(--r-md); }
.star-input { margin: 0; padding: 0; border: 0; }
.star-input legend { margin-bottom: .2rem; padding: 0; font-weight: 700; }
.star-options { display: inline-flex; flex-direction: row-reverse; gap: .15rem; }
.star-options input { position: absolute; width: 1px; height: 1px; min-height: 0; opacity: 0; }
.star-options label { color: #d6dce6; font-size: 32px; line-height: 1; cursor: pointer; transition: color .1s; }
.star-options input:checked ~ label, .star-options label:hover, .star-options label:hover ~ label { color: #ffc107; }
.star-options input:focus-visible + label { border-radius: var(--r-xs); outline: 3px solid var(--blue); outline-offset: 2px; }
.review-label { font-weight: 700; }
.review-form textarea { width: 100%; min-height: 110px; padding: .75rem .85rem; border: 1px solid #d5dae3; border-radius: var(--r-sm); color: var(--ink); font: inherit; resize: vertical; }
.review-actions { display: flex; justify-content: flex-end; }
.review-delete { margin: 0 0 .6rem; text-align: right; }
.mobile-cta { display: none; }

@media (max-width: 1020px) {
  .top-search { display: none; }
  .topbar .top-search ~ .account, .topbar .top-search ~ .top-actions { margin-left: auto; }
  .tile-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .rail { grid-auto-columns: calc((100% - 2rem) / 3); }
}
@media (max-width: 840px) {
  .hero-copy { width: min(62%, 500px); }
  .rail { grid-auto-columns: calc((100% - 1rem) / 2.3); }
  .tile-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .continue-list { grid-template-columns: 1fr; }
  .review-set .review-card { flex-basis: 270px; }
  .mobile-cta { position: fixed; inset: auto 0 0 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .7rem clamp(1rem, 3.5vw, 2rem) calc(.7rem + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); background: #fff; box-shadow: 0 -6px 20px rgba(22, 33, 56, .08); }
  .mobile-cta div { display: grid; }
  .mobile-cta span { color: var(--muted); font-size: var(--fs-13); }
  .mobile-cta > .button, .mobile-cta > form { flex: 0 1 220px; }
  .mobile-cta form .button { width: 100%; }
  body:has(.mobile-cta) .site-footer { padding-bottom: 76px; }
  body:has(.mobile-cta) .float-help { display: none; }
}
@media (max-width: 540px) {
  .hero-slide { align-items: end; min-height: 292px; }
  .hero-media { inset: 0 0 0 10%; }
  .hero-media .cover { object-position: left 25%; }
  .hero-media::after { background: linear-gradient(90deg, var(--hero-bg), transparent 47%), linear-gradient(0deg, var(--hero-bg), rgba(21,34,51,.9) 34%, rgba(21,34,51,.45) 67%, rgba(21,34,51,.08)); }
  .hero-copy { width: 100%; padding: 5rem 1.15rem 1.15rem; }
  .hero-controls { top: .7rem; right: .7rem; bottom: auto; }
  .promo-slide { min-height: 212px; align-items: center; }
  .promo-slide .hero-copy { width: 61%; padding: 1rem 0 1.85rem 1rem; }
  .promo-slide h2 { font-size: clamp(1.1rem, 5.7vw, 1.375rem); }
  .promo-slide p { margin-bottom: .35rem; font-size: var(--fs-13); }
  .promo-art { height: 92%; right: -6%; }
  .promo-carousel .hero-controls { top: auto; bottom: .35rem; right: .35rem; }
  .message-copy { width: 61%; padding: 3rem .5rem 1.25rem 1rem; }
  .message-slide h2 { font-size: var(--fs-22); }
  .message-art { width: 39%; }
  .quick-nav { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: 76px; overflow-x: auto; scrollbar-width: none; }
  .quick-tile { width: 68px; height: 68px; font-size: var(--fs-14); }
  .rail { grid-auto-columns: 70%; }
  .tile-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.3rem .75rem; }
  .tile-title { font-size: var(--fs-14); gap: .4rem; }
  .tile-price { font-size: var(--fs-14); }
  .wish-icon .wish-button { width: 30px; height: 30px; }
  .review-summary { grid-template-columns: 1fr; }
  .detail-tabs { gap: 1rem; }
  .float-help { padding: .7rem .95rem; font-size: var(--fs-13); }
}
`;

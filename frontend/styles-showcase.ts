// Home, course tiles, reviews and wishlist styles layered on top of the base learner styles.
export const showcaseStyles = `
.tone-0 { --tone-soft: #eaf1ff; --tone-ink: #1f4fc4; --tone-a: #2557d6; --tone-b: #6a95ff; }
.tone-1 { --tone-soft: #e5f6f2; --tone-ink: #0f6e61; --tone-a: #0f7c6c; --tone-b: #43b9a3; }
.tone-2 { --tone-soft: #efeaff; --tone-ink: #4d33c0; --tone-a: #5236cc; --tone-b: #9279ff; }
.tone-3 { --tone-soft: #fff0ea; --tone-ink: #b8442b; --tone-a: #cf4f33; --tone-b: #ff9468; }
.tone-4 { --tone-soft: #e9eef7; --tone-ink: #1d3260; --tone-a: #17294f; --tone-b: #3e5f9c; }
.tone-5 { --tone-soft: #fff5e1; --tone-ink: #9a5a00; --tone-a: #b36400; --tone-b: #f0a73a; }
.accent { color: var(--blue); }

.top-search { flex: 0 1 300px; margin-left: auto; }
.top-search input { min-height: 40px; padding-inline: 1rem; border-radius: 999px; font-size: .88rem; }
.topbar .top-search ~ .account, .topbar .top-search ~ .top-actions { margin-left: 0; }
.float-help { position: fixed; right: clamp(1rem, 2.5vw, 1.8rem); bottom: clamp(1rem, 2.5vw, 1.8rem); z-index: 15; padding: .8rem 1.15rem; border-radius: 999px; background: #13284b; color: #fff; font-size: .9rem; font-weight: 750; text-decoration: none; box-shadow: 0 8px 24px rgba(19, 40, 75, .3); }
.float-help:hover { background: #0b1c38; }

.hero-carousel { position: relative; }
.hero-track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; border-radius: 22px; }
.hero-track::-webkit-scrollbar { display: none; }
.hero-slide { flex: 0 0 100%; display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); min-height: 320px; overflow: hidden; background: var(--tone-soft); scroll-snap-align: start; }
.hero-intro { --tone-soft: var(--ice); --tone-ink: var(--blue); }
.hero-copy { align-self: center; padding: clamp(1.4rem, 4.5vw, 3.4rem); }
.hero-label { display: inline-block; margin-bottom: .9rem; padding: .28rem .7rem; border-radius: 999px; background: var(--tone-ink); color: #fff; font-size: .78rem; font-weight: 750; }
.hero-slide h2 { margin-bottom: .7rem; font-size: clamp(1.7rem, 3.3vw, 2.75rem); font-weight: 850; }
.hero-intro h2 { font-size: clamp(2rem, 3.9vw, 3.3rem); }
.hero-slide p { max-width: 36ch; margin-bottom: 1.3rem; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.hero-intro .button.outline { background: #fff; border-color: #c3d5f0; }
.hero-cta { color: var(--tone-ink); font-weight: 750; text-decoration: none; }
.hero-cta:hover { text-decoration: underline; }
.hero-media { position: relative; min-width: 0; min-height: 0; }
.hero-media .cover { position: absolute; inset: 0; width: 100%; height: 100%; aspect-ratio: auto; object-fit: cover; }
.hero-controls { position: absolute; right: 1rem; bottom: 1rem; display: flex; align-items: center; gap: .15rem; padding: .25rem; border-radius: 999px; background: rgba(22, 33, 56, .72); color: #fff; font-size: .8rem; }
.hero-controls[hidden] { display: none; }
.hero-controls button { display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: #fff; font-size: 1rem; }
.hero-controls .hero-toggle { font-size: .62rem; }
.hero-controls button:hover { background: rgba(255, 255, 255, .18); }
.hero-count { padding-inline: .35rem; font-variant-numeric: tabular-nums; }

.quick-nav { display: grid; grid-template-columns: repeat(auto-fit, minmax(76px, 1fr)); gap: .6rem .4rem; margin-top: clamp(1.4rem, 3vw, 2.2rem); }
.quick-nav a { display: grid; justify-items: center; gap: .45rem; padding: .35rem .2rem; color: var(--ink); font-size: .84rem; font-weight: 650; text-align: center; text-decoration: none; }
.quick-icon { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 18px; background: var(--tone-soft); color: var(--tone-ink); transition: transform .15s; }
.quick-icon svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.quick-nav a:hover .quick-icon { transform: translateY(-2px); }
.quick-nav a:hover { color: var(--blue-hover); }

.rail-section .section-heading { margin-top: 0; margin-bottom: .85rem; }
.rail-tools { display: flex; align-items: center; gap: .35rem; }
.rail-tools .text-link { margin-right: .35rem; font-size: .88rem; text-decoration: none; }
.rail-tools .text-link:hover { text-decoration: underline; }
.rail-button { display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border: 1px solid var(--line); border-radius: 50%; background: #fff; color: var(--ink); font-size: 1.15rem; line-height: 1; }
.rail-button:hover:not(:disabled) { border-color: #b9cdf3; color: var(--blue-hover); }
.rail-button:disabled { opacity: .35; cursor: default; }
.rail-button[hidden] { display: none; }
.rail { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 3rem) / 4); gap: 1rem; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding: .25rem .1rem .4rem; margin-inline: -.1rem; }
.rail::-webkit-scrollbar { display: none; }
.rail > * { scroll-snap-align: start; }

.course-tile { position: relative; display: flex; flex-direction: column; border: 0; border-radius: 14px; background: transparent; overflow: visible; }
.course-tile .cover-frame { overflow: hidden; border-radius: 14px; background: var(--surface); }
.course-tile .cover { aspect-ratio: 16 / 10; transition: transform .25s ease; }
.course-tile:hover .cover { transform: scale(1.03); }
.course-tile .card-body { display: flex; flex: 1; flex-direction: column; gap: .3rem; padding: .75rem .1rem 0; }
.tile-title { display: flex; align-items: flex-start; gap: .45rem; margin: 0; font-size: 1rem; line-height: 1.42; letter-spacing: -.03em; }
.tile-link { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-decoration: none; }
.tile-link::after { content: ""; position: absolute; inset: 0; z-index: 1; border-radius: 14px; }
.tile-link:focus-visible { outline: none; }
.course-tile:has(.tile-link:focus-visible) { outline: 3px solid var(--blue); outline-offset: 4px; }
.course-tile:hover .tile-link { color: var(--blue-hover); }
.rank { display: grid; flex: 0 0 auto; place-items: center; min-width: 1.5rem; height: 1.5rem; margin-top: .05rem; border-radius: 6px; background: var(--ink); color: #fff; font-size: .8rem; font-weight: 800; }
.tile-instructor { margin: 0; color: var(--muted); font-size: .82rem; }
.course-tile .card-body p.tile-instructor { font-size: .82rem; }
.tile-meta { display: flex; align-items: center; justify-content: space-between; gap: .5rem; font-size: .84rem; }
.tile-rating { display: inline-flex; align-items: center; gap: .2rem; color: var(--ink); }
.tile-rating svg { width: .95rem; height: .95rem; fill: #ffb400; }
.tile-rating span { color: var(--muted); }
.tile-rating.empty { color: var(--muted); font-size: .8rem; }
.tile-price { color: var(--ink); font-weight: 800; }
.chips { display: flex; flex-wrap: wrap; gap: .3rem; margin-top: .15rem; }
.chip { display: inline-flex; align-items: center; padding: .1rem .45rem; border-radius: 5px; background: var(--surface); color: var(--muted); font-size: .72rem; font-weight: 700; line-height: 1.55; }
.chip-best { background: #e8f0ff; color: #1f4fc4; }
.chip-new { background: #ffeceb; color: #cc3a2d; }
.chip-free { background: #e7f6ef; color: #16794f; }
.course-tile .badge { z-index: 2; }
.tile-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.8rem 1rem; }

.type-cover { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: .4rem; padding: 7% 8%; overflow: hidden; background: linear-gradient(135deg, var(--tone-a), var(--tone-b)); color: #fff; container-type: inline-size; }
.type-cover strong { position: relative; z-index: 1; max-width: 88%; font-size: clamp(.8rem, 8.6cqi, 2.4rem); font-weight: 850; line-height: 1.24; letter-spacing: -.05em; text-wrap: balance; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.type-chip { position: relative; z-index: 1; align-self: flex-start; margin-bottom: auto; padding: .2em .6em; border-radius: 4px; background: rgba(255, 255, 255, .2); font-size: clamp(.6rem, 4cqi, .9rem); font-weight: 750; }
.type-cover i { position: absolute; border-radius: 50%; background: rgba(255, 255, 255, .14); }
.type-cover i:first-of-type { top: -22cqi; right: -14cqi; width: 62cqi; height: 62cqi; }
.type-cover i:last-of-type { top: 24cqi; right: 18cqi; width: 26cqi; height: 26cqi; background: rgba(255, 255, 255, .1); }

.wish-form { margin: 0; }
.wish-icon { position: absolute; right: .55rem; bottom: .55rem; z-index: 2; }
.wish-button { cursor: pointer; }
.wish-button svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; }
.wish-icon .wish-button { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 50%; background: rgba(255, 255, 255, .94); color: #8995a8; box-shadow: 0 2px 8px rgba(22, 33, 56, .18); }
.wish-icon .wish-button:hover { color: #f0445a; }
.wish-button[aria-pressed="true"] { color: #f0445a; }
.wish-button[aria-pressed="true"] svg { fill: currentColor; }
.wish-wide .wish-button { display: flex; width: 100%; min-height: 46px; align-items: center; justify-content: center; gap: .4rem; border: 1px solid var(--line); border-radius: 10px; background: #fff; color: var(--ink); font-weight: 700; }
.wish-wide .wish-button[aria-pressed="true"] { border-color: #f6b4bd; color: #d12f45; }
.wish-count { color: var(--muted); font-weight: 600; }

.continue-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
.continue-card { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: .35rem .9rem; align-items: center; padding: .8rem; border: 1px solid var(--line); border-radius: 14px; text-decoration: none; }
.continue-card:hover { border-color: #b9cdf3; }
.continue-thumb { grid-row: span 2; overflow: hidden; border-radius: 9px; }
.continue-thumb .cover { aspect-ratio: 1.3; }
.continue-body { display: grid; min-width: 0; }
.continue-body strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.continue-body .meta { font-size: .8rem; }
.continue-body progress { margin: .3rem 0 0; }
.continue-go { color: var(--blue-hover); font-size: .85rem; font-weight: 750; }

.finder { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem 2rem; margin-top: clamp(1.9rem, 4vw, 3.4rem); padding: clamp(1.3rem, 3vw, 2rem) clamp(1.3rem, 3.5vw, 2.4rem); border-radius: 18px; background: linear-gradient(120deg, #eaf1ff, #f2ecff); }
.finder h2 { margin-bottom: .3rem; font-size: clamp(1.25rem, 2.2vw, 1.55rem); }
.finder p { margin: 0; color: var(--muted); }
.finder-chips { display: flex; flex-wrap: wrap; gap: .45rem; }
.finder-chip { display: inline-flex; align-items: center; gap: .35rem; padding: .5rem .9rem; border-radius: 999px; background: #fff; font-size: .9rem; font-weight: 700; text-decoration: none; box-shadow: 0 1px 2px rgba(22, 33, 56, .08); }
.finder-chip span { color: var(--blue-hover); font-size: .8rem; }
.finder-chip:hover { color: var(--blue-hover); }
.finder-chip.all { background: var(--ink); color: #fff; }
.finder-chip.all:hover { background: #0b1220; color: #fff; }

.stars { display: inline-flex; gap: 1px; vertical-align: middle; }
.stars > span { display: inline-flex; }
.stars svg { width: .95rem; height: .95rem; fill: #d6dce6; }
.stars .on svg { fill: #ffb400; }

.review-band { display: grid; grid-template-columns: minmax(190px, .8fr) minmax(0, 3fr); align-items: center; gap: clamp(1rem, 3vw, 2.5rem); margin-top: clamp(2.2rem, 5vw, 4rem); padding-block: clamp(1.8rem, 4vw, 3rem); background: var(--surface); box-shadow: 0 0 0 100vmax var(--surface); clip-path: inset(0 -100vmax); }
.review-band-intro h2 { margin-bottom: .5rem; }
.review-band-intro p { margin: 0; color: var(--muted); font-size: .95rem; }
.review-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .9rem; }
.review-card { display: flex; flex-direction: column; gap: .6rem; padding: 1.15rem 1.2rem; border-radius: 14px; background: #fff; text-decoration: none; box-shadow: 0 1px 2px rgba(22, 33, 56, .06); transition: transform .15s, box-shadow .15s; }
.review-card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(22, 33, 56, .08); }
.review-course { font-size: 1rem; line-height: 1.4; letter-spacing: -.03em; }
.review-card p { margin: 0; color: var(--muted); font-size: .88rem; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.review-by { display: flex; align-items: center; gap: .45rem; margin-top: auto; font-size: .84rem; font-weight: 650; }
.review-go { display: grid; place-items: center; width: 28px; height: 28px; margin-left: auto; border: 1px solid var(--line); border-radius: 50%; }
.home-pass { margin-top: clamp(1.9rem, 4vw, 3.4rem); }
.home-pass .hero-label { background: rgba(255, 255, 255, .16); }

.subject-tabs { display: flex; gap: .45rem; margin: -.4rem 0 1.4rem; padding-bottom: .2rem; overflow-x: auto; scrollbar-width: none; }
.subject-tabs a { flex: 0 0 auto; padding: .5rem 1rem; border-radius: 999px; background: var(--surface); color: var(--muted); font-size: .9rem; font-weight: 700; text-decoration: none; }
.subject-tabs a:hover:not([aria-current="page"]) { background: #e9eef6; color: var(--ink); }
.subject-tabs a[aria-current="page"] { background: var(--ink); color: #fff; }

.crumbs { display: flex; align-items: center; gap: .4rem; margin-bottom: 1rem; color: var(--muted); font-size: .88rem; }
.crumbs a { text-decoration: none; }
.crumbs a:hover { color: var(--blue-hover); text-decoration: underline; }
.detail-summary { display: flex; flex-wrap: wrap; align-items: center; gap: .3rem 1rem; margin: -.6rem 0 1.4rem; color: var(--muted); font-size: .92rem; }
.detail-tabs { position: sticky; top: 0; z-index: 5; display: flex; gap: 1.4rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--line); background: rgba(255, 255, 255, .96); }
.detail-tabs a { margin-bottom: -1px; padding: .85rem .1rem; border-bottom: 2px solid transparent; color: var(--muted); font-weight: 700; text-decoration: none; }
.detail-tabs a:hover { border-color: var(--ink); color: var(--ink); }
.detail-tabs small { margin-left: .15rem; color: var(--blue-hover); font-weight: 700; }
.detail-panel { scroll-margin-top: 4rem; }
.detail-panel + .detail-panel { margin-top: 2.6rem; }
.detail-panel > .section-heading { margin-top: 0; }
.detail-side .wish-form { margin-top: .1rem; }

.review-summary { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 1.2rem 2.5rem; margin-bottom: 1.2rem; padding: 1.3rem 1.5rem; border-radius: 14px; background: var(--surface); }
.review-score { display: grid; justify-items: center; gap: .25rem; min-width: 120px; }
.review-score strong { font-size: 2.6rem; line-height: 1; letter-spacing: -.04em; }
.review-score .stars svg { width: 1.15rem; height: 1.15rem; }
.review-score > span:last-child { color: var(--muted); font-size: .85rem; }
.distribution { display: grid; gap: .35rem; margin: 0; }
.distribution div { display: grid; grid-template-columns: 2.4rem minmax(0, 1fr); align-items: center; gap: .6rem; color: var(--muted); font-size: .84rem; }
.distribution dd { display: flex; align-items: center; gap: .6rem; margin: 0; }
.distribution dd span { min-width: 1.6rem; text-align: right; font-variant-numeric: tabular-nums; }
meter { flex: 1; width: 100%; height: .5rem; border-radius: 99px; background: #e1e7f0; }
meter::-webkit-meter-bar { height: .5rem; border: 0; border-radius: 99px; background: #e1e7f0; }
meter::-webkit-meter-optimum-value { border-radius: 99px; background: #ffb400; }
meter::-moz-meter-bar { border-radius: 99px; background: #ffb400; }
.reviews .notice { margin-bottom: 1rem; }
.review-list { margin: 1rem 0 0; padding: 0; list-style: none; }
.review-item { padding: 1rem 0; border-bottom: 1px solid var(--line); }
.review-head { display: flex; flex-wrap: wrap; align-items: center; gap: .3rem .6rem; margin-bottom: .4rem; font-size: .86rem; }
.review-head time { color: var(--muted); }
.review-item p { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.review-reply { margin-top: .7rem; padding: .75rem .9rem; border-radius: 10px; background: var(--surface); font-size: .9rem; }
.review-reply strong { margin-right: .5rem; color: var(--blue-hover); font-size: .82rem; }
.review-reply time { color: var(--muted); font-size: .8rem; }
.review-reply p { margin-top: .3rem; color: var(--ink); }
.review-form { display: grid; gap: .6rem; margin-bottom: .4rem; padding: 1.2rem; border: 1px solid var(--line); border-radius: 14px; }
.star-input { margin: 0; padding: 0; border: 0; }
.star-input legend { margin-bottom: .2rem; padding: 0; font-weight: 700; }
.star-options { display: inline-flex; flex-direction: row-reverse; gap: .15rem; }
.star-options input { position: absolute; width: 1px; height: 1px; min-height: 0; opacity: 0; }
.star-options label { color: #d6dce6; font-size: 1.9rem; line-height: 1; cursor: pointer; transition: color .1s; }
.star-options input:checked ~ label, .star-options label:hover, .star-options label:hover ~ label { color: #ffb400; }
.star-options input:focus-visible + label { border-radius: 4px; outline: 3px solid var(--blue); outline-offset: 2px; }
.review-label { font-weight: 700; }
.review-form textarea { width: 100%; min-height: 110px; padding: .75rem .85rem; border: 1px solid #b9c8de; border-radius: 10px; color: var(--ink); font: inherit; resize: vertical; }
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
  .hero-slide { min-height: 280px; }
  .rail { grid-auto-columns: calc((100% - 1rem) / 2.3); }
  .tile-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .continue-list { grid-template-columns: 1fr; }
  .review-band { grid-template-columns: 1fr; }
  .review-cards { grid-template-columns: repeat(3, minmax(240px, 1fr)); overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .review-card { scroll-snap-align: start; }
  .mobile-cta { position: fixed; inset: auto 0 0 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .7rem clamp(1rem, 3.5vw, 2rem) calc(.7rem + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); background: #fff; box-shadow: 0 -6px 20px rgba(22, 33, 56, .08); }
  .mobile-cta div { display: grid; }
  .mobile-cta span { color: var(--muted); font-size: .8rem; }
  .mobile-cta .button { flex: 0 1 220px; }
  body:has(.mobile-cta) .site-footer { padding-bottom: 76px; }
  body:has(.mobile-cta) .float-help { display: none; }
}
@media (max-width: 540px) {
  .hero-slide { grid-template-columns: 1fr; min-height: 0; }
  .hero-media { order: -1; aspect-ratio: 2; }
  .hero-copy { padding: 1.2rem 1.25rem 1.5rem; }
  .hero-controls { top: .7rem; right: .7rem; bottom: auto; }
  .quick-nav { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: 70px; overflow-x: auto; scrollbar-width: none; }
  .quick-icon { width: 50px; height: 50px; border-radius: 16px; }
  .rail { grid-auto-columns: 70%; }
  .tile-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.3rem .75rem; }
  .tile-title { font-size: .92rem; }
  .wish-icon .wish-button { width: 32px; height: 32px; }
  .review-summary { grid-template-columns: 1fr; }
  .detail-tabs { gap: 1rem; }
  .float-help { padding: .7rem .95rem; font-size: .84rem; }
}
`;

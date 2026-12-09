// Storefront selling layer, loaded after the type layer: baked banners, discount prices,
// the course story block, footer business details and popular searches.
export const commerceStyles = `
/* Home banners are finished images, so the slide is just the picture. */
.promo-carousel .promo-slide { display: block; min-height: 0; }
.promo-link, .promo-link picture { display: block; }
.promo-link img { display: block; width: 100%; height: auto; aspect-ratio: 2112 / 704; }
.promo-link:focus-visible { outline: 3px solid var(--blue); outline-offset: -3px; }
.promo-carousel .hero-controls button { color: #152233; }

/* Wide banner row: the current banner is centred at full size and its neighbours show at both sides. */
body { overflow-x: clip; }
.hero-carousel { --slide-w: min(1320px, calc(100vw - 8rem)); --slide-gap: 1rem; width: 100vw; margin-inline: calc(50% - 50vw); }
.hero-track { position: relative; gap: var(--slide-gap); padding-inline: calc((100vw - var(--slide-w)) / 2); border-radius: 0; }
.hero-track > .hero-slide { flex: 0 0 var(--slide-w); border-radius: var(--r-md); scroll-snap-align: center; transition: opacity .35s ease; }
.hero-carousel.is-looping .hero-slide:not(.is-current) { opacity: .45; cursor: pointer; }
.hero-carousel.is-looping .hero-slide:not(.is-current):hover { opacity: .7; }
.hero-carousel .hero-controls { right: calc((100vw - var(--slide-w)) / 2 + .9rem); }

/* Price with a list price: discount rate, sale price, struck-through list price. */
.tile-foot { display: grid; justify-items: start; gap: .35rem; }
.tile-sale { display: inline-flex; align-items: baseline; gap: .3rem; white-space: nowrap; }
.tile-sale em, .side-price em, .mobile-cta em { color: #d93025; font-style: normal; font-weight: 800; }
.tile-sale em { font-size: var(--fs-15); letter-spacing: -.02em; }
.tile-sale s, .side-price s { color: #6f7785; font-weight: 500; font-variant-numeric: tabular-nums; }
.tile-sale s { font-size: var(--fs-12); }
.side-price { display: grid; gap: .1rem; margin-top: -.35rem; }
.side-price s { font-size: var(--fs-13); }
.side-price p { display: flex; align-items: baseline; gap: .4rem; margin: 0; }
.side-price em { font-size: 1.6rem; letter-spacing: -.02em; }
.detail-store .detail-side .side-price .price { margin: 0; }
.side-price > span { margin-top: .15rem; color: var(--muted); font-size: var(--fs-12); }
.side-price > span b { color: var(--ink); font-weight: 700; }

/* Course story: key visual, then what changes for the learner. */
.story-visual { display: block; width: 100%; height: auto; aspect-ratio: 1600 / 640; margin-bottom: 1.5rem; border-radius: var(--r-md); }
.change-list { display: grid; gap: .55rem; margin: 0; padding: 0; list-style: none; }
.change-list li { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--line); border-radius: var(--r-sm); }
.change-list p { margin: 0; padding: .85rem 1.1rem; font-size: var(--fs-14); line-height: 1.5; }
.change-list span { display: block; margin-bottom: .2rem; font-size: var(--fs-11); font-weight: 800; letter-spacing: 0; }
.change-before { border-radius: var(--r-sm) 0 0 var(--r-sm); background: var(--surface); color: var(--muted); }
.change-before span { color: #6f7785; }
.change-after { position: relative; padding-left: 1.5rem; color: var(--ink); font-weight: 650; }
.change-after span { color: var(--blue); }
.change-after::before { content: "→" / ""; position: absolute; left: -12px; top: 50%; display: grid; place-items: center; width: 24px; height: 24px; margin-top: -12px; border: 1px solid var(--line); border-radius: 50%; background: #fff; color: var(--blue); font-size: var(--fs-12); font-weight: 800; }
.change-result { display: flex; flex-wrap: wrap; align-items: center; gap: .3rem .8rem; margin: .7rem 0 0; padding: .9rem 1.1rem; border-radius: var(--r-sm); background: #eef4ff; font-size: var(--fs-14); }
.change-result span { color: var(--blue); font-size: var(--fs-12); font-weight: 800; }

.shop-sale { display: grid; gap: .05rem; }
.shop-sale s { color: #6f7785; font-size: var(--fs-13); font-weight: 500; font-variant-numeric: tabular-nums; }
.shop-sale > span { display: flex; align-items: baseline; gap: .4rem; }
.shop-sale em { color: #d93025; font-size: 1.15em; font-style: normal; font-weight: 800; }
.shop-sale .store-price { margin: 0; }
.checkout-panel .shop-sale { margin-bottom: 1rem; }
.checkout-panel .shop-sale em { font-size: var(--fs-24); }
.home-pass .shop-sale s, .home-pass .shop-sale em { color: inherit; opacity: .8; }
.home-pass .shop-sale em { opacity: 1; }
.shop-cards { max-width: none; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.shop-cards .cover, .store-cover .cover { aspect-ratio: 16 / 10; }
.home-pass h2 { color: #fff; }
.shop-cards .card-body h2 { font-size: var(--fs-16); line-height: 1.4; }
.shop-cards .card-body p { color: var(--muted); font-size: var(--fs-13); }

.footer-biz { display: flex; flex-wrap: wrap; row-gap: .15rem; }
.footer-biz span + span::before { content: ""; display: inline-block; width: 1px; height: .7em; margin: 0 .55rem; background: currentColor; opacity: .3; }

.hot-keywords { display: flex; flex-wrap: wrap; align-items: center; gap: .3rem .95rem; margin: .75rem 0 0; font-size: var(--fs-13); }
.hot-keywords span { color: var(--muted); font-size: var(--fs-12); font-weight: 700; }
.hot-keywords a { color: var(--ink); font-weight: 600; text-decoration: none; }
.hot-keywords a:hover { color: var(--blue); }
.hot-keywords b { margin-right: .3rem; color: var(--blue); font-weight: 800; font-variant-numeric: tabular-nums; }

@media (max-width: 640px) {
  .promo-link img { aspect-ratio: 780 / 560; }
  .hero-carousel { --slide-w: calc(100vw - 2.5rem); --slide-gap: .5rem; }
  .promo-carousel .hero-controls { top: .5rem; right: calc((100vw - var(--slide-w)) / 2 + .5rem); bottom: auto; }
  .shop-cards { grid-template-columns: 1fr; }
  .change-list li { grid-template-columns: 1fr; }
  .change-before { border-radius: var(--r-sm) var(--r-sm) 0 0; }
  .change-after { padding: 1.1rem 1.1rem .85rem; }
  .change-after::before { content: "↓" / ""; left: 1.1rem; top: 0; }
}
`;

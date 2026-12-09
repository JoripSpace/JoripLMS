// Soft surface layer, loaded last: separate things with fills and soft shadows instead of outlines.
// White cards on white pages float on a shadow; panels inside a page sit on a light grey fill.
export const softStyles = `
:root {
  --surface: #eaeff6;
  --surface-strong: #dde4ee;
  --divider: #e9edf2;
  --shadow-sm: 0 2px 8px rgba(0, 23, 51, .05);
  --shadow-md: 0 8px 24px rgba(0, 23, 51, .08);
  --shadow-lg: 0 14px 36px rgba(0, 23, 51, .12);
}

/* Page frame */
header { border-bottom: 0; box-shadow: 0 1px 0 rgba(0, 23, 51, .04); }
.site-footer { border-top: 0; background: var(--surface); }
.footer-legal { border-top-color: var(--surface-strong); }
.mobile-cta { border-top: 0; box-shadow: 0 -6px 20px rgba(0, 23, 51, .08); }

/* Floating white cards */
.card, .side-card, .continue-card, .checkout-panel, .account-shell .panel {
  border: 0; background: #fff; box-shadow: var(--shadow-md);
}
.course-tile { background: transparent; box-shadow: none; }
.continue-card { transition: box-shadow .15s, transform .15s; }
.continue-card:hover { border-color: transparent; box-shadow: var(--shadow-lg); transform: translateY(-2px); }

/* Filled panels */
.review-form, .instructor-card, .curriculum-part, .detail-facts, .guide-panels section,
.change-list li, .choice, .page-home .finder {
  border: 0; background: var(--surface);
}
.detail-facts li + li { border-left: 0; }
.part-lessons { border-top: 0; }
.choice { transition: background .15s, box-shadow .15s; }
.choice:hover { border-color: transparent; background: var(--surface-strong); }
.choice:has(input:checked) { border-color: transparent; background: var(--ice); box-shadow: inset 0 0 0 2px var(--blue); }
.change-after::before { border: 0; box-shadow: var(--shadow-sm); }

/* Review cards float on the grey review band */
.review-card { border: 0; background: #fff; box-shadow: var(--shadow-sm); }
.review-card:hover { border-color: transparent; box-shadow: var(--shadow-md); }
.review-go { border: 0; background: var(--surface); }

/* Chips, tabs and small controls */
.finder-chip { border: 0; background: #fff; }
.finder-chip:hover { border-color: transparent; background: #fff; box-shadow: var(--shadow-sm); }
.finder-chip.all { border: 0; }
.subject-tabs a { border: 0; background: var(--surface); }
.subject-tabs a:hover:not([aria-current="page"]) { border-color: transparent; background: var(--surface-strong); }
.subject-tabs a[aria-current="page"] { border: 0; }
.rail-button { border: 0; background: var(--surface); }
.rail-button:hover:not(:disabled) { border-color: transparent; background: var(--surface-strong); }
.wish-wide .wish-button { border: 0; background: var(--surface); }
.page-home .promo-carousel .hero-controls { border: 0; box-shadow: var(--shadow-md); }

/* Fields: filled, outlined only by the focus ring */
.board-search input, .contact-form select, .review-form textarea, .page-home .top-search input {
  border-color: transparent; background: var(--surface);
}
.review-form textarea { background: #fff; }
:is(.board-search input, .contact-form select, .review-form textarea, .page-home .top-search input):focus {
  border-color: transparent; box-shadow: 0 0 0 2px var(--blue);
}

/* Lists keep only a faint divider */
.post-list li, .faq-list details, .cart-items li, .review-item, .detail-faq details, .notes { border-color: var(--divider); }
.detail-faq { border-top: 0; }
.lounge-tabs, .detail-tabs { border-bottom-color: var(--divider); }

/* Header search: magnifier on the left, submits the form */
.top-search { position: relative; }
.top-search input { padding-left: 2.5rem; }
.top-search-go { position: absolute; top: 50%; left: .55rem; display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--subtle); cursor: pointer; transform: translateY(-50%); }
.top-search-go:hover { color: var(--blue); }
.top-search:focus-within .top-search-go { color: var(--blue); }
`;

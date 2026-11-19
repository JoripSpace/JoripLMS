export const PRODUCT_ADMIN_STYLES = String.raw`
.admin-body .admin-content-frame:has(.catalog-controls,.product-create-steps){--admin-accent:#2451c5;--admin-accent-strong:#173fa6;--admin-accent-soft:#e9f0ff}
.admin-body .admin-content-frame:has(.catalog-controls,.product-create-steps) .button:not(.ghost):not(.secondary):not(.danger){background:var(--admin-accent);border-color:var(--admin-accent);color:#fff}
.admin-body .admin-content-frame:has(.catalog-controls,.product-create-steps) .button:not(.ghost):not(.secondary):not(.danger):hover{background:var(--admin-accent-strong)}
.admin-body .admin-catalog-table th:first-child{width:32%}
.admin-body .catalog-controls{border-bottom:1px solid var(--admin-line)}
.admin-body .catalog-filter-form{display:grid;gap:8px;border-bottom:0}
.admin-body .catalog-filter-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0}
.admin-body .catalog-search-group{display:flex;align-items:center;gap:6px;flex:1 1 270px;max-width:405px;min-width:0}
.admin-body .catalog-search-group .admin-search-field{flex:1 1 0;max-width:none}
.admin-body .catalog-price-range{display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:13px;color:var(--admin-muted)}
.admin-body .catalog-price-range input{width:86px;min-height:36px;padding:6px 8px;border:1px solid var(--admin-line);border-radius:6px}
.admin-body .catalog-range-separator{color:var(--admin-muted)}
.admin-body .catalog-applied{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:0 16px 12px}
.admin-body .catalog-applied a{padding:4px 8px;border-radius:4px;color:var(--admin-accent-strong);background:var(--admin-accent-soft);font-size:13px;font-weight:650}
.admin-body .catalog-applied .catalog-clear{background:none;color:var(--admin-muted);text-decoration:underline}
.admin-body .product-create-steps{display:flex;gap:16px;margin:0 0 16px;padding:0;border-bottom:1px solid var(--admin-line);list-style:none}
.admin-body .product-create-steps li{display:flex;align-items:center;gap:6px;padding:8px 0;border-bottom:2px solid transparent;color:var(--admin-muted);font-size:13px;font-weight:650}
.admin-body .product-create-steps li[aria-current=step]{border-color:var(--admin-accent);color:var(--admin-accent)}
.admin-body .product-create-steps span{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--admin-accent-soft);font-size:11px}
.admin-body .product-kind-list{max-width:920px;padding:0}
.admin-body .product-kind-list h3{margin:0;padding:14px 16px;border-bottom:1px solid var(--admin-line);font-size:16px}
.admin-body .product-kind-list a{display:grid;grid-template-columns:minmax(0,1fr) 160px auto;align-items:center;gap:14px;padding:14px 16px;border-bottom:1px solid var(--admin-line-soft);color:var(--admin-ink)}
.admin-body .product-kind-list a:last-child{border-bottom:0}
.admin-body .product-kind-list a:hover{background:var(--admin-accent-soft)}
.admin-body .product-kind-list a div{display:grid;gap:3px}
.admin-body .product-kind-list a small,.admin-body .product-kind-list a div span{color:var(--admin-muted);font-size:13px}
.admin-body .product-create-grid{display:grid;grid-template-columns:minmax(0,1fr) 265px;align-items:start;gap:16px}
.admin-body .product-create-panel{padding:16px 18px;margin:0 0 12px}
.admin-body .product-create-panel .panel-heading{margin-bottom:12px}
.admin-body .product-create-panel .field:last-child{margin-bottom:0}
.admin-body .product-create-panel summary{cursor:pointer;font-weight:650}
.admin-body .product-create-panel summary+.field{margin-top:10px}
.admin-body .product-create-panel textarea{min-height:75px}
.admin-body .product-kind-badge{padding:3px 7px;border-radius:4px;background:var(--admin-accent-soft);color:var(--admin-accent-strong);font-size:12px;font-weight:650}
.admin-body .product-create-panel h3{margin-top:0}
.admin-body .product-create-summary dl,.admin-body [data-product-review-values]{display:grid;grid-template-columns:100px minmax(0,1fr);gap:8px 10px;margin:0 0 12px}
.admin-body .product-create-panel dt{color:var(--admin-muted)}
.admin-body .product-create-panel dd{margin:0;font-weight:650;overflow-wrap:anywhere;white-space:pre-wrap}
.admin-body .product-create-actions{display:flex;justify-content:space-between;gap:8px}
.admin-body .product-publish-choice{display:flex;align-items:start;gap:8px;margin:0 0 8px;padding:8px;border:1px solid var(--admin-line);border-radius:6px;cursor:pointer}
.admin-body .product-publish-choice:has(:checked){background:var(--admin-accent-soft);border-color:var(--admin-accent)}
.admin-body .product-publish-choice span{display:grid;min-width:0}
.admin-body .product-publish-choice small{color:var(--admin-muted)}
.admin-body [data-product-submit]{width:100%}
@media(max-width:760px){
 .admin-body .catalog-search-group{flex-basis:100%;max-width:none}
 .admin-body .catalog-filter-row select{flex:1 1 126px;max-width:100%}
 .admin-body .catalog-price-range input{width:68px}
 .admin-body .catalog-price-range .button.small{padding-inline:6px}
 .admin-body .product-create-grid{grid-template-columns:minmax(0,1fr)}
 .admin-body .product-create-summary{grid-row:1}
 .admin-body [data-product-publish]{grid-row:auto}
 .admin-body .product-kind-list a{grid-template-columns:minmax(0,1fr) auto}
 .admin-body .product-kind-list a small{display:none}
 .admin-body .catalog-applied{padding-inline:12px}
}
`;

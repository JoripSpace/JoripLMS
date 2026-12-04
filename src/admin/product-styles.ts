export const PRODUCT_ADMIN_STYLES = String.raw`
.admin-body .admin-content-frame:has(.catalog-controls){--admin-accent:#2451c5;--admin-accent-strong:#173fa6;--admin-accent-soft:#e9f0ff}
.admin-body .admin-content-frame:has(.catalog-controls) .button:not(.ghost):not(.secondary):not(.danger){background:var(--admin-accent);border-color:var(--admin-accent);color:#fff}
.admin-body .admin-content-frame:has(.catalog-controls) .button:not(.ghost):not(.secondary):not(.danger):hover{background:var(--admin-accent-strong)}
.admin-body .admin-catalog-table th:first-child{width:32%}
.admin-body .catalog-controls{border-bottom:1px solid var(--admin-line)}
.admin-body .catalog-filter-form{display:grid;gap:8px;border-bottom:0}
.admin-body .catalog-filter-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0}
.admin-body .catalog-applied{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:0 16px 12px}
.admin-body .catalog-applied a{padding:4px 8px;border-radius:4px;color:var(--admin-accent-strong);background:var(--admin-accent-soft);font-size:13px;font-weight:650}
.admin-body .catalog-applied .catalog-clear{background:none;color:var(--admin-muted);text-decoration:underline}
.admin-body .product-kind-list{max-width:920px;padding:0}
.admin-body .product-kind-list h3{margin:0;padding:14px 16px;border-bottom:1px solid var(--admin-line);font-size:16px}
.admin-body .product-kind-list a{display:grid;grid-template-columns:minmax(0,1fr) 160px auto;align-items:center;gap:14px;padding:14px 16px;border-bottom:1px solid var(--admin-line-soft);color:var(--admin-ink)}
.admin-body .product-kind-list a:last-child{border-bottom:0}
.admin-body .product-kind-list a:hover{background:var(--admin-accent-soft)}
.admin-body .product-kind-list a div{display:grid;gap:3px}
.admin-body .product-kind-list a small,.admin-body .product-kind-list a div span{color:var(--admin-muted);font-size:13px}
.admin-body .product-pass-form{display:grid;gap:16px}
.admin-body .product-pass-form>.panel{margin:0}
.admin-body .product-pass-form .field-grid{row-gap:16px}
.admin-body .product-pass-form .field-grid>.field{margin:0}
.admin-body .product-editor-actions{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);max-width:100%}
.admin-body .admin-view-on-site{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.admin-body .admin-view-on-site .admin-external-icon{width:14px;height:14px;flex:none}
.admin-body .product-editor-actions>.button{white-space:normal}
.admin-body :is(.product-registration,[data-product-form]) .rich-editor:has(:is(.rich-editor-surface,.ql-editor,.rich-editor-source):focus){outline:2px solid var(--admin-accent);outline-offset:0}
.admin-body :is(.product-registration,[data-product-form]) .rich-editor :is(.rich-editor-surface,.ql-editor,.rich-editor-source):focus{outline:0;box-shadow:none}
.admin-body :is([data-product-form],.product-pass-form) .editor-description-field{margin-bottom:16px}
.admin-body [data-product-form] .editor-inline-pair>.field[hidden]{display:none!important}
.admin-body [data-product-form] .editor-inline-pair:has(>.field[hidden]){grid-template-columns:minmax(0,1fr)}
.admin-body :is(.product-registration,[data-product-form]) .order-date-range>.button,
.admin-body :is(.product-registration,[data-product-form]) .rich-editor-toolbar :is(.rich-editor-button,select){height:var(--admin-control-height);min-height:var(--admin-control-height);border-radius:var(--admin-control-radius)}
.admin-body :is(.product-registration,[data-product-form]) .order-date-range>.button{padding-inline:14px;font-size:14px}
.admin-body :is(.product-registration,[data-product-form]) .rich-editor-button{width:var(--admin-control-height);min-width:var(--admin-control-height)}
.admin-body :is(.product-registration,[data-product-form]) .field input[type=file]::file-selector-button{height:var(--admin-control-height);padding-inline:14px;border-radius:var(--admin-control-radius);font-size:14px}
@media(max-width:760px){
 .admin-body .catalog-filter-row select{flex:1 1 126px;max-width:100%}
 .admin-body .product-kind-list a{grid-template-columns:minmax(0,1fr) auto}
 .admin-body .product-kind-list a small{display:none}
 .admin-body .catalog-applied{padding-inline:12px}
}
`;

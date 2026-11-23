// CMS 운영 화면의 색과 작업 밀도. CMS 기본 구조와 동작은 유지한다.
export const CMS_THEME = String.raw`
.admin-body{--admin-canvas:#f4f6f5;--admin-ink:#203c4b;--admin-muted:#647780;--admin-line:#d8e2e1;--admin-line-soft:#eaf0ee;--admin-accent:#1c5364;--admin-accent-strong:#123e4e;--admin-accent-soft:#e8f1ee;--admin-sidebar-width:248px;--admin-control-height:44px;--admin-type-body:15px;--admin-radius:12px}
.admin-body .admin-side{--admin-nav-inset:12px;padding:0;background:#fff;border-right:1px solid var(--admin-line);color:var(--admin-ink)}
.admin-body .admin-side-head{position:relative;justify-content:flex-start;min-height:60px;flex-basis:60px;border-bottom-color:var(--admin-line-soft);padding:0 var(--admin-nav-inset)}
.admin-body .admin-side-head-actions,.admin-body .admin-side-head>.admin-side-close{position:absolute;inset-inline-end:var(--admin-nav-inset);margin:0}
.admin-body .admin-brand{grid-template-columns:32px minmax(0,1fr);gap:10px;color:var(--admin-ink)}
.admin-body .admin-brand-symbol{width:32px;height:32px;object-fit:contain}
.admin-body .admin-brand-copy strong{color:var(--admin-ink);font-size:16px}
.admin-body .admin-brand-copy small{color:var(--admin-muted);font-size:11px;letter-spacing:0;font-weight:500}
.admin-body .admin-nav{padding:12px var(--admin-nav-inset);gap:4px;scrollbar-width:thin;scrollbar-color:var(--admin-line) transparent}
.admin-body .admin-nav-parent,.admin-body .admin-nav-parent.admin-nav-toggle{height:44px;min-height:44px;color:#526973;font-size:14px;padding-inline:14px}
.admin-body .admin-nav-parent:hover,.admin-body .admin-nav-parent:focus-visible{background:#f0f5f3;color:#203c4b}
.admin-body .admin-nav-parent.is-active{background:#e8f1ee;color:#174c5b}
.admin-body .admin-nav-icon,.admin-body .admin-nav-chevron-wrap{color:#80948f}
.admin-body .admin-nav-parent.is-active .admin-nav-icon,.admin-body .admin-nav-parent.is-active .admin-nav-chevron-wrap{color:#1c5364}
.admin-body .admin-nav-group.divider-before{margin-top:8px;padding-top:12px;border-top-color:var(--admin-line-soft)}
.admin-body .admin-subnav{gap:3px;margin:4px 0 8px 23px;padding-inline-start:8px;border-color:var(--admin-line)}
.admin-body .admin-subnav-link{gap:8px;padding-block:6px;color:#526973;min-height:36px}
.admin-body .admin-subnav-link>span:first-child{overflow-wrap:anywhere;white-space:normal}
.admin-body .admin-subnav-link:hover,.admin-body .admin-subnav-link:focus-visible{background:#f0f5f3;color:#203c4b}
.admin-body .admin-subnav-link.is-active{background:var(--admin-accent-soft);color:var(--admin-accent-strong)}
.admin-body .admin-subnav-section{min-height:24px;margin-top:10px;color:#526973;letter-spacing:0;font-size:12px}
.admin-body .admin-subnav-section:first-child{margin-top:0}
.admin-body .admin-subnav-subsection{min-height:20px;margin-top:6px;padding-block:0;color:#526973;font-size:12px;letter-spacing:0}
.admin-body .admin-side :is(a,button):focus-visible{outline:2px solid var(--admin-accent);outline-offset:-2px}
.admin-body .admin-side-footer{margin:0;padding:8px var(--admin-nav-inset);background:#fff;border-top-color:var(--admin-line-soft)}
.admin-body .admin-side-logout{height:32px;min-height:32px;background:#fdf0ef;color:#852f2b}
.admin-body .admin-side-logout:hover,.admin-body .admin-side-logout:focus-visible{background:#fae3e0;color:#852f2b}
.admin-body .admin-side-close{color:#647780}
.admin-body .admin-side-close:hover{background:#f0f5f3;color:#203c4b}
.admin-body .admin-nav-count{background:#e7eeea;color:#375c59}
.admin-body .admin-main{padding-top:36px}
.admin-body .admin-page-heading h2,.admin-body .admin-editor-heading h2,.admin-body .admin-detail-heading h2{font-size:28px;line-height:1.3;letter-spacing:-.033em}
.admin-body .admin-list-title{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px}
.admin-body .admin-list-title .admin-count{color:var(--admin-muted);font-size:14px;font-weight:600;font-variant-numeric:tabular-nums}
.admin-body .panel{border-color:#dce5e2}
.admin-body .admin-table th{background:#f3f6f5;color:#47616a;font-weight:650}
.admin-body .admin-table td{padding-top:12px;padding-bottom:12px}
.admin-body .admin-table tbody tr:hover{background:#f8fbf9}
.admin-body .admin-table .admin-number{font-variant-numeric:tabular-nums;white-space:nowrap}
.admin-body .admin-catalog-table .table-title small{overflow-wrap:anywhere}
.admin-body .admin-catalog-sku{margin-inline-start:8px}
.admin-body .admin-catalog-table th:first-child{width:51%}
.admin-body .admin-table .table-action{min-width:44px;min-height:34px;padding:0 10px;border:1px solid var(--admin-line);border-radius:6px;color:var(--admin-accent-strong)}
.admin-body .admin-table :is(.table-action,.button.ghost){background:var(--admin-accent-soft)}
.admin-body .admin-table :is(.table-action,.button.ghost):not(:disabled):hover{background:#deebe6;text-decoration:none}
.admin-body .admin-table :is(.table-action.danger,.button.danger-text){border-color:#efd2d1;background:var(--admin-danger-soft);color:var(--admin-danger)}
.admin-body .admin-table :is(.table-action.danger,.button.danger-text):not(:disabled):hover{background:#f6e0df;color:var(--admin-danger)}
.admin-body .admin-table :is(.table-action,.button):focus-visible{outline:2px solid var(--admin-accent);outline-offset:2px}
.admin-body .admin-list-panel>.admin-content-tabs{margin-bottom:0}
.admin-body .admin-catalog-tabs{gap:20px;padding-inline:16px}
.admin-body .admin-catalog-tabs .content-tab{min-height:44px;padding-inline:0;border-bottom-width:3px}
.admin-body .admin-catalog-tabs .content-tab.active{color:var(--admin-accent-strong)}
.admin-body .admin-catalog-tabs .content-tab:focus-visible{outline:2px solid var(--admin-accent);outline-offset:-2px}
.admin-body .admin-list-panel>.panel-heading{gap:8px;margin:0;padding:12px 16px;border-bottom:1px solid var(--admin-line)}
.admin-body .admin-list-filters .admin-filter-submit{display:inline-flex;align-items:center;justify-content:center}
.admin-body .admin-filter-reset{display:inline-flex;align-items:center;min-height:36px;padding-inline:4px;margin:0}
.admin-body .admin-list-filters :is(input,select,button,a):focus-visible{outline:2px solid var(--admin-accent);outline-offset:2px}
.admin-body .admin-list-tools{margin-inline-start:auto}
.admin-body .admin-order-toggle[aria-pressed=true]{background:var(--admin-accent-soft);border-color:var(--admin-accent)}
.admin-body .post-order-help{padding:10px 16px;background:#f4f8f6}
.admin-body .post-drag-handle{letter-spacing:0}
.admin-body .post-order-arrow:disabled{opacity:.38;cursor:default}
.admin-body .post-order-controls input{width:68px;min-height:32px;padding:4px 7px;border:1px solid var(--admin-line);border-radius:5px;font-variant-numeric:tabular-nums}
.admin-body :is(.admin-order-toggle,.post-order-controls input,.post-order-controls button):focus-visible{outline:2px solid var(--admin-accent);outline-offset:2px}
@media(min-width:1000px){
 .admin-body .admin-order-title:has(.post-order-controls:not([hidden])){display:flex;align-items:center;justify-content:center;gap:12px}
 .admin-body .admin-order-title .post-order-controls:not([hidden]){flex:0 0 auto;margin:0}
 .admin-body .admin-order-title .table-title{min-width:0}
}
.admin-body .field input:not([type=checkbox]):not([type=radio]),.admin-body .field select{min-height:44px}
.admin-body .field label{font-weight:650}
.admin-body input:focus,.admin-body select:focus,.admin-body textarea:focus{border-color:#56857e}
.admin-body :focus-visible{outline-color:#6a9a91}
.admin-body .button{font-weight:650}
.admin-body .admin-welcome{border:0;border-radius:14px;background:#eaf1ed;padding:28px 32px}
.admin-body .admin-board-shortcuts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:0 0 28px;border:1px solid #dce5e2;border-radius:12px;background:#fff;overflow:hidden}
.admin-body .admin-board-shortcuts a{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:24px;border-right:1px solid #e4ece8}
.admin-body .admin-board-shortcuts a:last-child{border-right:0}
.admin-body .admin-board-shortcuts a:hover{background:#f0f5f3}
.admin-body .admin-board-shortcuts strong{display:block;font-size:16px;font-weight:700}
.admin-body .admin-board-shortcuts small{display:block;margin-top:6px;color:#647780;font-size:13px}
.admin-body .admin-board-shortcuts a>span:last-child{color:#73958d;font-size:20px}
.admin-body .admin-dashboard-grid:has(>.dashboard-content-panel:only-child){grid-template-columns:minmax(0,1fr)}

/* 로그인과 첫 등록은 같은 프레임과 폼 간격을 공유한다. */
.admin-body.admin-auth-body{display:grid;place-items:center;min-height:100vh;min-height:100svh;padding:24px;background:#eef2ef}
.admin-body .admin-auth-shell{width:min(520px,100%);margin:0;border:1px solid #d8e2e1;border-radius:16px;background:#fff;box-shadow:0 16px 56px #173b500b}
.admin-body .admin-auth-main{min-width:0;padding:40px 44px}
.admin-body .admin-auth-brand{display:flex;align-items:center;gap:10px;margin-bottom:28px;color:#203c4b;font-size:18px;font-weight:750;letter-spacing:-.025em}
.admin-body .admin-auth-brand img{width:32px;height:32px;object-fit:contain;border-radius:8px}
.admin-body .admin-auth-form{width:100%;max-width:400px;margin:0}
.admin-body .admin-auth-form h1{margin:0 0 12px;font-size:30px;line-height:1.3;letter-spacing:-.045em;color:#203c4b;font-weight:750}
.admin-body .admin-auth-description{margin:0 0 30px;color:#647780;font-size:14px;line-height:1.75;word-break:keep-all}
.admin-body .admin-auth-form .field{gap:8px;margin:0 0 20px}
.admin-body .admin-auth-form .field>input{height:48px;background:#fff;border:1px solid #ccd9d5;border-radius:8px;padding:0 14px;font-size:15px;color:#203c4b;box-shadow:none}
.admin-body .admin-auth-form .field>input:hover{border-color:#93aca3}
.admin-body .admin-auth-form .field>input:focus{outline:3px solid #e3efea;outline-offset:0;border-color:#56857e}
.admin-body .admin-auth-form .field small{font-size:12px;color:#647780}
.admin-body .admin-auth-captcha{margin:0 0 20px}
.admin-body .admin-auth-captcha altcha-widget{display:block;width:100%;--altcha-max-width:100%;--altcha-border-radius:8px;--altcha-border-color:#ccd9d5;--altcha-color-base:#f6faf8;--altcha-color-base-content:#203c4b;--altcha-color-success:#21714f;--altcha-checkbox-size:20px;--altcha-padding:12px 14px}
.admin-body .admin-auth-captcha .altcha-main>div:first-child{align-items:center}
.admin-body .admin-auth-captcha .altcha-footer{display:none}
.admin-body .admin-auth-form form>.button{height:48px;margin-top:8px;font-size:15px;border-radius:8px}
.admin-body .admin-auth-form .form-message:empty{display:none}
.admin-body .admin-auth-footer{margin:24px 0 0;text-align:center;font-size:13px;color:#647780}
.admin-body .admin-auth-footer a{color:#1c5364;text-decoration:underline;text-underline-offset:4px;font-weight:650}
.admin-body .admin-auth-notice{margin-bottom:24px;padding:14px 16px;background:#eef4f0;border:1px solid #d8e5dc;border-radius:8px;font-size:14px;line-height:1.6}
.admin-body .admin-auth-notice a{display:inline-block;margin-top:8px;color:#1c5364;font-weight:700;text-decoration:underline;text-underline-offset:3px}
@media(max-width:1100px){.admin-body .admin-board-shortcuts{grid-template-columns:repeat(2,minmax(0,1fr))}.admin-body .admin-board-shortcuts a:nth-child(2){border-right:0}.admin-body .admin-board-shortcuts a:nth-child(-n+2){border-bottom:1px solid #e4ece8}}
@media(max-width:1080px){
 .admin-body .admin-side:not(.is-open){visibility:hidden}
 .admin-body .admin-side{height:100dvh;min-height:100dvh}
 .admin-body .admin-side-head{padding-inline-end:calc(44px + var(--admin-nav-inset))}
 .admin-body .admin-subnav-link{min-height:44px}
 .admin-body .admin-mobile-menu-button,.admin-body .admin-side-close{min-width:44px;min-height:44px}
}
@media(prefers-reduced-motion:reduce){
 .admin-body :is(.admin-side,.admin-nav-backdrop,.admin-nav-chevron){transition:none}
}
@media(max-width:760px){
 .admin-body.admin-auth-body{padding:20px 16px}
 .admin-body .admin-auth-main{padding:32px 24px}
 .admin-body .admin-auth-form{max-width:440px}
 .admin-body .admin-auth-form h1{font-size:27px}
 .admin-body .admin-auth-description{margin-bottom:28px}
 .admin-body .admin-main{padding-top:24px}
 .admin-body .admin-welcome{padding:24px}
 .admin-body .admin-board-shortcuts a{padding:18px 16px}
 .admin-body :is(.admin-page-heading,.admin-editor-heading,.admin-detail-heading) h2{font-size:25px;line-height:1.3}
 .admin-body .admin-table td{padding-block:6px}
 .admin-body .admin-list-panel>.panel-heading{padding-inline:12px}
 .admin-body .admin-catalog-tabs{gap:16px;padding-inline:12px}
 .admin-body .admin-list-panel .admin-catalog-table tr{padding-inline:12px}
 .admin-body .admin-table :is(.table-action,.button.small){min-height:44px}
 .admin-body .admin-list-filters :is(input,select,.button.small,.admin-filter-reset),.admin-body .post-order-controls input{min-height:44px}
 .admin-body .post-order-controls button{min-width:44px;min-height:44px}
}
`;

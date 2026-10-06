import { siteConfig } from "../site-config.ts";

export type AdminModuleGroup =
  | "overview"
  | "customers"
  | "content"
  | "commerce"
  | "learning"
  | "system";

export type AdminModule = {
  id: string;
  label: string;
  description: string;
  group: AdminModuleGroup;
  adminHref?: string;
  enabled: boolean;
};

export type AdminNavigationChild = {
  label: string;
  href: string;
  match: string;
  moduleId: string;
  kind?: "link" | "section" | "subsection";
  nested?: boolean;
  exact?: boolean;
  status?: string;
  countKey?: string;
  countTone?: "neutral" | "progress" | "warning" | "danger";
  navSpacing?: "group" | "subgroup";
};

export type AdminNavigationItem = {
  id: string;
  label: string;
  href: string;
  match: string;
  moduleId: string;
  dividerBefore?: boolean;
  children?: AdminNavigationChild[];
};

export const adminModuleGroups: Array<{ id: AdminModuleGroup; label: string }> =
  [
    { id: "overview", label: "운영" },
    { id: "customers", label: "고객" },
    { id: "content", label: "콘텐츠" },
    { id: "commerce", label: "쇼핑몰" },
    { id: "learning", label: "교육" },
    { id: "system", label: "시스템" },
  ];

// 실제 업무 기능을 1차 메뉴로 노출한다. moduleId는 기존 기능 구성과 권한의 기준을 그대로 사용한다.
export const adminNavigation: AdminNavigationItem[] = [
  {
    id: "dashboard",
    label: "대시보드",
    href: "/admin",
    match: "/admin",
    moduleId: "dashboard",
  },
  {
    id: "boards",
    label: "게시판",
    href: "/admin/boards",
    match: "/admin/boards",
    moduleId: "posts",
    dividerBefore: true,
    children: [
      {
        label: "게시판 목록",
        href: "/admin/boards",
        match: "/admin/boards",
        moduleId: "posts",
      },
      {
        label: "댓글 목록",
        href: "/admin/comments",
        match: "/admin/comments",
        moduleId: "posts",
      },
    ],
  },
  {
    id: "media",
    label: "미디어",
    href: "/admin/media",
    match: "/admin/media",
    moduleId: "media",
    children: [
      {
        label: "미디어 목록",
        href: "/admin/media",
        match: "/admin/media",
        moduleId: "media",
      },
    ],
  },
  {
    id: "users",
    label: "회원",
    href: "/admin/users",
    match: "/admin/users",
    moduleId: "users",
    dividerBefore: true,
    children: [
      {
        label: "회원 목록",
        href: "/admin/users",
        match: "/admin/users",
        moduleId: "users",
      },
      {
        label: "회원 설정",
        href: "/admin/users/settings",
        match: "/admin/users/settings",
        moduleId: "users",
      },
    ],
  },
  {
    id: "inquiries",
    label: "문의",
    href: "/admin/inquiries",
    match: "/admin/inquiries",
    moduleId: "inquiries",
    children: [
      {
        label: "문의 목록",
        href: "/admin/inquiries",
        match: "/admin/inquiries",
        moduleId: "inquiries",
      },
      {
        label: "문의 설정",
        href: "/admin/inquiries/settings",
        match: "/admin/inquiries/settings",
        moduleId: "settings",
      },
    ],
  },
  {
    id: "shop",
    label: "쇼핑몰",
    href: "/admin/shop",
    match: "/admin/shop",
    moduleId: "shop",
    dividerBefore: true,
    children: [
      {
        label: "쇼핑몰 홈",
        href: "/admin/shop/dashboard",
        match: "/admin/shop/dashboard",
        moduleId: "shop",
      },
      {
        kind: "section",
        label: "상품",
        href: "",
        match: "",
        moduleId: "shop",
      },
      {
        label: "상품 목록",
        href: "/admin/shop",
        match: "/admin/shop",
        moduleId: "shop",
        nested: true,
        exact: true,
      },
      {
        label: "카테고리",
        href: "/admin/shop/categories",
        match: "/admin/shop/categories",
        moduleId: "shop",
        nested: true,
      },
      {
        label: "옵션",
        href: "/admin/shop/variants",
        match: "/admin/shop/variants",
        moduleId: "shop",
        nested: true,
      },
      {
        label: "재고 관리",
        href: "/admin/shop/inventory",
        match: "/admin/shop/inventory",
        moduleId: "shop",
        nested: true,
        countKey: "low_stock",
        countTone: "warning",
      },
      {
        kind: "section",
        label: "주문",
        href: "",
        match: "",
        moduleId: "shop",
        countKey: "actionable",
        countTone: "danger",
      },
      {
        label: "전체 주문",
        href: "/admin/shop/orders",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        exact: true,
        countKey: "all",
      },
      {
        kind: "subsection",
        label: "처리 필요",
        href: "",
        match: "",
        moduleId: "shop",
      },
      {
        label: "신규 주문",
        href: "/admin/shop/orders?status=paid",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "paid",
        countKey: "paid",
        countTone: "warning",
      },
      {
        label: "결제 확인",
        href: "/admin/shop/orders?status=payment_review",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "payment_review",
        countKey: "payment_review",
        countTone: "warning",
      },
      {
        label: "배송 전",
        href: "/admin/shop/orders?status=preparing,ready_to_ship",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "preparing,ready_to_ship",
        countKey: "pre_shipping",
        countTone: "warning",
      },
      {
        label: "결제 대기",
        href: "/admin/shop/orders?status=pending_payment",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "pending_payment",
        countKey: "pending_payment",
        countTone: "progress",
      },
      {
        kind: "subsection",
        label: "배송 진행",
        href: "",
        match: "",
        moduleId: "shop",
      },
      {
        label: "배송 중",
        href: "/admin/shop/orders?status=shipped",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "shipped",
        countKey: "shipped",
        countTone: "progress",
      },
      {
        label: "배송 완료",
        href: "/admin/shop/orders?status=delivered",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "delivered",
        countKey: "delivered",
      },
      {
        label: "구매 확정",
        href: "/admin/shop/orders?status=completed",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "completed",
        countKey: "completed",
      },
      {
        kind: "subsection",
        label: "취소·반품·교환",
        href: "",
        match: "",
        moduleId: "shop",
      },
      {
        label: "요청 처리",
        href: "/admin/shop/returns",
        match: "/admin/shop/returns",
        moduleId: "shop",
        nested: true,
        countKey: "claim_requested",
        countTone: "danger",
      },
      {
        label: "취소 요청",
        href: "/admin/shop/orders?status=cancel_requested",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "cancel_requested",
        countKey: "cancel_requested",
        countTone: "danger",
      },
      {
        label: "취소 완료",
        href: "/admin/shop/orders?status=cancelled",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "cancelled",
        countKey: "cancelled",
      },
      {
        label: "반품 요청",
        href: "/admin/shop/orders?status=return_requested",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "return_requested",
        countKey: "return_requested",
        countTone: "danger",
      },
      {
        label: "반품 진행",
        href: "/admin/shop/orders?status=return_in_progress",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "return_in_progress",
        countKey: "return_in_progress",
        countTone: "progress",
      },
      {
        label: "반품 완료",
        href: "/admin/shop/orders?status=returned",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "returned",
        countKey: "returned",
      },
      {
        label: "교환 요청",
        href: "/admin/shop/orders?status=exchange_requested",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "exchange_requested",
        countKey: "exchange_requested",
        countTone: "danger",
      },
      {
        label: "교환 진행",
        href: "/admin/shop/orders?status=exchange_in_progress",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "exchange_in_progress",
        countKey: "exchange_in_progress",
        countTone: "progress",
      },
      {
        label: "교환 완료",
        href: "/admin/shop/orders?status=exchanged",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "exchanged",
        countKey: "exchanged",
      },
      {
        label: "환불 대기",
        href: "/admin/shop/refunds?status=requested",
        match: "/admin/shop/refunds",
        moduleId: "shop",
        nested: true,
        status: "requested",
        countKey: "refund_requested",
        countTone: "danger",
      },
      {
        label: "환불 완료",
        href: "/admin/shop/refunds?status=completed",
        match: "/admin/shop/refunds",
        moduleId: "shop",
        nested: true,
        status: "completed",
        countKey: "refund_completed",
      },
      {
        label: "결제 실패",
        href: "/admin/shop/orders?status=failed",
        match: "/admin/shop/orders",
        moduleId: "shop",
        nested: true,
        status: "failed",
        countKey: "failed",
        countTone: "danger",
      },
      {
        kind: "section",
        label: "쇼핑몰 운영",
        href: "",
        match: "",
        moduleId: "shop",
      },
      {
        label: "결제·PG",
        href: "/admin/shop/payments",
        match: "/admin/shop/payments",
        moduleId: "shop",
        nested: true,
      },
      {
        label: "배송 설정",
        href: "/admin/shop/shipping",
        match: "/admin/shop/shipping",
        moduleId: "shop",
        nested: true,
      },
      {
        label: "세금·증빙",
        href: "/admin/shop/taxes",
        match: "/admin/shop/taxes",
        moduleId: "shop",
        nested: true,
      },
      {
        label: "쇼핑몰 설정",
        href: "/admin/shop/settings",
        match: "/admin/shop/settings",
        moduleId: "shop",
        nested: true,
      },
    ],
  },
  {
    id: "lms",
    label: "교육",
    href: "/admin/lms",
    match: "/admin/lms",
    moduleId: "lms",
    dividerBefore: true,
    children: [
      {
        label: "강좌 목록",
        href: "/admin/lms",
        match: "/admin/lms",
        moduleId: "lms",
      },
      {
        label: "수강 목록",
        href: "/admin/lms/enrollments",
        match: "/admin/lms/enrollments",
        moduleId: "lms",
      },
    ],
  },
  {
    id: "operations",
    label: "운영 상태",
    href: "/admin/operations",
    match: "/admin/operations",
    moduleId: "operations",
  },
  {
    id: "modules",
    label: "기능 구성",
    href: "/admin/modules",
    match: "/admin/modules",
    moduleId: "modules",
  },
  {
    id: "settings",
    label: "설정",
    href: "/admin/settings",
    match: "/admin/settings",
    moduleId: "settings",
  },
];

// 사이트별 템플릿에서는 enabled만 바꿔 같은 관리자 셸을 재사용한다.
const enabledModuleIds = new Set<string>(siteConfig.modules);

const moduleDependencies: Record<string, readonly string[]> = {
  shop: ["media"],
  lms: ["users"],
  "shop-lms": ["shop", "lms", "users"],
};

const moduleCatalog: Array<Omit<AdminModule, "enabled">> = [
  {
    id: "dashboard",
    label: "대시보드",
    description: "운영 현황과 우선 처리 업무",
    group: "overview",
    adminHref: "/admin",
  },
  {
    id: "users",
    label: "회원 관리",
    description: "회원, 프로필, 상태와 권한",
    group: "customers",
    adminHref: "/admin/users",
  },
  {
    id: "inquiries",
    label: "문의 관리",
    description: "문의 접수, 답변과 처리 이력",
    group: "customers",
    adminHref: "/admin/inquiries",
  },
  {
    id: "cases",
    label: "상담사례",
    description: "익명화된 상담사례 발행",
    group: "content",
    adminHref: "/admin/cases",
  },
  {
    id: "faqs",
    label: "FAQ",
    description: "자주 묻는 질문과 답변",
    group: "content",
    adminHref: "/admin/content?type=faq",
  },
  {
    id: "posts",
    label: "게시판",
    description: "게시판, FAQ, 상담사례와 대외활동",
    group: "content",
    adminHref: "/admin/boards",
  },
  {
    id: "shop",
    label: "쇼핑몰",
    description: "상품, 재고, 주문, 결제와 환불",
    group: "commerce",
    adminHref: "/admin/shop",
  },
  {
    id: "lms",
    label: "강좌·수강",
    description: "강좌, 차시, 수강과 진도",
    group: "learning",
    adminHref: "/admin/lms",
  },
  {
    id: "media",
    label: "미디어",
    description: "이미지와 첨부파일 보관함",
    group: "system",
    adminHref: "/admin/media",
  },
  {
    id: "operations",
    label: "운영 상태",
    description: "실패 이벤트와 정기 정리 작업",
    group: "system",
    adminHref: "/admin/operations",
  },
  {
    id: "modules",
    label: "기능 구성",
    description: "사이트에서 사용하는 기능 모듈",
    group: "system",
    adminHref: "/admin/modules",
  },
  {
    id: "settings",
    label: "설정",
    description: "사이트 정보와 보안 설정",
    group: "system",
    adminHref: "/admin/settings",
  },
];

export const adminModules: AdminModule[] = moduleCatalog.map((module) => ({
  ...module,
  enabled: enabledModuleIds.has(module.id),
}));

export function validateModuleConfiguration(moduleIds: readonly string[]) {
  const selected = new Set(moduleIds);
  const known = new Set([...moduleCatalog.map((module) => module.id), "audit"]);
  const errors: string[] = [];
  for (const id of selected) {
    if (!known.has(id) && id !== "shop-lms")
      errors.push(`unknown_module:${id}`);
    for (const dependency of moduleDependencies[id] ?? []) {
      if (!selected.has(dependency))
        errors.push(`missing_dependency:${id}:${dependency}`);
    }
  }
  return errors;
}

const moduleConfigurationErrors = validateModuleConfiguration(
  siteConfig.modules,
);
if (moduleConfigurationErrors.length) {
  throw new Error(
    `invalid_module_configuration:${moduleConfigurationErrors.join(",")}`,
  );
}

export function enabledAdminModules() {
  return adminModules.filter((module) => module.enabled && module.adminHref);
}

export function moduleIsEnabled(id: string) {
  return enabledModuleIds.has(id);
}

export async function readEnabledModuleIds(db?: D1Database) {
  if (!db) return new Set<string>(siteConfig.modules);
  const row = await db
    .prepare(
      "SELECT setting_value FROM site_settings WHERE setting_key='enabled_modules'",
    )
    .first<{ setting_value: string }>();
  if (!row) return new Set<string>(siteConfig.modules);
  try {
    const value = JSON.parse(row.setting_value);
    if (
      !Array.isArray(value) ||
      value.some((item) => typeof item !== "string")
    ) {
      return new Set<string>(siteConfig.modules);
    }
    const selected = value as string[];
    return validateModuleConfiguration(selected).length
      ? new Set<string>(siteConfig.modules)
      : new Set<string>(selected);
  } catch {
    return new Set<string>(siteConfig.modules);
  }
}

export async function moduleIsEnabledFor(db: D1Database, id: string) {
  return (await readEnabledModuleIds(db)).has(id);
}

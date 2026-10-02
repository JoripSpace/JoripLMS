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
    { id: "commerce", label: "판매" },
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
    label: "판매",
    href: "/admin/shop",
    match: "/admin/shop",
    moduleId: "shop",
    dividerBefore: true,
    children: [
      {
        label: "쇼핑 대시보드",
        href: "/admin/shop/dashboard",
        match: "/admin/shop/dashboard",
        moduleId: "shop",
      },
      {
        label: "상품",
        href: "/admin/shop",
        match: "/admin/shop",
        moduleId: "shop",
      },
      {
        label: "상품 카테고리",
        href: "/admin/shop/categories",
        match: "/admin/shop/categories",
        moduleId: "shop",
      },
      {
        label: "상품 옵션",
        href: "/admin/shop/variants",
        match: "/admin/shop/variants",
        moduleId: "shop",
      },
      {
        label: "주문",
        href: "/admin/shop/orders",
        match: "/admin/shop/orders",
        moduleId: "shop",
      },
      {
        label: "취소·반품·교환",
        href: "/admin/shop/returns",
        match: "/admin/shop/returns",
        moduleId: "shop",
      },
      {
        label: "환불",
        href: "/admin/shop/refunds",
        match: "/admin/shop/refunds",
        moduleId: "shop",
      },
      {
        label: "재고",
        href: "/admin/shop/inventory",
        match: "/admin/shop/inventory",
        moduleId: "shop",
      },
      {
        label: "결제·PG",
        href: "/admin/shop/payments",
        match: "/admin/shop/payments",
        moduleId: "shop",
      },
      {
        label: "배송",
        href: "/admin/shop/shipping",
        match: "/admin/shop/shipping",
        moduleId: "shop",
      },
      {
        label: "세금·증빙",
        href: "/admin/shop/taxes",
        match: "/admin/shop/taxes",
        moduleId: "shop",
      },
      {
        label: "쇼핑몰 설정",
        href: "/admin/shop/settings",
        match: "/admin/shop/settings",
        moduleId: "shop",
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
    label: "상품·주문",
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

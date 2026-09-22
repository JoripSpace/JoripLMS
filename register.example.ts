import type { Hono } from 'hono';
import type { AppEnv } from './src/types.ts';
import { registerUserAdminApi, registerUserAdminPages } from './src/modules/users/admin.ts';
import { registerUserPublicRoutes } from './src/modules/users/public.ts';
import { registerShopAdminApi, registerShopAdminPages } from './src/modules/shop/admin.ts';
import { registerShopPublicRoutes } from './src/modules/shop/public.ts';
import { registerLmsAdminApi, registerLmsAdminPages } from './src/modules/lms/admin.ts';
import { registerLmsPublicRoutes } from './src/modules/lms/public.ts';
import { registerOperationsAdminApi, registerOperationsAdminPages } from './src/modules/operations/admin.ts';
import { runMaintenance } from './src/platform/maintenance.ts';

export function registerPlatformPages(app: Hono<AppEnv>) {
  registerUserAdminPages(app);
  registerShopAdminPages(app);
  registerLmsAdminPages(app);
  registerOperationsAdminPages(app);
  registerUserPublicRoutes(app);
  registerShopPublicRoutes(app);
  registerLmsPublicRoutes(app);
}

// `/api/admin/*` 인증·동일 출처 미들웨어를 등록한 다음 호출한다.
export function registerPlatformAdminApis(app: Hono<AppEnv>) {
  registerUserAdminApi(app);
  registerShopAdminApi(app);
  registerLmsAdminApi(app);
  registerOperationsAdminApi(app);
}

export function scheduledPlatformMaintenance(env: AppEnv['Bindings'], ctx: ExecutionContext) {
  ctx.waitUntil(runMaintenance(env, 'scheduled'));
}

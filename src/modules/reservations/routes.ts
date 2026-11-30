import type { Hono } from 'hono';
import type { AppEnv } from '../../types.ts';
import { registerReservationAdmin } from './admin-routes.ts';
import { registerReservationDelivery } from './public-routes.ts';

export function registerReservations(app: Hono<AppEnv>) {
  registerReservationDelivery(app);
  registerReservationAdmin(app);
}

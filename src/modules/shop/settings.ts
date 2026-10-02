export const shopSettingKeys = [
  'shop_shipping_fee',
  'shop_free_shipping_threshold',
  'shop_block_insufficient_stock',
  'shop_auto_complete_days',
  'shop_payment_provider',
] as const;

export type ShopSettings = {
  shippingFee: number;
  freeShippingThreshold: number;
  blockInsufficientStock: boolean;
  autoCompleteDays: number;
  paymentProvider: string;
};

function integer(value: string | undefined, fallback: number, min: number, max: number) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}

export function shopSettingsFromRows(rows: Record<string, string>): ShopSettings {
  return {
    shippingFee: integer(rows.shop_shipping_fee, 0, 0, 10_000_000),
    freeShippingThreshold: integer(rows.shop_free_shipping_threshold, 0, 0, 1_000_000_000),
    blockInsufficientStock: rows.shop_block_insufficient_stock !== '0',
    autoCompleteDays: integer(rows.shop_auto_complete_days, 7, 1, 90),
    paymentProvider: /^[a-z0-9_-]{2,40}$/.test(rows.shop_payment_provider || '') ? rows.shop_payment_provider : 'webhook',
  };
}

export async function readShopSettings(db: D1Database) {
  const placeholders = shopSettingKeys.map(() => '?').join(',');
  const { results } = await db.prepare(
    `SELECT setting_key,setting_value FROM site_settings WHERE setting_key IN (${placeholders})`,
  ).bind(...shopSettingKeys).all<{ setting_key: string; setting_value: string }>();
  return shopSettingsFromRows(Object.fromEntries(results.map((row) => [row.setting_key, row.setting_value])));
}

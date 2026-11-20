export type ProductCategoryOption = { id: string; name: string };

export async function readProductCategoryOptions(db: D1Database, type: string, enabledOnly = true) {
  const { results } = await db.prepare(`SELECT id,name FROM product_categories
    WHERE (?='' OR catalog_type IS NULL OR catalog_type=?) AND (?=0 OR enabled=1)
    ORDER BY sort_order,name,id`).bind(type,type,enabledOnly?1:0).all<ProductCategoryOption>();
  return results;
}

export async function categoryIdsExist(db: D1Database, ids: string[], type: string) {
  if (!ids.length) return true;
  const placeholders = ids.map(() => '?').join(',');
  const row = await db.prepare(`SELECT COUNT(*) count FROM product_categories
    WHERE enabled=1 AND (catalog_type IS NULL OR catalog_type=?) AND id IN (${placeholders})`)
    .bind(type,...ids).first<{count:number}>();
  return Number(row?.count || 0) === ids.length;
}

import { randomHex } from '../../security.ts';
import { integerValue } from '../../lib/validation.ts';
import { categoryIdsExist } from '../shop/categories.ts';

export const courseStatusLabels = {draft:'임시저장',published:'공개',archived:'보관'} as const;
export const courseSaleStatusLabels = {draft:'판매 준비',active:'판매 중',archived:'판매 종료'} as const;

type CourseSale={title:string;description:string;imageKey:string;productId:string;accessType:string};
export async function courseSalePlan(db:D1Database,input:CourseSale,data:Record<string,unknown>){
  const statements:D1PreparedStatement[]=[];
  if(input.accessType!=='paid')return {productId:input.productId,statements};
  const editingSale=data.sale_price!==undefined;
  const categoryIds = data.category_ids;
  if (categoryIds !== undefined && (!Array.isArray(categoryIds) || categoryIds.length > 50
    || categoryIds.some(id => typeof id !== 'string' || id.length > 64)
    || !await categoryIdsExist(db,categoryIds,'vod'))) return {error:'선택한 카테고리를 다시 확인해 주세요.'};
  const price=editingSale?integerValue(data.sale_price,0,1_000_000_000):null;
  const status=String(data.sale_status??'draft');
  if(editingSale&&(price===null||!Object.hasOwn(courseSaleStatusLabels,status)))return {error:'판매 가격과 판매 상태를 확인해 주세요.'};
  let productId=input.productId;
  if(productId){
    const product=await db.prepare("SELECT id,COALESCE((SELECT is_pass FROM product_vod_details WHERE product_id=products.id),0) AS is_pass FROM products WHERE id=? AND catalog_type!='physical'").bind(productId).first<{id:string;is_pass:number}>();
    if(!product)return {error:'배송 없는 판매 상품을 선택해 주세요.'};
    if (product.is_pass && (editingSale || categoryIds !== undefined)) return {error:'수강권의 판매 조건은 수강권 편집에서 변경해 주세요.'};
    if(editingSale)statements.push(db.prepare('UPDATE products SET price=?,status=?,updated_at=? WHERE id=?').bind(price,status,Date.now(),productId));
  }else{
    if(price===null)return {error:'유료 강의는 판매 가격을 입력해 주세요.'};
    productId=randomHex(16);const now=Date.now();
    statements.push(db.prepare(`INSERT INTO products(id,slug,name,description,price,stock_quantity,status,image_key,catalog_type,created_at,updated_at) VALUES(?,?,?,?,?,0,?,?,'vod',?,?)`).bind(productId,'vod-'+productId,input.title,input.description,price,status,input.imageKey||null,now,now));
    statements.push(db.prepare("UPDATE products SET catalog_type='vod' WHERE id=?").bind(productId));
  }
  if (Array.isArray(categoryIds)) {
    const now=Date.now();
    statements.push(db.prepare('DELETE FROM product_category_assignments WHERE product_id=?').bind(productId));
    statements.push(...categoryIds.map((id,index)=>db.prepare(`INSERT INTO product_category_assignments
      (product_id,category_id,is_primary,created_at) VALUES(?,?,?,?)`).bind(productId,id,index===0?1:0,now)));
  }
  return {productId,statements};
}

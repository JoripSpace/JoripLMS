import { encryptJson, randomHex } from '../../security.ts';
import { requestHash } from '../../lib/idempotency.ts';
import { periodInput } from '../lms/access.ts';
import { outboxStatement } from '../../platform/outbox.ts';

export type AdminOrderInput={requestId:string;userId:string;productId:string;entryType:'external_paid'|'complimentary';amount:number;reason:string;startsAt:number|null;expiresAt:number|null};
export function adminOrderInput(data:Record<string,unknown>):AdminOrderInput|null {
  const requestId=String(data.requestId??''),userId=String(data.userId??''),productId=String(data.productId??''),entryType=String(data.entryType??'');
  const amount=data.amount===''?NaN:Number(data.amount),reason=String(data.reason??'').trim(),period=periodInput(data.starts_at,data.expires_at);
  if(!/^[a-f0-9]{32}$/.test(requestId)||!/^[a-f0-9]{32}$/.test(userId)||!/^[a-f0-9]{32}$/.test(productId)||!['external_paid','complimentary'].includes(entryType)||!Number.isSafeInteger(amount)||amount<0||amount>1_000_000_000||reason.length<2||reason.length>500||!period)return null;
  if(entryType==='complimentary'&&amount!==0||entryType==='external_paid'&&amount<1||!periodInput(period.startsAt??Date.now(),period.expiresAt))return null;
  return {requestId,userId,productId,entryType:entryType as AdminOrderInput['entryType'],amount,reason,...period};
}

export async function createAdminOrder(db:D1Database,encryptionKey:string,input:AdminOrderInput,actorId:string){
  const hash=await requestHash(input);
  const replay=async()=>{
    const prior=await db.prepare('SELECT order_id,request_hash FROM admin_order_entries WHERE request_id=?').bind(input.requestId).first<{order_id:string;request_hash:string}>();
    if(!prior)return null;
    return prior.request_hash===hash?{status:200,body:{ok:true,id:prior.order_id}}:{status:409,body:{error:'request_conflict',message:'같은 요청으로 다른 주문을 등록할 수 없습니다. 화면을 새로 열어 주세요.'}};
  };
  const prior=await replay();if(prior)return prior;
  const [user,product,courses]=await Promise.all([
    db.prepare("SELECT id,name,email FROM users WHERE id=? AND status='active'").bind(input.userId).first<{id:string;name:string;email:string}>(),
    db.prepare("SELECT id,name,sku,price FROM products WHERE id=? AND catalog_type='vod' AND status!='archived'").bind(input.productId).first<{id:string;name:string;sku:string|null;price:number}>(),
    db.prepare('SELECT cp.course_id,COALESCE(v.duration_days,c.duration_days) AS duration_days FROM course_products cp JOIN courses c ON c.id=cp.course_id LEFT JOIN product_vod_details v ON v.product_id=cp.product_id WHERE cp.product_id=?').bind(input.productId).all<{course_id:string;duration_days:number|null}>(),
  ]);
  if(!user||!product||!courses.results.length)return {status:400,body:{error:'invalid_order',message:'활성 회원과 강의가 연결된 VOD 상품을 선택해 주세요.'}};
  const now=Date.now(),id=randomHex(16),itemId=randomHex(16),number=`ADM-${now}-${id.slice(0,6)}`;
  const customer=await encryptJson({name:user.name,email:user.email,phone:'',postalCode:'',address:'',addressDetail:''},encryptionKey);
  try{
    await db.batch([
      db.prepare(`INSERT INTO orders(id,order_number,user_id,status,workflow_status,subtotal_amount,total_amount,customer_snapshot_cipher,created_at,updated_at) VALUES(?,?,?,'paid','paid',?,?,?,?,?)`).bind(id,number,input.userId,input.amount,input.amount,customer,now,now),
      db.prepare(`INSERT INTO admin_order_entries(order_id,request_id,request_hash,entry_type,actor_id,reason,created_at) VALUES(?,?,?,?,?,?,?)`).bind(id,input.requestId,hash,input.entryType,actorId,input.reason,now),
      db.prepare(`INSERT INTO order_items(id,order_id,product_id,product_name,product_sku,unit_price,quantity,product_type,requires_shipping,course_snapshot_recorded) VALUES(?,?,?,?,?,?,1,'digital',0,1)`).bind(itemId,id,product.id,product.name,product.sku,input.amount),
      ...courses.results.map(course=>db.prepare(`INSERT INTO order_item_course_snapshots(order_item_id,course_id,duration_days,starts_at,expires_at,provenance) VALUES(?,?,?,?,?,'admin')`).bind(itemId,course.course_id,input.expiresAt===null?course.duration_days:null,input.startsAt??now,input.expiresAt)),
      db.prepare(`INSERT INTO payments(id,order_id,provider,provider_payment_id,status,amount,currency,environment,paid_at,created_at,updated_at) VALUES(?,?,'manual',?,'paid',?,'KRW','live',?,?,?)`).bind(randomHex(16),id,'admin:'+input.requestId,input.amount,now,now,now),
      db.prepare(`INSERT INTO order_status_history(id,order_id,previous_status,next_status,reason,actor_type,actor_id,created_at) VALUES(?,?,NULL,'paid',?,'admin',?,?)`).bind(randomHex(16),id,input.reason,actorId,now),
      outboxStatement(db,{eventType:'order.paid',aggregateType:'order',aggregateId:id,payload:{orderId:id,adminEntry:true}}),
    ]);
  }catch(error){
    if(error instanceof Error&&/UNIQUE constraint failed: admin_order_entries.request_id/.test(error.message)){const duplicate=await replay();if(duplicate)return duplicate;}
    throw error;
  }
  return {status:201,body:{ok:true,id}};
}

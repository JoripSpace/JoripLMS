import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.ts';
import { expireReservations, processPaymentWebhook } from '../src/modules/shop/service.ts';

type RecordedStatement = { sql:string; values:unknown[]; bind:(...values:unknown[])=>RecordedStatement; first:<T>()=>Promise<T|null>; all:<T>()=>Promise<{results:T[]}> };

function statement(sql:string, firstValue:unknown=null, rows:unknown[]=[]):RecordedStatement {
  const current:RecordedStatement={
    sql,values:[],
    bind(...values){current.values=values;return current;},
    async first<T>(){return firstValue as T|null;},
    async all<T>(){return {results:rows as T[]};},
  };
  return current;
}

test('shop 모듈이 꺼지면 공개 쇼핑몰 경로를 404로 차단한다', async () => {
  const db={prepare(sql:string){return statement(sql,{setting_value:'["dashboard","media"]'});}} as unknown as D1Database;
  const response=await worker.fetch(new Request('https://example.test/shop'),{
    DB:db,
    STORAGE:{} as R2Bucket,
    SESSION_HASH_SALT:'test',
    DATA_ENCRYPTION_KEY:'test',
  },{} as ExecutionContext);
  assert.equal(response.status,404);
});

test('예약 만료는 한 주문의 모든 활성 예약을 함께 해제한다', async () => {
  const batches:RecordedStatement[][]=[];
  const db={
    prepare(sql:string){
      if(sql.includes('sqlite_schema'))return statement(sql,{count:10});
      if(sql.includes('SELECT DISTINCT r.order_id'))return statement(sql,null,[{order_id:'order-a'}]);
      return statement(sql);
    },
    async batch(items:RecordedStatement[]){batches.push(items);return items.map(()=>({meta:{changes:1}}));},
  } as unknown as D1Database;
  assert.equal(await expireReservations(db,1234),1);
  assert.equal(batches.length,1);
  const release=batches[0].find(item=>item.sql.includes("status='expired'"));
  assert.ok(release);
  assert.deepEqual(release.values,[1234,'order-a']);
  assert.ok(batches[0].some(item=>item.sql.includes("workflow_status='cancelled'")));
});

test('동일 결제 이벤트는 다시 처리하지 않고 성공 응답을 재사용한다', async () => {
  let batchCalled=false;
  const db={
    prepare(sql:string){
      if(sql.includes('sqlite_schema'))return statement(sql,{count:10});
      if(sql.includes('SELECT status,rejection_reason FROM payment_events'))return statement(sql,{status:'processed',rejection_reason:null});
      return statement(sql);
    },
    async batch(){batchCalled=true;return [];},
  } as unknown as D1Database;
  const raw=JSON.stringify({provider:'webhook',eventId:'evt-1',paymentId:'pay-1',type:'payment.paid',amount:1000});
  const result=await processPaymentWebhook({DB:db} as never,JSON.parse(raw),raw);
  assert.deepEqual(result,{status:200,body:{ok:true,duplicate:true,eventStatus:'processed'}});
  assert.equal(batchCalled,false);
});

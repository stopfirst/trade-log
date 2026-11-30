/* SQL test for alert24.sql (newloss_status — 앱 v149 신규 거래 손실 기준) · node tests/alert24-sql.pglite.mjs <cloud 폴더>
   (cloud.sql, kiwoom-collector.sql, alert24.sql, security/harden-2026-11.sql)
   settings.v149Pct 숫자(0~100)만 나감 · 다른 설정·거래 안 나감 · 다른 사용자 것 안 나감 · 틀린 토큰 거부 · 이상한 값 null · 다시 실행 안전 · harden 뒤 다시 실행 · 서버 파서와 맞음 */
import {PGlite} from '@electric-sql/pglite';import fs from 'node:fs';import path from 'node:path';import {createHash,randomBytes} from 'node:crypto';
import * as rv from '../src/revenge.mjs';
const C=process.argv[2];if(!C){console.error('usage: node tests/alert24-sql.pglite.mjs <cloud dir>');process.exit(2);}
const read=f=>fs.readFileSync(path.join(C,f),'utf8');
const U1='11111111-1111-1111-1111-111111111111',U2='22222222-2222-2222-2222-222222222222';
const PRE=`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub',true),'')::uuid $$;
grant usage on schema auth to anon,authenticated; grant usage on schema public to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
insert into auth.users values('${U1}'),('${U2}');`;
let passed=0;const ok=(c,m)=>{if(!c){console.error('FAIL',m);process.exit(1);}passed++;console.log('ok',m);};
const newToken=()=>'kwc_'+randomBytes(32).toString('base64url');const hash=t=>createHash('sha256').update(t,'utf8').digest('hex');
const hl={format:'trade-journal-hyperliquid',currency:'USDC',settings:{limD:2,account:1000,v149Pct:1.5,v99MaxLoss:3},trades:[{id:'a',review:'비밀 복기'}]};
const us={format:'trade-journal-usd',currency:'USD',settings:{account:5000},trades:[]};
const other={format:'trade-journal-hyperliquid',currency:'USDC',settings:{v149Pct:7},trades:[]};
const db=new PGlite();await db.exec(PRE);await db.exec(read('cloud.sql'));await db.exec(read('kiwoom-collector.sql'));
const as=(user,q,params=[])=>db.transaction(async tx=>{await tx.exec(user?`set local role authenticated; select set_config('request.jwt.sub','${user}',true);`:`set local role anon;`);return (await tx.query(q,params)).rows;});
const T1=newToken(),T2=newToken();await as(U1,'select public.kw_register_token($1)',[hash(T1)]);await as(U2,'select public.kw_register_token($1)',[hash(T2)]);
await db.query(`insert into public.journal_cloud(user_id,scope,payload,revision) values($1,'HL',$2::jsonb,3),($1,'US',$3::jsonb,1),($4,'HL',$5::jsonb,1)`,[U1,JSON.stringify(hl),JSON.stringify(us),U2,JSON.stringify(other)]);
const call=t=>as(null,'select public.newloss_status($1) r',[t]).then(x=>x[0].r);
let missing=false;try{await call(T1);}catch(e){missing=/newloss_status/.test(String(e.message));}ok(missing,'alert24.sql 전: 함수 없음(서버는 SUPABASE_ALERT24_SQL_NOT_INSTALLED → .env NEWLOSS_PCT)');
await db.exec(read('alert24.sql'));await db.exec(read('alert24.sql'));ok(true,'두 번 실행해도 됨');
const r=await call(T1);
ok(r.ok===true&&r.version===1,'ok·version 1');
ok(r.journal.HL.v149Pct===1.5&&r.journal.US.v149Pct===null,'HL 1.5 · US 없음 = null');
const s=JSON.stringify(r);ok(!/비밀|limD|account|v99MaxLoss/.test(s),'다른 설정·거래 안 나감');ok(!s.includes('7'),'다른 사용자 것 안 나감');
ok((await call(T2)).journal.HL.v149Pct===7,'사용자별');
let rej=false;try{await call(newToken());}catch(e){rej=/invalid collector token/.test(String(e.message));}ok(rej,'틀린 토큰 거부');
for(const [v,want] of [['"2"',null],['150',null],['-1',null],['0',0],['2.25',2.25]]){
 await db.query(`update public.journal_cloud set payload=jsonb_set(payload,'{settings,v149Pct}',$2::jsonb) where user_id=$1 and scope='HL'`,[U1,v]);
 ok((await call(T1)).journal.HL.v149Pct===want,'v149Pct '+v+' → '+want);}
ok(JSON.stringify(rv.parseNewloss(await call(T1)))==='{"HL":2.25}','서버 파서와 맞음');
await db.exec(read('security/harden-2026-11.sql'));
let hard=false;try{await call(T1);}catch(e){hard=/permission denied/.test(String(e.message));}ok(hard,'harden 뒤: anon 실행 막힘(allow-list 밖)');
await db.exec(read('alert24.sql'));ok((await call(T1)).ok===true,'harden 뒤 alert24.sql 다시 실행 → anon 실행');
console.log(`ALL OK (${passed})`);

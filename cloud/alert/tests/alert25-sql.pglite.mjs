/* SQL test for alert25.sql (r1_status — 앱 v175 1R 합산 기준) · node tests/alert25-sql.pglite.mjs <cloud 폴더>
   (cloud.sql, kiwoom-collector.sql, home1.sql, alert25.sql, security/harden-2026-11.sql)
   자기 journal_digest 의 acct·at·r1(on·lighter·fx)만 나감 · 날짜별 손익·포지션·종목 안 나감 · 다른 사용자 것 안 나감 · 틀린 토큰 거부 · 이상한 값 null
   · home1.sql 없어도 오류 없음 · 다시 실행 안전 · harden 앞뒤 어느 순서든 anon 실행 · 서버 파서·계산과 맞음 */
import {PGlite} from '@electric-sql/pglite';import fs from 'node:fs';import path from 'node:path';import {createHash,randomBytes} from 'node:crypto';
import * as r1 from '../src/pool.mjs';
const C=process.argv[2];if(!C){console.error('usage: node tests/alert25-sql.pglite.mjs <cloud dir>');process.exit(2);}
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
const NOW=Date.now(),FX={rate:1450.25,at:NOW-60000};
const db=new PGlite();await db.exec(PRE);await db.exec(read('cloud.sql'));await db.exec(read('kiwoom-collector.sql'));
const as=(user,q,params=[])=>db.transaction(async tx=>{await tx.exec(user?`set local role authenticated; select set_config('request.jwt.sub','${user}',true);`:`set local role anon;`);return (await tx.query(q,params)).rows;});
const T1=newToken(),T2=newToken();await as(U1,'select public.kw_register_token($1)',[hash(T1)]);await as(U2,'select public.kw_register_token($1)',[hash(T2)]);
const call=t=>as(null,'select public.r1_status($1) r',[t]).then(x=>x[0].r);
let missing=false;try{await call(T1);}catch(e){missing=/r1_status/.test(String(e.message));}ok(missing,'alert25.sql 전: 함수 없음(서버는 SUPABASE_ALERT25_SQL_NOT_INSTALLED → HL 잔고만)');
await db.exec(read('alert25.sql'));
const n0=await call(T1);ok(n0.ok===true&&n0.home1===false&&JSON.stringify(n0.digests)==='{}','home1.sql 없음: 오류 없이 빈 digests(home1:false)');
await db.exec(read('home1.sql'));await db.exec(read('alert25.sql'));await db.exec(read('alert25.sql'));ok(true,'두 번 실행해도 됨');
const put=(u,sc,d)=>as(u,'select public.journal_digest_put($1,$2::jsonb)',[sc,JSON.stringify(d)]);
await put(U1,'HL',{v:1,scope:'HL',acct:12345.67,at:NOW-3600e3,days:{'2026-12-28':-70},open:[{n:'BTC비밀'}],recent:[{n:'ETH비밀'}],lim:[{label:'하루',limit:2}],r1:{on:true,lighter:false,fx:FX}});
await put(U1,'US',{v:1,scope:'US',acct:8000,at:NOW-7200e3,days:{'2026-12-28':140},r1:{on:true,lighter:false,fx:{rate:1449,at:NOW-7200e3},extra:'x'}});
await put(U1,'NAMUH',{v:1,scope:'NAMUH',acct:15000000,at:NOW-600e3,recent:[{n:'삼성전자'}]});
await put(U2,'HL',{v:1,scope:'HL',acct:777777,at:NOW,r1:{on:false,lighter:true,fx:FX}});
const r=await call(T1);
ok(r.ok===true&&r.version===1,'ok·version 1');
ok(r.digests.HL.acct===12345.67&&r.digests.HL.at===NOW-3600e3&&r.digests.HL.r1.on===true&&r.digests.HL.r1.lighter===false&&r.digests.HL.r1.fx.rate===1450.25,'HL: acct·at·r1(on·lighter·fx)');
ok(r.digests.NAMUH.acct===15000000&&r.digests.NAMUH.r1===null,'NAMUH: r1 없는 옛 요약 = r1 null');
const s=JSON.stringify(r);ok(!/비밀|삼성|days|open|recent|lim|extra|2026-12-28/.test(s),'날짜별 손익·포지션·종목·한도·모르는 칸 안 나감');ok(!s.includes('777777'),'다른 사용자 것 안 나감');
ok((await call(T2)).digests.HL.acct===777777,'사용자별');
let rej=false;try{await call(newToken());}catch(e){rej=/invalid collector token/.test(String(e.message));}ok(rej,'틀린 토큰 거부');
for(const [patch,check,m] of [[{acct:'12345'},x=>x.acct===null,'acct 문자열 → null'],[{acct:-5},x=>x.acct===null,'acct 음수 → null'],[{at:'x'},x=>x.at===null,'at 문자열 → null'],
 [{r1:{on:'yes'}},x=>x.r1===null,'r1.on 불리언 아님 → r1 null'],[{r1:{on:true,fx:{rate:50,at:1}}},x=>x.r1.on===true&&x.r1.fx===null&&x.r1.lighter===false,'환율 범위 밖 → fx null · lighter 없음 → false'],
 [{r1:{on:true,lighter:'1',fx:{rate:'1450',at:NOW}}},x=>x.r1.fx===null&&x.r1.lighter===false,'환율 문자열 → null']]){
 await put(U1,'US',{v:1,scope:'US',acct:8000,at:NOW,...patch});ok(check((await call(T1)).digests.US),m);}
await put(U1,'US',{v:1,scope:'US',acct:8000,at:NOW-7200e3,r1:{on:true,lighter:false,fx:{rate:1449,at:NOW-7200e3}}});
const st=r1.parseR1(await call(T1));ok(st.app&&st.app.on===true&&st.app.scope==='HL'&&st.fx.rate===1450.25,'서버 파서: 앱 설정 = 가장 새 요약(HL) · 환율 = 가장 새 fx');
const P=r1.poolBasis({hl:12345.67,st,cfg:r1.r1Config({}),now:NOW});ok(P.mode==='pool'&&P.value===Math.round((12345.67*1450.25+8000*1450.25+15000000)/1450.25*100)/100,'서버 합산 = (HL + 미국)×환율 + 국내 ÷ 환율 → '+P.value);
/* harden: 어느 순서든 anon 실행(허용 목록) */
await db.exec(read('security/harden-2026-11.sql'));ok((await call(T1)).ok===true,'alert25 → harden: anon 실행 그대로(허용 목록)');
const db2=new PGlite();await db2.exec(PRE);await db2.exec(read('security/harden-2026-11.sql'));await db2.exec(read('cloud.sql'));await db2.exec(read('kiwoom-collector.sql'));await db2.exec(read('home1.sql'));await db2.exec(read('alert25.sql'));
ok((await db2.query(`select has_function_privilege('anon','public.r1_status(text)','execute') a, has_function_privilege('public','public.r1_status(text)','execute') p`)).rows.every(x=>x.a&&!x.p),'harden → alert25: anon 실행 · public 아님');
console.log(`ALL OK (${passed})`);

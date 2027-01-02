/* SQL test for token-scope1.sql (보안 M2: 용도별 수집 토큰) — 허용·거부·레거시·폐기·재실행·권한.
   node tests/token-scope1-sql.pglite.mjs <cloud 폴더>   (cloud.sql, kiwoom-collector.sql, hl-collector.sql, balance-snapshot.sql, alert2.sql, alert3.sql, alert5.sql,
   alert9.sql, alert11.sql, alert13.sql, alert15·17·18·21·22·24·25.sql, bybit1.sql, kiwoom-chart1.sql, token-scope1.sql, security/harden-2026-11.sql) — 모의만, 외부 연결 없음. */
import {PGlite} from '@electric-sql/pglite';import fs from 'node:fs';import path from 'node:path';import {createHash,randomBytes} from 'node:crypto';
const C=process.argv[2];if(!C){console.error('usage: node tests/token-scope1-sql.pglite.mjs <cloud dir>');process.exit(2);}
const read=f=>fs.readFileSync(path.join(C,f),'utf8');const noExt=s=>s.split('\n').filter(l=>!l.includes('-- @extension')).join('\n');
const U1='11111111-1111-1111-1111-111111111111',U2='22222222-2222-2222-2222-222222222222';
const PRE=`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub',true),'')::uuid $$;
grant usage on schema auth to anon,authenticated; grant usage on schema public to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
insert into auth.users values('${U1}'),('${U2}');`;
const MOCKS=`create schema net; grant usage on schema net to anon, authenticated;
create table net._http_response(id bigint primary key,status_code int,content_type text,headers jsonb,content text,timed_out boolean,error_msg text,created timestamptz not null default now());
create table net.requests(id bigserial primary key,url text,body jsonb);
create function net.http_post(url text,body jsonb default '{}'::jsonb,params jsonb default '{}'::jsonb,headers jsonb default '{}'::jsonb,timeout_milliseconds int default 5000) returns bigint language sql security definer as $$ insert into net.requests(url,body) values(url,body) returning id $$;
grant execute on function net.http_post(text,jsonb,jsonb,jsonb,int) to anon, authenticated;
create schema cron; create table cron.job(jobid bigserial primary key,jobname text unique,schedule text,command text,active boolean not null default true);
create function cron.schedule(job_name text,schedule text,command text) returns bigint language sql as $$ insert into cron.job(jobname,schedule,command) values(job_name,schedule,command) on conflict(jobname) do update set schedule=excluded.schedule returning jobid $$;`;
let passed=0;const ok=(c,m)=>{if(!c){console.error('FAIL',m);process.exit(1);}passed++;console.log('ok',m);};
const newToken=()=>'kwc_'+randomBytes(32).toString('base64url');const hash=t=>createHash('sha256').update(t,'utf8').digest('hex');
const db=new PGlite();await db.exec(PRE);await db.exec(MOCKS);
await db.exec(read('cloud.sql'));await db.exec(read('kiwoom-collector.sql'));await db.exec(noExt(read('hl-collector.sql')));await db.exec(noExt(read('balance-snapshot.sql')));
for(const f of ['alert2.sql','alert3.sql','alert5.sql','alert9.sql','alert11.sql','alert13.sql','alert15.sql','alert17.sql','alert18.sql','alert21.sql','alert22.sql','alert24.sql','alert25.sql','bybit1.sql','kiwoom-chart1.sql'])await db.exec(read(f));
const as=(user,q,params=[])=>db.transaction(async tx=>{await tx.exec(user?`set local role authenticated; select set_config('request.jwt.sub','${user}',true);`:`set local role anon;`);return (await tx.query(q,params)).rows;});
const err=async(user,q,params=[])=>{try{await as(user,q,params);return null;}catch(e){return String(e.message);}};
// 레거시 토큰(예전 방식)
const LEG=newToken();await as(U1,'select public.kw_register_token($1)',[hash(LEG)]);
const CALLS={
 collector:t=>['select public.kw_heartbeat($1,$2::jsonb)',[t,'{"phase":"session","version":"qa"}']],
 balance:t=>['select public.kw_push_balance($1,$2::date,$3::numeric,$4::jsonb)',[t,'2026-12-30','1000','{}']],
 chart:t=>['select public.kw_chart_pull($1,1)',[t]],
 bybit:t=>['select public.bb_cursor($1)',[t]],
 backup:t=>['select public.backup_dump($1,$2)',[t,'meta']],
 alert:t=>['select public.risk_status($1)',[t]],
 review:t=>['select public.review_gaps($1,$2::date)',[t,'2026-12-01']],
 quick:t=>['select public.quick_review_push($1,$2::jsonb)',[t,'{"items":[]}']],
 fresh:t=>['select public.fresh_status($1)',[t]],
 newloss:t=>['select public.newloss_status($1)',[t]],
 r1:t=>['select public.r1_status($1)',[t]],
 revenge:t=>['select public.revenge_data($1)',[t]],
 flip:t=>['select public.flip_push($1,$2::jsonb)',[t,'{"items":[]}']],
};
const probe=async t=>{const o={};for(const [k,f] of Object.entries(CALLS)){const [q,p]=f(t);const e=await err(null,q,p);o[k]=!e?'ok':/collector token not allowed here/.test(e)?'deny':/invalid collector token/.test(e)?'invalid':'ok*';}return o;};
const allOk=o=>Object.values(o).every(v=>v==='ok'||v==='ok*');
// 0. 실행 전: 레거시는 전부 통과(기준선)
let b0=await probe(LEG);ok(allOk(b0),'실행 전 레거시 토큰 전부 통과 '+JSON.stringify(b0));
await db.exec(read('token-scope1.sql'));await db.exec(read('token-scope1.sql'));ok(true,'token-scope1.sql 두 번 실행 — 오류 없음(멱등)');
let l1=await probe(LEG);ok(allOk(l1),'실행 후에도 레거시 토큰 전부 통과(하위 호환) '+JSON.stringify(l1));
// 1. 용도별 발급
const T={};for(const p of ['alert','backup','kiwoom','chart','bybit']){T[p]=newToken();const r=(await as(U1,'select public.kw_token_register($1,$2) r',[p,hash(T[p])]))[0].r;ok(r.tokens.some(x=>x.purpose===p),'발급 '+p);}
let st=(await as(U1,'select public.kw_token_status() r'))[0].r;ok(st.legacy===true&&st.auth_ok===true&&st.tokens.length===5,'상태: 레거시 살아 있음·인증 함수 최신·토큰 5 '+JSON.stringify({l:st.legacy,a:st.auth_ok,n:st.tokens.length}));
ok(JSON.stringify(st.tokens.find(x=>x.purpose==='kiwoom').scopes)==='["collector","chart"]','kiwoom = collector+chart');
const want={alert:{alert:'ok',review:'ok',quick:'ok',fresh:'ok',newloss:'ok',r1:'ok',revenge:'ok',flip:'ok'},backup:{backup:'ok'},kiwoom:{collector:'ok',balance:'ok',chart:'ok'},chart:{chart:'ok'},bybit:{bybit:'ok'}};
for(const p of Object.keys(T)){const o=await probe(T[p]);for(const k of Object.keys(CALLS)){const exp=want[p][k]?'ok':'deny';const got=o[k]==='ok*'?'ok':o[k];ok(got===exp,`${p} 토큰 → ${k}: ${exp}`);}}
// 2. 형식·모르는 토큰·다른 사용자
ok(/invalid collector token/.test(await err(null,'select public.risk_status($1)',['kwc_short'])),'형식 오류 = invalid');
ok(/invalid collector token/.test(await err(null,'select public.risk_status($1)',[newToken()])),'모르는 토큰 = invalid');
ok(/already in use/.test(await err(U2,'select public.kw_token_register($1,$2)',['alert',hash(T.alert)])),'다른 사용자가 같은 해시 등록 불가');
ok(/already in use/.test(await err(U1,'select public.kw_token_register($1,$2)',['bybit',hash(T.alert)])),'다른 용도에 같은 해시 등록 불가');
ok(/invalid token purpose/.test(await err(U1,'select public.kw_token_register($1,$2)',['admin',hash(newToken())])),'모르는 용도 거절');
// 3. 같은 용도 재발급 = 예전 것 즉시 폐기
const A2=newToken();await as(U1,'select public.kw_token_register($1,$2)',['alert',hash(A2)]);
ok((await probe(T.alert)).alert==='invalid'&&(await probe(A2)).alert==='ok','같은 용도 재발급 → 예전 토큰 invalid');T.alert=A2;
// 4. 레거시 폐기
const before=(await db.query(`select account,push_count,last_seen_at from public.kw_collector where user_id='${U1}'`)).rows[0];
st=(await as(U1,'select public.kw_token_retire_legacy() r'))[0].r;ok(st.legacy===false,'레거시 폐기 → legacy false');
let l2=await probe(LEG);ok(Object.values(l2).every(v=>v==='invalid'),'폐기 뒤 레거시 토큰 전부 invalid '+JSON.stringify(l2));
ok((await probe(T.kiwoom)).collector==='ok'&&(await probe(T.alert)).alert==='ok','폐기 뒤에도 용도별 토큰 동작');
const after=(await db.query(`select account,push_count from public.kw_collector where user_id='${U1}'`)).rows[0];ok(after&&after.push_count===before.push_count,'폐기해도 수집 상태 행 유지');
// 레거시 다시 만들기(예전 버튼) → 다시 살아남
const LEG2=newToken();await as(U1,'select public.kw_register_token($1)',[hash(LEG2)]);st=(await as(U1,'select public.kw_token_status() r'))[0].r;
ok(st.legacy===true&&allOk(await probe(LEG2)),'예전 [수집기 토큰 만들기] → 레거시 다시 동작');
// 5. 레거시 없는 사용자(U2): 용도별만으로 상태 행 자동 생성
const K2=newToken();await as(U2,'select public.kw_token_register($1,$2)',['kiwoom',hash(K2)]);
ok((await probe(K2)).collector==='ok','레거시 없는 사용자 kiwoom 토큰 → kw_heartbeat OK');
st=(await as(U2,'select public.kw_token_status() r'))[0].r;ok(st.legacy===false&&st.tokens.length===1,'U2 상태: 레거시 없음');
const u2=(await as(U2,'select public.kw_status() r'))[0].r;ok(u2.registered===true&&u2.last_seen_at,'U2 kw_status: 서버 응답 기록');
// 6. 용도 삭제
await as(U1,'select public.kw_token_revoke($1)',['bybit']);ok((await probe(T.bybit)).bybit==='invalid','용도 토큰 삭제 → invalid');
// 7. 권한: anon 은 관리 함수·표 못 씀, 로그인 없으면 거절
for(const q of ['select public.kw_token_status()',"select public.kw_token_register('alert','"+'a'.repeat(64)+"')",'select public.kw_token_retire_legacy()',"select public.kw_token_revoke('alert')",'select * from public.kw_token',"select public.kw_token_user('x','alert')",'select public.kw_token_placeholder()'])
 ok(!!(await err(null,q)),'anon 거절: '+q.slice(0,48));
ok(!!(await err(U1,'select * from public.kw_token')),'authenticated 도 표 직접 읽기 불가');
ok(!!(await err(U1,"select public.kw_token_user('"+LEG2+"','alert')")),'authenticated 도 kw_token_user 직접 호출 불가');
// 8. 다른 SQL 재실행 → 인증 함수가 예전으로 → 상태 auth_ok false, 다시 실행하면 true
await db.exec(read('kiwoom-collector.sql'));st=(await as(U1,'select public.kw_token_status() r'))[0].r;ok(st.auth_ok===false,'kiwoom-collector.sql 재실행 → auth_ok false(앱 경고)');
ok((await probe(T.alert)).alert==='invalid','그 상태에선 용도별 토큰 거절(예전 kw_auth)');
await db.exec(read('token-scope1.sql'));st=(await as(U1,'select public.kw_token_status() r'))[0].r;ok(st.auth_ok===true&&(await probe(T.alert)).alert==='ok','token-scope1.sql 다시 실행 → 복구');
// 9. harden 뒤에도(기본 권한 끄기) 그대로
await db.exec(read('security/harden-2026-11.sql'));await db.exec(read('token-scope1.sql'));
ok((await probe(T.kiwoom)).collector==='ok'&&(await probe(T.kiwoom)).alert==='deny'&&!!(await err(null,'select * from public.kw_token')),'harden 뒤 재실행도 동작');
console.log('token-scope1 SQL: '+passed+' passed');

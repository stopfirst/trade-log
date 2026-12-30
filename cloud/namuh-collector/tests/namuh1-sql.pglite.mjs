/* SQL·통합 테스트: namuh1.sql + home1.sql + 수집기(모의 나무 API) → PGlite · 외부 연결 없음
   node tests/namuh1-sql.pglite.mjs <cloud 폴더>   (@electric-sql/pglite 필요: NODE_PATH 또는 node_modules)
   (cloud.sql, kiwoom-collector.sql, lighter1.sql 를 먼저 적용해 실제 순서와 같게) */
import {PGlite} from '@electric-sql/pglite';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createHash,randomBytes} from 'node:crypto';
import {Collector,makeLogger} from '../src/collector.mjs';import {accountHash} from '../src/namuh.mjs';import {APPKEY,APPSECRET,ACCT,server,worker,CF_ID,CF_SECRET} from './mock.mjs';
const C=process.argv[2];if(!C){console.error('usage: node tests/namuh1-sql.pglite.mjs <cloud dir>');process.exit(2);}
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
const rej=async(p,re,m)=>{let e=null;try{await p;}catch(x){e=x;}ok(e&&re.test(String(e.message)),m+(e?'':' (예외 없음)')+(e&&!re.test(String(e.message))?' → '+e.message:''));};
const newToken=()=>'kwc_'+randomBytes(32).toString('base64url');const hash=t=>createHash('sha256').update(t,'utf8').digest('hex');
const db=new PGlite();await db.exec(PRE);await db.exec(read('cloud.sql'));await db.exec(read('kiwoom-collector.sql'));await db.exec(read('lighter1.sql'));
const as=(user,q,params=[])=>db.transaction(async tx=>{await tx.exec(user?`set local role authenticated; select set_config('request.jwt.sub','${user}',true);`:`set local role anon;`);return (await tx.query(q,params)).rows;});
const HLP={format:'trade-journal-hyperliquid',currency:'USDC',trades:[{id:'a'}],settings:{}},USP={format:'trade-journal-usd',currency:'USD',trades:[],settings:{}};
const cas=(u,scope,rev,p)=>as(u,'select public.journal_cas($1,$2,$3::jsonb) r',[scope,rev,JSON.stringify(p)]).then(x=>x[0].r);
ok(Number(await cas(U1,'HL',0,HLP))===1,'(전) HL 저장');ok(Number(await cas(U1,'US',0,USP))===1,'(전) US 저장');ok(Number(await cas(U1,'LIGHTER',0,{...HLP,v144j:'lighter'}))===1,'(전) LIGHTER 저장');
/* 2026-12-29: lighter1.sql 도 공통 블록(다섯 범위)이라 namuh1.sql 전에도 NAMUH 범위는 있음 — 수집기 표·함수만 없음 */
await rej(as(U1,'select public.nh_status()'),/nh_status|does not exist/,'(전) nh_status 없음');

await db.exec(read('namuh1.sql'));await db.exec(read('namuh1.sql'));ok(true,'namuh1.sql 두 번 실행해도 됨');
await db.exec(read('home1.sql'));await db.exec(read('home1.sql'));ok(true,'home1.sql 두 번 실행해도 됨');
const rows=await db.query(`select scope,revision from public.journal_cloud where user_id=$1 order by scope`,[U1]);ok(rows.rows.length===3&&rows.rows.every(r=>Number(r.revision)===1),'기존 HL·US·LIGHTER 행 그대로');
ok(Number(await cas(U1,'NAMUH',0,{...USP,v144j:'namuh'}))===1,'NAMUH 저장(표식 v144j namuh)');
await rej(cas(U1,'NAMUH',1,USP),/scope and payload mismatch/,'NAMUH 표식 없으면 거부');
await rej(cas(U1,'US',1,{...USP,v144j:'namuh'}),/scope and payload mismatch/,'US 에 namuh 표식 거부');
await rej(cas(U1,'NAMUH',1,{...HLP,v144j:'namuh'}),/scope and payload mismatch/,'NAMUH 에 HL 형식 거부');
ok(Number(await cas(U1,'LIGHTER',1,{...HLP,v144j:'lighter'}))===2,'LIGHTER 그대로 동작');ok(Number(await cas(U1,'US',1,USP))===2,'US 그대로 동작');
const hid=(await as(U1,`select id from public.journal_cloud_history where scope='US' order by revision limit 1`))[0].id;ok(Number((await as(U1,'select public.journal_restore($1,$2) r',['US',hid]))[0].r)===3,'US 복원 그대로');
ok((await as(U2,`select count(*)::int n from public.journal_cloud where scope='NAMUH'`))[0].n===0,'다른 사용자 NAMUH 안 보임');

/* digest */
await as(U1,'select public.journal_digest_put($1,$2::jsonb)',['NAMUH',JSON.stringify({scope:'NAMUH',v:1,days:{'2026-12-28':8439}})]);
await as(U1,'select public.journal_digest_put($1,$2::jsonb)',['HL',JSON.stringify({scope:'HL',v:1})]);
await rej(as(U1,'select public.journal_digest_put($1,$2::jsonb)',['US',JSON.stringify({scope:'HL'})]),/mismatch/,'digest 범위 불일치 거부');
await rej(as(U1,'select public.journal_digest_put($1,$2::jsonb)',['US',JSON.stringify({scope:'US',x:'y'.repeat(70000)})]),/64 KiB/,'digest 64KB 넘으면 거부');
await rej(as(null,'select public.journal_digest_put($1,$2::jsonb)',['US',JSON.stringify({scope:'US'})]),/permission denied|login required/,'anon digest 쓰기 막힘');
ok((await as(U1,'select count(*)::int n from public.journal_digest'))[0].n===2,'U1 digest 2행');ok((await as(U2,'select count(*)::int n from public.journal_digest'))[0].n===0,'U2 digest 0 (RLS)');
await rej(as(U1,`insert into public.journal_digest(user_id,scope,digest) values('${U1}','US','{}')`),/permission denied/,'digest 직접 쓰기 막힘');

/* 수집기 → PGlite(anon RPC) */
const T1=newToken(),T2=newToken();await as(U1,'select public.nh_register_token($1)',[hash(T1)]);await as(U2,'select public.nh_register_token($1)',[hash(T2)]);
await rej(as(U1,'select public.nh_register_token($1)',[hash(T2)]),/already in use/,'남의 토큰 해시 거부');
const sbFetch=async(url,init)=>{const name=url.split('/rpc/')[1];const b=JSON.parse(init.body);
 const q={nh_push:['select public.nh_push($1,$2::jsonb) r',[b.p_token,JSON.stringify(b.p_snapshot)]],nh_heartbeat:['select public.nh_heartbeat($1,$2::jsonb) r',[b.p_token,JSON.stringify(b.p_info)]],
  nh_push_balance:['select public.nh_push_balance($1,$2::date,$3::numeric,$4::jsonb) r',[b.p_token,b.p_day,b.p_value,JSON.stringify(b.p_detail)]]}[name];
 try{const r=await as(null,q[0],q[1]);return {status:200,ok:true,text:async()=>JSON.stringify(r[0].r)};}catch(e){return {status:400,ok:false,text:async()=>JSON.stringify({message:e.message})};}};
/* 실제 오늘 날짜로(asOf·주문일 범위 검사) — 모의 데이터의 2026-12-28 행을 오늘 날짜에 붙임 */
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const nh=server({});const fetcher=(url,init)=>{if(String(url).includes('supabase.co'))return sbFetch(url,init);if(init&&init.body){try{const b=JSON.parse(init.body);if(b.Input_0&&b.Input_0.orr_dt===today.replaceAll('-',''))init={...init,body:JSON.stringify({Input_0:{...b.Input_0,orr_dt:'20261228'}})};}catch{}}return nh.fetcher(url,init);};
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nhsql-'));
const ENV={SUPABASE_URL:'https://abcd.supabase.co',SUPABASE_KEY:'sb_publishable_xyz123',NH_COLLECTOR_TOKEN:T1,NAMUH_APPKEY:APPKEY,NAMUH_APPSECRET:APPSECRET,NAMUH_STATE_DIR:dir,NH_CLOSE_DISABLED:'1',NH_TOKEN_URL:'https://cv.example.test/api/kr/nhtoken',NH_TOKEN_CF_CLIENT_ID:CF_ID,NH_TOKEN_CF_CLIENT_SECRET:CF_SECRET}; // 평일 20:10 이후 실행해도 tick 이 마감 잔액을 먼저 넣지 않게(아래 직접 저장 검사)
const wk=worker(nh,{now:Date.now}); // 1.1.0: 토큰은 목 Worker 에서
const col=new Collector(ENV,{fetcher,sleep:async()=>{},log:makeLogger(ENV,()=>{}),wfetch:wk.wfetch});
const r1=await col.tick();ok(r1.orders===3&&r1.realized===1,'수집기 한 회차: 주문 3 · 실현 1종목');
ok(nh.st.token===0&&wk.st.gets===1,'1.1.0 토큰은 Worker GET 1번 · 자체 발급 0');
{const li=(await db.query(`select last_info from public.nh_collector where token_hash=$1`,[hash(T1)])).rows[0]?.last_info;const t=JSON.stringify(li);
 ok(li&&li.tokenSource==='worker'&&li.tokenWorker==='200'&&!t.includes('wtok')&&!/[0-9a-f]{64}/.test(t),'1.1.0 상태 보고(last_info): 토큰 출처·Worker 상태만, 토큰·해시 없음');}
const snap=(await as(U1,'select snapshot from public.nh_snapshots where order_date=$1::date',[today]))[0];
ok(snap&&snap.snapshot.source==='namuh'&&snap.snapshot.account===accountHash(ACCT),'앱(U1): 스냅샷 읽힘');
ok((await as(U2,'select count(*)::int n from public.nh_snapshots'))[0].n===0,'다른 사용자(U2): 0 (RLS)');
await rej(as(null,'select count(*) from public.nh_snapshots'),/permission denied/,'anon 직접 읽기 막힘');
await rej(as(U1,'select * from public.nh_collector'),/permission denied/,'nh_collector 직접 읽기 막힘');
const st=(await as(U1,'select public.nh_status() s'))[0].s;ok(st.registered===true&&Number(st.snapshot_count)>=1&&st.last_info&&st.last_info.phase,'nh_status: 등록·스냅샷·상태 보고');
/* 거부: 모양 틀림·남의 계좌 */
const bad=JSON.parse(JSON.stringify(snap.snapshot));bad.realized.currency='USD';bad.asOf=Date.now();
ok((await as(null,'select public.nh_push($1,$2::jsonb) r',[T1,JSON.stringify(bad)]))[0].r.error==='bad_realized','통화 다르면 거부');
const other={...snap.snapshot,account:'0123456789abcdef',asOf:Date.now()};ok((await as(null,'select public.nh_push($1,$2::jsonb) r',[T1,JSON.stringify(other)]))[0].r.error==='account_mismatch','다른 계좌 거부');
await rej(as(null,'select public.nh_push($1,$2::jsonb) r',['kwc_'+'Z'.repeat(43),JSON.stringify(snap.snapshot)]),/invalid collector token/,'모르는 토큰 거부');
/* 마감 잔액 */
const b1=(await as(null,'select public.nh_push_balance($1,$2::date,$3::numeric,$4::jsonb) r',[T1,today,1213369,JSON.stringify({account:accountHash(ACCT)})]))[0].r;ok(b1.ok&&b1.stored,'마감 잔액 저장');
const b2=(await as(null,'select public.nh_push_balance($1,$2::date,$3::numeric,$4::jsonb) r',[T1,today,1,JSON.stringify({account:accountHash(ACCT)})]))[0].r;ok(b2.ok&&!b2.stored,'같은 날 첫 값 유지');
ok(Number((await as(U1,'select value from public.nh_days where day=$1::date',[today]))[0].value)===1213369,'앱(U1): nh_days 읽힘');
/* 키움 표와 섞이지 않음 */
ok((await as(U1,'select count(*)::int n from public.kw_snapshots'))[0].n===0,'kw_snapshots 그대로(0)');
await rej(as(null,'select public.nh_status()'),/permission denied|login required/,'anon nh_status 막힘');
ok(await as(U1,'select public.nh_revoke_token() r').then(x=>x[0].r===true),'토큰 해제');
ok((await as(U1,'select count(*)::int n from public.nh_snapshots'))[0].n>=1,'해제해도 스냅샷 남음');
console.log('ALL OK',passed);

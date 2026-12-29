/* SQL 재실행 순서 테스트(2026-12-29): 일지 클라우드 저장 범위(US·HL·BYBIT·LIGHTER·NAMUH)가 어떤 파일을 어떤 순서로 다시 돌려도 유지되는지
   + security/harden-2026-11.sql 이 기능 SQL 과 순서 상관없이 '저장소가 의도한 권한'을 그대로 두는지(빼지도 넓히지도 않음).
   node tests/journal-rerun.pglite.mjs <cloud 폴더>   (@electric-sql/pglite 필요: NODE_PATH 또는 node_modules) · 외부 연결 없음
   - 공통 블록(cloud.sql·bybit1.sql·lighter1.sql·namuh1.sql)이 글자 하나까지 같은지
   - 운영과 같은 옛 상태(91e1afa 의 파일, git 있으면) → 새 파일을 여러 순서로 → 단계마다: NAMUH 저장·복원, 다섯 범위 표식 규칙, anon 막힘, 다른 사용자 행 그대로
   - 처음 설치(cloud.sql 하나만)부터도 NAMUH 됨
   - 전체 SQL 설치 → harden → 권한 그대로(= 파일들의 GRANT 에서 읽은 기대값), harden 먼저 → 전체 → harden 도 같음, 허용 목록 밖 함수는 여전히 회수 */
import {PGlite} from '@electric-sql/pglite';import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
const C=process.argv[2];if(!C){console.error('usage: node tests/journal-rerun.pglite.mjs <cloud dir>');process.exit(2);}
const read=f=>fs.readFileSync(path.join(C,f),'utf8');const noExt=s=>s.split('\n').filter(l=>!l.includes('-- @extension')).join('\n');
const LEGACY='91e1afa';
const legacy=f=>{try{return execFileSync('git',['-C',C,'show',`${LEGACY}:./${f}`],{encoding:'utf8',stdio:['ignore','pipe','ignore'],maxBuffer:64<<20});}catch{return null;}};
const U1='11111111-1111-1111-1111-111111111111',U2='22222222-2222-2222-2222-222222222222';
const PRE=`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub',true),'')::uuid $$;
grant usage on schema auth to anon,authenticated; grant usage on schema public to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
insert into auth.users values('${U1}'),('${U2}');`;
/* pg_net·pg_cron 흉내(hl-collector·balance-snapshot·alert20 용, alert13 테스트와 같음) */
const MOCKS=`create schema net; grant usage on schema net to anon, authenticated;
create table net._http_response(id bigint primary key,status_code int,content_type text,headers jsonb,content text,timed_out boolean,error_msg text,created timestamptz not null default now());
create table net.requests(id bigserial primary key,url text,body jsonb);
create function net.http_post(url text,body jsonb default '{}'::jsonb,params jsonb default '{}'::jsonb,headers jsonb default '{}'::jsonb,timeout_milliseconds int default 5000) returns bigint language sql security definer as $$ insert into net.requests(url,body) values(url,body) returning id $$;
grant execute on function net.http_post(text,jsonb,jsonb,jsonb,int) to anon, authenticated;
create schema cron; create table cron.job(jobid bigserial primary key,jobname text unique,schedule text,command text,active boolean not null default true);
create function cron.schedule(job_name text,schedule text,command text) returns bigint language sql as $$ insert into cron.job(jobname,schedule,command) values(job_name,schedule,command) on conflict(jobname) do update set schedule=excluded.schedule returning jobid $$;`;
let passed=0;const ok=(c,m)=>{if(!c){console.error('FAIL',m);process.exit(1);}passed++;if(process.env.VERBOSE)console.log('ok',m);};
const section=m=>console.log('==',m);
const SCOPES=['US','HL','BYBIT','LIGHTER','NAMUH'];
const HLP={format:'trade-journal-hyperliquid',currency:'USDC',trades:[{id:'a'}],settings:{}},USP={format:'trade-journal-usd',currency:'USD',trades:[{id:'u'}],settings:{}};
const PAY={US:USP,HL:HLP,BYBIT:{...HLP,v144j:'bybit'},LIGHTER:{...HLP,v144j:'lighter'},NAMUH:{...USP,v144j:'namuh'}};
const FILES={cloud:'cloud.sql',kw:'kiwoom-collector.sql',bybit1:'bybit1.sql',lighter1:'lighter1.sql',namuh1:'namuh1.sql',home1:'home1.sql',harden:'security/harden-2026-11.sql'};

/* 1. 공통 블록이 네 파일에서 같은지 */
section('공통 블록');
const blockOf=f=>{const s=read(f),a=s.indexOf('-- >>> journal-scope'),b=s.indexOf('-- <<< journal-scope');return a>=0&&b>a?s.slice(a,b):null;};
const B0=blockOf('namuh1.sql');ok(B0&&B0.length>2000,'namuh1.sql 에 공통 블록 있음');
for(const f of ['cloud.sql','bybit1.sql','lighter1.sql'])ok(blockOf(f)===B0,f+' 공통 블록 = namuh1.sql 과 같음');
for(const f of fs.readdirSync(C).filter(x=>x.endsWith('.sql'))){const s=read(f);if(/create or replace function public\.journal_(cas|restore)\b/.test(s))ok(blockOf(f)===B0,f+': journal_cas/journal_restore 를 정의하는 파일은 공통 블록만 씀');}
ok(SCOPES.every(sc=>B0.includes(`'${sc}'`)),'공통 블록에 다섯 범위');

/* 도우미 */
async function fresh(){const db=new PGlite();await db.exec(PRE);await db.exec(MOCKS);return db;}
const asU=(db,user,q,params=[])=>db.transaction(async tx=>{await tx.exec(user?`set local role authenticated; select set_config('request.jwt.sub','${user}',true);`:`set local role anon;`);return (await tx.query(q,params)).rows;});
const errOf=async p=>{try{await p;return null;}catch(e){return String(e.message||e);}};
const cas=(db,u,scope,rev,p)=>asU(db,u,'select public.journal_cas($1,$2,$3::jsonb) r',[scope,rev,JSON.stringify(p)]).then(x=>x[0].r===null?null:Number(x[0].r));
const restore=(db,u,scope,id)=>asU(db,u,'select public.journal_restore($1,$2) r',[scope,id]).then(x=>Number(x[0].r));
const rowsOf=async(db,user)=>JSON.stringify((await db.query(`select scope,revision,md5(payload::text) h,updated_at from public.journal_cloud where user_id=$1 order by scope`,[user])).rows)+'|'+
 JSON.stringify((await db.query(`select scope,revision,md5(payload::text) h from public.journal_cloud_history where user_id=$1 order by scope,revision`,[user])).rows);
/* U2 = 손대지 않는 사용자(운영 데이터 대신): 다섯 범위 현재 행 + 이력 행 */
async function seedU2(db){
 for(const [i,sc] of SCOPES.entries()){await db.query(`insert into public.journal_cloud(user_id,scope,revision,payload) values($1,$2,$3,$4::jsonb)`,[U2,sc,3+i,JSON.stringify({...PAY[sc],trades:[{id:'keep-'+sc}]})]);
  await db.query(`insert into public.journal_cloud_history(user_id,scope,revision,payload,trade_count,saved_at) values($1,$2,$3,$4::jsonb,1,now())`,[U2,sc,2+i,JSON.stringify({...PAY[sc],trades:[{id:'old-'+sc}]})]);}
 return rowsOf(db,U2);}
/* 단계마다 확인. st = {rev:{scope:rev}, u2} */
async function check(db,st,label){
 for(const t of ['journal_cloud','journal_cloud_history']){
  const cs=(await db.query(`select conname,pg_get_constraintdef(oid) d from pg_constraint where conrelid=('public.'||$1)::regclass and contype='c' and pg_get_constraintdef(oid) ilike '%scope%'`,[t])).rows;
  ok(cs.length>=1&&cs.every(c=>SCOPES.every(sc=>c.d.includes(`'${sc}'`))),`${label}: ${t} scope 제약 = 다섯 범위만 남음 (${cs.map(c=>c.conname).join(',')})`);
 }
 ok(/check constraint|violates/i.test(await errOf(db.query(`insert into public.journal_cloud(user_id,scope,payload) values($1,'XX','{}')`,[U1]))||''),`${label}: 모르는 범위 XX 는 표가 거부`);
 for(const sc of SCOPES){const r=st.rev[sc]||0,n=await cas(db,U1,sc,r,PAY[sc]);ok(n===r+1,`${label}: ${sc} 저장 rev ${r}→${n}`);st.rev[sc]=n;}
 const hid=(await asU(db,U1,`select id from public.journal_cloud_history where scope='NAMUH' order by revision desc limit 1`))[0]?.id;
 if(hid!==undefined){const n=await restore(db,U1,'NAMUH',hid);ok(n===st.rev.NAMUH+1,`${label}: NAMUH 이력 복원 → rev ${n}`);st.rev.NAMUH=n;}
 else ok(st.rev.NAMUH===1,`${label}: NAMUH 첫 저장(이력 아직 없음)`);
 const bad=[['NAMUH',USP,'표식 없는 NAMUH'],['US',{...USP,v144j:'namuh'},'US 에 namuh 표식'],['LIGHTER',{...HLP,v144j:'namuh'},'LIGHTER 에 namuh 표식'],['NAMUH',{...HLP,v144j:'namuh'},'NAMUH 에 HL 형식'],
  ['BYBIT',HLP,'표식 없는 BYBIT'],['HL',{...HLP,v144j:'lighter'},'HL 에 lighter 표식'],['US',HLP,'US 에 HL 형식']];
 for(const [sc,p,m] of bad)ok(/scope and payload mismatch/.test(await errOf(cas(db,U1,sc,st.rev[sc],p))||''),`${label}: 거부 — ${m}`);
 ok(/invalid scope/.test(await errOf(cas(db,U1,'XX',0,USP))||''),`${label}: journal_cas XX = invalid scope`);
 ok(/permission denied/.test(await errOf(asU(db,null,'select public.journal_cas($1,$2,$3::jsonb)',['NAMUH',0,JSON.stringify(PAY.NAMUH)]))||''),`${label}: anon journal_cas 막힘`);
 const g=(await db.query(`select has_function_privilege('anon','public.journal_cas(text,bigint,jsonb)','execute') a1, has_function_privilege('authenticated','public.journal_cas(text,bigint,jsonb)','execute') u1,
  has_function_privilege('anon','public.journal_restore(text,bigint)','execute') a2, has_function_privilege('authenticated','public.journal_restore(text,bigint)','execute') u2`)).rows[0];
 ok(!g.a1&&g.u1&&!g.a2&&g.u2,`${label}: 권한 그대로(authenticated 만)`);
 ok(await rowsOf(db,U2)===st.u2,`${label}: 다른 사용자(U2) 다섯 범위 행·이력 그대로`);
}
const run=async(db,k)=>{await db.exec(noExt(read(FILES[k])));};

/* 2. 운영과 같은 옛 상태에서 시작 */
const L={cloud:legacy('cloud.sql'),kw:legacy('kiwoom-collector.sql'),bybit1:legacy('bybit1.sql'),lighter1:legacy('lighter1.sql'),namuh1:legacy('namuh1.sql'),home1:legacy('home1.sql')};
const haveLegacy=Object.values(L).every(Boolean);
async function legacyState(){
 const db=await fresh();if(haveLegacy){for(const k of ['cloud','kw','bybit1','lighter1','namuh1','home1'])await db.exec(L[k]);}
 else{for(const k of ['cloud','kw','bybit1','lighter1','namuh1','home1'])await run(db,k);}
 const st={rev:{}};for(const sc of SCOPES)st.rev[sc]=await cas(db,U1,sc,0,PAY[sc]);st.u2=await seedU2(db);return {db,st};}

if(haveLegacy){
 section('옛 파일 재현(고치기 전 문제)');
 const {db,st}=await legacyState();
 const e=await errOf(db.exec(L.lighter1));
 const broke=e!==null||/invalid scope/.test(await errOf(cas(db,U1,'NAMUH',st.rev.NAMUH,PAY.NAMUH))||'');
 ok(broke,'옛 lighter1.sql 을 namuh1 뒤에 다시 돌리면 깨짐(오류로 멈추거나 NAMUH invalid scope) — 이 테스트가 그 문제를 잡음'+(e?' · '+e.slice(0,60):''));
 const db2=await fresh();await db2.exec(L.cloud);await db2.exec(L.kw);await db2.exec(L.bybit1);await db2.exec(L.lighter1);await db2.exec(L.namuh1);await db2.exec(L.lighter1);
 ok(/invalid scope/.test(await errOf(cas(db2,U1,'NAMUH',0,PAY.NAMUH))||''),'옛 파일: (NAMUH 행이 없을 때) namuh1 → lighter1 다시 = NAMUH 저장 안 됨(조용히 깨짐)');
}else console.log('skip: git 이 없어 옛 파일 재현은 건너뜀(새 파일로 시작 상태를 만듦)');

/* 3. 여러 순서 */
let seed=20261229;const rnd=()=>((seed=(seed*1103515245+12345)%2147483648)/2147483648);
const ORDERS=[
 ['namuh1','lighter1','bybit1','harden'],                         // 요청한 순서
 ['lighter1','bybit1','namuh1','harden','lighter1','bybit1'],
 ['cloud','harden','bybit1','lighter1','namuh1','cloud'],
 ['harden','lighter1','cloud','namuh1','bybit1','home1','cloud'],
 ['bybit1','bybit1','lighter1','lighter1','cloud','cloud'],
];
for(let i=0;i<5;i++){const ks=['cloud','bybit1','lighter1','namuh1','home1','harden'];ORDERS.push(Array.from({length:6},()=>ks[Math.floor(rnd()*ks.length)]));}
for(const order of ORDERS){
 section('순서: '+order.join(' → '));
 const {db,st}=await legacyState();await check(db,st,'시작');
 for(const [i,k] of order.entries()){await run(db,k);await check(db,st,`${i+1}.${k}`);}
 await db.close();
}

/* 4. 처음 설치: cloud.sql 하나만으로도 다섯 범위 */
section('처음 설치');
{const db=await fresh();await run(db,'cloud');const st={rev:{}};st.u2=await rowsOf(db,U2);await check(db,st,'cloud.sql 만');
 await run(db,'cloud');await check(db,st,'cloud.sql 두 번');
 await run(db,'kw');for(const k of ['namuh1','bybit1','lighter1','home1','harden','cloud','namuh1'])await run(db,k),await check(db,st,'처음 설치 뒤 '+k);await db.close();}

/* 5. harden 과 전체 SQL: 권한 = 파일들의 GRANT, harden 이 빼지도 넓히지도 않음 */
section('harden 권한');
const ALL=['cloud.sql','kiwoom-collector.sql','hl-collector.sql','balance-snapshot.sql','kiwoom-chart1.sql','alert.sql','alert2.sql','alert3.sql','alert5.sql','alert9.sql','alert11.sql','alert13.sql',
 'alert15.sql','alert17.sql','alert18.sql','alert20.sql','alert21.sql','alert22.sql','alert24.sql','alert25.sql','bybit1.sql','lighter1.sql','namuh1.sql','home1.sql','sync-v110.sql'].filter(f=>fs.existsSync(path.join(C,f)));
const want={};for(const f of ALL)for(const m of read(f).matchAll(/grant execute on function public\.([a-z0-9_]+)\([^)]*\) to ([a-z, ]+);/g)){const roles=m[2].split(',').map(x=>x.trim());want[m[1]]=roles.includes('anon')?'AU':roles.includes('authenticated')?'-U':'--';}
const privs=async db=>Object.fromEntries((await db.query(`select p.proname n, p.oid::regprocedure::text s, has_function_privilege('anon',p.oid,'execute') a, has_function_privilege('authenticated',p.oid,'execute') u, has_function_privilege('public',p.oid,'execute') p
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef order by 2`)).rows.map(r=>[r.s,{n:r.n,v:(r.a?'A':'-')+(r.u?'U':'-'),pub:r.p}]));
const expectOk=(P,label)=>{const bad=Object.entries(P).filter(([s,x])=>x.v!==(want[x.n]||'--')||x.pub);ok(!bad.length,`${label}: 모든 security definer 함수 권한 = 파일 GRANT 기대값 (${Object.keys(P).length}개)`+(bad.length?' ✗ '+bad.slice(0,6).map(([s,x])=>s+' '+x.v+(x.pub?' public':'')+' (기대 '+(want[x.n]||'--')+')').join(', '):''));};
const hardenSrc=read(FILES.harden);
const allowed=new Set([...hardenSrc.matchAll(/c_(?:anon|auth) text\[\] := array\[([^\]]*)\]/g)].flatMap(m=>[...m[1].matchAll(/'([a-z0-9_]+)'/g)].map(x=>x[1])));
for(const [fn,v] of Object.entries(want))if(v!=='--')ok(allowed.has(fn),`harden 허용 목록에 ${fn} 있음(파일이 ${v==='AU'?'anon':'authenticated'} 에 GRANT)`);
for(const [fn,v] of Object.entries(want))if(v==='-U')ok(!new RegExp(`c_anon text\\[\\] := array\\[[^\\]]*'${fn}'`).test(hardenSrc),`${fn}: 로그인 전용 → harden c_anon 에 없음(anon 회수 유지)`);
{const db=await fresh();for(const f of ALL)await db.exec(noExt(read(f)));
 await db.exec(`create function public.zz_probe() returns int language sql security definer set search_path='' as $$ select 1 $$`); // 허용 목록 밖, 기본 권한으로 anon 에 열림
 const P0=await privs(db);ok(P0['zz_probe()'].v==='AU','시연 함수 zz_probe = 기본 권한으로 anon 에 열림');delete P0['zz_probe()'];expectOk(P0,'전체 설치');
 await db.exec(hardenSrc);const P1=await privs(db);ok(P1['zz_probe()'].v==='--','harden: 허용 목록 밖 zz_probe 는 여전히 회수');delete P1['zz_probe()'];
 expectOk(P1,'전체 → harden');ok(JSON.stringify(P1)===JSON.stringify(P0),'전체 → harden: 권한 하나도 안 바뀜');
 await db.exec(hardenSrc);const P2=await privs(db);delete P2['zz_probe()'];ok(JSON.stringify(P2)===JSON.stringify(P0),'harden 두 번: 그대로');
 for(const f of ['namuh1.sql','bybit1.sql','home1.sql'])await db.exec(read(f));const P3=await privs(db);delete P3['zz_probe()'];ok(JSON.stringify(P3)===JSON.stringify(P0),'harden 뒤 기능 SQL 다시 실행: 그대로(넓어지지 않음)');
 await db.close();}
{const db=await fresh();await db.exec(hardenSrc);for(const f of ALL)await db.exec(noExt(read(f)));await db.exec(hardenSrc);const P=await privs(db);expectOk(P,'harden 먼저 → 전체 → harden');await db.close();}
const oldHarden=legacy('security/harden-2026-11.sql');
if(oldHarden){const db=await fresh();for(const f of ALL)await db.exec(noExt(read(f)));await db.exec(oldHarden);const P=await privs(db);
 const lost=Object.entries(P).filter(([s,x])=>x.v!==(want[x.n]||'--')).map(([s])=>s);ok(lost.some(s=>s.startsWith('nh_push('))&&lost.some(s=>s.startsWith('journal_digest_put(')),'옛 harden 은 nh_push·journal_digest_put 등 '+lost.length+'개 권한을 뺐음(고친 이유)');await db.close();}
console.log('ALL OK',passed);

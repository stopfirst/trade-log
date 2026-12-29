/* SQL·통합 테스트: bybit1.sql + 수집기(모의 Bybit) + 앱 변환(cloud/index.html 의 BybitCloud·JournalSync) · 외부 연결 없음
   node tests/bybit1-sql.pglite.mjs <cloud 폴더>   (@electric-sql/pglite 필요: NODE_PATH 또는 node_modules)
   (cloud.sql, kiwoom-collector.sql, bybit1.sql, security/harden-2026-11.sql, index.html) */
import {PGlite} from '@electric-sql/pglite';import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {createHash,randomBytes} from 'node:crypto';
import {Collector,makeLogger} from '../src/collector.mjs';import {uidHash} from '../src/bybit.mjs';import {KEY,SECRET,dataset,server} from './mock.mjs';
const C=process.argv[2];if(!C){console.error('usage: node tests/bybit1-sql.pglite.mjs <cloud dir>');process.exit(2);}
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
const db=new PGlite();await db.exec(PRE);await db.exec(read('cloud.sql'));await db.exec(read('kiwoom-collector.sql'));
const as=(user,q,params=[])=>db.transaction(async tx=>{await tx.exec(user?`set local role authenticated; select set_config('request.jwt.sub','${user}',true);`:`set local role anon;`);return (await tx.query(q,params)).rows;});
const T1=newToken(),T2=newToken();await as(U1,'select public.kw_register_token($1)',[hash(T1)]);await as(U2,'select public.kw_register_token($1)',[hash(T2)]);
const HLP={format:'trade-journal-hyperliquid',currency:'USDC',trades:[{id:'a'}],settings:{}},USP={format:'trade-journal-usd',currency:'USD',trades:[],settings:{}};
const cas=(u,scope,rev,p)=>as(u,'select public.journal_cas($1,$2,$3::jsonb) r',[scope,rev,JSON.stringify(p)]).then(x=>x[0].r);
ok(Number(await cas(U1,'HL',0,HLP))===1,'(전) HL 저장 됨');ok(Number(await cas(U1,'US',0,USP))===1,'(전) US 저장 됨');
/* 2026-12-29: cloud.sql 도 공통 블록(다섯 범위)이라 bybit1.sql 전에도 BYBIT 범위는 있음 — 수집 테이블·함수만 없음 */
await rej(as(null,'select public.bb_cursor($1)',['kwc_'+'A'.repeat(43)]),/bb_cursor|does not exist/,'(전) bb_cursor 없음');

await db.exec(read('bybit1.sql'));await db.exec(read('bybit1.sql'));ok(true,'bybit1.sql 두 번 실행해도 됨');
const rows=await db.query(`select scope,revision,payload->>'format' f from public.journal_cloud where user_id=$1 order by scope`,[U1]);ok(rows.rows.length===2&&rows.rows.every(r=>Number(r.revision)===1),'기존 HL·US 행 그대로');
ok(Number(await cas(U1,'BYBIT',0,{...HLP,v144j:'bybit'}))===1,'BYBIT 저장(표식 v144j)');
await rej(cas(U1,'BYBIT',1,HLP),/scope and payload mismatch/,'BYBIT 표식 없으면 거부');
await rej(cas(U1,'HL',1,{...HLP,v144j:'bybit'}),/scope and payload mismatch/,'HL 에 Bybit 표식 거부');
await rej(cas(U1,'US',1,{...USP,v144j:'bybit'}),/scope and payload mismatch/,'US 에 Bybit 표식 거부');
ok(Number(await cas(U1,'HL',1,HLP))===2,'HL 저장 그대로 동작');ok(Number(await cas(U1,'BYBIT',1,{...HLP,v144j:'bybit',trades:[]}))===2,'BYBIT 덮어쓰기(CAS)');
const hid=(await as(U1,`select id from public.journal_cloud_history where scope='BYBIT' order by revision limit 1`))[0].id;
ok(Number((await as(U1,'select public.journal_restore($1,$2) r',['BYBIT',hid]))[0].r)===3,'BYBIT 복원');
await rej(db.query(`insert into public.journal_cloud(user_id,scope,payload) values($1,'XX','{}')`,[U2]),/check constraint|violates/,'범위 제약: 다른 값 거부');
ok((await as(U2,`select count(*)::int n from public.journal_cloud where scope='BYBIT'`))[0].n===0,'다른 사용자 BYBIT 행 안 보임');

/* 수집기 → PGlite(anon RPC) */
const realNow=Date.now();const data=dataset(realNow);const bb=server({now:()=>Date.now(),data});
const rpcCalls=[];
const sbFetch=async(url,init)=>{const name=url.split('/rpc/')[1];const b=JSON.parse(init.body);rpcCalls.push(name);
 try{const r=await as(null,`select public.${name==='bb_cursor'?'bb_cursor($1)':'bb_push($1,$2::jsonb)'} r`,name==='bb_cursor'?[b.p_token]:[b.p_token,JSON.stringify(b.p_payload)]);return {status:200,ok:true,text:async()=>JSON.stringify(r[0].r)};}
 catch(e){return {status:400,ok:false,text:async()=>JSON.stringify({message:e.message})};}};
const fetcher=(url,init)=>url.includes('supabase.co')?sbFetch(url,init):bb.fetcher(url,init);
const ENV={SUPABASE_URL:'https://abcd.supabase.co',SUPABASE_KEY:'sb_publishable_xyz123',KW_COLLECTOR_TOKEN:T1,BYBIT_API_KEY:KEY,BYBIT_API_SECRET:SECRET,BYBIT_WINDOWS_PER_TICK:'30'};
bb.st.lateLog='s-1';
const col=new Collector(ENV,{fetcher,sleep:async()=>{},log:makeLogger(ENV,()=>{})});
const r1=await col.tick();ok(r1.more===false&&r1.fills===6,'수집기 첫 회차: 체결 6');
let st=(await db.query('select * from public.bb_state where user_id=$1',[U1])).rows[0];
ok(st.uid_hash===uidHash('123456789')&&Number(st.exec_cursor)>0&&Number(st.backfill_from)>0,'커서·백필 시작·계정 해시 저장');
ok(Number(st.equity)===1510.25&&Number(st.wallet)===1500&&Number(st.upl)===10.25&&Number(st.total_equity)===1520.5,'계좌 가치(USDT equity)');
ok(Array.isArray(st.positions)&&st.positions.length===1&&st.positions[0].symbol==='SOLUSDT','포지션');
ok((await as(U1,'select count(*)::int n from public.bybit_fills'))[0].n===6,'앱(U1): 체결 6');
ok((await as(U1,'select count(*)::int n from public.bybit_funding'))[0].n===1,'앱(U1): 펀딩 1');
ok((await as(U2,'select count(*)::int n from public.bybit_fills'))[0].n===0,'다른 사용자(U2): 0 (RLS)');
await rej(as(null,'select count(*) from public.bybit_fills'),/permission denied/,'anon 직접 읽기 막힘');
await rej(as(U1,'select * from public.bb_state'),/permission denied/,'bb_state 직접 읽기 막힘');
const s1=(await as(U1,`select seq from public.bybit_fills where exec_id='s-1'`))[0].seq;
ok((await as(U1,`select log from public.bybit_fills where exec_id='s-1'`))[0].log===null,'늦은 거래 로그: 아직 없음');
bb.st.lateLog=null;data.logs.push({symbol:'SOLUSDT',category:'linear',side:'Buy',transactionTime:data.execs[6].execTime,type:'TRADE',qty:'10',size:'10',fee:'0.825',cashFlow:'0',tradeId:'s-1'});
const r2=await col.tick();ok(r2.fills===1,'다음 회차: 로그 채움 1');
const s2=(await as(U1,`select seq,log from public.bybit_fills where exec_id='s-1'`))[0];ok(Number(s2.seq)>Number(s1)&&s2.log.size==='10','로그 채우면 seq 새로(앱이 다시 읽음)');
ok((await as(U1,'select count(*)::int n from public.bybit_fills'))[0].n===6,'중복 없음');
const status=(await as(U1,'select public.bb_status() r'))[0].r;
ok(status.collector===true&&status.fills_count===6&&status.funding_count===1&&status.equity==='1510.25'&&Number(status.max_fill_seq)>0&&status.last_info.ver==='1.0.0','bb_status');
const st2=(await as(U2,'select public.bb_status() r'))[0].r;ok(st2.collector===false&&st2.registered===true,'다른 사용자 bb_status: 수집기 없음');
await rej(as(null,'select public.bb_status()'),/permission denied|login required/,'bb_status 로그인 필요');

/* 하루 마감: 직전 표본이 어제(UTC)면 첫 표본 = 어제 마감 */
await db.query(`update public.bb_state set equity_at=$2 where user_id=$1`,[U1,Date.now()-86400000]);
const push=(tok,p)=>as(null,'select public.bb_push($1,$2::jsonb) r',[tok,JSON.stringify({v:1,uid_hash:uidHash('123456789'),...p})]).then(x=>x[0].r);
const asOf=Date.now();await push(T1,{equity:{equity:'1600.5',wallet:'1600.5',upl:'0',asOf}});
const day=(await as(U1,'select day::text,value::text,source from public.bybit_days'));const mid=Date.parse(new Date(asOf).toISOString().slice(0,10)+'T00:00:00Z');
ok(day.length===1&&day[0].day===new Date(mid-86400000).toISOString().slice(0,10)&&Number(day[0].value)===1600.5&&day[0].source===(asOf-mid<=1800000?'close':'approx'),'UTC 마감 기록(bybit_days) '+JSON.stringify(day));
await push(T1,{equity:{equity:'1700',wallet:'1700',upl:'0',asOf:asOf+1000}});ok((await as(U1,'select count(*)::int n from public.bybit_days'))[0].n===1,'같은 날 두 번째 표본은 마감 아님');
ok((await as(U2,'select count(*)::int n from public.bybit_days'))[0].n===0,'마감 RLS');

/* 거부 */
await rej(as(null,'select public.bb_cursor($1)',[newToken()]),/invalid collector token/,'틀린 토큰 거부');
ok((await push(T1,{fills:[{exec:{execId:'z',symbol:'BTCUSDT',side:'Buy',execType:'Trade',execTime:String(Date.now()),execPrice:'1',execQty:'1',execFee:'0',apiKey:'x'},log:null}]})).error==='exec_unknown_key','모르는 칸 거부');
ok((await push(T1,{fills:[{exec:{execId:'z',symbol:'BTCUSDT',side:'Buy',execType:'Funding',execTime:String(Date.now()),execPrice:'1',execQty:'1',execFee:'0'},log:null}]})).error==='bad_exec_type','Funding 체결 거부');
ok((await as(null,'select public.bb_push($1,$2::jsonb) r',[T1,JSON.stringify({v:1,uid_hash:'0000000000000000'})]))[0].r.error==='account_mismatch','다른 계정 해시 거부');
ok((await push(T1,{fills:Array.from({length:1001},()=>({exec:{}}))})).error==='too_many_rows','1000건 초과 거부');
ok((await push(T1,{equity:{equity:'1',wallet:'1',upl:'0',asOf:Date.now()-7200000}})).error==='equity_as_of_out_of_range','오래된 계좌 가치 거부');
ok((await as(U2,'select count(*)::int n from public.bybit_fills'))[0].n===0&&(await as(U1,'select count(*)::int n from public.bybit_fills'))[0].n===6,'거부된 묶음은 아무것도 안 씀');
let lim=null;for(let i=0;i<125;i++){const r=(await as(null,'select public.bb_cursor($1) r',[T2]))[0].r;if(r.ok===false){lim=r.error;break;}}ok(lim==='rate_limited','분당 120회 한도(키움 창과 별개)');
const kw=(await db.query('select window_count from public.kw_collector where user_id=$1',[U2])).rows[0];ok(Number(kw.window_count)===0,'키움 수집기 한도 창은 그대로');

/* 앱 변환: cloud/index.html 의 JournalSync + BybitCloud */
const html=read('index.html');const grab=name=>{let a=html.indexOf(`else root.${name}=api;})`);a=html.lastIndexOf('(function(root,factory)',a);const b=html.indexOf('\n});',a)+4;return html.slice(a,b);};
const ctx={globalThis:{},console,TextEncoder,TextDecoder,BigInt,Intl};ctx.globalThis=ctx;const mod=src=>{const m={exports:{}};vm.runInNewContext(src,{...ctx,module:m,globalThis:ctx});return m.exports;};
const JS=mod(grab('JournalSync')),BC=mod(grab('BybitCloud'));
const fr=await as(U1,'select exec_id,raw,log from public.bybit_fills order by seq'),fu=(await as(U1,'select raw from public.bybit_funding order by seq')).map(r=>r.raw);
const snap=BC.buildSnapshot(JS,{account:status.uid_hash,fills:fr,funding:fu,previous:null,balance:BC.balanceFrom(status)});
const T=Object.fromEntries(snap.trades.map(t=>[t.name,t]));
ok(snap.trades.length===3&&T.BTC&&T.ETH&&T.SOL,'거래 3건(BTC·ETH·SOL)');
ok(T.BTC.direction==='long'&&T.BTC.sync.positionStatus==='CLOSED'&&T.BTC.entries.length===2&&T.BTC.fills.length===1,'BTC 분할 진입·청산(창 둘에 걸침)');
ok(Math.abs(T.BTC.sync.journalPnl-(30-0.495-0.5005-1.012))<1e-9&&T.BTC.sync.pnlStatus==='MATCH','BTC 순손익 = 실현 30 − 수수료, 거래소 cashFlow 와 일치');
ok(T.ETH.direction==='short'&&T.ETH.sync.positionStatus==='CLOSED'&&T.ETH.funding.length===1&&Math.abs(T.ETH.sync.journalPnl-(100-1.65-1.595-1.25))<1e-9,'ETH 숏·강제 청산 체결 포함·펀딩 −1.25 포함');
ok(T.SOL.sync.positionStatus==='OPEN','SOL 열림');
ok(snap.quarantine.length===0&&snap.accountBalance.equity==='1510.25'&&snap.accountBalance.currency==='USDC','보류 없음·계좌 가치');
const ap=JS.applySnapshot({trades:[],graveyard:[],sync:{}},snap);ok(ap.added===3&&ap.state.sync.hyperliquid.account===status.uid_hash,'applySnapshot');

/* harden 뒤 다시 실행 */
await db.exec(read('security/harden-2026-11.sql'));
ok((await as(null,'select public.bb_cursor($1) r',[T1]))[0].r.ok===true,'harden 뒤: 수집기 그대로(2026-12-29 harden 허용 목록에 bb_cursor)');
await db.exec(read('bybit1.sql'));ok((await as(null,'select public.bb_cursor($1) r',[T1]))[0].r.ok===true,'harden 뒤 bybit1.sql 다시 실행 → 수집기 그대로');
ok(Number(await cas(U1,'BYBIT',3,{...HLP,v144j:'bybit'}))===4,'harden 뒤 BYBIT 저장 됨');
console.log(`ALL OK (${passed})`);

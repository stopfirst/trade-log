// node --test tests/*.test.mjs — 모의 Bybit·모의 Supabase(메모리), 외부 연결 없음.
import test from 'node:test';import assert from 'node:assert/strict';
import {sign,query,dec,uidHash,pickExec,pickLog,pickFunding,windows,WINDOW_MS,BybitClient,fetchLogs,fetchExecutions,fetchEquity,fetchPositions} from '../src/bybit.mjs';
import {loadConfig,makeLogger,Collector,backoffFor} from '../src/collector.mjs';
import {KEY,SECRET,dataset,server,D} from './mock.mjs';

const TOKEN='kwc_'+'A'.repeat(43);
const ENV={SUPABASE_URL:'https://abcd.supabase.co',SUPABASE_KEY:'sb_publishable_xyz123',KW_COLLECTOR_TOKEN:TOKEN,BYBIT_API_KEY:KEY,BYBIT_API_SECRET:SECRET};
function memSupabase(){const S={cursor:{ok:true,uid_hash:null,exec_cursor:0,log_cursor:0,backfill_from:null},pushes:[],fills:new Map(),funding:new Map()};
 return {S,fetcher:async(url,init)=>{const name=url.split('/rpc/')[1],b=JSON.parse(init.body);assert.equal(b.p_token,TOKEN);
  if(name==='bb_cursor')return {status:200,ok:true,text:async()=>JSON.stringify(S.cursor)};
  if(name==='bb_push'){const p=b.p_payload;S.pushes.push(p);let f=0,l=0,g=0;
   for(const x of p.fills||[]){const o=S.fills.get(x.exec.execId);if(!o){S.fills.set(x.exec.execId,x);f++;}else if(!o.log&&x.log){o.log=x.log;l++;}}
   for(const x of p.funding||[]){const k=x.symbol+':'+x.transactionTime;if(!S.funding.has(k)){S.funding.set(k,x);g++;}}
   S.cursor.uid_hash=p.uid_hash;if(p.exec_cursor)S.cursor.exec_cursor=Math.max(S.cursor.exec_cursor,p.exec_cursor);if(p.backfill_from&&!S.cursor.backfill_from)S.cursor.backfill_from=p.backfill_from;
   return {status:200,ok:true,text:async()=>JSON.stringify({ok:true,fills:f,logs:l,funding:g})};}
  return {status:404,ok:false,text:async()=>'{}'};}};}
function rig(opt={}){let t=opt.now||Date.parse('2026-11-28T12:00:00Z');const now=()=>t;const data=dataset(t);const bb=server({now,data,...opt});const sb=memSupabase();
 const fetcher=(url,init)=>url.includes('supabase.co')?sb.fetcher(url,init):bb.fetcher(url,init);
 const lines=[];const c=new Collector({...ENV,...(opt.env||{})},{fetcher,now,sleep:async ms=>{t+=ms;},log:makeLogger(ENV,l=>lines.push(l))});
 return {c,sb,bb,data,lines,adv:ms=>{t+=ms;},now};}

test('서명 = HMAC-SHA256(ts+key+recv+query) hex · 쿼리 순서 그대로',()=>{
 assert.equal(query({category:'linear',startTime:1,cursor:undefined,limit:100}),'category=linear&startTime=1&limit=100');
 assert.equal(sign('s',1,'k',5000,'a=1'),'da60698ada12747868dc5ccea88a0a7e10114e9d3d7492b1b18416b555201441');
 assert.match(sign(SECRET,1700000000000,KEY,5000,'a=1'),/^[0-9a-f]{64}$/);
});
test('소수 정리·UID 해시',()=>{
 assert.equal(dec('1.500'),'1.5');assert.equal(dec('0.00000000'),'0');assert.equal(dec('-0.0'),'0');assert.equal(dec('-1.25'),'-1.25');assert.equal(dec(''),null);assert.equal(dec('1e-5'),null);
 assert.equal(uidHash('123456789'),uidHash(123456789));assert.match(uidHash('1'),/^[0-9a-f]{16}$/);assert.throws(()=>uidHash('abc'));
});
test('체결: Trade·BustTrade·AdlTrade 만, 허용 칸만',()=>{
 const d=dataset(Date.now());const x=pickExec(d.execs[0]);assert.deepEqual(Object.keys(x).sort(),['createType','execFee','execId','execPrice','execQty','execTime','execType','feeCurrency','feeRate','isMaker','markPrice','orderId','orderType','seq','side','stopOrderType','symbol'].sort());
 assert.equal(pickExec(d.execs[5]),null,'Funding 제외');assert.ok(pickExec(d.execs[4]),'BustTrade 포함');
 assert.equal(pickExec({...d.execs[0],symbol:'BTCPERP'}),null,'USDT 무기한만');
 assert.deepEqual(pickLog({size:'-1',cashFlow:'0',fee:'1.65',secret:'x'}),{size:'-1',cashFlow:'0',fee:'1.65'});
 assert.deepEqual(pickFunding({symbol:'ETHUSDT',transactionTime:'1700000000000',funding:'-1.25',size:'-1',side:'Sell'}),{symbol:'ETHUSDT',transactionTime:'1700000000000',funding:'-1.25',size:'-1',side:'Sell'});
});
test('7일 창 나누기(끝 ≤ 7일)',()=>{const w=windows(0,20*D);assert.equal(w.length,3);for(const [a,b] of w)assert.ok(b-a<=WINDOW_MS);assert.equal(w.at(-1)[1],20*D);});
test('설정: service_role·sb_secret 거부, 키 비면 거부, 백필 기본 90일',()=>{
 assert.throws(()=>loadConfig({...ENV,SUPABASE_KEY:'sb_secret_abc'}),/CONFIG_SECRET_KEY_REFUSED/);
 const jwt='eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.x';
 assert.throws(()=>loadConfig({...ENV,SUPABASE_KEY:jwt}),/CONFIG_SECRET_KEY_REFUSED/);
 assert.throws(()=>loadConfig({...ENV,BYBIT_API_KEY:'여기에_붙여넣기'}),/CONFIG_BYBIT_KEY/);
 assert.throws(()=>loadConfig({...ENV,BYBIT_BASE:'https://evil.example.com'}),/CONFIG_BYBIT_BASE/);
 const c=loadConfig(ENV);assert.equal(c.backfillDays,90);assert.equal(c.intervalSec,60);
 assert.equal(loadConfig({...ENV,BYBIT_BACKFILL_DAYS:'9999'}).backfillDays,730);
});
test('로그에 키·비밀키·토큰 안 나옴',()=>{const out=[];const log=makeLogger(ENV,l=>out.push(l));log('INFO',`x ${KEY} ${SECRET} ${TOKEN} sb_publishable_xyz123`);assert.ok(!out[0].includes(KEY)&&!out[0].includes(SECRET)&&!out[0].includes('AAAA')&&!out[0].includes('sb_publishable_xyz123'));});
test('읽기 엔드포인트만 허용(주문·이체 호출 불가)',async()=>{const c=new BybitClient({key:KEY,secret:SECRET,fetcher:async()=>{throw Error('no');}});await assert.rejects(c.get('/v5/order/create',{}),/BYBIT_PATH_NOT_ALLOWED/);await assert.rejects(c.get('/v5/asset/transfer/inter-transfer',{}),/BYBIT_PATH_NOT_ALLOWED/);});
test('백필(한 번에 창 30개) → 체결 6·펀딩 1·로그 5 + 늦은 로그 다음 회차에 채움',async()=>{
 const r=rig({env:{BYBIT_WINDOWS_PER_TICK:'30'}});r.bb.st.lateLog='s-1';
 const a=await r.c.tick();
 assert.equal(a.more,false);assert.equal(r.sb.S.fills.size,6,'Funding 제외 6건');assert.equal(r.sb.S.funding.size,1);
 assert.equal([...r.sb.S.fills.values()].filter(f=>f.log).length,5);assert.equal(r.sb.S.fills.get('s-1').log,null,'로그 아직 없음');
 assert.equal(r.sb.S.cursor.uid_hash,uidHash('123456789'));assert.ok(r.sb.S.cursor.backfill_from>0);
 const last=r.sb.S.pushes.at(-1);assert.equal(last.equity.equity,'1510.25');assert.equal(last.equity.wallet,'1500');assert.equal(last.positions.length,1);assert.equal(last.positions[0].stopLoss,'140');
 assert.equal(r.bb.st.badSig,0);
 // 다음 회차: 로그 도착 → 겹침 창(30분)에서 다시 올려 채움
 r.bb.st.lateLog=null;r.data.logs.push({symbol:'SOLUSDT',category:'linear',side:'Buy',transactionTime:r.data.execs[6].execTime,type:'TRADE',qty:'10',size:'10',fee:'0.825',cashFlow:'0',tradeId:'s-1'});
 r.adv(60000);const b=await r.c.tick();assert.equal(r.sb.S.fills.get('s-1').log.size,'10');assert.equal(b.fills,1,'로그 채움 1');
 assert.equal(r.sb.S.fills.size,6,'중복 없음');
});
test('백필 기본(한 번에 창 6개) → 남으면 more, 이어서 끝까지',async()=>{
 const r=rig();let x=await r.c.tick();assert.equal(x.more,true);assert.equal(x.windows,6);
 x=await r.c.tick();x=await r.c.tick();assert.equal(x.more,false);assert.equal(r.sb.S.fills.size,6);
});
test('읽기 전용 아닌 키 → 수집 안 함(아무것도 안 올림)',async()=>{const r=rig({readOnly:0});await assert.rejects(r.c.tick(),/BYBIT_KEY_NOT_READ_ONLY/);assert.equal(r.sb.S.pushes.length,0);});
test('한도(10006) → 기다렸다 다시',async()=>{const r=rig({rate:2,env:{BYBIT_WINDOWS_PER_TICK:'30'}});await r.c.tick();assert.equal(r.sb.S.fills.size,6);});
test('다른 계정 키 → 멈춤',async()=>{const r=rig();r.sb.S.cursor.uid_hash='0000000000000000';await assert.rejects(r.c.tick(),/BYBIT_ACCOUNT_MISMATCH/);});
test('백오프',()=>{assert.equal(backoffFor('BYBIT_IP_BLOCKED',1),15*60000);assert.equal(backoffFor('BYBIT_AUTH_ERROR',5),60*60000);assert.equal(backoffFor('X',1),60000);});

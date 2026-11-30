// alert24(trade-alert 2.21.0, 앱 v149-newloss) — '오늘은 여기까지'(같은 날 연속 손실 3회) → '오늘 신규 진입 중지'(그날 새로 연 포지션 실현손실 합 ≤ −기준% × 하루 한도 분모).
// 설정(NEWLOSS_V149·NEWLOSS_PCT) · 이월 제외 · 도달 청산·이후 진입 위반 · 기준 2%·0(끔) · 앱 값(newloss_status) 우선 · US 16:00 ET 경계 · 메시지 · 서비스 통합(alert24.sql 없음/있음) ·
// NEWLOSS_V149=0 = 2.20.0(연속 손실) · 서버 단타 예외 '신규 −1% 뒤 진입'(scalp.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fromHtml} from '../src/format.mjs';
import {Alerter,readConfig,VERSION} from '../src/alert.mjs';
import * as rv from '../src/revenge.mjs';
import * as sc from '../src/scalp.mjs';
import {usCalendar} from '../src/calendar.mjs';

const MIN=60000,HOUR=3600000;
const utcDay=ms=>new Date(ms).toISOString().slice(0,10);
const CFG=rv.revengeConfig({}),OLD=rv.revengeConfig({NEWLOSS_V149:'0'});
const D0=Date.UTC(2026,10,1,0,0); // 11/01 00:00 UTC = 09:00 KST
const C=(id,open,close,pnl,o={})=>({market:'HL',key:'hl:c'+id,seg:'HL:'+id+':'+open,symbol:id,dir:'long',time:close,openTime:open,pnl,notional:100,stopRisk:null,tid:'c'+id,...o});
const E=(id,t,o={})=>({market:'HL',key:'hl:e'+id,seg:'HL:'+id+':'+t,symbol:id,dir:'long',time:t,notional:50,stopRisk:null,tid:'e'+id,...o});
const NL=(pct=1,den=10000)=>({pct,denomFor:()=>den});
// K 이월(10/31 20:00 UTC 진입 → 11/01 00:10 청산 −150) · N1 00:30→00:40 −40 · N2 01:00→01:10 −70 → 신규 합 −110 = −1.10% (K 넣으면 N2 전에 이미 −1.9%)
const closes=()=>[C('K',D0-4*HOUR,D0+10*MIN,-150),C('N1',D0+30*MIN,D0+40*MIN,-40),C('N2',D0+60*MIN,D0+70*MIN,-70)];
const entries=()=>[E('N1',D0+30*MIN),E('N2',D0+60*MIN),E('N3',D0+100*MIN),E('X',D0+24*HOUR+MIN)];

test('버전 2.21.0 · 설정: NEWLOSS_V149 기본 켬 · NEWLOSS_PCT 기본 1 · 0 = 끔 · 형식 오류는 CONFIG_INCOMPLETE',()=>{
 assert.equal(VERSION,'2.21.0');assert.equal(CFG.newloss,true);assert.equal(CFG.newlossPct,1);assert.equal(OLD.newloss,false);
 assert.equal(rv.revengeConfig({NEWLOSS_PCT:'2.5'}).newlossPct,2.5);assert.equal(rv.revengeConfig({NEWLOSS_PCT:'0'}).newlossPct,0);
 const env={SUPABASE_URL:'https://abcdefgh.supabase.co',SUPABASE_KEY:'sb_publishable_'+'k'.repeat(24),KW_COLLECTOR_TOKEN:'kwc_'+'A'.repeat(43),TELEGRAM_BOT_TOKEN:'123456789:AAH'+'x'.repeat(32),TELEGRAM_CHAT_ID:'987654321',ALERT_STATE_DIR:'/tmp'};
 assert.equal(readConfig(env).revenge.newloss,true);assert.equal(readConfig({...env,NEWLOSS_V149:'0'}).revenge.newloss,false);
 for(const [k,v] of [['NEWLOSS_PCT','abc'],['NEWLOSS_PCT','101'],['NEWLOSS_PCT','-1'],['NEWLOSS_V149','maybe']])
  assert.throws(()=>readConfig({...env,[k]:v}),e=>e.message==='CONFIG_INCOMPLETE'&&e.fields.some(f=>f.startsWith(k)),k+'='+v);
});

test('judge: 이월 제외 · N2 청산에서 −1.10% 도달 · 그 뒤 진입(N3)만 위반 · 다음 UTC 날 리셋 · N2 진입은 위반 아님(이월 K 빼서)',()=>{
 const j=rv.judge({closes:closes(),entries:entries()},CFG,utcDay,NL());
 assert.equal(j.stops.length,1);const s=j.stops[0];assert.equal(s.kind,'newloss');assert.equal(s.day,'2026-11-01');assert.equal(s.at,D0+70*MIN);assert.equal(s.sum,-110);
 assert.deepEqual(s.losses.map(c=>c.symbol),['N1','N2']);
 const nl=j.alerts.filter(a=>a.kinds.includes('newloss')).map(a=>a.entry.symbol);assert.deepEqual(nl,['N3']);
 assert.deepEqual(j.alerts.find(a=>a.entry.symbol==='N3').newloss,{sum:-110,den:10000,pct:1,n:2});
 assert.equal(j.alerts.some(a=>a.kinds.includes('streak')),false,'연속 손실 규칙은 꺼짐');
 // 이월을 신규로 잘못 넣었다면 N2 진입이 위반 — 그렇지 않음
 assert.equal(j.alerts.some(a=>a.entry.symbol==='N2'&&a.kinds.includes('newloss')),false);
});
test('기준 2% → 미도달 · 0 = 끔 · 분모 없음 = 판정 안 함 · 이익 청산이 섞이면 합으로(리셋 없음)',()=>{
 assert.equal(rv.judge({closes:closes(),entries:entries()},CFG,utcDay,NL(2)).stops.length,0);
 assert.equal(rv.judge({closes:closes(),entries:entries()},CFG,utcDay,NL(0)).stops.length,0);
 assert.equal(rv.judge({closes:closes(),entries:entries()},CFG,utcDay,{pct:1,denomFor:()=>null}).stops.length,0);
 const mix=[C('A',D0+MIN,D0+5*MIN,-80),C('B',D0+10*MIN,D0+15*MIN,+50),C('C',D0+20*MIN,D0+25*MIN,-75)];
 assert.equal(rv.judge({closes:mix,entries:[]},CFG,utcDay,NL()).stops[0].sum,-105,'−80 +50 −75 = −105 → −1.05% 도달(이익이 끼어도 리셋 없이 합)');
});
test('NEWLOSS_V149=0(또는 nl 없음) = 2.20.0 연속 손실 3회',()=>{
 const j=rv.judge({closes:closes(),entries:entries()},OLD,utcDay,NL());assert.equal(j.stops.length,1);assert.equal(j.stops[0].kind,undefined);assert.ok(j.alerts.find(a=>a.entry.symbol==='N3').kinds.includes('streak'));
 assert.equal(rv.judge({closes:closes(),entries:entries()},CFG,utcDay,null).stops[0].kind,undefined,'nl 없음 = 예전');
});
test('US 하루 = 16:00 ET 경계: 전 거래일에 연 포지션은 이월로 빠짐',()=>{
 const cal=usCalendar(),dayOf=ms=>cal.dayOf(ms),t=Date.UTC(2026,10,4,14,0); // 11/04 09:00 ET 무렵
 const U=(id,open,close,pnl)=>({...C(id,open,close,pnl),market:'US',key:'us:'+id});
 const cl=[U('K',t-20*HOUR,t+10*MIN,-150),U('A',t+20*MIN,t+30*MIN,-60),U('B',t+40*MIN,t+50*MIN,-50)];
 const j=rv.judge({closes:cl,entries:[{...E('Z',t+60*MIN),market:'US'}]},CFG,dayOf,NL());
 assert.equal(dayOf(t-20*HOUR)!==dayOf(t+10*MIN),true);assert.equal(j.stops.length,1);assert.equal(j.stops[0].sum,-110);assert.ok(j.alerts[0].kinds.includes('newloss'));
});
test('앱 값: parseNewloss · newlossPctFor(앱 → .env)',()=>{
 assert.deepEqual(rv.parseNewloss({ok:true,journal:{HL:{v149Pct:2},US:{v149Pct:null}}}),{HL:2});
 assert.deepEqual(rv.parseNewloss({ok:true,journal:{HL:{v149Pct:'0'},US:{v149Pct:150}}}),{HL:0});
 assert.deepEqual(rv.parseNewloss(null),{});
 assert.equal(rv.newlossPctFor('HL',{HL:2},CFG),2);assert.equal(rv.newlossPctFor('US',{HL:2},CFG),1);assert.equal(rv.newlossPctFor('HL',{HL:0},CFG),0);
});
test('메시지: 🛑 [오늘 신규 진입 중지] · ⛔ [신규 진입 중지 위반] · 기록 항목',()=>{
 const j=rv.judge({closes:closes(),entries:entries()},CFG,utcDay,NL()),cal=usCalendar();
 const st=rv.stopText(j.stops[0],cal);assert.match(st,/^🛑 \[오늘 신규 진입 중지\] 🟦 하이퍼리퀴드 · 오늘 신규 거래 −1\.10% \(한도 −1%\)/);assert.match(st,/새로 연 거래: N1 −\$40\.00 · N2 −\$70\.00/);assert.match(st,/이월 포지션 손익은 뺌/);
 const a=j.alerts.find(x=>x.entry.symbol==='N3'),et=rv.entryText(a,CFG,cal);assert.match(et,/^⛔ \[신규 진입 중지 위반\] 🟦 하이퍼리퀴드 · N3 롱 진입/);assert.match(et,/신규 거래 손실 −1\.10% \(한도 −1%\) 도달 뒤 진입/);
 assert.deepEqual(rv.stopItem(j.stops[0],{now:1}).kinds,['stop_newloss']);assert.equal(rv.alertItem(a,{now:1}).detail.newloss.sum,-110);
});
test('서버 단타 예외: 신규 −1% 뒤 진입(앱 계좌 기준액 분모) · NEWLOSS_V149=0이면 예전 연패',()=>{
 const TS=s=>Date.parse('2026-10-31T'+s+':00Z'),ev=(s,px)=>{const ts=TS(s),d=new Date(ts).toISOString();return {date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:10,price:px,fee:0,seq:ts/1000};};
 const mk=(id,a,b,p1,date='2026-10-31')=>({id,name:id,market:'HL',direction:'long',date,entries:[ev(a,100)],fills:[ev(b,p1)],initialRisk:100,dismiss:[]});
 const tr=[mk('A','00:00','00:10',96),mk('B','00:30','00:40',93),mk('C','01:00','01:05',101)]; // A −40, B −70 → C 진입 전 −110 = −1.1% (계좌 10,000)
 const ex=o=>{const m=sc.model({trades:tr,account:10000,v99Cool:0,...o},true,30,{newloss:{pct:1}});for(const [t,r] of m)if(t.id==='C')return r.exc;};
 assert.deepEqual(ex({}),['신규 −1% 뒤 진입']);assert.deepEqual(ex({v149Pct:2}),[],'앱 v149Pct 2(있으면) 우선');
 assert.deepEqual(sc.scalpConfig({}).newloss,{pct:1});assert.equal(sc.scalpConfig({NEWLOSS_V149:'0'}).newloss,null);assert.deepEqual(sc.scalpConfig({NEWLOSS_PCT:'2'}).newloss,{pct:2});
});

// ---- 서비스 통합 -------------------------------------------------------------------------------
const BOT='123456789:AAH'+'x'.repeat(32),TOKEN='kwc_'+'A'.repeat(43),KEY='sb_publishable_'+'k'.repeat(24),ADDR='0x'+'c'.repeat(40),CHAT='987654321';
const env=(dir,x={})=>({SUPABASE_URL:'https://abcdefgh.supabase.co',SUPABASE_KEY:KEY,KW_COLLECTOR_TOKEN:TOKEN,TELEGRAM_BOT_TOKEN:BOT,TELEGRAM_CHAT_ID:CHAT,ALERT_STATE_DIR:dir,DAILY_SUMMARY:'0',QUICK_REVIEW:'0',REVIEW_REMIND:'0',...x});
const T0=Date.UTC(2026,10,1,3,0); // 11/01 12:00 KST
const F=(tid,time,side,sz,st,o={})=>({coin:'BTC',px:'100',sz:String(sz),side,time,startPosition:String(st),dir:side==='B'?'Open Long':'Close Long',closedPnl:'0',hash:'0x'+tid,oid:tid,crossed:true,fee:'0',tid,feeToken:'USDC',...o});
function world(o={}){
 const w={now:T0,fills:[],alerts:[],nlCalls:0,nl:o.nl??'missing',rvPush:[]};
 w.fetcher=async(url,opts)=>{const body=opts?.body?JSON.parse(opts.body):null;const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json'}});
  if(url.endsWith('/rpc/risk_status'))return J({ok:true,version:2,now:w.now,kw:{latest:null,orders:[]},acct_us:[],hl_address:ADDR,journal:{HL:{revision:1,unchanged:false,defaultRisk:1,account:3000}},risk:{state:[],events:[],flows:[]}});
  if(url.endsWith('/rpc/risk_day_data'))return J({ok:true,version:5,kw_days:[],acct:[],hl:{address:ADDR,fills:[],funding:[],days:[]}});
  if(url.endsWith('/rpc/risk_push'))return J({ok:true});
  if(url.endsWith('/rpc/newloss_status')){w.nlCalls++;if(w.nl==='missing')return J({code:'PGRST202',message:'Could not find the function public.newloss_status(p_token) in the schema cache'},404);return J({ok:true,version:1,journal:{HL:{v149Pct:w.nl}}});}
  if(url.endsWith('/rpc/revenge_push')){w.rvPush.push(body.p_payload);return J({ok:true,version:15});}
  if(url.includes('api.telegram.org')){const method=url.split('/').pop();if(method==='getUpdates')return J({ok:true,result:[]});if(method==='sendMessage'){w.alerts.push(fromHtml(body.text));return J({ok:true,result:{message_id:1}});}return J({ok:true,result:true});}
  if(url==='https://api.hyperliquid.xyz/info'){
   switch(body.type){case 'userAbstraction':return J('default');case 'spotClearinghouseState':return J({balances:[]});
    case 'clearinghouseState':return J({assetPositions:[],marginSummary:{accountValue:'20000'},time:Date.now()});case 'perpDexs':return J([null]);
    case 'userFillsByTime':return J(w.fills.filter(f=>f.time>=body.startTime));case 'userFunding':return J([]);case 'frontendOpenOrders':return J([]);
    case 'userNonFundingLedgerUpdates':return J([]);case 'portfolio':return J([]);}
  }
  return J({message:'not found'},404);};
 return w;
}
const mk=async(w,x={},logs=[])=>{const dir=await mkdtemp(path.join(tmpdir(),'ta24-'));const a=new Alerter(env(dir,x),{fetcher:w.fetcher,now:()=>w.now,log:(l,m)=>logs.push(l+' '+m),sleep:async()=>{}});await a.init();return a;};
const msgs=w=>w.alerts.filter(t=>/신규 진입 중지|오늘은 여기까지/.test(t));
// 분모 = HL 잔고 20,000(마감 기록 없음) → 1% = 200. 새로 연 A −120, B −100 → −220 = −1.10%, 그 뒤 C 진입
const push=w=>{const t=w.now;w.fills.push(F(11,t-50*MIN,'B',1,0,{coin:'A'}),F(12,t-49*MIN,'A',1,1,{coin:'A',closedPnl:'-120'}),F(13,t-30*MIN,'B',1,0,{coin:'B'}),F(14,t-29*MIN,'A',1,1,{coin:'B',closedPnl:'-100'}),F(15,t-1*MIN,'B',0.1,0,{coin:'C'}));};
test('서비스: alert24.sql 없음 → .env 1% · 🛑 1회 + C 진입 ⛔ · WARN 1회 · 다시 안 보냄',async()=>{
 const w=world(),logs=[];const a=await mk(w,{},logs);await a.check();w.now+=60*MIN;push(w);await a.check();
 const m=msgs(w);assert.equal(m.filter(x=>/^🛑 \[오늘 신규 진입 중지\]/.test(x)).length,1);assert.match(m.find(x=>/^🛑/.test(x)),/−1\.10% \(한도 −1%\)/);
 assert.ok(m.find(x=>/^⛔ \[신규 진입 중지 위반\] 🟦 하이퍼리퀴드 · C 롱 진입/.test(x)));assert.equal(m.some(x=>/오늘은 여기까지/.test(x)),false);
 assert.equal(logs.filter(l=>/alert24\.sql이 아직 없습니다/.test(l)).length,1);
 w.now+=MIN;await a.check();assert.equal(msgs(w).length,m.length,'다시 안 보냄');
});
test('서비스: 앱 v149Pct 2(alert24.sql) → 미도달(알림 없음) · NEWLOSS_V149=0 → 예전 연속 손실(2회라 없음)',async()=>{
 const w=world({nl:2}),logs=[];const a=await mk(w,{},logs);await a.check();w.now+=60*MIN;push(w);await a.check();
 assert.equal(msgs(w).length,0);assert.ok(w.nlCalls>=1);assert.ok(logs.some(l=>/신규 진입 중지 기준: HL −2%\(앱\)/.test(l)));
 const w2=world();const b=await mk(w2,{NEWLOSS_V149:'0'});await b.check();w2.now+=60*MIN;push(w2);await b.check();assert.equal(msgs(w2).length,0);assert.equal(w2.nlCalls,0,'끄면 조회도 안 함');
});

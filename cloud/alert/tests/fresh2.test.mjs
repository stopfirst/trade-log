// trade-alert 2.23.0 — 같은 일지에서 두 번째 새 출발(앱 v126): 옛 세대 중단(월간 마감 판정 등) 해제 · 새 출발 뒤 진입은 위반 아님 · 저장본이 바뀌면 바로 다시 읽음 · 늦게 알면 위반 표시 취소.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fromHtml} from '../src/format.mjs';
import {Alerter,readConfig,VERSION} from '../src/alert.mjs';
import * as fr from '../src/fresh.mjs';
import {hlCalendar,usCalendar} from '../src/calendar.mjs';

const BOT='123456789:AAH'+'x'.repeat(32),TOKEN='kwc_'+'A'.repeat(43),KEY='sb_publishable_'+'k'.repeat(24),CHAT='987654321';
const MAIN='0x'+'c'.repeat(40);
const env=(dir,x={})=>({SUPABASE_URL:'https://abcdefgh.supabase.co',SUPABASE_KEY:KEY,KW_COLLECTOR_TOKEN:TOKEN,TELEGRAM_BOT_TOKEN:BOT,TELEGRAM_CHAT_ID:CHAT,ALERT_STATE_DIR:dir,DAILY_SUMMARY:'0',QUICK_REVIEW:'0',REVIEW_REMIND:'0',MAG:'0',ALERT_MARKETS:'HL',...x});
const MIN=60000;

const D0=Date.parse('2026-12-28T09:00:00+09:00'); // HL 하루 12/28 = 09:00 KST 시작(UTC 00:00)
const D1=D0+24*60*MIN;
// ---- 서비스 통합(가짜 Supabase·텔레그램·HL) ----
const F_=(tid,at,coin,side,sz,start,o={})=>({coin,side,sz:String(sz),px:'100',startPosition:String(start),feeToken:'USDC',tid,time:at,closedPnl:'0',fee:'0',hash:'0x'+tid,dir:side==='B'?'Open Long':'Close Long',oid:tid,crossed:true,...o});
function world(){
 const w={rev:1,now:D0+40*MIN,bal:9600,fills:[],pushes:[],alerts:[],freshCalls:0,fresh:null,freshSql:'ok'};
 w.fetcher=async(url,opts)=>{const body=opts?.body?JSON.parse(opts.body):null;const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json'}});
  if(url.endsWith('/rpc/risk_status'))return J({ok:true,version:2,now:w.now,kw:{latest:null,orders:[]},acct_us:[],hl_address:MAIN,journal:{HL:{revision:w.rev,unchanged:false,defaultRisk:1,account:3000}},risk:{state:[],events:[],flows:[]}});
  if(url.endsWith('/rpc/risk_day_data'))return J({ok:true,version:5,kw_days:[],acct:[{market:'hl',day:'2026-11-05',value:10000,source:'close',captured_at:D0}],hl:{address:MAIN,fills:w.fills,funding:[],days:[{day:'2026-11-06',fills:9,trades:-999,funding:0,funding_count:0}]}});
  if(url.endsWith('/rpc/risk_push')){w.pushes.push(body.p_payload);return J({ok:true});}
  if(url.endsWith('/rpc/fresh_status')){w.freshCalls++;if(w.freshSql==='missing')return J({code:'PGRST202',message:'Could not find the function public.fresh_status(p_token) in the schema cache'},404);
   return J({ok:true,version:1,journal:{HL:{v126:w.fresh},US:{v126:null}}});}
  if(/\/rpc\/(revenge_push|flip_push|revenge_data|mag_status)$/.test(url))return J({ok:true,version:15,orders:[],realized:[],positions:[]});
  if(url.includes('api.telegram.org')){const method=url.split('/').pop();if(method==='sendMessage')w.alerts.push(fromHtml(body.text));return J({ok:true,result:{message_id:1}});}
  if(url==='https://api.hyperliquid.xyz/info'){
   switch(body.type){case 'userAbstraction':return J('default');case 'spotClearinghouseState':return J({balances:[]});
    case 'clearinghouseState':return J({assetPositions:[],marginSummary:{accountValue:String(w.bal)},time:Date.now()});case 'perpDexs':return J([null]);
    case 'userFillsByTime':return J(w.fills.filter(f=>f.time>=body.startTime));case 'userFunding':return J([]);case 'frontendOpenOrders':return J([]);
    case 'userNonFundingLedgerUpdates':return J([]);case 'portfolio':return J([]);case 'orderStatus':return J({status:'unknownOid'});case 'subAccounts':return J([]);}
  }
  return J({message:'not found'},404);};
 return w;
}
const mk=async(w,x={},logs=[])=>{const dir=await mkdtemp(path.join(tmpdir(),'ta21-'));const a=new Alerter(env(dir,x),{fetcher:w.fetcher,now:()=>w.now,log:(l,m)=>logs.push(l+' '+m),sleep:async()=>{}});await a.init();return a;};
const hlOf=r=>r.statuses.find(s=>s.market==='HL');
const seedLoss=w=>{w.fills.push(F_(101,D0+30*MIN,'BTC','B',1,0),F_(102,D0+55*MIN,'BTC','A',1,1,{closedPnl:'-400',px:'60'}));};

const SOXL=(tid,at,sz,start)=>F_(tid,at,'xyz:SOXL','A',sz,start,{dir:'Open Short',px:'39.84'});
// 첫 새 출발(12/28 10:00 KST) 뒤 손실 −1,000(÷9,600 = −10.4%) → 12/29 09:00 KST 마감 판정 = 월간 −10% 중단(~ 01/01 09:00 KST)
async function setup(logs){const w=world();const a=await mk(w,{},logs);const C1=D0+60*MIN;
 w.fresh={on:true,epoch:'ep1aaa',cutoff:C1,eq:9600,day:'2026-12-28',carry:[]};w.now=C1+MIN;await a.check();
 w.fills.push(F_(201,C1+5*MIN,'BTC','B',1,0),F_(202,C1+10*MIN,'BTC','A',1,1,{closedPnl:'-1000',px:'60'}));w.now=C1+11*MIN;await a.check();
 w.now=D1+2*MIN;const r=await a.check();const hl=hlOf(r);
 assert.ok(hl.stops.some(s=>s.rule==='month'&&/@2026-12-28\.ep1aaa$/.test(s.id)&&!s.cleared),'월간 마감 판정 중단(첫 새 출발 세대)');
 assert.ok(w.alerts.some(t=>/월간 실현 −10% \(마감 판정\)/.test(t)));return {w,a};}

test('2.23.0 두 번째 새 출발: 첫 새 출발 세대의 월간 중단 해제 · 그 뒤 진입은 위반 아님 · 🔄 1회 · 같은 경고 다시 안 보냄',async()=>{
 const logs=[];const {w,a}=await setup(logs);const C2=D1+60*MIN;
 w.fresh={on:true,epoch:'ep2bbb',cutoff:C2,eq:8600,day:'2026-12-29',carry:[]};w.rev=2;
 w.fills.push(SOXL(203,C2+2*MIN,55.05,0));w.now=C2+3*MIN;let r=await a.check();let hl=hlOf(r);
 assert.equal(hl.stopped,false);assert.equal(hl.riskStart.ep,'ep2bbb');assert.equal(hl.periods.month.pnl,0);assert.equal(hl.periods.month.startEquity,8600);
 assert.ok(!w.alerts.some(t=>/거래 중단 중 신규 진입/.test(t)),'새 출발 뒤 진입 = 위반 아님');
 assert.ok(!w.pushes.some(p=>(p.events||[]).some(e=>e.kind==='violation')));
 const n=w.alerts.length;assert.equal(w.alerts.filter(t=>/새 출발 — 손실 한도 새로 셈/.test(t)).length,2,'새 출발마다 🔄 1회');
 for(let i=1;i<=4;i++){w.now=C2+3*MIN+i*MIN;await a.check();}assert.equal(w.alerts.length,n,'같은 경고·🔄 다시 안 보냄');
});

test('2.23.0 앱 저장본(revision)이 바뀌면 5분을 기다리지 않고 새 출발을 다시 읽음 → 새 출발 직후 진입이 옛 중단 위반이 되지 않음',async()=>{
 const logs=[];const {w,a}=await setup(logs);const C2=D1+60*MIN;
 w.now=C2-MIN;await a.check();const calls=w.freshCalls; // 1분 전에 읽음(5분 간격 안)
 w.fresh={on:true,epoch:'ep2bbb',cutoff:C2,eq:8600,day:'2026-12-29',carry:[]};w.rev=2; // 앱이 새 출발을 클라우드에 올림
 w.fills.push(SOXL(203,C2+30000,55.05,0));w.now=C2+MIN;const r=await a.check();
 assert.equal(w.freshCalls,calls+1,'revision 바뀜 → 바로 다시 읽음');assert.equal(hlOf(r).stopped,false);
 assert.ok(!w.alerts.some(t=>/거래 중단 중 신규 진입/.test(t)),w.alerts.join('\n---\n'));
 w.now=C2+MIN+30000;await a.check();assert.equal(w.freshCalls,calls+1,'revision 그대로면 5분 간격');
});

test('2.23.0 서버가 새 출발을 늦게 알면(저장본 revision 그대로) 위반이 먼저 갈 수 있음 → 알게 된 뒤 🔄 카드에 "위반 표시 취소" · viol-void 기록',async()=>{
 const logs=[];const {w,a}=await setup(logs);const C2=D1+60*MIN;
 w.now=C2-MIN;await a.check();
 w.fresh={on:true,epoch:'ep2bbb',cutoff:C2,eq:8600,day:'2026-12-29',carry:[]}; // revision 그대로(예: 예전 서버 동작)
 w.fills.push(SOXL(203,C2+30000,55.05,0));w.now=C2+MIN;await a.check();
 assert.ok(w.alerts.some(t=>/거래 중단 중 신규 진입/.test(t)),'아직 모름 → 위반(예전과 같음)');
 const vio=w.pushes.flatMap(p=>p.events||[]).find(e=>e.kind==='violation');assert.ok(vio);
 w.now=C2+5*MIN;const r=await a.check();const hl=hlOf(r);assert.equal(hl.stopped,false);
 const card=w.alerts.filter(t=>/새 출발 — 손실 한도 새로 셈/.test(t)).at(-1);assert.match(card,/위반 표시 취소: xyz:SOXL .*진입/);assert.match(card,/· 월간 실현 −10% \(마감 판정\)/);
 const vd=w.pushes.flatMap(p=>p.events||[]).filter(e=>e.kind==='clear'&&e.rule==='viol-void');assert.equal(vd.length,1);assert.equal(vd[0].detail.violRef,vio.ref);assert.equal(vd[0].detail.ep,'ep2bbb');
 assert.match(vd[0].ref,/^[A-Za-z0-9:._@+-]{3,160}$/,'risk_push ref 형식');
 const n=w.alerts.length;w.now=C2+7*MIN;await a.check();assert.equal(w.alerts.length,n);
});

// 2.24.0 US 하루 = UTC 날짜(KST 09:00 경계, 앱 v188과 같음) — 기본 US_DAY_MODE=utc · et = 2.23.0(16:00 ET) · 복수매매 '같은 날'은 ET 거래일 그대로 · 네트워크 없음.
import test from 'node:test';
import {fromHtml} from '../src/format.mjs'; // 2.5.1: 텔레그램 HTML(제목 <b>) → plain으로 비교
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Alerter,readConfig,VERSION} from '../src/alert.mjs';
import {kstWall,etWall,usUtcCalendar,usCalendar,untilText,timeMarket} from '../src/calendar.mjs';
import * as rv from '../src/revenge.mjs';
import * as src from '../src/sources.mjs';
import {riskStartFor} from '../src/alert.mjs';

const BOT='123456789:AAH'+'x'.repeat(32),TOKEN='kwc_'+'A'.repeat(43),KEY='sb_publishable_'+'k'.repeat(24),ADDR='0x'+'c'.repeat(40);
const env=(dir,x={})=>({SUPABASE_URL:'https://abcdefgh.supabase.co',SUPABASE_KEY:KEY,KW_COLLECTOR_TOKEN:TOKEN,TELEGRAM_BOT_TOKEN:BOT,TELEGRAM_CHAT_ID:'987654321',ALERT_STATE_DIR:dir,DAILY_SUMMARY:'0',...x});
const NOW0=kstWall('2026-10-20',10); // 화 10:00 KST = UTC 10/20 01:00 · 미국 10/19 21:00 ET → US 거래일 10/20

function world(){
 const w={now:NOW0,hlEq:'2000',fills:[],funding:[],ledger:[],usCash:'765.44',usSec:'1234.56',usAsOf:NOW0-60000,orders:[],pushes:[],tg:[],dbEvents:[],dbFlows:[],dbState:[],
  day:{kw_days:[],acct:[{market:'hl',day:'2026-10-19',value:'2000',source:'close',captured_at:Date.parse('2026-10-20T00:05:00Z')},{market:'us',day:'2026-10-20',value:'2000',source:'close',etDate:'2026-10-19',captured_at:etWall('2026-10-19',16,15)}],hl:{address:ADDR,fills:[],funding:[]}},dayMode:'ok',dayCalls:0};
 w.fetcher=async(url,opts)=>{const body=opts?.body?JSON.parse(opts.body):null;const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json'}});
  if(url.endsWith('/rpc/risk_status'))return J({ok:true,version:2,now:w.now,
   kw:{latest:{date:'2026-10-20',as_of:w.usAsOf,summary:{currency:'USD',reportedSecuritiesValue:w.usSec,cash:{apiId:'ust21160',currency:'USD',usd:w.usCash,krwIncluded:false}},positions:[]},orders:w.orders},
   acct_us:[],hl_address:ADDR,journal:{US:{revision:1,unchanged:body.p_us_revision===1,defaultRisk:1,account:4000},HL:{revision:1,unchanged:body.p_hl_revision===1,defaultRisk:2,account:3000}},
   risk:{state:w.dbState,events:w.dbEvents,flows:w.dbFlows}});
  if(url.endsWith('/rpc/risk_day_data')){w.dayCalls++;if(w.dayMode==='missing')return J({code:'PGRST202',message:'Could not find the function public.risk_day_data(p_token) in the schema cache'},404);
   if(w.dayMode==='down')return J({message:'x'},503);return J({ok:true,version:3,...w.day});}
  if(url.endsWith('/rpc/risk_push')){const p=body.p_payload;w.pushes.push(p);for(const e of p.events||[])w.dbEvents.push({market:e.market,ref:e.ref,kind:e.kind});return J({ok:true});}
  if(url.includes('api.telegram.org')){w.tg.push(fromHtml(body.text));return J({ok:true,result:{}});}
  if(url==='https://api.hyperliquid.xyz/info'){
   switch(body.type){case 'userAbstraction':return J('default');case 'spotClearinghouseState':return J({balances:[{token:0,coin:'USDC',total:'0',hold:'0'}]});
    case 'clearinghouseState':return J({assetPositions:[],marginSummary:{accountValue:w.hlEq},time:Date.now()});case 'perpDexs':return J([null]);
    case 'userFillsByTime':return J(w.fills.filter(f=>f.time>=body.startTime));case 'userFunding':return J(w.funding.filter(f=>f.time>=body.startTime));
    case 'userNonFundingLedgerUpdates':return J(w.ledger);case 'portfolio':return J([]);}
  }
  return J({message:'not found'},404);};
 return w;
}
const F=(tid,time,closedPnl,fee,o={})=>({coin:'BTC',dir:'Close Long',side:'A',sz:'0.01',px:'60000',startPosition:'0.01',feeToken:'USDC',tid,time,closedPnl:String(closedPnl),fee:String(fee),hash:'0x'+tid,...o});
const mk=async(w,x={})=>{const dir=await mkdtemp(path.join(tmpdir(),'ta3-'));const a=new Alerter(env(dir,x),{fetcher:w.fetcher,now:()=>w.now,log:()=>{},sleep:async()=>{}});await a.init();return a;};

const U=(s)=>Date.parse(s); // ISO UTC

test('설정: US_DAY_MODE 기본 utc · et = 16:00 ET 달력 · 그 밖은 CONFIG_INCOMPLETE',()=>{
 assert.equal(readConfig(env('/tmp')).usDayMode,'utc');assert.equal(readConfig(env('/tmp',{US_DAY_MODE:'ET'})).usDayMode,'et');
 assert.throws(()=>readConfig(env('/tmp',{US_DAY_MODE:'kst'})),/CONFIG_INCOMPLETE/);
 const a=new Alerter(env('/tmp'),{log:()=>{}}),b=new Alerter(env('/tmp',{US_DAY_MODE:'et'}),{log:()=>{}});
 assert.equal(a.cal.US.utc,true);assert.equal(a.cal.US.market,'US');assert.ok(!b.cal.US.utc);assert.equal(b.cal.US.zone,'America/New_York');assert.ok(!a.calEt.utc,'복수매매 같은 날 = ET 달력');
});

test('usUtcCalendar: 하루 = [D 00:00 UTC, D+1 00:00 UTC) = KST 09:00 경계 · 주말도 그 날짜 · 주 월요일 · 라벨 요일',()=>{
 const c=usUtcCalendar();
 assert.equal(c.dayOf(kstWall('2026-12-31',8)+59*60000),'2026-12-30','KST 12/31 08:59 = 12/30');
 assert.equal(c.dayOf(kstWall('2026-12-31',9)),'2026-12-31','KST 12/31 09:00 = 12/31');
 assert.equal(c.dayOf(etWall('2026-12-30',16)),'2026-12-30','정규장 마감');assert.equal(c.dayOf(etWall('2026-12-30',19,30)),'2026-12-31','애프터 19:30 ET(00:30 UTC) = 다음 UTC 날');
 assert.equal(c.dayOf(U('2027-01-02T03:00:00Z')),'2027-01-02','토요일도 그 날짜');assert.equal(c.isTradingDay('2027-01-02'),true);
 assert.equal(c.dayEnd('2026-12-30'),kstWall('2026-12-31',9));assert.equal(c.label('2026-12-30'),'12/30(수)');
 assert.equal(c.firstOf('2026-12-31','week'),'2026-12-28');assert.equal(c.periodEnd('2026-12-31','week'),kstWall('2027-01-04',9));assert.equal(c.periodEnd('2026-12-31','month'),kstWall('2027-01-01',9));
 assert.equal(timeMarket(c,'US'),'US-UTC');assert.equal(timeMarket(usCalendar(),'US'),'US');
 assert.equal(untilText(c.dayEnd('2026-12-30'),'US-UTC'),'12/31(목) 09:00 KST','ET 표기 없음');
 assert.equal(untilText(etWall('2026-12-30',16),'US'),'12/31(목) 06:00 KST · 미국 12/30 16:00 ET','et 모드 그대로');
 const rs=riskStartFor('2027-01-02','US',c);assert.equal(rs.day,'2027-01-02');assert.equal(rs.at,U('2027-01-02T00:00:00Z'),'기준일 = 그날 09:00 KST(HL과 같음)');
});

test('usFallback(UTC): 월요일·토요일 시작 자산 = 그 전 가장 가까운 미국 마감(금) · et 달력은 직전 거래일',()=>{
 const rows=[{source:'close',value:'5000',etDate:'2027-01-08',captured_at:etWall('2027-01-08',16,5)}];
 const u=src.usFallback(rows,usUtcCalendar());
 assert.deepEqual(u('2027-01-11'),{equity:5000,at:etWall('2027-01-08',16,5),source:'키움 마감 잔액 2027-01-08'});
 assert.equal(u('2027-01-09').equity,5000);assert.equal(u('2027-01-08'),null,'그날 마감은 그날 시작 자산 아님');
 assert.equal(src.usFallback(rows,usCalendar())('2027-01-11').equity,5000);
});

test('check(): US 하루 실현 −3% → 중단 ~ 다음 09:00 KST(00:00 UTC) · ET 표기 없음 · 하루 경계 문구',async()=>{
 const w=world();w.day.kw_days=[{date:'2026-10-20',as_of:NOW0-5000,total:'-61',count:2}];const a=await mk(w,{ALERT_MARKETS:'US'});
 const r=await a.check();const us=r.statuses[0];
 assert.equal(us.today,'2026-10-20');assert.equal(us.todayLabel,'10/20(화)');assert.equal(us.periods.day.pnl,-61);assert.equal(us.periods.day.startSource,'전일 마감 $2,000.00');
 assert.equal(us.stopped,true);assert.equal(us.stops[0].until,kstWall('2026-10-21',9));assert.equal(us.stops[0].untilText,'10/21(수) 09:00 KST');
 assert.match(us.config.boundary,/^미국 하루 = UTC 00:00\(한국시간 09:00 ~ 다음날 09:00, HL과 같음/);
 const msg=w.tg.find(x=>/^⛔ 미국주식 거래 중단/.test(x));assert.ok(msg,w.tg.join('\n'));assert.match(msg,/신규 진입 중단: ~ 10\/21\(수\) 09:00 KST까지/);assert.doesNotMatch(msg,/ ET/);
 assert.ok(w.pushes.at(-1).events.some(e=>e.ref==='US:dayr:2026-10-20'));
 // et 모드(킬스위치) = 예전 16:00 ET
 const w2=world();w2.day.kw_days=[{date:'2026-10-20',as_of:NOW0-5000,total:'-61',count:2}];const b=await mk(w2,{ALERT_MARKETS:'US',US_DAY_MODE:'et'});
 const r2=await b.check();assert.equal(r2.statuses[0].stops[0].until,etWall('2026-10-20',16));assert.match(r2.statuses[0].stops[0].untilText,/ · 미국 10\/20 16:00 ET$/);
});

test('check(): 토요일 09:00 KST 뒤 = UTC 토요일 하루(주말 체결은 그 날짜) · 분모 = 금요일 미국 마감',async()=>{
 const w=world();w.now=kstWall('2026-10-24',10);w.usAsOf=w.now-60000;
 w.day.acct=[{market:'us',day:'2026-10-24',value:'2000',source:'close',etDate:'2026-10-23',captured_at:etWall('2026-10-23',16,15)}];
 w.day.kw_days=[{date:'2026-10-24',as_of:w.now-5000,total:'-20',count:1}];const a=await mk(w,{ALERT_MARKETS:'US'});
 const us=(await a.check()).statuses[0];
 assert.equal(us.today,'2026-10-24','ET 모드였다면 다음 거래일 10/26');assert.equal(us.periods.day.pnl,-20);assert.equal(us.periods.day.startSource,'전일 마감 $2,000.00');
});

test("복수매매(US): 신규 진입 중지 하루 = UTC(nl.dayOf) · 갈아타기 '같은 날' = ET 거래일 그대로",()=>{
 const cfg={...rv.revengeConfig({}),cooldownMin:0};const et=usCalendar(),etDay=ms=>et.dayOf(ms);
 // A: 12/30 17:00 ET(UTC 22:00 12/30) 진입 → 18:00 ET(UTC 23:00 12/30) 손실 청산 — ET 거래일은 둘 다 12/31(16:00 ET 뒤).
 // B: 12/30 19:40 ET(UTC 12/31 00:40, ET 거래일 12/31) 다른 종목 진입.
 const tA0=etWall('2026-12-30',17),tA1=etWall('2026-12-30',18),tB=etWall('2026-12-30',19,40);
 const closes=[{market:'US',symbol:'AAA',seg:'a',time:tA1,openTime:tA0,pnl:-50,dir:'long'}];
 const entries=[{market:'US',symbol:'BBB',seg:'b',key:'us:b',time:tB,notional:100}];
 const nlU={pct:1,denomFor:()=>1000,dayOf:ms=>new Date(ms).toISOString().slice(0,10),utc:true};
 const j=rv.judge({closes,entries},cfg,etDay,nlU);
 assert.deepEqual(j.stops.map(s=>[s.day,s.utc]),[['2026-12-30',true]],'신규 진입 중지 = UTC 12/30 하루(앱 v188 v149Index)');
 assert.deepEqual(j.alerts.map(a=>a.kinds),[['switch']],'B는 UTC 12/31 → 12/30 중지와 무관 · 갈아타기는 ET 같은 거래일(12/31)이라 그대로');
 const j2=rv.judge({closes,entries},cfg,etDay,{pct:1,denomFor:()=>1000});
 assert.deepEqual(j2.stops.map(s=>[s.day,s.utc]),[['2026-12-31',undefined]],'nl.dayOf 없으면(et 모드) 예전처럼 ET 거래일');
 assert.deepEqual(j2.alerts.map(a=>a.kinds),[['switch','newloss']]);
 // UTC 하루 안 신규 거래 −5% → 중지, 문구 'UTC 12/31' · 리셋 01/01 09:00 KST
 const c2=[{market:'US',symbol:'CCC',seg:'c',time:U('2026-12-31T15:00:00Z'),openTime:U('2026-12-31T14:40:00Z'),pnl:-50,dir:'long'}];
 const e2=[{market:'US',symbol:'DDD',seg:'d',key:'us:d',time:U('2026-12-31T15:30:00Z'),notional:100}];
 const j3=rv.judge({closes:c2,entries:e2},cfg,etDay,nlU);
 assert.equal(j3.stops[0].day,'2026-12-31');assert.equal(j3.stops[0].utc,true);
 const st=rv.stopText(j3.stops[0],et);assert.match(st,/오늘\(UTC 12\/31\) 새로 연 거래/);assert.match(st,/리셋: 01\/01 09:00 KST$/);
 const a3=j3.alerts.find(a=>a.kinds.includes('newloss'));assert.ok(a3);
 assert.match(rv.entryText(a3,cfg,et),/오늘\(UTC 12\/31\) 신규 거래 손실 −5\.00% \(한도 −1%\) 도달 뒤 진입 — 신규 진입 중지 규칙 위반 · 리셋 01\/01 09:00 KST/);
});

test('Alerter.nlFor: US utc → dayOf UTC · et → 없음 · HL 그대로 · 장마감 요약은 NYSE 거래일',()=>{
 const a=new Alerter(env('/tmp',{DAILY_SUMMARY:'1'}),{log:()=>{}}),b=new Alerter(env('/tmp',{US_DAY_MODE:'et'}),{log:()=>{}});
 const n=a.nlFor('US',{},()=>1);assert.equal(n.utc,true);assert.equal(n.dayOf(etWall('2026-12-30',19,30)),'2026-12-31');
 assert.equal(b.nlFor('US',{},()=>1).dayOf,undefined);assert.equal(a.nlFor('HL',{},()=>1).dayOf,undefined);
 assert.equal(a.summaryDue(etWall('2026-10-12',16,30)),'summary:2026-10-12');assert.equal(a.summaryDue(etWall('2026-10-10',16,30)),null,'토요일 없음');
});

test('전환 회차: 진행 중인 US 중단(~ 16:00 ET)을 그 UTC 하루 끝(09:00 KST)까지 한 번 늘림 · et 모드는 안 건드림',async()=>{
 const {usStopsToUtc}=await import('../src/alert.mjs');const c=usUtcCalendar(),now=kstWall('2026-10-20',10);
 const eng={stops:[{id:'US:dayr:2026-10-20',rule:'day',from:now-1,until:etWall('2026-10-20',16)},{id:'old',until:now-1},{id:'cl',until:etWall('2026-10-20',16),cleared:now-5}]};
 assert.equal(usStopsToUtc(eng,c,now),1);assert.equal(eng.stops[0].until,kstWall('2026-10-21',9));assert.equal(eng.stops[0].untilEt,etWall('2026-10-20',16));assert.equal(eng.stops[2].until,etWall('2026-10-20',16));
 assert.equal(usStopsToUtc(eng,c,now),0,'이미 UTC 끝이면 그대로');
 // 서비스: 예전(et) 상태 파일에 중단 → utc 첫 확인에서 늘어남, 다음 확인엔 다시 안 함
 const w=world();w.day.kw_days=[{date:'2026-10-20',as_of:NOW0-5000,total:'-61',count:2}];const dir=await mkdtemp(path.join(tmpdir(),'ta24-'));
 const b=new Alerter(env(dir,{ALERT_MARKETS:'US',US_DAY_MODE:'et'}),{fetcher:w.fetcher,now:()=>w.now,log:()=>{},sleep:async()=>{}});await b.init();
 let r=await b.check();assert.equal(r.statuses[0].stops[0].until,etWall('2026-10-20',16));
 const logs=[];const a=new Alerter(env(dir,{ALERT_MARKETS:'US'}),{fetcher:w.fetcher,now:()=>w.now,log:(l,m)=>logs.push(m),sleep:async()=>{}});await a.init();
 w.now+=60000;r=await a.check();assert.equal(r.statuses[0].stops[0].until,kstWall('2026-10-21',9));assert.equal(r.statuses[0].stops[0].untilText,'10/21(수) 09:00 KST');
 assert.ok(logs.some(m=>/진행 중인 미국 중단 1개를 그 UTC 하루 끝/.test(m)),logs.join('\n'));assert.equal(a.state.usDayMode,'utc');
 const n0=logs.length;w.now+=60000;await a.check();assert.ok(!logs.slice(n0).some(m=>/진행 중인 미국 중단/.test(m)));
});

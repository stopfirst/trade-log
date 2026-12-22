// v164 / 1.3.0 chart worker tests: mock Kiwoom chart TRs (usa06011/usa06012) and mock Supabase RPCs only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ChartWorker,autoJobs,detectTz,normalizeMinute,normalizeDaily,wallToUtc,exchangeCode,num,decStr,ymd} from '../src/chart.ts';
import {KiwoomJournal} from '../src/adapters/kiwoom-journal.ts';

const TOKEN='kwc_'+'A'.repeat(43);
const ENV={KIWOOM_APP_KEY:'app-key-secret-1',KIWOOM_SECRET:'kiwoom-secret-2',KIWOOM_ACCOUNT:'5512345678',DATA_PATH:':memory:'};
// Tue 2026-12-22 15:00 UTC = 10:00 ET = 2026-12-23 00:00 KST (regular session).
const NOW=Date.parse('2026-12-22T15:00:00Z');
const ET=(s:string)=>wallToUtc(s,'America/New_York');

// 1-minute bars of one symbol, ET clock, newest first, PAGE rows per page (cont-yn/next-key paging).
function minuteRows(endTm:string,count:number,base=200){
 const end=ET(endTm),out:any[]=[];
 for(let i=0;i<count;i++){const t=end-i*60000,d=new Date(t-5*3600000).toISOString();const tm=d.slice(0,4)+d.slice(5,7)+d.slice(8,10)+d.slice(11,13)+d.slice(14,16)+'00';
  const p=base+Math.sin(i/7);out.push({cur_prc:(i%3?'+':'-')+p.toFixed(4),trde_qty:String(100+i),open_pric:(p-0.05).toFixed(4),high_pric:(p+0.1).toFixed(4),low_pric:(p-0.1).toFixed(4),cntr_tm:tm,bus_dt:tm.slice(0,8),upd_stkpc_tp:'',upd_rt:''});}
 return out;
}
function world({page=200,minute=minuteRows('20261222095900',600),daily=null as any[]|null,ndEmpty=false,rateOnce=false,sqlMissing=false}={}){
 const st={calls:[] as any[],pushes:[] as any[],pulls:0,requests:[] as any[],rate:rateOnce};
 const fetcher=(async(url:any,o:any)=>{const u=String(url);
  if(u==='https://api.kiwoom.com/oauth2/token')return new Response(JSON.stringify({return_code:0,token:'oauth-token-xyz'}));
  if(u==='https://api.kiwoom.com/api/us/chart'){const api=o.headers['api-id'],b=JSON.parse(o.body);st.calls.push({api,b,cont:o.headers['cont-yn'],next:o.headers['next-key']});
   assert.equal(o.headers.authorization,'Bearer oauth-token-xyz');assert.equal(b.upd_stkpc_tp,'0');assert.equal(b.exrt_appl_tp,'0');
   if(st.rate){st.rate=false;return new Response(JSON.stringify({return_code:1700,return_msg:'허용된 요청 개수를 초과'}));}
   if(ndEmpty&&b.stex_tp==='ND')return new Response(JSON.stringify({return_code:0,result_list:[]}));
   if(api==='usa06012'){const rows=daily||[{cur_prc:'201.3612',open_pric:'200.04',high_pric:'202',low_pric:'199.5',dt:'20261222',acc_trde_qty:'431663'},{cur_prc:'-200.0400',open_pric:'202.17',high_pric:'203.77',low_pric:'200',dt:'20261221',acc_trde_qty:'153496196'}];
    return new Response(JSON.stringify({return_code:0,result_list:rows}));}
   if(api==='usa06011'){const off=o.headers['next-key']?Number(o.headers['next-key']):0,rows=minute.slice(off,off+page),more=off+page<minute.length;
    return new Response(JSON.stringify({return_code:0,result_list:rows}),{headers:more?{'cont-yn':'Y','next-key':String(off+page)}:{'cont-yn':'N'}});}
  }
  throw Error('unexpected '+u);}) as typeof fetch;
 const rpc={call:async(name:string,body:any)=>{
  if(sqlMissing)throw Error('SUPABASE_SQL_NOT_INSTALLED');
  assert.equal(body.p_token,TOKEN);
  if(name==='kw_chart_pull'){st.pulls++;const r=st.requests;st.requests=[];return {ok:true,requests:r};}
  if(name==='kw_chart_push'){st.pushes.push(body.p_payload);return {ok:true,bars:body.p_payload.bars.length,done:body.p_payload.done.length};}
  throw Error('unexpected rpc '+name);}};
 const journal=new KiwoomJournal(ENV as any,fetcher,()=>NOW);
 const lines:string[]=[];
 const w=new ChartWorker({...ENV} as any,journal,rpc,TOKEN,{fetcher,now:()=>NOW,log:(l,m)=>lines.push(l+' '+m),sleep:async()=>{}});
 return {st,w,journal,lines};
}

test('helpers: signed numbers, exchange names, wall clocks, decimals',()=>{
 assert.equal(num('-201.3900'),201.39);assert.equal(num('+1,234.5'),1234.5);assert.equal(num(''),null);assert.equal(num('abc'),null);
 assert.equal(exchangeCode('NASDAQ'),'ND');assert.equal(exchangeCode('나스닥'),'ND');assert.equal(exchangeCode('NYSE'),'NY');assert.equal(exchangeCode('AMEX'),'NA');assert.equal(exchangeCode('NY'),'NY');assert.equal(exchangeCode('x'),null);
 assert.equal(new Date(wallToUtc('20261222093000','America/New_York')).toISOString(),'2026-12-22T14:30:00.000Z'); // EST
 assert.equal(new Date(wallToUtc('20260624080800','America/New_York')).toISOString(),'2026-06-24T12:08:00.000Z'); // EDT
 assert.equal(new Date(wallToUtc('20261223003000','Asia/Seoul')).toISOString(),'2026-12-22T15:30:00.000Z');
 assert.ok(Number.isNaN(wallToUtc('2026122209','America/New_York')));assert.ok(Number.isNaN(wallToUtc('20261332093000','America/New_York')));
 assert.equal(decStr(201.39),'201.39');assert.equal(decStr(5),'5');assert.equal(decStr(0.000012345678),'0.00001235');
 assert.equal(ymd(NOW,'America/New_York'),'20261222');assert.equal(ymd(NOW,'Asia/Seoul'),'20261223');
});

test('normalize: sign stripped, h/l widened, dedupe, sort; daily bar at 00:00 ET',()=>{
 const m=normalizeMinute([{cur_prc:'-201.3900',trde_qty:'2',open_pric:'201.3900',high_pric:'201.3800',low_pric:'201.4000',cntr_tm:'20260624080800',bus_dt:'20260624'},
  {cur_prc:'201.37',trde_qty:'1',open_pric:'201.37',high_pric:'201.37',low_pric:'201.37',cntr_tm:'20260624080700',bus_dt:'20260624'},
  {cur_prc:'201.37',trde_qty:'1',open_pric:'201.37',high_pric:'201.37',low_pric:'201.37',cntr_tm:'20260624080700',bus_dt:'20260624'},{cur_prc:'0',open_pric:'1',high_pric:'1',low_pric:'1',cntr_tm:'20260624080600'},{cntr_tm:'bad'}],'NVDA','1m','America/New_York','ND');
 assert.equal(m.length,2);assert.equal(m[0].tm,'20260624080700');assert.equal(m[1].c,'201.39');assert.equal(m[1].h,'201.4');assert.equal(m[1].l,'201.38');
 assert.equal(m[1].t,Date.parse('2026-06-24T12:08:00Z'));assert.equal(m[1].tz,'America/New_York');assert.equal(m[1].ex,'ND');
 const k=normalizeMinute([{cur_prc:'1',open_pric:'1',high_pric:'1',low_pric:'1',cntr_tm:'20260624080800'}],'NVDA','1m','Asia/Seoul',null);
 assert.equal(k[0].t,Date.parse('2026-06-23T23:08:00Z'));
 const d=normalizeDaily([{cur_prc:'201.3612',open_pric:'200.04',high_pric:'200.04',low_pric:'200.04',dt:'20260624',acc_trde_qty:'431663'}],'NVDA','ND');
 assert.equal(d[0].t,Date.parse('2026-06-24T04:00:00Z'));assert.equal(d[0].h,'201.3612');assert.equal(d[0].l,'200.04');assert.equal(d[0].v,'431663');assert.equal(d[0].r,'1d');
});

test('detectTz: proof from business date or future time, otherwise undecided',()=>{
 // ET overnight session (21:30 ET Dec 21) belongs to business date Dec 22 -> ET
 assert.deepEqual(detectTz([{cntr_tm:'20261221213000',bus_dt:'20261222'}],NOW),{tz:'America/New_York',et:1,kst:0});
 // KST 09:00 Dec 23 still belongs to business date Dec 22 -> KST
 assert.deepEqual(detectTz([{cntr_tm:'20261223090000',bus_dt:'20261222'}],NOW),{tz:'Asia/Seoul',et:0,kst:2}); // also future as ET
 assert.deepEqual(detectTz([{cntr_tm:'20261222093000',bus_dt:'20261222'}],NOW),{tz:null,et:0,kst:0});
 assert.equal(detectTz([{cntr_tm:'20261221213000',bus_dt:'20261222'},{cntr_tm:'20261223090000',bus_dt:'20261222'}],NOW).tz,null);
});

test('autoJobs: traded symbols per order date, holdings, daily once per symbol',()=>{
 const snaps=[{orderDate:'2026-12-22',asOf:1,orders:[{symbol:'NVDA',reportedQuantity:'1'},{symbol:'NVDA',reportedQuantity:'2'},{symbol:'TSLA',reportedQuantity:'0'},{symbol:'bad sym',reportedQuantity:'1'}],positions:[]},
  {orderDate:'2026-12-23',asOf:2,orders:[],positions:[{symbol:'AAPL',quantity:'3'},{symbol:'META',quantity:'0'}]}];
 const j=autoJobs(snaps,NOW),keys=j.map(x=>x.s+'|'+x.r+'|'+x.why);
 assert.deepEqual(keys.sort(),['AAPL|1d|daily','AAPL|1m|holding','AAPL|60m|holding','NVDA|1d|daily','NVDA|1m|trade 2026-12-22','NVDA|60m|trade 2026-12-22'].sort());
 const n1=j.find(x=>x.s==='NVDA'&&x.r==='1m')!;assert.equal(n1.from,Date.parse('2026-12-21T23:00:00Z'));assert.equal(n1.to,NOW);assert.equal(n1.live,true);
 const old=autoJobs([{orderDate:'2026-12-10',asOf:1,orders:[{symbol:'NVDA',reportedQuantity:'1'}],positions:[]}],NOW).find(x=>x.r==='1m')!;
 assert.equal(old.live,false);assert.equal(old.to,Date.parse('2026-12-11T05:00:00Z'));
});

test('worker: app request -> exchange from account TR name, minute paging until the window is covered, bars + done pushed',async()=>{
 const {st,w,journal,lines}=world({page:200});journal.exchanges.set('NVDA','NASDAQ');
 const from=ET('20261222080000'),to=ET('20261222095900');
 st.requests=[{id:7,symbol:'NVDA',res:'1m',from,to}];
 const s:any=await w.round([]);
 assert.equal(s.requests,1);assert.equal(s.errors,0);
 const chart=st.calls.filter(c=>c.api==='usa06011');
 assert.equal(chart.length,1);assert.equal(chart[0].b.stex_tp,'ND');assert.equal(chart[0].b.stk_cd,'NVDA');assert.equal(chart[0].b.tic_scope,'1');assert.equal(chart[0].b.strt_dt,'20261222');
 const p=st.pushes.find(x=>x.done.length);assert.equal(p.done[0].id,7);assert.equal(p.done[0].status,'done');assert.equal(p.done[0].bars,120);
 assert.equal(p.bars.length,120);assert.ok(p.bars.every((b:any)=>b.t>from-60000&&b.t<=to&&b.s==='NVDA'&&b.r==='1m'&&b.tz==='America/New_York'&&b.ex==='ND'&&/^\d/.test(b.o)));
 assert.equal(p.tz,'America/New_York');assert.equal(p.info.chart,'1.3.0');assert.ok(lines.some(l=>/차트 요청 #7 NVDA 1m · 봉 120개/.test(l)));
 // wider window needs more pages: 450 minutes back -> 3 pages of 200
 st.requests=[{id:8,symbol:'NVDA',res:'1m',from:ET('20261222023000'),to}];st.calls.length=0;st.pushes.length=0;
 await w.round([]);const c2=st.calls.filter(c=>c.api==='usa06011');assert.equal(c2.length,3);assert.deepEqual(c2.map(c=>c.cont),['N','Y','Y']);assert.deepEqual(c2.map(c=>c.next),['','200','400']);
 assert.equal(st.pushes.at(-1).done[0].bars,450);
});

test('worker: unknown exchange is probed ND -> NY with one daily call each, daily request stored at 00:00 ET',async()=>{
 const {st,w,lines}=world({ndEmpty:true});
 st.requests=[{id:3,symbol:'KO',res:'1d',from:Date.parse('2026-12-01T00:00:00Z'),to:NOW}];
 await w.round([]);
 const probes=st.calls.filter(c=>c.api==='usa06012').map(c=>c.b.stex_tp);assert.deepEqual(probes,['ND','NY','NY']);
 const p=st.pushes.at(-1);assert.equal(p.done[0].status,'done');assert.equal(p.bars.length,2);assert.equal(p.bars[0].t,Date.parse('2026-12-21T05:00:00Z'));assert.equal(p.bars[0].ex,'NY');
 assert.ok(lines.some(l=>/KO 거래소 NY/.test(l)));
});

test('worker: own jobs from snapshots; finished days fetched once, live day refreshed later',async()=>{
 const {st,w,journal}=world();journal.exchanges.set('NVDA','NASDAQ');
 const snaps=[{orderDate:'2026-12-22',asOf:1,orders:[{symbol:'NVDA',reportedQuantity:'1'}],positions:[]}];
 await w.round(snaps);const n1=st.calls.length;assert.ok(n1>=3);
 assert.ok(st.calls.some(c=>c.api==='usa06011'&&c.b.tic_scope==='60'));assert.ok(st.calls.some(c=>c.api==='usa06011'&&c.b.tic_scope==='1'));assert.ok(st.calls.some(c=>c.api==='usa06012'));
 await w.round(snaps);assert.equal(st.calls.length,n1,'nothing due again right away');
});

test('worker: Kiwoom rate limit (1700) puts the request back and backs off; SQL missing is logged once',async()=>{
 const {st,w,journal,lines}=world({rateOnce:true});journal.exchanges.set('NVDA','NASDAQ');
 st.requests=[{id:9,symbol:'NVDA',res:'1m',from:ET('20261222090000'),to:ET('20261222095900')}];
 const s:any=await w.round([]);assert.equal(s.errors,1);assert.equal(w.lastError,'KIWOOM_CHART_RATE_LIMIT');assert.ok(w.blockedUntil>NOW);
 assert.deepEqual(st.pushes.at(-1).done,[{id:9,status:'pending',note:'retry'}]);
 const again:any=await w.round([]);assert.equal(again.skipped,true);
 const m=world({sqlMissing:true});await m.w.round([]);await m.w.round([]);
 assert.equal(m.lines.filter(l=>/kiwoom-chart1\.sql/.test(l)).length,1);assert.equal(m.w.lastError,'SUPABASE_SQL_NOT_INSTALLED');
 assert.equal(m.st.calls.length,0,'no Kiwoom calls when the SQL is missing');
});

test('worker: time zone switches only on proof (KST bars) and never leaks secrets in logs',async()=>{
 // bars whose clock read as ET would be in the future -> Asia/Seoul
 const rows=minuteRows('20261223005900',60).map(r=>({...r,cntr_tm:String(Number(r.cntr_tm)+0)}));
 const kst=rows.map(r=>{const t=ET(r.cntr_tm)-14*3600000;const d=new Date(t+9*3600000).toISOString();return {...r,cntr_tm:d.slice(0,4)+d.slice(5,7)+d.slice(8,10)+d.slice(11,13)+d.slice(14,16)+'00'};});
 const {st,w,journal,lines}=world({minute:kst});journal.exchanges.set('NVDA','NASDAQ');
 st.requests=[{id:1,symbol:'NVDA',res:'1m',from:NOW-3*3600000,to:NOW}];await w.round([]);
 assert.equal(w.tz,'Asia/Seoul');assert.ok(lines.some(l=>/Asia\/Seoul/.test(l)));
 for(const l of lines)for(const s of ['app-key-secret-1','kiwoom-secret-2','5512345678','oauth-token-xyz',TOKEN])assert.ok(!l.includes(s),l);
 const fixed=new ChartWorker({...ENV,KW_CHART_TZ:'America/New_York'} as any,journal,{call:async()=>({ok:true,requests:[]})},TOKEN,{log:()=>{},now:()=>NOW});assert.equal(fixed.tz,'America/New_York');assert.equal(fixed.tzFixed,true);
});

test('adapter: account TRs remember each symbol exchange name (not added to the snapshot)',async()=>{
 const fetcher=(async(url:any,o:any)=>{const u=String(url);if(u.endsWith('/oauth2/token'))return new Response(JSON.stringify({return_code:0,token:'tok'}));
  const api=o.headers['api-id'];
  if(api==='ust21150')return new Response(JSON.stringify({return_code:0,result_list:[{ord_no:'1',crnc_code:'USD',stk_cd:'NVDA',stex_nm:'NASDAQ',slby_tp_nm:'매수',ord_qty:'1',cntr_qty:'1',cntr_uv:'200',ord_remnq:'0',ord_stat_nm:'체결',cntr_time:'23:31:05'}]}));
  if(api==='ust21070')return new Response(JSON.stringify({return_code:0,crnc_code:'USD',tot_evlt_amt:'1',result_list:[{stk_cd:'KO',stex_nm:'NYSE',crnc_code:'USD',poss_qty:'1',frgn_stk_book_uv:'60',now_pric:'61',evlt_amt:'61',pl_amt:'1'}]}));
  if(api==='ust21640')return new Response(JSON.stringify({return_code:0,tot_pl_amt:'0',result_list:[]}));
  throw Error('unexpected '+api);}) as typeof fetch;
 const j=new KiwoomJournal(ENV as any,fetcher,()=>NOW);const s=await j.query('2026-12-22');
 assert.equal(j.exchanges.get('NVDA'),'NASDAQ');assert.equal(j.exchanges.get('KO'),'NYSE');assert.ok(!JSON.stringify(s).includes('NASDAQ'));
});

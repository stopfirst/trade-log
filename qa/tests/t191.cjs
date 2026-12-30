/* t191 v188-utcday QA — 미국 주식 일지 '하루' = UTC 날짜(한국시간 09:00 경계, HL 과 같음). 모의 Supabase(risk_state)만, 외부 연결 없음, CSP 그대로.
   시계: QA_NOW = 2026-12-30 13:40 KST (미국 동부 12/29 23:40, UTC 12/30 04:40).
   (1) 오늘 키: 미국 일지 v188Today = 12/30 (예전 미국 동부 12/29) · ?v188=0 → 12/29 · HL 일지 = UTC 12/30
   (2) 원장 날짜: 체결 12/29 23:30 KST(=09:30 ET)·12/30 06:00 KST(=16:00 ET) → 12/29 · 12/30 08:59 KST → 12/29 · 12/30 09:00 KST → 12/30 · 12/30 10:00 KST(timestamp) → 12/30
       수동 미국 동부 시각 12/29 19:30 ET(장후 = 12/30 09:30 KST) → 12/30(원래 날짜 d0 12/29) · ?v188=0 → 12/29
   (3) 대시보드·한도: limitStatus 하루 = 12/30 행만 · 캘린더 dailyCalendarData 12/29·12/30 · 복기 범위 문구 '12/29 09:00 ~ 12/30 09:00'
   (4) 거래 중단: 서버 'us' 중단 until 12/30 16:00 ET(= 12/31 06:00 KST) → 배너 '~ 12/31(목) 09:00 KST' · 해제 시각 = 12/31 00:00 UTC · ?v188=0 → 서버 값 그대로 · HL 일지의 '미국주식도 중단' 줄도 09:00
   (5) 요약(journal_digest): tz UTC · today 12/30 · 새 출발 day = 기준 시각의 UTC 날짜
   (6) 전체 탭(home.html): HL 카드 '새 출발 12/22 이후'(기준 12/22 01:05 KST = 12/21 UTC) · 미국 카드 '오늘 12-30' */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),home=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(String(q.url).startsWith('/home.html')?home:html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const U=Date.parse('2026-12-30T21:00:00Z'); /* 12/30 16:00 ET(EST) = 12/31 06:00 KST */
 const stop={id:'US:day:2026-12-30@x',rule:'day',label:'하루 실현 −3%',from:Date.parse('2026-12-30T04:00:00Z'),until:U,untilText:'12/31(목) 06:00 KST · 미국 12/30 16:00 ET',fromText:'',active:true,reason:'하루 실현 −3.2%'};
 const st={stops:[stop],stopped:true,config:{rulesVersion:'v1.6',boundary:'미국 장 마감 16:00 ET(서머타임 자동, NYSE 휴장일 제외)'}};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,5));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];
   if(p.startsWith('/rest/v1/risk_state'))return J([{market:'us',status:JSON.parse(JSON.stringify(st)),updated_at:new Date(Date.now()-60e3).toISOString()}]);
   if(p.startsWith('/rest/v1/risk_events'))return J([]);return J('[]');}
  return J('{"message":"nf"}',404);};
};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
/* 미국 수동 거래: 진입·청산 체결(미국 동부 date/time, 필요하면 timestamp) */
const seed=async()=>{
 const K=s=>Date.parse(s+'+09:00');
 const mk=(id,eD,eT,fD,fT,fTs,px)=>normaliseTrade({schema:5,currency:CURRENCY,market:'US',id,name:id,direction:'long',date:eD,stop:90,stop0:90,initialRisk:10,riskR:1,setup:'미분류',process:'unreviewed',review:'',violations:[],
  entries:[{id:id+'e',date:eD,time:eT,shares:1,price:100,fee:0,seq:1}],fills:[{id:id+'f',date:fD,time:fT,...(fTs?{timestamp:fTs}:{}),shares:1,price:px,fee:0,seq:2}],funding:[],images:[]});
 state.trades=[
  mk('REG','2026-12-29','09:30:00','2026-12-29','16:00:00',null,110),            /* 12/29 23:30 KST ~ 12/30 06:00 KST → 12/29 (+10) */
  mk('B859','2026-12-29','10:00:00','2026-12-29','18:59:00',null,105),           /* 청산 12/30 08:59 KST → 12/29 (+5) */
  mk('B900','2026-12-29','10:00:00','2026-12-29','19:00:00',null,98),            /* 청산 12/30 09:00 KST → 12/30 (−2) */
  mk('AH','2026-12-29','17:00:00','2026-12-29','19:30:00',null,97),              /* 장후 19:30 ET = 12/30 09:30 KST → 12/30 (−3), d0 12/29 */
  mk('DAY','2026-12-29','19:40:00','2026-12-29','20:00:00',K('2026-12-30T10:00:00'),96)]; /* timestamp 12/30 10:00 KST → 12/30 (−4) */
 await persist();};
const probe=()=>{const L=ledgerOf();const by={};for(const e of L){if(e.kind!=='fill')continue;by[e.tradeId]={date:e.date,d0:e.d0||null};}
 const cal=dailyCalendarData('2026-12');const lim=limitStatus();
 return {today:v188Today(),v12:v12Today(),on:v188On(),fills:by,
  cal:Object.fromEntries(Object.entries(cal).map(([k,v])=>[k,Math.round(v.usd*100)/100])),
  limDay:Math.round(lim[0].sum*100)/100,limWeek:Math.round(lim[1].sum*100)/100,
  scope:typeof v21dScope==='function'?v21dScope('2026-12-29'):null,
  digest:(()=>{const d=v174Digest();return {tz:d.tz,today:d.today,days:d.days};})(),
  stopsK:v126Day(Date.parse('2026-12-30T10:00:00+09:00'))};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(key,q,W=1440,fn)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:W<500,hasTouch:W<500,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(init);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(key+': '+e.message));
  p.on('console',m=>{if(m.type()==='error'&&/Content Security Policy|v188/.test(m.text()))R.errors.push(key+' console: '+m.text().slice(0,160));});
  await p.goto(base+q);if(!q.startsWith('home'))await p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});else await p.waitForTimeout(800);
  const o=await fn(p);await p.screenshot({path:path.join(outDir,key+'.png')}).catch(()=>{});await ctx.close();return o;};
 const us=async p=>{await p.evaluate(seed);await p.evaluate(login);const a=await p.evaluate(probe);
  await p.evaluate(async()=>{await v21Load(true);setPage('dashboard');renderAll();try{v21Paint();}catch{}});await p.waitForTimeout(500);
  a.banner=await p.evaluate(()=>{const b=document.getElementById('v21Banner');const row=b&&b.querySelector('.v21-row.stop');return row?row.innerText.replace(/\s+/g,' ').slice(0,200):'';});
  a.stop=await p.evaluate(()=>{const s=v21St('us');const x=s&&s.stops&&s.stops[0];return x?{until:x.until,srv:x.srvUntil||null,text:x.untilText}:null;});
  a.dbg=await p.evaluate(()=>{const d=v188Debug();return {ver:d.ver,on:d.on,today:d.today,et:d.etToday};});
  a.ver=await p.evaluate(()=>[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v]);
  a.over=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);return a;};
 R.us=await run('us','?journal=us',1440,us);
 R.us390=await run('us390','?journal=us',390,async p=>{const a=await us(p);return {today:a.today,banner:a.banner,over:a.over};});
 R.off=await run('off','?journal=us&v188=0',1440,us);
 R.hl=await run('hl','?journal=hyperliquid',1440,async p=>{await p.evaluate(login);await p.evaluate(async()=>{await v21Load(true);setPage('dashboard');renderAll();try{v21Paint();}catch{}});await p.waitForTimeout(400);
  return p.evaluate(()=>{const b=document.getElementById('v21Banner');const o=b&&b.querySelector('.v21-row.other');return {today:v188Today(),on:v188On(),other:o?o.innerText.replace(/\s+/g,' ').slice(0,160):''};});});
 /* 전체 탭: 요약 직접 넣고 home.html */
 R.home=await run('home','home.html',1440,async p=>{
  await p.evaluate(()=>{const now=Date.now(),cut=Date.parse('2026-12-22T01:05:00+09:00');
   localStorage.setItem('tj-v174-sum:HL',JSON.stringify({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',tz:'UTC',j:'hyperliquid',today:'2026-12-30',at:now,acct:10000,days:{'2026-12-21':5,'2026-12-30':7},rd:{},lim:[],open:[],openN:0,recent:[],fresh:{on:true,epoch:'e1',cutoff:cut,day:'2026-12-21',at:cut}}));
   localStorage.setItem('tj-v174-sum:US',JSON.stringify({v:1,scope:'US',label:'미국 주식',cur:'USD',tz:'UTC',j:'us',today:'2026-12-30',at:now,acct:5000,days:{'2026-12-29':10,'2026-12-30':-9},rd:{},lim:[],open:[],openN:0,recent:[]}));});
  await p.reload();await p.waitForTimeout(1500);
  return p.evaluate(()=>{const c=j=>{const a=document.querySelector('a.card[data-j="'+j+'"]');return a?a.innerText.replace(/\s+/g,' '):'';};return {hl:c('hyperliquid'),us:c('us'),ver:(window.homeDebug?homeDebug().ver:null),over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});});
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

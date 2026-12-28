/* v172 QA — 미국 주식 키움 자동기록 1R·R / 키움 STOP 최초 손절 시작일 / 미국 일지 '오늘' = 미국 동부 날짜. 모의 데이터만(가짜 키움 계좌, 외부 연결 없음).
   시계 2026-12-29 00:50 KST = 12-28 10:50 EST(장중). 시드 = 수집기 스냅샷 형식(KJ.apply, 주문 행은 수집기 normalizeOrder 모양 · 주문번호 9자리 0 채움 · stopPrice 문자열):
     12-24 QNT 매수 #401(100) + STOP #402(95) · 12-26 NVDA 매수 #1201(180) + STOP #1202(170) ·
     12-28 LLY 매수 #2001(1000) → STOP #2002(990) → 매도 #2003(1001.9) · AAPL 매수 #2004(250) + STOP #2005(245) · QNT 다시 넣은 STOP #2006(97) 체결(매도 10@97) ·
     12-28 실현 LLY +18.4126, QNT −30.5, MSFT +12(직접 최초 손절 380 + 손으로 고친 1R 30) · 잔고 NVDA·AAPL.
   (A) 켜짐: LLY 1R 100·R 0.184126, QNT 최초 손절 95(12-24 첫 STOP, 그날 매수 없는 일별 청산)·1R 50·R −0.61, NVDA 1R 100, AAPL 1R 25, MSFT 손 1R 30 유지(KJ.apply 다시 해도)·R 0.4,
       상세 요약 '1R $', 실제 손익비 칸 R. 오늘 = 2026-12-28(대시보드 오늘 칩 12/28, 오늘 실현 = LLY+QNT+MSFT). 360/390/1440 넘침 없음.
   (B) ?v172=0 = 예전: R 없음, QNT 최초 손절 97(그날 STOP), MSFT 손 1R 사라짐, 오늘 = 2026-12-29.
   (C) HL 일지: 직접 쓴 거래 1R·R 켜짐·꺼짐 같음, 오늘 = UTC 날짜 같음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(t,{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,20));
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[{"name":"ETH","szDecimals":4,"maxLeverage":25}]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[{"name":"ETH","szDecimals":4,"maxLeverage":25}]},[{"markPx":"2300"}]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[{"name":"USDC","index":0,"szDecimals":8}]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};};
const seedUS=()=>{const A='0123456789abcdef',T=(d,t)=>Date.parse(d+'T'+t+'+09:00');
 const o=(d,no,sym,side,q,px,tm,ex={})=>({key:d+':'+sym+':'+String(no).padStart(9,'0'),orderDate:d,orderId:String(no).padStart(9,'0'),symbol:sym,side,currency:'USD',orderQuantity:'10',reportedQuantity:String(q),reportedPrice:q?String(px):null,remaining:q?'0':'10',status:q?'체결':'접수',reportedTime:q?tm:null,granularity:'order_snapshot',fee:null,executionId:null,executionDate:null,timeZone:null,...ex});
 const row=(d,sym,q,buy,sell,net)=>({date:d,symbol:sym,currency:'USD',quantity:String(q),averageBuyPrice:String(buy),averageSellPrice:String(sell),reportedNet:String(net),commission:'0.5',tax:'0'});
 const tot=rows=>rows.length?String(Math.round(rows.reduce((a,r)=>a+Number(r.reportedNet),0)*1e4)/1e4):'0';
 const snap=(d,asOf,orders,rows,pos)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:d,asOf,orders,
  realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows,reportedTotal:tot(rows)},
  positions:pos.map(([s,q,p])=>({symbol:s,currency:'USD',quantity:q,averagePrice:p,currentPrice:p,reportedValue:null,reportedPnl:'0'})),summary:{currency:'USD',reportedSecuritiesValue:'3050'}});
 const P=[['NVDA','10','180'],['AAPL','5','250']];
 const s24=snap('2026-12-24',T('2026-12-25','06:00:00'),[o('2026-12-24',401,'QNT','매수',10,'100','23:40:00'),o('2026-12-24',402,'QNT','매도',0,null,null,{stopPrice:'95',orderTime:'23:41:00'})],[],[['QNT','10','100']]);
 const s26=snap('2026-12-26',T('2026-12-27','06:00:00'),[o('2026-12-26',1201,'NVDA','매수',10,'180','23:40:00'),o('2026-12-26',1202,'NVDA','매도',0,null,null,{stopPrice:'170',orderTime:'23:41:00'})],[],[['QNT','10','100'],['NVDA','10','180']]);
 const r28=[row('2026-12-28','LLY',10,1000,1001.9,'18.4126'),row('2026-12-28','QNT',10,100,97,'-30.5'),row('2026-12-28','MSFT',2,400,406,'12')];
 const s28=snap('2026-12-28',T('2026-12-29','00:45:00'),[o('2026-12-28',2001,'LLY','매수',10,'1000','23:10:00'),o('2026-12-28',2002,'LLY','매도',0,null,null,{stopPrice:'990',orderTime:'23:11:00'}),
   o('2026-12-28',2003,'LLY','매도',10,'1001.9','23:50:00'),o('2026-12-28',2004,'AAPL','매수',5,'250','23:20:00'),o('2026-12-28',2005,'AAPL','매도',0,null,null,{stopPrice:'245',orderTime:'23:21:00'}),
   o('2026-12-28',2006,'QNT','매도',10,'97','00:40:00',{stopPrice:'97',orderTime:'23:30:00'}),o('2026-12-28',2007,'MSFT','매수',2,'400','23:05:00'),o('2026-12-28',2008,'MSFT','매도',2,'406','23:55:00')],r28,P);
 let s=KJ.apply(state,[s24,s26,s28]);s.trades=s.trades.map(normaliseTrade);
 const ms=s.trades.find(t=>t.name==='MSFT');ms.stop0=380;ms.initialRisk=30;ms.v73Sig='380|'+(2).toPrecision(10)+'|'+(400).toPrecision(10); /* 사용자가 직접 넣은 최초 손절·1R */
 state=s;state.settings.account=10000;window.__snaps=[s24,s26,s28];return state.trades.map(t=>t.id);};
const readUS=()=>{const g=nm=>{const t=state.trades.find(x=>x.name===nm&&x.sync&&['day','holding'].includes(x.sync.journalKind));if(!t)return null;const c=calcTrade(t);
  return {kind:t.sync.journalKind,stop0:t.stop0??null,ir:t.initialRisk??null,R:c.R==null?null:Math.round(c.R*1e4)/1e4,kw:t.v169Stop?t.v169Stop.orderDate:null};};
 let hero='';try{hero=(document.getElementById('v12Hero')||{}).textContent||'';}catch{}
 return {LLY:g('LLY'),QNT:g('QNT'),NVDA:g('NVDA'),AAPL:g('AAPL'),MSFT:g('MSFT'),today:v12Today(),limDay:(()=>{try{return limitStatus()[0];}catch(e){return String(e);}})(),hero1228:/12\/28/.test(hero),hero1229:/12\/29/.test(hero),dbg:typeof v172Debug==='function'?v172Debug():null};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const over=()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1;
 const runUS=async(W,extra)=>{
  const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',hasTouch:W<500});await ctx.addInitScript(init);const page=await ctx.newPage();
  page.on('pageerror',e=>rep.errors.push('us'+W+(extra||'')+': '+e.message));
  const url=URL0+'?journal=us'+(extra||'');await page.goto(url);await page.waitForTimeout(2200);
  const r={W};r.ids=await page.evaluate(seedUS);
  await page.evaluate(async()=>{await persist();setPage('dashboard');renderAll();});await page.waitForTimeout(5000);
  r.a=await page.evaluate(readUS);r.a.over=await page.evaluate(over);
  await page.screenshot({path:path.join(outDir,`us-${W}${extra?'-off':''}-dash.png`)});
  /* 수집 반영 한 번 더(같은 스냅샷 · 정규화) — 손 1R 유지 */
  await page.evaluate(async()=>{const s=KJ.apply(state,window.__snaps);s.trades=s.trades.map(normaliseTrade);state=s;await persist();renderAll();});await page.waitForTimeout(2500);
  r.b=await page.evaluate(readUS);
  /* LLY 상세 */
  await page.evaluate(()=>{setPage('records');const t=state.trades.find(t=>t.name==='LLY'&&KJ.kind(t)==='day');openTrade(t.id);});await page.waitForTimeout(1500);
  r.det=await page.evaluate(()=>{const sm=document.getElementById('detailSummary');const rr=document.querySelector('#tradeDialog .v71-rr');
   return {sum:sm?sm.textContent.replace(/\s+/g,' '):'',rr:rr?rr.textContent.replace(/\s+/g,' '):'',sub:(document.getElementById('detailSubtitle')||{}).textContent||'',over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1};});
  await page.screenshot({path:path.join(outDir,`us-${W}${extra?'-off':''}-lly.png`)});
  /* 새로고침 뒤 */
  await page.goto(url);await page.waitForTimeout(3500);r.reload=await page.evaluate(readUS);
  await ctx.close();return r;};
 const runHL=async(extra)=>{
  const ctx=await browser.newContext({viewport:{width:390,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);const page=await ctx.newPage();
  page.on('pageerror',e=>rep.errors.push('hl'+(extra||'')+': '+e.message));
  await page.goto(URL0+'?journal=hyperliquid'+(extra||''));await page.waitForTimeout(2200);
  const r=await page.evaluate(async()=>{const ts=Date.parse('2026-12-28T12:00:00Z');const ev=(id,t,sh,px)=>{const d=new Date(t).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:t,shares:sh,price:px,fee:0.1,seq:t/1000};};
   const t=normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'h1',at:ts,name:'ETH',direction:'long',date:'2026-12-28',stop:2200,stop0:2200,initialRisk:null,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',violations:[],entries:[ev('h1e',ts,1,2300)],fills:[ev('h1f',ts+36e5,1,2350)],funding:[],images:[]});
   state.trades=[t];await persist();renderAll();await new Promise(r=>setTimeout(r,1500));const x=state.trades[0],c=calcTrade(x);return {ir:x.initialRisk,R:c.R==null?null:Math.round(c.R*1e4)/1e4,today:v12Today(),over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1};});
  await ctx.close();return r;};
 for(const W of [360,390,1440])rep['us'+W]=await runUS(W,'');
 rep.off=await runUS(390,'&v172=0');
 rep.hl=await runHL('');rep.hlOff=await runHL('&v172=0');
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

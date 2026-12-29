/* v176 QA — '총 보유 포지션 · 계좌 위험' 카드 화면(데이터·계산 그대로). 모의 키움 스냅샷(가짜 계좌), 외부 연결 없음.
   미국 주식: 보유 AKAM·GDXU·LSCC·TXG(손절 있음) · 계좌 18,170 · 총 오픈 위험 한도 6% →
   (A) 큰 숫자 "x% / 6%" 하나 · 합산 위험 금액 · 예전 숫자(.summary-value)·'총 오픈 위험 한도 6% 중' 줄 숨김 · 막대 눈금 라벨 '주의선 5%'
   (B) 표 위험금액 큰 순(AKAM→GDXU→TXG→LSCC) · 계좌 대비 막대 4개 · '작은 포지션' 칩 2개(0.5% 미만) · 값(totalAccountRisk) 그대로
   (C) 1440·390 넘침 없음 · ?v176=0 = 예전(클래스 없음, 예전 숫자 보임) · 국내 주식 일지도 같은 카드 모양(₩) */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(t,{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[{"name":"USDC","index":0,"szDecimals":8}]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};};
const seed=(nh)=>{const A='0123456789abcdef',d=marketNow().date,cur='USD';
 const P=[['AKAM','10','127.05','115.62'],['GDXU','20','56.87','51.38'],['LSCC','5','188.84','175.51'],['TXG','10','76.61','68.91']];
 const s={journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:d,asOf:Date.now()-6e4,orders:[],realized:{currency:cur,apiId:'ust21640',dateBasis:'broker_query_date',rows:[],reportedTotal:'0'},
  positions:P.map(([sym,q,a])=>({symbol:sym,currency:cur,quantity:q,averagePrice:a,currentPrice:a,reportedValue:null,reportedPnl:'0'})),summary:{currency:cur,reportedSecuritiesValue:'3000'}};
 let st=KJ.apply(state,[s]);st.trades=st.trades.map(normaliseTrade);for(const t of st.trades){const p=P.find(x=>x[0]===t.name);if(p){t.stop=Number(p[3]);t.stop0=Number(p[3]);}}
 state=st;state.settings.account=18170;state.settings.openMax=6;state.settings.riskMin=0.5;state.settings.riskMax=2;return state.trades.length;};
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(W,q)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);
  const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(W+q+': '+e.message));await page.goto(base+'?journal=us'+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await page.waitForTimeout(500);
  const o={};o.n=await page.evaluate(seed);await page.evaluate(async()=>{await persist();setPage('dashboard');renderAll();});await page.waitForTimeout(1500);
  o.calc=await page.evaluate(()=>{const r=totalAccountRisk();return {amount:Math.round(r.amount*100)/100,pct:Math.round(r.pct*1000)/1000,rows:r.rows.length};});
  o.dbg=await page.evaluate(()=>v176Debug());
  o.vis=await page.evaluate(()=>{const p=$('accountRiskDashboard');const v=e=>!!(e&&e.getClientRects().length&&getComputedStyle(e).display!=='none');p.scrollIntoView({block:'start'});
   return {old:v(p.querySelector(':scope > .summary-value')),dupe:v(p.querySelector('#v35OpenUsed')),big:v(p.querySelector('.v176-big')),over:p.scrollWidth>p.clientWidth+1,
    doc:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,tbl:(()=>{const w=p.querySelector('.kr-table-wrap');return w?w.scrollWidth>w.clientWidth+1:null;})()};});
  await page.waitForTimeout(200);await page.screenshot({path:path.join(outDir,'card-'+W+(q?'-off':'')+'.png')}).catch(e=>{o.shotErr=String(e);});
  await ctx.close();return o;};
 R.w1440=await run(1440,'');R.w390=await run(390,'');R.off=await run(1440,'&v176=0');
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

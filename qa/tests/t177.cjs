/* v177 QA — 월간 캘린더 '월간 체크'(행동 패턴 요약) 카드: '가장 좋았던 셋업'·'가장 부진한 셋업' 두 줄 화면에서만 숨김(사용자 12-29 '셋업 기록 안 하니').
   모의 거래(HL 10-30 UTC, 셋업 '돌파'·'키움 자동기록' 2건, 1R 10). 외부 연결 없음.
   (A) HL·미국·국내(?journal=namuh)·Lighter 일지 × 1440·390: 보이는 줄 = 최대 일손실·거래일 평균 실현손익, 셋업 두 줄은 DOM 에 남고 숨김(2)
   (B) 계산 그대로(setupMonthStats 결과 동일), 390·1440 넘침 없음
   (C) ?v177=0 = 네 일지 모두 예전 네 줄 그대로 보임 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}let out;
   switch(b.type){
    case 'clearinghouseState':out={assetPositions:[],marginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},crossMarginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},crossMaintenanceMarginUsed:'0',withdrawable:'1000',time:Date.now()};break;
    case 'userAbstraction':out='default';break;
    case 'spotClearinghouseState':out={balances:[{coin:'USDC',token:0,total:'100',hold:'0',entryNtl:'0'}]};break;
    case 'perpDexs':out=[null];break;
    case 'meta':out={universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]};break;
    case 'metaAndAssetCtxs':out=[{universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]},[{markPx:'100'}]];break;
    case 'spotMetaAndAssetCtxs':out=[{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]];break;
    default:out=[];}
   return J(out);}
  if(u.includes('.supabase.co/'))return J([]);
  return J({message:'not found'},404);};
 class FakeWS{constructor(url){this.url=url;this.readyState=0;setTimeout(()=>{this.readyState=1;this.onopen&&this.onopen({});},30);}send(){}close(){this.readyState=3;setTimeout(()=>this.onclose&&this.onclose({code:1000}),0);}}
 FakeWS.CONNECTING=0;FakeWS.OPEN=1;FakeWS.CLOSING=2;FakeWS.CLOSED=3;window.WebSocket=FakeWS;};
const seed=()=>{const ev=(id,ts,px)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:2,price:px,fee:0,seq:ts/1000,sourceKey:'qa177:'+id};};
 const T=s=>Date.parse('2026-10-30T'+s+':00Z');
 const mk=(id,name,setup,a,b,px0,px1)=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:T(a),name,direction:'long',date:'2026-10-30',stop:null,stop0:null,initialRisk:10,riskR:1,setup,leverage:5,marginMode:'cross',process:'unreviewed',review:'',violations:[],
  entries:[ev(id+'e',T(a),px0)],fills:[ev(id+'f',T(b),px1)],funding:[],images:[],sync:{positionStatus:'CLOSED',executionKeys:[],feeComplete:true,exchangePnlComplete:true}});
 state.trades.push(mk('A1','BTC','돌파','14:00','14:40',100,103),mk('B1','ETH','키움 자동기록','15:00','15:40',100,99));
 calendarMonth='2026-10';selectedCalendarDay=null;setPage('calendar');renderAll();return true;};
const SNAP=()=>{const d=v177Debug();let calc=null;try{calc=setupMonthStats('2026-10').filter(x=>x.rn).map(x=>x.setup+':'+Math.round(x.r*100)/100).sort();}catch(e){calc='err '+e.message;}
 const vals=[...document.querySelectorAll('#calendarInsights .calendar-insight')].filter(e=>!/셋업/.test(e.textContent)).map(e=>e.textContent.trim());
 return {d,calc,vals,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};};
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(W,q,doSeed)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);
  const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(W+q+': '+e.message));await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await page.waitForTimeout(500);
  if(doSeed)await page.evaluate(seed);else await page.evaluate(()=>{setPage('calendar');renderAll();});await page.waitForTimeout(800);
  const o=await page.evaluate(SNAP);await page.evaluate(()=>{const c=document.querySelector('.calendar-month-insights');if(c)c.scrollIntoView({block:'center'});});
  await page.screenshot({path:path.join(outDir,'cal-'+W+(q.replace(/[^a-z0-9]/gi,'')||'hl')+'.png')}).catch(e=>{o.shotErr=String(e);});await ctx.close();return o;};
 for(const [k,q] of [['hl',''],['us','?journal=us'],['namuh','?journal=namuh'],['lighter','?journal=lighter&v181=0']]){
  R[k+'1440']=await run(1440,q,true);R[k+'390']=await run(390,q,true);R[k+'Off1440']=await run(1440,q+(q?'&':'?')+'v177=0',true);R[k+'Off390']=await run(390,q+(q?'&':'?')+'v177=0',true);}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

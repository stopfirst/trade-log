/* v178 QA — 국내 주식(?journal=namuh) 거래 목록 종목 배지: 6자리 코드 앞 2자리('00') → 종목명 앞 2글자, 이름 모르면 코드 끝 2자리.
   모의 거래(2026-10-30, 외부 연결 없음), CSP 그대로(bypassCSP 없음 → 인라인 스크립트 해시도 함께 검사).
   (A) 국내 주식 1440·390: 기록 목록 배지 = 삼성·카카·SK·KO·56(이름 없는 코드)·직접 입력 이름은 예전 그대로, 캘린더 날짜별 거래 배지도 같음, 넘침 없음
   (B) HL·미국·Lighter 일지: 배지 = 이름 앞 2자 대문자(예전 그대로), v178 꺼짐
   (C) ?v178=0 국내 주식 = 예전 배지(코드 앞 2자리) */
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
const seed=(names)=>{if(window.V173N&&V173N.on)Object.assign(V173N.names,{'005930':'삼성전자','035720':'카카오','000660':'SK하이닉스','069500':'KODEX 200'});
 const ev=(id,ts,px)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:2,price:px,fee:0,seq:ts/1000,sourceKey:'qa178:'+id};};
 const T=s=>Date.parse('2026-10-30T'+s+':00Z');
 const mk=(id,name,a,b,px0,px1)=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:T(a),name,direction:'long',date:'2026-10-30',stop:null,stop0:null,initialRisk:10,riskR:1,setup:'돌파',leverage:5,marginMode:'cross',process:'unreviewed',review:'',violations:[],
  entries:[ev(id+'e',T(a),px0)],fills:[ev(id+'f',T(b),px1)],funding:[],images:[],sync:{positionStatus:'CLOSED',executionKeys:[],feeComplete:true,exchangePnlComplete:true}});
 names.forEach((nm,i)=>state.trades.push(mk('Q'+i,nm,String(10+i).padStart(2,'0')+':00',String(10+i).padStart(2,'0')+':30',100,101+i)));
 calendarMonth='2026-10';selectedCalendarDay=null;setPage('records');renderAll();return true;};
const SNAP=()=>{const vis=e=>!!(e&&e.getClientRects().length);
 const rec=[...document.querySelectorAll('.ticker')].filter(vis).map(e=>{const a=e.querySelector('.ticker-avatar'),b=e.querySelector('b');return (b?b.textContent.trim():'?')+'='+(a?a.textContent:'?');}).sort();
 return {rec,dbg:typeof v178Debug==='function'?v178Debug():null,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};};
const CAL=()=>{selectedCalendarDay='2026-10-30';setPage('calendar');renderAll();return true;};
const CALSNAP=()=>[...document.querySelectorAll('#calendarDayDetail .calendar-trade-row')].map(r=>{const a=r.querySelector('.ticker-avatar'),b=r.querySelector('b');return (b?b.textContent.trim():'?')+'='+(a?a.textContent:'?');}).sort();
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const KR=['005930','035720','000660','069500','123456','삼성 직접'],HLN=['BTC','ETH','hype'],USN=['AAPL','NVDA'];
 const run=async(key,W,q,names)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);
  const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(key+': '+e.message));await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await page.waitForTimeout(500);
  await page.evaluate(seed,names);await page.waitForTimeout(900);const o=await page.evaluate(SNAP);o.ver=await page.evaluate(()=>[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v]);
  await page.screenshot({path:path.join(outDir,'rec-'+key+'.png'),fullPage:false}).catch(e=>{o.shotErr=String(e);});
  await page.evaluate(CAL);await page.waitForTimeout(700);o.cal=await page.evaluate(CALSNAP);o.calOver=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
  await ctx.close();return o;};
 R.namuh1440=await run('namuh1440',1440,'?journal=namuh',KR);R.namuh390=await run('namuh390',390,'?journal=namuh',KR);
 R.namuhOff1440=await run('namuhOff1440',1440,'?journal=namuh&v178=0',KR);
 R.hl1440=await run('hl1440',1440,'',HLN);R.hl390=await run('hl390',390,'',HLN);
 R.us1440=await run('us1440',1440,'?journal=us',USN);R.lighter390=await run('lighter390',390,'?journal=lighter&v181=0',HLN);
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

/* v168 QA: 단타 세션 묶음 없애기(사용자 12-25 '단타세션 따로 돼있는거 없애주라'). t121 과 같은 모의 거래(HL 10-31 UTC, 2주, 1R 10).
   켜짐: 캘린더 날짜 상세·복기 오늘 '단타 세션' 카드 없음, '단타' 배지 0, 빈 칸 '단타 n건은 빼고' 줄 없음, 분석 '단타 / 스윙 나눠 보기' 없음, 설정 단타 카드 없음,
         30분 미만 거래(S29·L1·SBIG·REV)도 빈 칸 목록·복기 필요에 그대로(5건 전부), 저장된 세션 메모(state.v121Scalp)·settings.v121Min 지우지 않음(새로고침 뒤도),
         미국 주식 일지도 같음, 360/390/412/1440 넘침 없음. ?v168=0 = v167(카드 있음, S29·L1 빠짐). 모의 데이터만. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 const IV={'1m':6e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'4h':144e5,'1d':864e5,'1w':6048e5};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}let out;
   switch(b.type){
    case 'clearinghouseState':out={assetPositions:[],marginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},crossMarginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},crossMaintenanceMarginUsed:'0',withdrawable:'1000',time:Date.now()};break;
    case 'userAbstraction':out='default';break;
    case 'spotClearinghouseState':out={balances:[{coin:'USDC',token:0,total:'100',hold:'0',entryNtl:'0'}]};break;
    case 'perpDexs':out=[null];break;
    case 'meta':out={universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]};break;
    case 'metaAndAssetCtxs':out=[{universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]},[{markPx:'100'}]];break;
    case 'spotMetaAndAssetCtxs':out=[{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]];break;
    case 'candleSnapshot':{const iv=IV[b.req.interval]||6e4;out=[];let p=100;for(let t=Math.floor(b.req.startTime/iv)*iv,i=0;t<=b.req.endTime&&i<2000;t+=iv,i++){const c=p+Math.sin(i/3)*0.3;out.push({t,T:t+iv-1,s:b.req.coin,i:b.req.interval,o:String(p),c:String(c),h:String(Math.max(p,c)+0.1),l:String(Math.min(p,c)-0.1),v:'10',n:5});p=c;}break;}
    default:out=[];}
   return J(out);}
  return J({message:'not found'},404);};
 class FakeWS{constructor(url){this.url=url;this.readyState=0;setTimeout(()=>{this.readyState=1;this.onopen&&this.onopen({});},30);}send(){}close(){this.readyState=3;setTimeout(()=>this.onclose&&this.onclose({code:1000}),0);}}
 FakeWS.CONNECTING=0;FakeWS.OPEN=1;FakeWS.CLOSING=2;FakeWS.CLOSED=3;window.WebSocket=FakeWS;};
const seed=(us)=>{const MK=us?'us':'hl';const ev=(id,ts,px)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:2,price:px,fee:0,seq:ts/1000,sourceKey:'qa168:'+id};};
 const T=s=>Date.parse('2026-10-30T'+s+':00Z');
 const mk=(id,name,a,b,px0,px1)=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:T(a),name,direction:'long',date:'2026-10-30',stop:null,stop0:null,initialRisk:10,riskR:1,setup:'미분류',leverage:5,marginMode:'cross',process:'unreviewed',review:'',violations:[],
  entries:[ev(id+'e',T(a),px0)],fills:[ev(id+'f',T(b),px1)],funding:[],images:[],sync:{positionStatus:'CLOSED',executionKeys:[],feeComplete:true,exchangePnlComplete:true}});
 state.settings.v92From='2026-10-25';state.settings.v121Min=30;
 state.v121Scalp={[MK]:{'2026-10-30':{memo:'옛 단타 메모',updatedAt:5}}};
 state.trades.push(mk('L31','BTC','14:00','14:31',100,99.5),mk('S29','ETH','15:00','15:29',100,102.5),mk('SBIG','SOL','15:40','15:50',100,92.5),mk('L1','DOGE','16:10','16:30',100,99),mk('REV','AVAX','16:35','16:45',100,101.5));
 if(typeof V121!=='undefined')V121.memo=null;renderAll();return true;};
const SNAP=()=>({gaps:v92Rows().map(x=>x.t.id).filter(id=>['L31','S29','SBIG','L1','REV'].includes(id)).sort(),
 need:state.trades.filter(t=>v111NeedReview(t)).map(t=>t.id).filter(id=>['L31','S29','SBIG','L1','REV'].includes(id)).sort(),
 memo:JSON.stringify(state.v121Scalp||null),min:state.settings.v121Min??null,v121on:typeof V121!=='undefined'?V121.on:null});
const OVER=()=>{const W=document.documentElement.clientWidth;return document.documentElement.scrollWidth>W+1;};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const out={errors:[]};
 const BASE='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(W,q,us)=>{const r={};
  const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await ctx.addInitScript(init);
  const A=await ctx.newPage();A.on('pageerror',e=>out.errors.push(W+q+' '+e.message));A.on('dialog',d=>{out.errors.push(W+' dialog '+d.message());d.dismiss();});
  await A.goto(BASE+'?journal='+(us?'us':'hyperliquid')+q);await A.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await A.waitForTimeout(800);
  await A.evaluate(seed,us);await A.evaluate(()=>persist());await A.waitForTimeout(300);
  r.s=await A.evaluate(SNAP);
  r.dash=await A.evaluate(async()=>{setPage('dashboard');if(typeof v92Mount==='function')v92Mount();await new Promise(r=>setTimeout(r,300));const c=$('v92Dash');return {skip:!!(c&&c.querySelector('.v121-skip')),badges:document.querySelectorAll('.v121-b').length,over:false};});
  r.dash.over=await A.evaluate(OVER);
  r.today=await A.evaluate(async()=>{setPage('weekly');await new Promise(r=>setTimeout(r,400));return {card:!!$('v121Today'),memoInput:!!$('v121MemoToday'),skip:document.querySelectorAll('#page-weekly .v121-skip').length};});
  r.today.over=await A.evaluate(OVER);
  r.cal=await A.evaluate(async()=>{selectedCalendarDay='2026-10-30';setPage('calendar');await new Promise(r=>setTimeout(r,400));const d=$('calendarDayDetail');return {card:!!$('v121Cal'),txt:/단타 세션/.test(d?d.textContent:''),detail:!!d};});
  r.cal.over=await A.evaluate(OVER);
  await A.screenshot({path:path.join(outDir,`cal-${us?'us':'hl'}-${W}${q?'-off':''}.png`)}).catch(e=>{r.shotErr=String(e);});
  r.rec=await A.evaluate(async()=>{setPage('records');await new Promise(r=>setTimeout(r,400));return {badges:[...document.querySelectorAll('#recordList .v121-b')].filter(e=>e.getClientRects().length).length,infoS29:!!(typeof v121Info==='function'&&v121Info(state.trades.find(t=>t.id==='S29')))};});
  r.rec.over=await A.evaluate(OVER);
  r.ana=await A.evaluate(async()=>{setPage('analysis');await new Promise(r=>setTimeout(r,400));return {split:!!$('v121Split')};});
  r.set=await A.evaluate(async()=>{setPage('settings');await new Promise(r=>setTimeout(r,300));try{const b=document.querySelector('#v12SetNav [data-v12-tab="account"]');if(b)b.click();}catch{}await new Promise(r=>setTimeout(r,200));return {card:!!$('v121Set'),input:!!$('v121Min')};});
  r.set.over=await A.evaluate(OVER);
  await A.reload();await A.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await A.waitForTimeout(800);
  r.reload=await A.evaluate(SNAP);r.dbg=await A.evaluate(()=>typeof v168Debug==='function'?v168Debug():null);
  await ctx.close();return r;};
 out.hl1440=await run(1440,'',false);
 out.hl390=await run(390,'',false);
 out.us390=await run(390,'',true);
 out.hl360=await run(360,'',false);
 out.us412=await run(412,'',true);
 out.off=await run(390,'&v168=0',false);
 console.log(JSON.stringify(out));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

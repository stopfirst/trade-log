/* v174·v175 QA — '전체' 화면(cloud/home.html) + 일지 요약(digest) + 1R 합산 기준. 모의 데이터만(외부 연결 없음, 환율·Supabase 모의).
   같은 브라우저: HL 일지(계좌 10,000 · 한도 2% · 오늘 손실 −50 청산 거래 1건 + 열린 거래 1건) → 요약 저장 → 미국 주식 일지(계좌 5,000 · 오늘 +100 청산 1건) → 요약 →
   국내 주식 일지(나무 모의 수집 → 순자산 1,213,369 · 10/30 +8,439) → 요약.
   (A) 요약: 범위·통화·오늘 날짜(일지별 기준: HL UTC · 미국 동부 · KST)·날짜별 손익·열린 포지션·한도 · 'tj-v174-sum:*' 공유 키(접두 없음)
   (B) 1R 합산(v175): 환율 1,400 캐시 → 국내 주식 일지 1R 분모 = 10,000×1400 + 5,000×1400 + 1,213,369 원 · HL 일지 = 같은 합 ÷ 1400 USDC ·
       합산 끄기 → 일지별 분모 · 환율 없음 → 일지별 분모 + 사유 · 오래된 요약(25시간) → 오래됨 표시 · 설정 상자 · ?v175=0 → 일지별
   (C) home.html(1440·390): 카드 4개(Lighter 요약 없음 안내)·원화 합계(오늘 = −50×1400 + 100×1400)·합산 하루 한도 줄·카드 누르면 그 일지·넘침 없음
   (D) '전체' 버튼: 일지 버튼 맨 앞 · ?v174=0 숨김 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),home=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?home:html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const LOG=window.__qa={fx:0,dig:0};const now=Date.now(),D='2026-10-30',A='0123456789abcdef';
 const snap={version:1,journalVersion:1,source:'namuh',executionImport:false,account:A,orderDate:D,asOf:now-3600e3,
  orders:[{key:D+':005930:0000000101',orderDate:D,orderId:'0000000101',symbol:'005930',name:'삼성전자',side:'매수',currency:'KRW',orderQuantity:'10',reportedQuantity:'10',reportedPrice:'70000',remaining:'0',status:'체결',reportedTime:null},
   {key:D+':005930:0000000102',orderDate:D,orderId:'0000000102',symbol:'005930',name:'삼성전자',side:'매도',currency:'KRW',orderQuantity:'10',reportedQuantity:'10',reportedPrice:'71000',remaining:'0',status:'체결',reportedTime:null}],
  realized:{rows:[{date:D,symbol:'005930',name:'삼성전자',currency:'KRW',quantity:'10',averageBuyPrice:'70000',averageSellPrice:'71000',reportedNet:'8439',commission:'141',tax:'1420'}],reportedTotal:'8439',currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date'},
  positions:[],summary:{currency:'KRW',reportedSecuritiesValue:'0',netAsset:'1213369',cash:{apiId:'balance',currency:'KRW',d0:'1213369',d2:'1213369'}},warnings:[]};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com')){LOG.fx++;if(window.__noFx)return J('{"data":[]}',500);return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});}
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[{"name":"ETH","szDecimals":4,"maxLeverage":25}]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[{"name":"ETH","szDecimals":4,"maxLeverage":25}]},[{"markPx":"2300"}]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[{"name":"USDC","index":0,"szDecimals":8}]},[]]');return J('[]');}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J({registered:true,snapshot_count:1,latest_date:D});
   if(p.startsWith('/rest/v1/nh_snapshots')){if(/select=[^&]*snapshot/.test(p))return J([{order_date:D,as_of:snap.asOf,snapshot:snap}]);return J([{order_date:D,as_of:snap.asOf}]);}
   if(p.startsWith('/rest/v1/journal_digest')){LOG.dig++;return J([]);}
   return J('[]');}
  return J('{"message":"nf"}',404);};
};
const vis=sel=>{const el=typeof sel==='string'?document.querySelector(sel):sel;return !!(el&&el.getClientRects().length&&getComputedStyle(el).display!=='none'&&(el.offsetWidth||el.offsetHeight));};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
/* 오늘(그 일지 날짜) 청산 거래 + 열린 거래 */
const seed=([acct,pnl,open])=>{const md=marketNow().date,ts=Date.parse(md+'T'+(HL?'01:00:00Z':'14:00:00Z'));const ev=(id,t,sh,px)=>{const d=new Date(t).toISOString();return {id,date:md,time:d.slice(11,19),timestamp:t,shares:sh,price:px,fee:0,seq:t/1000};};
 const mk=(id,nm,sh,p0,p1,closed)=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:ts,name:nm,direction:'long',date:md,stop:p0-5,stop0:p0-5,initialRisk:sh*5,riskR:1,setup:'미분류',leverage:HL?5:null,marginMode:HL?'isolated':'unknown',process:'unreviewed',review:'',violations:[],
  entries:[ev(id+'e',ts,sh,p0)],fills:closed?[ev(id+'f',ts+36e5,sh,p1)]:[],funding:[],images:[]});
 state.trades=[mk('c1','AAA',10,100,100+pnl/10,true)].concat(open?[mk('o1','BBB',2,50,0,false)]:[]);Object.assign(state.settings,{account:acct,limD:2,limW:5});};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const ctx=await browser.newContext({viewport:{width:1440,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);
 const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push('p: '+e.message));const E=(f,a)=>page.evaluate(f,a);
 const boot=async()=>{await page.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await page.evaluate(`window.__vis=${vis.toString()}`);await page.waitForTimeout(300);};
 await page.goto(base+'?journal=hyperliquid');await boot();
 R.hlSw=await E(()=>[...document.querySelectorAll('.journal-switch button')].filter(b=>window.__vis(b)).map(b=>b.dataset.journal));
 await E(seed,[10000,-50,true]);await E(async()=>{await persist();renderAll();});await page.waitForTimeout(400);
 R.hlD=await E(()=>{const d=v174Test.save(true);return {scope:d.scope,cur:d.cur,tz:d.tz,today:d.today,acct:d.acct,day:d.days[d.today],openN:d.openN,lim0:d.lim[0]&&{limit:d.lim[0].limit,sum:d.lim[0].sum,budget:d.lim[0].budget},recent:d.recent.length,bytes:JSON.stringify(d).length};});
 await page.goto(base+'?journal=us');await boot();await E(seed,[5000,100,false]);await E(async()=>{await persist();renderAll();});await page.waitForTimeout(400);
 R.usD=await E(()=>{const d=v174Test.save(true);return {scope:d.scope,cur:d.cur,tz:d.tz,today:d.today,acct:d.acct,day:d.days[d.today],d1030:d.days['2026-10-30'],openN:d.openN};});
 await page.goto(base+'?journal=namuh');await boot();await E(login);await E(async()=>{kwcLastRun=0;await kwcSync(true);});await page.waitForTimeout(500);
 R.nhD=await E(()=>{const d=v174Test.save(true);return {scope:d.scope,cur:d.cur,tz:d.tz,today:d.today,acct:d.acct,d1030:d.days['2026-10-30'],keys:Object.keys(localStorage).filter(k=>/tj-v174-sum/.test(k)).sort()};});
 /* (B) 합산 */
 R.poolNoFx=await E(()=>{localStorage.removeItem('tj-v175-fx');const p=v175Test.pool();return {use:p.use,reason:p.reason,risk:v175RiskBasis()};});
 R.fxLoad=await E(async()=>{const o=await v175Test.fx(true);return o&&o.rate;});
 R.pool=await E(()=>{const p=v175Test.pool();return {use:p.use,value:p.value,krw:p.krw,parts:p.parts.map(x=>x.scope+':'+x.acct),stale:p.stale,risk:v175RiskBasis(),basis:acctBasis()};});
 await E(()=>{setPage('settings');renderAll();});await page.waitForTimeout(500);
 R.box=await E(()=>{const b=$('v175Box');return {has:!!b,txt:b?b.textContent.replace(/\s+/g,' ').slice(0,300):''};});
 R.poolOff=await E(()=>{v175Test.cfg({on:false});const r={use:v175Test.pool().use,risk:v175RiskBasis()};v175Test.cfg({on:true});return r;});
 R.stale=await E(()=>{const k='tj-v174-sum:US',d=JSON.parse(localStorage.getItem(k));const keep=JSON.stringify(d);d.at=Date.now()-25*3600e3;localStorage.setItem(k,JSON.stringify(d));const p=v175Test.pool();localStorage.setItem(k,keep);return {use:p.use,stale:p.stale};});
 await page.goto(base+'?journal=hyperliquid');await boot();
 R.hlPool=await E(()=>{const p=v175Test.pool();return {use:p.use,value:p.value,risk:v175RiskBasis(),basis:acctBasis()};});
 /* v175: HL 진입 전 점검 역산 계산기(v23) 수량도 합산 1R(1% × 15,866.69 ÷ 50 = 3.1733), 안내 줄은 대화상자 본문 안 */
 R.v23=await E(async()=>{try{openNew();}catch{}await new Promise(r=>setTimeout(r,400));const f=$('v13PreForm');if(!f||!$('v13PreDialog').open)return {open:false};f.elements.sym.value='ETH';f.elements.entry.value='2300';f.elements.stop.value='2250';f.elements.risk.value='1';
 f.dispatchEvent(new Event('input',{bubbles:true}));try{v13Render();}catch{}await new Promise(r=>setTimeout(r,300));const t=$('v13PreDialog').innerText;const o={qty:(t.match(/수량\n[^\n]*\n([\d.]+)/)||[])[1]||null,stop:(t.match(/손절가 도달 시\n([^\n]*)/)||[])[1]||null,note:!!($('v175V13')&&$('v175V13').closest('.dialog-content'))};document.querySelectorAll('dialog[open]').forEach(d=>d.close());return o;});
 await page.goto(base+'?journal=hyperliquid&v175=0');await boot();R.off175=await E(()=>({risk:v175RiskBasis(),basis:acctBasis()}));R.v23off=await E(async()=>{try{openNew();}catch{}await new Promise(r=>setTimeout(r,400));const f=$('v13PreForm');if(!f||!$('v13PreDialog').open)return {open:false};f.elements.sym.value='ETH';f.elements.entry.value='2300';f.elements.stop.value='2250';f.elements.risk.value='1';
 f.dispatchEvent(new Event('input',{bubbles:true}));try{v13Render();}catch{}await new Promise(r=>setTimeout(r,300));const t=$('v13PreDialog').innerText;const o={qty:(t.match(/수량\n[^\n]*\n([\d.]+)/)||[])[1]||null,stop:(t.match(/손절가 도달 시\n([^\n]*)/)||[])[1]||null,note:!!($('v175V13')&&$('v175V13').closest('.dialog-content'))};document.querySelectorAll('dialog[open]').forEach(d=>d.close());return o;});
 await page.goto(base+'?journal=hyperliquid&v174=0');await boot();R.off174=await E(()=>({all:window.__vis(document.querySelector('[data-journal="all"]'))}));
 /* (C) home */
 for(const W of [1440,390]){const M=W<500;const c2=M?await browser.newContext({viewport:{width:W,height:844},isMobile:true,hasTouch:true,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'}):null;
  let pg=page;if(c2){await c2.addInitScript(init);pg=await c2.newPage();pg.on('pageerror',e=>R.errors.push('h390: '+e.message));
   const st=await E(()=>{const o={};for(const k of Object.keys(localStorage))if(/^tj-v17[45]/.test(k))o[k]=localStorage.getItem(k);return o;});await pg.goto(base+'home.html?v200unit=0');await pg.evaluate(o=>{for(const k in o)localStorage.setItem(k,o[k]);},st);}
  await pg.goto(base+'home.html?v200unit=0');await pg.waitForTimeout(1500);
  const h=await pg.evaluate(()=>{const d=homeDebug();const tot=document.getElementById('total');return {cards:d.cards.map(c=>c.none?c.scope+':none':c.scope+':'+c.t+':'+c.acct),local:d.local,fx:d.fx&&d.fx.rate,
   total:tot&&!tot.hidden?tot.innerText.replace(/\s+/g,' ').slice(0,400):'',n:document.querySelectorAll('#cards .card').length,docScroll:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,
   over:[...document.querySelectorAll('.card,.cell')].filter(e=>e.scrollWidth>e.clientWidth+1).length,title:document.title,nav:[...document.querySelectorAll('#sw a')].map(a=>a.textContent)};});
  R['home'+W]=h;await pg.screenshot({path:path.join(outDir,'home-'+W+'.png'),fullPage:true}).catch(e=>{R.shotErr=String(e);});
  if(!M){await Promise.all([pg.waitForNavigation(),pg.click('#cards a[data-j="namuh"]')]);await pg.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});R.clicked=await pg.evaluate(()=>({j:new URL(location.href).searchParams.get('journal'),scope:cloudScope()}));}
  if(c2)await c2.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

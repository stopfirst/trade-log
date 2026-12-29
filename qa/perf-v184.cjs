/* v184 모바일 속도 측정(CI 대상 아님, 수동): node qa/perf-v184.cjs <index.html> <라벨> [cpu=4] [trades=850] [query=]
   모의 데이터만(가짜 주소·가짜 체결, 외부 연결 없음 — fetch 모의 + 모의 클라우드 binding). 실계정·Supabase·HL 호출 없음.
   기기: 412×915 모바일(isMobile·hasTouch·DPR 2), CPU 스로틀(기본 4x).
   시드: HL 일지 거래 N건(대부분 종료·복기 안 함 → '복기 대기' 많음, 6시간 간격) + 로그인 상태(모의 클라우드 journal_cloud·journal_cas) +
         서버 중단 상태(risk_state·위반 213건) + HL 포지션(xyz dex 2개).
   매 반복: 다른 기기가 바꾼 것처럼 클라우드 revision +1(거래 한 건 글 수정) → 앱이 받기·3방향 병합을 실제로 수행.
   측정: ready(이동 → journalReady 다음 프레임) · 첫 20초 긴 작업(≥50ms) 개수·합·최대 · 탭 전환(누름 → 두 프레임: 기록·캘린더·복기·대시보드)
         · 스크롤(대시보드·기록 끝까지 16px×N 단계, 프레임 간격 p95·50ms 넘는 프레임 수) · renderAll · 대기 20초 타이머 실행·요청 수 · DOM 수. */
const pw=require('playwright-core');const fs=require('fs'),http=require('http'),path=require('path'),os=require('os');
const [,,htmlPath,label='x',cpuArg='4',nArg='850',q='']=process.argv;const CPU=+cpuArg,N=+nArg;const REP=+(process.env.REP||1);
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((rq,r)=>{if(rq.url.startsWith('/__cloud')){let b='';rq.on('data',c=>b+=c);rq.on('end',()=>{let o={};try{o=JSON.parse(b);}catch{}const out=JSON.stringify(cloud(o));r.writeHead(200,{'Content-Type':'application/json'});r.end(out);});return;}
 r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const A='0x'+'1'.repeat(40),PRJ='https://qaperf000000000000.supabase.co',UID='11111111-2222-3333-4444-555555555555';
const C={rev:0,payload:null,calls:{},cas:0,fulls:0};
function cloud(req){const u=new URL(req.url),p=u.pathname;C.calls[p]=(C.calls[p]||0)+1;
 if(p==='/rest/v1/journal_cloud'){if(/payload/.test(u.search)&&!/payload->/.test(decodeURIComponent(u.search))){C.fulls++;return C.rev?[{revision:C.rev,payload:C.payload,updated_at:new Date().toISOString()}]:[];}
  if(/v126/.test(decodeURIComponent(u.search)))return C.rev?[{revision:C.rev,v126:(C.payload&&C.payload.settings&&C.payload.settings.v126)||null}]:[];
  return C.rev?[{revision:C.rev,updated_at:new Date().toISOString()}]:[];}
 if(p==='/rest/v1/rpc/journal_cas'){const b=req.body||{};if(b.p_expected_revision!==C.rev)return null;C.rev++;C.payload=b.p_payload;C.cas++;return C.rev;}
 if(p==='/auth/v1/token')return {access_token:'tokP',refresh_token:'rP',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user:{id:UID,email:'qa@example.com'}};
 if(p==='/rest/v1/rpc/hl_status')return {address:A,max_fill_id:0,max_funding_id:0,fills_count:0,funding_count:0,cron_active:true,last_ok_at:new Date().toISOString()};
 if(p==='/rest/v1/risk_state'){const now=Date.now();return [{market:'hl',status:{stopped:true,stops:[{id:'HL:monthr:x',rule:'month',label:'월간 실현 −10% (마감 판정)',from:now-11*864e5,until:now+40*3600e3,untilText:'01/01(금) 09:00 KST',active:true,reason:'월간 실현 −10.35%'}],riskStart:{date:'2026-10-26',day:'2026-10-26',at:now-60*864e5},config:{rulesVersion:'v1.6'}},updated_at:new Date(now-60e3).toISOString()}];}
 if(p==='/rest/v1/risk_events'){const now=Date.now();return Array.from({length:213},(_,i)=>({market:'hl',ref:'HL:viol:hl:'+i,kind:'violation',rule:'month',at:new Date(now-i*3600e3).toISOString(),detail:{symbol:'BTC',key:'hl:'+i,tid:i,t:now-i*3600e3,stopId:'HL:monthr:x',until:now+40*3600e3,label:'x'}}));}
 if(p.startsWith('/rest/v1/rpc/'))return null;
 return [];}
const init=([A])=>{
 const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 const REQ=window.__req={};const hostOf=u=>{try{return new URL(u,location.href).host;}catch{return '?';}};
 const pos=(coin,szi,px)=>({type:'oneWay',position:{coin,szi:String(szi),entryPx:String(px),positionValue:String(Math.abs(szi)*px),unrealizedPnl:'0',returnOnEquity:'0',liquidationPx:null,leverage:{type:'isolated',value:5},marginUsed:'10'}});
 const ch=(list)=>({assetPositions:list,marginSummary:{accountValue:'10000',totalNtlPos:'0',totalRawUsd:'10000',totalMarginUsed:'0'},crossMarginSummary:{accountValue:'10000',totalNtlPos:'0',totalRawUsd:'10000',totalMarginUsed:'0'},crossMaintenanceMarginUsed:'0',withdrawable:'10000',time:Date.now()});
 const __f0=window.fetch.bind(window);
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);const h=hostOf(u);REQ[h]=(REQ[h]||0)+1;
  if(u.includes('.supabase.co/')){let body=null;try{body=o.body?JSON.parse(o.body):null;}catch{}return __f0('/__cloud',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:u,method:o.method||'GET',body})});}
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   switch(b.type){case 'clearinghouseState':return J(b.dex==='xyz'?ch([pos('xyz:SNDK',-3,90),pos('xyz:RKLB',-10,60)]):ch([]));
    case 'userAbstraction':return J('unifiedAccount');case 'spotClearinghouseState':return J({balances:[{coin:'USDC',token:0,total:'10000',hold:'0',entryNtl:'0'}]});
    case 'spotMetaAndAssetCtxs':return J([{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]]);case 'perpDexs':return J([null,{name:'xyz'}]);
    case 'meta':return J({universe:[{name:'ETH',szDecimals:4,maxLeverage:25},{name:'BTC',szDecimals:5,maxLeverage:40},{name:'SOL',szDecimals:2,maxLeverage:20}]});
    case 'metaAndAssetCtxs':return J([{universe:[{name:'ETH',szDecimals:4,maxLeverage:25},{name:'BTC',szDecimals:5,maxLeverage:40},{name:'SOL',szDecimals:2,maxLeverage:20}],collateralToken:0},[{markPx:'100',midPx:'100',funding:'0'},{markPx:'100',midPx:'100',funding:'0'},{markPx:'100',midPx:'100',funding:'0'}]]);
    case 'allMids':return J({ETH:'100',BTC:'100',SOL:'100'});
    case 'candleSnapshot':{const r=b.req||{};const iv=3600e3;const out=[];for(let t=Math.floor((r.startTime||Date.now()-864e5)/iv)*iv;t<=(r.endTime||Date.now())&&out.length<500;t+=iv)out.push({t,T:t+iv-1,o:'100',h:'101',l:'99',c:'100.5',v:'10',n:5,s:r.coin,i:r.interval});return J(out);}
    default:return J([]);}}
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  return J({message:'qa offline'},404);};
 try{window.WebSocket=class{constructor(){this.readyState=3;setTimeout(()=>{try{this.onclose&&this.onclose({});}catch{}},10);}send(){}close(){}addEventListener(){}removeEventListener(){}};}catch{}
 const S=window.__inst={fires:0};const _si=window.setInterval,_st=window.setTimeout;
 window.setInterval=function(fn,ms,...a){return _si.call(window,function(){S.fires++;return typeof fn==='function'?fn.apply(this,arguments):undefined;},ms,...a);};
 window.setTimeout=function(fn,ms,...a){return _st.call(window,function(){S.fires++;return typeof fn==='function'?fn.apply(this,arguments):undefined;},ms,...a);};
 window.__lt=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt.push([Math.round(e.startTime),Math.round(e.duration)]);}).observe({type:'longtask',buffered:true});}catch{}
 let rv;Object.defineProperty(window,'journalReady',{configurable:true,get(){return rv;},set(v){rv=v;if(v&&!window.__readyAt){window.__readyAt=performance.now();requestAnimationFrame(()=>{window.__frameAt=performance.now();});}}});
};
const seed=async([N,PRJ,UID])=>{const now=Date.now(),D=Date.parse(new Date(now-86400000).toISOString().slice(0,10)+'T00:00:00Z');
 const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.12,seq:ts/1000,...(fill?{fillId:fill,sourceKey:'hyperliquid:abc:'+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'}:{})};};
 const mk=(i)=>{const t0=D-i*6*3600e3;const px=100+(i%7)-3;return normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'p'+i,at:t0,name:['ETH','BTC','SOL','xyz:INTC'][i%4],direction:i%3?'long':'short',date:new Date(t0).toISOString().slice(0,10),stop:90,stop0:90,initialRisk:100,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',entryComment:i%2?'진입 코멘트 '+i:'',oneLine:i%5?'':'한줄 '+i,violations:[],entries:[ev('p'+i+'e0',t0,10,100,'e'+i),ev('p'+i+'e1',t0+600e3,5,101,'e2'+i)],fills:i<1?[]:[ev('p'+i+'f0',t0+3600e3,15,px,'f'+i)],funding:i%4?[]:[{id:'fd'+i,date:new Date(t0+1800e3).toISOString().slice(0,10),time:new Date(t0+1800e3).toISOString().slice(11,19),amount:-0.3,seq:(t0+1800e3)/1000}],images:[]});};
 Object.assign(state.settings,{account:10000,limD:2,limW:6,limM:10,v64Rules:{at:1,from:'2026-10-28',prev:{}},v82Rules:{at:1,from:'2026-10-30',prev:{}}});state.trades=Array.from({length:N},(_,i)=>mk(i));await persist();
 localStorage.setItem('tj:supabase-config-v1',JSON.stringify({url:PRJ,key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'}));localStorage.setItem('tj:v14-keep-login','1');
 localStorage.setItem('tj:supabase-session-v1',JSON.stringify({project:PRJ,access_token:'tokP',refresh_token:'rP',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:UID,email:'qa@example.com'}}));
 return {n:state.trades.length};};
const frames=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now())))));
const scroll=(p,sel)=>p.evaluate(async sel=>{const el=sel?document.querySelector(sel):null;const tgt=el||document.scrollingElement;const dt=[];let last=performance.now();let run=true;
  const tick=t=>{dt.push(t-last);last=t;if(run)requestAnimationFrame(tick);};requestAnimationFrame(tick);
  window.scrollTo(0,0);const max=Math.min(12000,tgt.scrollHeight-innerHeight);for(let y=0;y<max;y+=120){window.scrollTo(0,y);await new Promise(r=>requestAnimationFrame(r));}
  run=false;await new Promise(r=>setTimeout(r,50));window.scrollTo(0,0);dt.sort((a,b)=>a-b);return {frames:dt.length,p95:Math.round(dt[Math.floor(dt.length*0.95)]||0),max:Math.round(dt[dt.length-1]||0),jank:dt.filter(x=>x>50).length,h:Math.round(tgt.scrollHeight)};},sel);
(async()=>{
 const ud=fs.mkdtempSync(path.join(os.tmpdir(),'p184-'));
 const ctx=await pw.chromium.launchPersistentContext(ud,{executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--font-render-hinting=none'],viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});
 await ctx.addInitScript(init,[A]);
 const URL0='http://127.0.0.1:'+srv.address().port+'/index.html?journal=hyperliquid'+(q?'&'+q:'');
 let page=ctx.pages()[0]||await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(URL0);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:120000});const seeded=await page.evaluate(seed,[N,PRJ,UID]);
 /* 첫 올리기(클라우드 = 이 기기와 같게) */
 await page.goto(URL0);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:120000});for(let i=0;i<60&&!C.rev;i++)await page.waitForTimeout(1000);
 await page.waitForTimeout(3000);seeded.cloudRev=C.rev;
 const runs=[];
 for(let k=0;k<REP;k++){
  await page.close();await new Promise(r=>setTimeout(r,500));
  /* 다른 기기 수정: revision +1 */
  if(C.payload&&Array.isArray(C.payload.trades)&&C.payload.trades.length){const t=C.payload.trades[5];t.entryComment='PC 수정 '+k;t.updatedAt=Date.now();C.payload.updatedAt=Date.now();C.rev++;}
  page=await ctx.newPage();page.on('pageerror',e=>errs.push(e.message));const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:CPU});
  const f0=C.fulls;
  if(process.env.PROF==='boot'){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:300});await cdp.send('Profiler.start');}
  await page.goto(URL0,{waitUntil:'commit'});await page.waitForFunction(()=>window.journalReady===true&&window.__frameAt,null,{timeout:180000,polling:50});
  const r={};r.ready=await page.evaluate(()=>Math.round(window.__frameAt));
  await page.waitForTimeout(Math.max(500,20000-r.ready));
  if(process.env.PROF==='boot'){const pr=(await cdp.send('Profiler.stop')).profile;const dt={};pr.samples.forEach((id,i)=>{dt[id]=(dt[id]||0)+(pr.timeDeltas[i]||0);});const self={};pr.nodes.forEach(n=>{const kk=(n.callFrame.functionName||'(anon)')+':'+n.callFrame.lineNumber;self[kk]=(self[kk]||0)+(dt[n.id]||0)/1000;});
   const incl={};const nodeBy={};pr.nodes.forEach(n=>nodeBy[n.id]=n);const tot=id=>{const n=nodeBy[id];let t=dt[id]||0;for(const c of n.children||[])t+=tot(c);const kk=(n.callFrame.functionName||'(anon)')+':'+n.callFrame.lineNumber;incl[kk]=(incl[kk]||0)+t/1000;return t;};tot(pr.nodes[0].id);
   console.log(JSON.stringify({self:Object.entries(self).filter(e=>!/idle|program|garbage/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,50).map(([kk,v])=>kk+' '+v.toFixed(0)),incl:Object.entries(incl).filter(e=>!/idle|program|garbage|root/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,120).map(([kk,v])=>kk+' '+v.toFixed(0)),lt:await page.evaluate(()=>__lt)},null,1));process.exit(0);}
  Object.assign(r,await page.evaluate(()=>{const lt=window.__lt.filter(x=>x[0]<20000);return {ltN:lt.length,ltSum:lt.reduce((a,x)=>a+x[1],0),ltMax:lt.reduce((a,x)=>Math.max(a,x[1]),0),trades:state.trades.length,dom:document.getElementsByTagName('*').length};}));
  r.synced=C.fulls>f0;
  r.scrollDash=await scroll(page,null);
  const tab=async pg=>{const a=await page.evaluate(()=>performance.now());await page.evaluate(pg=>{const b=document.querySelector('.nav button[data-page="'+pg+'"]')||document.querySelector('[data-page="'+pg+'"]');if(b)b.click();},pg);const b=await frames(page);return Math.round(b-a);};
  r.tabRecords=await tab('records');await page.waitForTimeout(800);r.scrollRecords=await scroll(page,null);
  r.tabCalendar=await tab('calendar');await page.waitForTimeout(800);
  r.tabWeekly=await tab('weekly');await page.waitForTimeout(800);
  r.tabDash=await tab('dashboard');await page.waitForTimeout(800);
  Object.assign(r,await page.evaluate(()=>{const t=performance.now();renderAll();return {renderAll:Math.round(performance.now()-t)};}));
  const i0=await page.evaluate(()=>({f:__inst.fires,req:Object.values(__req).reduce((a,b)=>a+b,0),lt:__lt.length,ls:__lt.reduce((a,x)=>a+x[1],0)}));
  if(process.env.PROF==='idle'){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:300});await cdp.send('Profiler.start');}
  await page.waitForTimeout(20000);
  if(process.env.PROF==='idle'){const pr=(await cdp.send('Profiler.stop')).profile;const dt={};pr.samples.forEach((id,i)=>{dt[id]=(dt[id]||0)+(pr.timeDeltas[i]||0);});const self={};pr.nodes.forEach(n=>{const kk=(n.callFrame.functionName||'(anon)')+':'+n.callFrame.lineNumber;self[kk]=(self[kk]||0)+(dt[n.id]||0)/1000;});
   const incl={};const nodeBy={};pr.nodes.forEach(n=>nodeBy[n.id]=n);const tot=id=>{const n=nodeBy[id];let t=dt[id]||0;for(const c of n.children||[])t+=tot(c);const kk=(n.callFrame.functionName||'(anon)')+':'+n.callFrame.lineNumber;incl[kk]=(incl[kk]||0)+t/1000;return t;};tot(pr.nodes[0].id);
   console.log(JSON.stringify({self:Object.entries(self).filter(e=>!/idle|program|garbage/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,50).map(([kk,v])=>kk+' '+v.toFixed(0)),incl:Object.entries(incl).filter(e=>!/idle|program|garbage|root/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,150).map(([kk,v])=>kk+' '+v.toFixed(0))},null,1));process.exit(0);}
  Object.assign(r,await page.evaluate(i0=>({fires20:__inst.fires-i0.f,req20:Object.values(__req).reduce((a,b)=>a+b,0)-i0.req,lt20:__lt.length-i0.lt,ltSum20:__lt.reduce((a,x)=>a+x[1],0)-i0.ls,reqHosts:{...__req}}),i0));
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
  runs.push(r);console.error(label,k,JSON.stringify(r));
 }
 console.log(JSON.stringify({label,CPU,N,q,seeded,runs,errs:errs.slice(0,8),cloudCalls:C.calls},null,1));
 await ctx.close();srv.close();fs.rmSync(ud,{recursive:true,force:true});process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});

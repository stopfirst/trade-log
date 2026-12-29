/* v161 속도 측정(CI 대상 아님, 수동): node qa/perf-v161.cjs <index.html> <라벨> [width=1440] [cpu=1] [query=]
   모의 데이터만(가짜 주소·가짜 체결, 외부 연결 없음 — fetch 모의). 실계정·Supabase 없음.
   시드: HL 일지 거래 900건(6시간 간격, 체결·추가 진입 포함) → 새 출발(v126Start, 100일 전 기준)로 보관함 ~500 + 활성 ~400.
   측정: (1) 첫 화면(이동 시작 → journalReady → 다음 프레임) (2) 일지 전환 HL→미국→HL(누름 → 새 화면 준비)
         (3) 거래 기록 열기(누름 → 두 프레임) (4) 거래 상세 열기(줄 누름 → 대화상자 열림 + 두 프레임)
         (5) 저장(persist) · 다시 그리기(renderAll) (6) 첫 15초 긴 작업(≥50ms) 개수·합·최대
         (7) 대기 30초 동안 setInterval 활성 수·타이머 실행 수·MutationObserver 수·리스너 수·요청 수(호스트별) */
const pw=require('playwright-core');const fs=require('fs'),http=require('http'),path=require('path'),os=require('os');
const [,,htmlPath,label='x',wArg='1440',cpuArg='1',q='']=process.argv;const WIDTH=+wArg,CPU=+cpuArg;const REP=+(process.env.REP||3);
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((rq,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 const REQ=window.__req={};const hostOf=u=>{try{return new URL(u,location.href).host;}catch{return '?';}};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);const h=hostOf(u);REQ[h]=(REQ[h]||0)+1;
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   switch(b.type){case 'clearinghouseState':return J({assetPositions:[],marginSummary:{accountValue:'10000',totalNtlPos:'0',totalRawUsd:'10000',totalMarginUsed:'0'},crossMarginSummary:{accountValue:'10000',totalNtlPos:'0',totalRawUsd:'10000',totalMarginUsed:'0'},crossMaintenanceMarginUsed:'0',withdrawable:'10000',time:Date.now()});
    case 'userAbstraction':return J('default');case 'spotClearinghouseState':return J({balances:[{coin:'USDC',token:0,total:'0',hold:'0',entryNtl:'0'}]});
    case 'spotMetaAndAssetCtxs':return J([{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]]);case 'perpDexs':return J([null]);
    case 'meta':return J({universe:[{name:'ETH',szDecimals:4,maxLeverage:25},{name:'BTC',szDecimals:5,maxLeverage:40},{name:'SOL',szDecimals:2,maxLeverage:20}]});
    case 'metaAndAssetCtxs':return J([{universe:[{name:'ETH',szDecimals:4,maxLeverage:25},{name:'BTC',szDecimals:5,maxLeverage:40},{name:'SOL',szDecimals:2,maxLeverage:20}]},[{markPx:'100',midPx:'100',funding:'0'},{markPx:'100',midPx:'100',funding:'0'},{markPx:'100',midPx:'100',funding:'0'}]]);
    case 'allMids':return J({ETH:'100',BTC:'100',SOL:'100'});
    case 'candleSnapshot':{const r=b.req||{};const iv=3600e3;const out=[];for(let t=Math.floor((r.startTime||Date.now()-864e5)/iv)*iv;t<=(r.endTime||Date.now())&&out.length<500;t+=iv)out.push({t,T:t+iv-1,o:'100',h:'101',l:'99',c:'100.5',v:'10',n:5,s:r.coin,i:r.interval});return J(out);}
    default:return J([]);}}
  return J({message:'qa offline'},404);};
 try{window.WebSocket=class{constructor(){this.readyState=3;setTimeout(()=>{try{this.onclose&&this.onclose({});}catch{}},10);}send(){}close(){}addEventListener(){}removeEventListener(){}};}catch{}
 /* 타이머·옵저버·리스너 계측 */
 const S=window.__inst={iv:new Map(),ivMade:0,toMade:0,fires:0,mo:0,moLive:0,ls:0,raf:0};
 const _si=window.setInterval,_ci=window.clearInterval,_st=window.setTimeout,_raf=window.requestAnimationFrame;
 window.setInterval=function(fn,ms,...a){S.ivMade++;const st=(new Error().stack||'').split('\n').slice(2,7).map(x=>x.trim().replace(/^at /,'').replace(/\(?http[^)]*index\.html[^:]*:/,'@').replace(/\)$/,'')).filter(x=>!/^W\.|setInterval/.test(x)).slice(0,2).join(' < ');const id=_si.call(window,function(){S.fires++;return typeof fn==='function'?fn.apply(this,arguments):undefined;},ms,...a);S.iv.set(id,{ms,st});return id;};
 window.clearInterval=function(id){S.iv.delete(id);return _ci.call(window,id);};
 window.setTimeout=function(fn,ms,...a){S.toMade++;return _st.call(window,function(){S.fires++;return typeof fn==='function'?fn.apply(this,arguments):undefined;},ms,...a);};
 window.requestAnimationFrame=function(fn){S.raf++;return _raf.call(window,fn);};
 const _MO=window.MutationObserver;window.MutationObserver=class extends _MO{constructor(cb){super(cb);S.mo++;}observe(...a){S.moLive++;return super.observe(...a);}disconnect(){S.moLive--;return super.disconnect();}};
 const _ael=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(...a){S.ls++;return _ael.apply(this,a);};
 window.__lt=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt.push([Math.round(e.startTime),Math.round(e.duration)]);}).observe({type:'longtask',buffered:true});}catch{}
 let rv;Object.defineProperty(window,'journalReady',{configurable:true,get(){return rv;},set(v){rv=v;if(v&&!window.__readyAt){window.__readyAt=performance.now();requestAnimationFrame(()=>{window.__frameAt=performance.now();});}}});
};
const seed=async()=>{const now=Date.now(),D=Date.parse(new Date(now-86400000).toISOString().slice(0,10)+'T00:00:00Z');
 const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.12,seq:ts/1000,...(fill?{fillId:fill,sourceKey:'hyperliquid:abc:'+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'}:{})};};
 const mk=(i)=>{const t0=D-i*6*3600e3;const px=100+(i%7)-3;return normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'p'+i,at:t0,name:['ETH','BTC','SOL','xyz:INTC'][i%4],direction:i%3?'long':'short',date:new Date(t0).toISOString().slice(0,10),stop:90,stop0:90,initialRisk:100,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'compliant',review:'메모 '+i,entryComment:i%2?'진입 코멘트 '+i:'',oneLine:i%5?'':'한줄 '+i,lossType:px<100&&i%3?'B':null,violations:[],entries:[ev('p'+i+'e0',t0,10,100,'e'+i),ev('p'+i+'e1',t0+600e3,5,101,'e2'+i)],fills:i<2?[]:[ev('p'+i+'f0',t0+3600e3,15,px,'f'+i)],funding:i%4?[]:[{id:'fd'+i,date:new Date(t0+1800e3).toISOString().slice(0,10),time:new Date(t0+1800e3).toISOString().slice(11,19),amount:-0.3,seq:(t0+1800e3)/1000}],images:[]});};
 Object.assign(state.settings,{account:10000,limD:2,limW:6,limM:10,v64Rules:{at:1,from:'2026-10-28',prev:{}},v82Rules:{at:1,from:'2026-10-30',prev:{}}});state.trades=Array.from({length:900},(_,i)=>mk(i));await persist();
 let arch=null;if(!window.__noArch&&typeof v126Start==='function'){try{arch=await v126Start(D-100*86400e3);}catch(e){arch='err '+e.message;}}
 await persist();return {active:state.trades.length,arch,archN:(state.v126Archive&&typeof v126ArcN==='function')?v126ArcN(state.v126Archive):null};};
const frames=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now())))));
(async()=>{
 const ud=fs.mkdtempSync(path.join(os.tmpdir(),'p161-'));
 const ctx=await pw.chromium.launchPersistentContext(ud,{executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--font-render-hinting=none'],viewport:{width:WIDTH,height:WIDTH<700?844:900},locale:'ko-KR',timezoneId:'Asia/Seoul',deviceScaleFactor:1,isMobile:false,hasTouch:WIDTH<700});
 await ctx.addInitScript(init);const base='http://127.0.0.1:'+srv.address().port+'/index.html';const URL0=base+'?journal=hyperliquid'+(q?'&'+q:'');
 let page=ctx.pages()[0]||await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(URL0);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:120000});if(process.env.NOARCH)await page.evaluate(()=>{window.__noArch=1;});const seeded=await page.evaluate(seed);console.error('SEED',JSON.stringify(seeded));
 let cdp;
 const runs=[];
 for(let k=0;k<REP;k++){
  await page.close();await new Promise(r=>setTimeout(r,500));page=await ctx.newPage();page.on('pageerror',e=>errs.push(e.message));cdp=await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:CPU});
  if(process.env.PROF==='boot'){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:300});await cdp.send('Profiler.start');}
  const t0=Date.now();await page.goto(URL0,{waitUntil:'commit'});await page.waitForFunction(()=>window.journalReady===true&&window.__frameAt,null,{timeout:+(process.env.RT||180000),polling:50}).catch(async e=>{console.error('ERRS',JSON.stringify(errs));console.error('DIAG',JSON.stringify(await page.evaluate(()=>({jr:window.journalReady,ra:window.__readyAt,fa:window.__frameAt,n:typeof state!=='undefined'&&state.trades&&state.trades.length,boot:window.V114&&V114.boot,ss:(document.getElementById('saveState')||{}).textContent,body:document.body.innerText.slice(0,300),lt:__lt.slice(-10)})).catch(x=>String(x))));throw e;});
  if(process.env.SHOTS){await page.waitForTimeout(5000);const od=process.env.SHOTS;fs.mkdirSync(od,{recursive:true});
   for(const pg of ['dashboard','records','calendar','weekly','analysis','v137','settings']){await page.evaluate(pg=>{const b=document.querySelector('.nav button[data-page="'+pg+'"]');if(b)b.click();},pg);await page.waitForTimeout(1200);await page.screenshot({path:od+'/'+label+'-'+pg+'.png',fullPage:true});}
   await page.evaluate(()=>document.querySelector('.nav button[data-page="records"]').click());await page.waitForTimeout(800);
   await page.evaluate(()=>{const el=[...document.querySelectorAll('#page-records tbody tr[data-open], #page-records .trade-card, #page-records [data-open]')].find(x=>x.offsetParent);el.click();});await page.waitForTimeout(2500);
   const d=await page.$('dialog[open]');if(d){await page.evaluate(()=>{const d=document.querySelector('dialog[open]');d.style.maxHeight='none';});await d.screenshot({path:od+'/'+label+'-detail.png'}).catch(e=>console.error(e.message));}
   process.exit(0);}
  if(process.env.PROF==='boot'){await page.waitForTimeout(14000);const pr=(await cdp.send('Profiler.stop')).profile;const self={};const dt={};pr.samples.forEach((id,i)=>{dt[id]=(dt[id]||0)+(pr.timeDeltas[i]||0);});pr.nodes.forEach(n=>{const k=(n.callFrame.functionName||'(anon)')+':'+n.callFrame.lineNumber;self[k]=(self[k]||0)+(dt[n.id]||0)/1000;});
   const kids={};pr.nodes.forEach(n=>{kids[n.id]=n.children||[];});const incl={};const nodeBy={};pr.nodes.forEach(n=>nodeBy[n.id]=n);const tot=id=>{const n=nodeBy[id];let t=dt[id]||0;for(const c of n.children||[])t+=tot(c);const k=(n.callFrame.functionName||'(anon)')+':'+n.callFrame.lineNumber;incl[k]=(incl[k]||0)+t/1000;return t;};tot(pr.nodes[0].id);
   console.log(JSON.stringify({self:Object.entries(self).filter(e=>!/idle|program|garbage/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,40).map(([k,v])=>k+' '+v.toFixed(0)),incl:Object.entries(incl).filter(e=>!/idle|program|garbage|root/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,70).map(([k,v])=>k+' '+v.toFixed(0)),lt:await page.evaluate(()=>__lt)},null,1));process.exit(0);}
  if(process.env.PROF){await page.waitForTimeout(8000);if(/detail/.test(process.env.PROF)){await page.evaluate(()=>document.querySelector('.nav button[data-page="records"]').click());await page.waitForTimeout(1500);}await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start');
   const tm=await page.evaluate(async(what)=>{const o={};for(const w of what.split(',')){const t=performance.now();for(let i=0;i<3;i++){if(w==='renderAll')renderAll();else if(w==='records'){document.querySelector('.nav button[data-page="records"]').click();}else if(w==='dash'){document.querySelector('.nav button[data-page="dashboard"]').click();}else if(w==='persist')await persist();else if(w==='detail'){const el=[...document.querySelectorAll('#page-records tbody tr[data-open], #page-records .trade-card, #page-records [data-open]')].find(x=>x.offsetParent);el.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const d=document.querySelector('dialog[open]');if(d)d.close();await new Promise(r=>setTimeout(r,1500));}else if(w==='weekly'){document.querySelector('.nav button[data-page="weekly"]').click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.querySelector('.nav button[data-page="dashboard"]').click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}else if(typeof window[w]==='function')window[w]();}o[w]=Math.round((performance.now()-t)/3);}return o;},process.env.PROF);
   const pr=(await cdp.send('Profiler.stop')).profile;const self={},tot={};const dt={};pr.samples.forEach((id,i)=>{dt[id]=(dt[id]||0)+(pr.timeDeltas[i]||0);});pr.nodes.forEach(n=>{const k=(n.callFrame.functionName||'(anon)')+':'+n.callFrame.lineNumber;self[k]=(self[k]||0)+(dt[n.id]||0)/1000;});
   const incl={};const nodeBy={};pr.nodes.forEach(n=>nodeBy[n.id]=n);const totf=id=>{const n=nodeBy[id];let t=dt[id]||0;for(const c of n.children||[])t+=totf(c);const k=(n.callFrame.functionName||'(anon)')+':'+n.callFrame.lineNumber;incl[k]=(incl[k]||0)+t/1000;return t;};totf(pr.nodes[0].id);
   console.log(JSON.stringify({tm,incl:Object.entries(incl).filter(e=>!/idle|program|garbage|root/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,60).map(([k,v])=>k+' '+v.toFixed(0)),top:Object.entries(self).filter(e=>!/idle|program|garbage/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,40).map(([k,v])=>k+' '+v.toFixed(0))},null,1));process.exit(0);}
  const r={};r.ready=await page.evaluate(()=>Math.round(window.__frameAt));
  await page.waitForTimeout(15000-Math.min(14000,r.ready));
  Object.assign(r,await page.evaluate(()=>{const lt=window.__lt.filter(x=>x[0]<15000);return {ltN:lt.length,ltSum:lt.reduce((a,x)=>a+x[1],0),ltMax:lt.reduce((a,x)=>Math.max(a,x[1]),0),trades:state.trades.length};}));
  /* 대기 30초: 타이머·요청 */
  const i0=await page.evaluate(()=>({f:__inst.fires,to:__inst.toMade,raf:__inst.raf,req:Object.values(__req).reduce((a,b)=>a+b,0),lt:__lt.length}));
  await page.waitForTimeout(30000);
  Object.assign(r,await page.evaluate(i0=>{const S=__inst;const ivs=[...S.iv.values()];return {ivLive:ivs.length,ivList:ivs.map(x=>x.ms+' '+x.st.slice(0,120)),fires30:S.fires-i0.f,to30:S.toMade-i0.to,raf30:S.raf-i0.raf,req30:Object.values(__req).reduce((a,b)=>a+b,0)-i0.req,reqHosts:{...__req},lt30:__lt.length-i0.lt,mo:S.moLive,ls:S.ls,dom:document.getElementsByTagName('*').length};},i0));
  /* 거래 기록 열기 */
  let a=await page.evaluate(()=>performance.now());await page.evaluate(()=>document.querySelector('.nav button[data-page="records"]').click());let b=await frames(page);r.records=Math.round(b-a);
  /* 거래 상세 열기 */
  const sel=WIDTH<700?'#page-records .trade-card, #page-records [data-open]':'#page-records tbody tr[data-open], #page-records [data-open]';
  await page.waitForTimeout(800);
  a=await page.evaluate(()=>performance.now());const opened=await page.evaluate(s=>{const el=[...document.querySelectorAll(s)].find(x=>x.offsetParent);if(!el)return false;el.click();return true;},sel);
  await page.waitForFunction(()=>{const d=document.querySelector('dialog[open]');return !!d;},null,{timeout:30000}).catch(()=>{});b=await frames(page);r.detail=opened?Math.round(b-a):null;
  await page.waitForTimeout(1500);
  await page.evaluate(()=>{const d=document.querySelector('dialog[open]');if(d)d.close();});await page.waitForTimeout(1500);
  /* 저장·다시 그리기 */
  Object.assign(r,await page.evaluate(async()=>{let t=performance.now();await persist();const p=performance.now()-t;t=performance.now();renderAll();const ra=performance.now()-t;return {persist:Math.round(p),renderAll:Math.round(ra)};}));
  /* 대시보드로 */
  a=await page.evaluate(()=>performance.now());await page.evaluate(()=>document.querySelector('.nav button[data-page="dashboard"]').click());b=await frames(page);r.dash=Math.round(b-a);
  /* 일지 전환: HL → 미국 → HL */
  let c0=Date.now();await page.evaluate(()=>document.querySelector('.journal-switch button[data-journal="us"]').click());await page.waitForURL(/journal=us/);await page.waitForFunction(()=>window.journalReady===true&&window.__frameAt,null,{timeout:180000,polling:50});
  r.toUS=await page.evaluate(c0=>Math.round(performance.timeOrigin+window.__frameAt-c0),c0);
  c0=Date.now();await page.evaluate(()=>document.querySelector('.journal-switch button[data-journal="hyperliquid"]').click());await page.waitForURL(/journal=hyperliquid/);await page.waitForFunction(()=>window.journalReady===true&&window.__frameAt,null,{timeout:180000,polling:50});
  r.toHL=await page.evaluate(c0=>Math.round(performance.timeOrigin+window.__frameAt-c0),c0);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
  runs.push(r);console.error(label,k,JSON.stringify({...r,ivList:undefined,reqHosts:undefined}));
 }
 const med=key=>{const v=runs.map(r=>r[key]).filter(x=>x!=null).sort((x,y)=>x-y);return v[Math.floor(v.length/2)];};
 const keys=['ready','ltN','ltSum','ltMax','ivLive','fires30','to30','raf30','req30','lt30','mo','ls','dom','records','detail','persist','renderAll','dash','toUS','toHL'];
 console.log(JSON.stringify({label,WIDTH,CPU,q,seeded,median:Object.fromEntries(keys.map(k=>[k,med(k)])),ivList:runs[0].ivList,reqHosts:runs[0].reqHosts,errs:errs.slice(0,5),runs:runs.map(r=>({...r,ivList:undefined}))},null,1));
 await ctx.close();srv.close();fs.rmSync(ud,{recursive:true,force:true});process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});

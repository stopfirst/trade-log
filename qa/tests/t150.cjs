/* v150 QA — 폰 '저장 실패'(클라우드 올리기 실패)일 때 PC 새 출발·PC 일지가 폰에 안 내려오던 것, 충돌 중복·PC 우선 정리, 빈 칸 카드 접기·실패 이유, 390 일지 버튼·제목 한 줄.
   PC 1440 + 폰 M(v150)·O(?v150=0)·N(받기 없이 설정만 읽기) 390. 모의 클라우드(t147 과 같은 node 메모리 모의, 폰 journal_cas = 500 statement timeout), 시계 10-31 12:00 KST. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const A='0x'+'1'.repeat(40),PRJ='https://abcdefghijklmnop.supabase.co';
/* ---- 모의 클라우드 ---- */
const C={rev:0,payload:null,updated:null,hist:[],cas:[],fills:[],nextId:1,fail:new Set(),sel:[]};
function cloud(req){const u=new URL(req.url),p=u.pathname,q=u.search;
 if(p==='/rest/v1/journal_cloud'){C.sel.push(u.searchParams.get('select'));if(q.includes('payload'))return C.rev?[{revision:C.rev,payload:C.payload,updated_at:C.updated}]:[];return C.rev?[{revision:C.rev,updated_at:C.updated}]:[];}
 if(p==='/rest/v1/rpc/journal_cas'){const b=req.body||{};if(C.fail.has(req.dev)){C.cas.push({dev:req.dev,fail:true});return {__status:500,message:'canceling statement due to statement timeout'};}const ok=b.p_payload&&b.p_payload.format==='trade-journal-hyperliquid'&&Array.isArray(b.p_payload.trades);C.cas.push({dev:req.dev,exp:b.p_expected_revision,cur:C.rev,ok,n:ok?b.p_payload.trades.length:-1});if(!ok)return {__status:400,message:'bad payload'};
  if(b.p_expected_revision===0){if(C.rev)return null;}else if(b.p_expected_revision!==C.rev)return null;
  if(C.rev)C.hist.push({revision:C.rev,payload:C.payload});C.hist=C.hist.slice(-5);C.rev++;C.payload=b.p_payload;C.updated=new Date().toISOString();return C.rev;}
 if(p==='/rest/v1/rpc/hl_status'){const mx=C.fills.reduce((m,f)=>Math.max(m,f.id),0);return {address:A,max_fill_id:mx,max_funding_id:0,fills_count:C.fills.length,funding_count:0,cron_active:true,last_ok_at:new Date().toISOString()};}
 if(p==='/rest/v1/hl_fills'){const gt=Number((u.searchParams.get('id')||'gt.0').slice(3));return C.fills.filter(f=>f.id>gt).sort((a,b)=>a.id-b.id).slice(0,1000).map(f=>({id:f.id,raw:f.raw}));}
 return [];}
const init=([A])=>{
 const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 const IV={'1m':6e4,'3m':18e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'2h':72e5,'4h':144e5,'8h':288e5,'12h':432e5,'1d':864e5,'3d':2592e5,'1w':6048e5};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}let out;
   switch(b.type){
    case 'clearinghouseState':out={assetPositions:[],marginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},crossMarginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},crossMaintenanceMarginUsed:'0',withdrawable:'1000',time:Date.now()};break;
    case 'userAbstraction':out='default';break;
    case 'spotClearinghouseState':out={balances:[{coin:'USDC',token:0,total:'100',hold:'0',entryNtl:'0'}]};break;
    case 'perpDexs':out=[null];break;
    case 'meta':out={universe:['BTC','ETH','SOL','DOGE','XRP'].map(n=>({name:n,szDecimals:2,maxLeverage:20}))};break;
    case 'metaAndAssetCtxs':out=[{universe:['BTC','ETH','SOL','DOGE','XRP'].map(n=>({name:n,szDecimals:2,maxLeverage:20}))},[1,2,3,4,5].map(()=>({markPx:'100'}))];break;
    case 'spotMetaAndAssetCtxs':out=[{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]];break;
    case 'frontendOpenOrders':case 'userFillsByTime':case 'userFills':case 'userFunding':case 'historicalOrders':case 'userNonFundingLedgerUpdates':case 'subAccounts':out=[];break;
    case 'candleSnapshot':{const iv=IV[b.req.interval]||6e4;out=[];let p=100;for(let t=Math.floor(b.req.startTime/iv)*iv,i=0;t<=b.req.endTime&&i<3000;t+=iv,i++){const c=p+Math.sin(i/3)*0.3;out.push({t,T:t+iv-1,s:b.req.coin,i:b.req.interval,o:String(p),c:String(c),h:String(Math.max(p,c)+0.1),l:String(Math.min(p,c)-0.1),v:'10',n:5});p=c;}break;}
    default:out={};}
   return J(out);}
  if(u.includes('.supabase.co/')){let body;try{body=o.body?JSON.parse(o.body):undefined;}catch{}const r=await window.__cloud({url:u,method:o.method||'GET',body});
   if(r&&r.__status)return J({message:r.message},r.__status);return J(r===undefined?null:r);}
  return J({message:'not found'},404);};
 class FakeWS{constructor(url){this.url=url;this.readyState=0;setTimeout(()=>{this.readyState=1;this.onopen&&this.onopen({});},30);}
  send(d){const m=JSON.parse(d);if(m.method==='subscribe')setTimeout(()=>this.onmessage&&this.onmessage({data:JSON.stringify({channel:'userFills',data:{isSnapshot:true,user:m.subscription.user,fills:[]}})}),25);if(m.method==='ping')setTimeout(()=>this.onmessage&&this.onmessage({data:JSON.stringify({channel:'pong'})}),5);}
  close(){this.readyState=3;setTimeout(()=>this.onclose&&this.onclose({code:1000}),0);}}
 FakeWS.CONNECTING=0;FakeWS.OPEN=1;FakeWS.CLOSING=2;FakeWS.CLOSED=3;window.WebSocket=FakeWS;
};
/* raw HL 체결 */
let TID=9100000;
const fill=(coin,ms,side,sz,px,start,dir,pnl)=>({coin,px:String(px),sz:String(sz),side,time:ms,startPosition:String(start),dir,closedPnl:String(pnl),hash:'0x'+(TID).toString(16).padStart(64,'0'),oid:880000+TID%1000,crossed:true,fee:'0.0',tid:TID++,feeToken:'USDC',twapId:null});
const T=s=>Date.parse(s);
const SEED=[fill('BTC',T('2026-10-29T10:00:00Z'),'B',1,100,0,'Open Long',0),fill('BTC',T('2026-10-29T12:00:00Z'),'A',1,98,1,'Close Long',-2),
 fill('ETH',T('2026-10-30T10:00:00Z'),'B',1,100,0,'Open Long',0),fill('ETH',T('2026-10-30T11:00:00Z'),'A',1,105,1,'Close Long',5),
 fill('SOL',T('2026-10-30T20:00:00Z'),'B',2,50,0,'Open Long',0)];

const K=s=>Date.parse(s);
const over=()=>{const d=document.documentElement;return d.scrollWidth>d.clientWidth+1;};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';const URL0=base+'?journal=hyperliquid&v184s=0';
 const mkCtx=async(W,dev)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',acceptDownloads:true,...(W<500?{isMobile:true,hasTouch:true}:{})});
  await ctx.exposeBinding('__cloud',(src,req)=>cloud({...req,dev}));await ctx.addInitScript(init,[A]);return ctx;};
 const open=async(ctx,name,url)=>{const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());
  await p.goto(url||URL0);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);return p;};
 const login=p=>p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};V110.auto=false;v110Paint();state.settings.v92From='2026-10-01';},PRJ);
 const sync=(p,why)=>p.evaluate(async why=>{for(let i=0;i<120&&(V110.busy||publicBusy>0);i++)await new Promise(r=>setTimeout(r,100));const r=await v110Sync(why||'test',{force:true});for(let i=0;i<120&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return r;},why);
 const hl=p=>p.evaluate(async()=>{for(let i=0;i<100&&(hlcBusy||hlcBlocked());i++)await new Promise(r=>setTimeout(r,100));await hlcSync(true);for(let i=0;i<100&&publicBusy>0;i++)await new Promise(r=>setTimeout(r,100));return state.trades.length;});
 const push=list=>{for(const f of list)C.fills.push({id:C.nextId++,raw:f});};
 const tt=(d,h)=>K(d+'T'+h+':00+09:00');
 const snap=p=>p.evaluate(()=>{const c=state.settings.v126||null;return {ep:c&&c.epoch||null,act:state.trades.map(t=>t.name).sort(),gaps:v92Rows().length,st:V110.st,conf:(state.v110Conflicts||[]).length,open:v110Open().length,
   pcNote:(state.trades.find(t=>t.name==='SOL')||{}).entryComment||null,dbg:typeof v150Debug==='function'?(({st,remoteNewer})=>({softPush:st.softPush,baseAdv:st.baseAdv,remoteNewer}))(v150Debug()):null};});
 const ctxP=await mkCtx(1440,'pc'),ctxM=await mkCtx(390,'mobM'),ctxO=await mkCtx(390,'mobO'),ctxN=await mkCtx(390,'mobN');
 const P=await open(ctxP,'PC'),M=await open(ctxM,'M'),O=await open(ctxO,'O',URL0+'&v150=0'),N=await open(ctxN,'N',URL0+'&v184f=0');
 for(const p of [P,M,O,N])await login(p);
 /* 새 출발 전 거래 6(10-27~28) + 뒤 거래 2(10-29~30) — 모두 종료 */
 const L=[],coins=['ETH','DOGE','XRP','BTC','ETH','DOGE'];
 for(let i=0;i<6;i++){const day='2026-10-2'+(7+Math.floor(i/3)),h=String(2+(i%3)*6).padStart(2,'0');L.push(fill(coins[i],tt(day,h+':00'),'B',1,100,0,'Open Long',0),fill(coins[i],tt(day,h+':30'),'A',1,99,1,'Close Long',-1));}
 L.push(fill('SOL',tt('2026-10-29','10:00'),'B',1,50,0,'Open Long',0),fill('SOL',tt('2026-10-29','12:00'),'A',1,51,1,'Close Long',1));
 L.push(fill('BTC',tt('2026-10-30','10:00'),'B',1,100,0,'Open Long',0),fill('BTC',tt('2026-10-30','12:00'),'A',1,101,1,'Close Long',1));push(L);
 await hl(P);R.first=await sync(P);for(const m of [M,O,N]){await hl(m);await sync(m);}
 R.before=await snap(M);
 /* 폰 올리기 실패(서버 시간 초과) 시작 */
 for(const d of ['mobM','mobO','mobN'])C.fail.add(d);
 /* PC: 뒤 거래 코멘트 + 새 출발(10-29 00:00) */
 R.pcEdit=await P.evaluate(async()=>{const t=state.trades.find(x=>x.name==='SOL');t.entryComment='PC 진입 코멘트';t.exitComment='PC 청산';touch(t);await persist();return t.id;});
 R.s1=await P.evaluate(async c=>await v126Start(c),tt('2026-10-29','00:00'));R.pPush=await sync(P);R.ep=C.payload&&C.payload.settings.v126&&C.payload.settings.v126.epoch;
 /* 폰: 이 기기 변경(자동 칸 흉내) 뒤 'edit' 동기화 */
 const phoneEdit=p=>p.evaluate(async()=>{const t=state.trades.find(x=>x.name==='BTC'&&x.entries.some(e=>e.timestamp>Date.parse('2026-10-30T00:00:00Z')));t.v63x={mfe:1};t.review='폰 메모';touch(t);await persist();return !!t;});
 R.oEdit=await phoneEdit(O);R.oSync=await sync(O,'edit');R.o=await snap(O);
 R.mEdit=await phoneEdit(M);R.mSync=await sync(M,'edit');R.m=await snap(M);
 R.mSync2=await sync(M,'edit');R.mSync3=await sync(M,'poll');R.m2=await snap(M);
 R.failCas=C.cas.filter(x=>x.fail).length;
 /* 빈 칸 카드 실패 이유 줄 */
 await M.evaluate(()=>{setPage('dashboard');renderAll();v92Mount();});await M.waitForTimeout(300);
 R.failLine=await M.evaluate(()=>{const e=document.querySelector('#v92Dash .v150-fail');return e?e.textContent:'';});
 /* N: 받기 없이 클라우드 새 출발 설정만 읽기 */
 R.nBefore=await N.evaluate(()=>{V150.rc=null;V150.rcAt=Date.now();if(typeof V146!=='undefined')V146.remote=null;return v92Rows().length;});  /* 열 때 자동 읽기가 먼저 돌았을 수 있음 → 지우고 셈 */
 R.nRead=await N.evaluate(async()=>{await v150Remote(true);return {gaps:v92Rows().length,newer:!!v150RemoteNewer(),ep:state.settings.v126?state.settings.v126.epoch:null,info:(document.querySelector('#v92Dash')||{}).textContent||''};});
 R.sel=C.sel.filter(s=>s&&s.includes('v126')).length;
 /* 같은 충돌 다시 기록 안 함 */
 R.dup=await M.evaluate(()=>{const t=state.trades[0];const c0={id:'qa1',at:Date.now(),tradeId:t.id,field:'review',kept:'a',lost:'b',rule:'latest'};state.v110Conflicts=[...(state.v110Conflicts||[]),c0];const ctx={conflicts:[],src:'cloud'};
  v110Conf(ctx,t,'review','a','b','mine',0);v110Conf(ctx,t,'review','b','a','mine',0);v110Conf(ctx,t,'review','c','b','mine',0);const n=ctx.conflicts.length;state.v110Conflicts=state.v110Conflicts.filter(x=>x.id!=='qa1');return n;});
 /* PC 우선: PC 가 이긴 충돌 숨김, 모바일이 이긴 충돌은 PC 값으로 */
 R.pc=await M.evaluate(async()=>{const t=state.trades.find(x=>x.name==='SOL');const before=state.v110Conflicts.length;
  t.exitComment='폰 청산';touch(t);
  state.v110Conflicts=[...state.v110Conflicts,{id:'qa-pcwin',at:Date.now(),tradeId:t.id,field:'entryComment',kept:'PC 진입 코멘트',lost:'폰',rule:'pc',keptDev:'pc',lostDev:'mobile'},
   {id:'qa-mobwin',at:Date.now(),tradeId:t.id,field:'exitComment',kept:'폰 청산',lost:'PC 청산',rule:'typing',keptDev:'mobile',lostDev:'pc'},
   {id:'qa-dup1',at:Date.now()-5000,tradeId:t.id,field:'review',kept:'x',lost:'y',rule:'latest'},{id:'qa-dup2',at:Date.now(),tradeId:t.id,field:'review',kept:'x2',lost:'y2',rule:'latest'}];
  await persist();const open0=v110Open().map(c=>c.id).filter(x=>/^qa-/.test(x));const n=await v150ApplyPc();
  return {open0,n,open1:v110Open().map(c=>c.id).filter(x=>/^qa-/.test(x)),val:t.exitComment,kept:(state.v110Resolved||[]).includes('qa-mobwin'),stored:(state.v110Conflicts||[]).some(c=>c.id==='qa-pcwin'),keptRec:((state.v110Conflicts||[]).find(c=>c.id==='qa-mobwin')||{}).kept||null};});
 /* 접기 */
 R.fold=await M.evaluate(async()=>{try{localStorage.removeItem('tj-v150-gapfold');}catch{}v92Mount();const card=document.querySelector('#v92Dash');const li0=card.querySelectorAll('li').length;
  card.querySelector('[data-v150-fold]').click();await new Promise(r=>setTimeout(r,50));const c2=document.querySelector('#v92Dash');
  return {li0,li1:c2.querySelectorAll('li').length,head:(c2.querySelector('.v92-head b')||{}).textContent||'',btn:(c2.querySelector('[data-v150-fold]')||{}).textContent||'',ls:localStorage.getItem('tj-v150-gapfold'),fail:!!c2.querySelector('.v150-fail')};});
 await M.reload();await M.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await login(M);await M.evaluate(()=>{setPage('dashboard');renderAll();v92Mount();});await M.waitForTimeout(300);
 R.fold2=await M.evaluate(()=>{const c=document.querySelector('#v92Dash');return c?{li:c.querySelectorAll('li').length,btn:(c.querySelector('[data-v150-fold]')||{}).textContent||'',head:(c.querySelector('.v92-head b')||{}).textContent||''}:null;});
 /* 390: 일지 버튼·제목 한 줄(헤더 칩 긴 문구 상태) */
 const lines=p=>p.evaluate(()=>{const n=e=>{const r=document.createRange();r.selectNodeContents(e);const tops=new Set([...r.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top)));return tops.size;};
  const sw=[...document.querySelectorAll('.journal-switch button')].map(b=>b.textContent.trim()+':'+n(b));const h=document.getElementById('pageTitle');
  const bad=[];for(const b of document.querySelectorAll('.journal-switch button')){const r=b.getBoundingClientRect();if(r.right>innerWidth+1)bad.push(b.textContent);}
  return {sw,title:n(h),bad,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
 await M.evaluate(()=>{V110.st='fail';V110.err='x';V113S.lastBusy='saving';v110Paint();const cf=document.querySelector('.v110-cf');if(cf){cf.hidden=false;cf.textContent='충돌 10건';}});
 for(const W of [390,360]){await M.setViewportSize({width:W,height:860});await M.waitForTimeout(150);R['m'+W]=await lines(M);}
 await M.setViewportSize({width:390,height:860});await M.screenshot({path:path.join(outDir,'t150-mob-dash.png')}).catch(e=>R.shotErr=e.message);
 await P.evaluate(()=>{setPage('dashboard');renderAll();});R.p1440=await lines(P);await P.screenshot({path:path.join(outDir,'t150-pc-dash.png')}).catch(e=>R.shotErr=e.message);
 R.oOff=await O.evaluate(()=>({on:V150.on,attr:document.documentElement.hasAttribute('data-v150-off')}));
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

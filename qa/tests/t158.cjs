/* v158 QA — 폰 저장본 24MiB 초과(사진 큰 지난 거래, 모의)로 올리기가 계속 실패할 때 PC 새 출발이 폰에 반영되는지·Performance 가 새 출발 이후만 쓰는지,
   올리는 저장본 20MiB 초과면 보관함 gzip 압축(받을 때 풀기: Worker·cloudRemote·?v158=0 기기), 24MiB 초과 뒤 먼저 올리기 생략, 큰 저장본 시간 제한, 크기 내역 줄, 충돌 PC 우선.
   PC 1440 + 폰 M(v158)·O(?v158=0) 390. 모의 클라우드(node 메모리), 실제 계정·데이터 없음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const A='0x'+'1'.repeat(40),PRJ='https://abcdefghijklmnop.supabase.co';
/* ---- 모의 클라우드 ---- */
const C={rev:0,payload:null,updated:null,hist:[],cas:[],fills:[],nextId:1,fail:new Set(),sel:[],bytes:0};
function cloud(req){const u=new URL(req.url),p=u.pathname,q=u.search;
 if(p==='/rest/v1/journal_cloud'){C.sel.push(u.searchParams.get('select'));if(q.includes('payload'))return C.rev?[{revision:C.rev,payload:C.payload,updated_at:C.updated}]:[];return C.rev?[{revision:C.rev,updated_at:C.updated}]:[];}
 if(p==='/rest/v1/rpc/journal_cas'){const b=req.body||{};if(C.fail.has(req.dev)){C.cas.push({dev:req.dev,fail:true});return {__status:500,message:'canceling statement due to statement timeout'};}const ok=b.p_payload&&b.p_payload.format==='trade-journal-hyperliquid'&&Array.isArray(b.p_payload.trades);const by=Buffer.byteLength(JSON.stringify(b.p_payload||null));C.cas.push({dev:req.dev,exp:b.p_expected_revision,cur:C.rev,ok,n:ok?b.p_payload.trades.length:-1,by});if(ok&&by>25*1024*1024)return {__status:400,message:'snapshot exceeds 25 MiB'};if(!ok)return {__status:400,message:'bad payload'};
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
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';const URL0=base+'?journal=hyperliquid&v184s=0';
 const mkCtx=async(W,dev)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',acceptDownloads:true,...(W<500?{isMobile:true,hasTouch:true}:{})});
  await ctx.exposeBinding('__cloud',(src,req)=>cloud({...req,dev}));await ctx.addInitScript(init,[A]);return ctx;};
 const open=async(ctx,name,url)=>{const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());
  await p.goto(url||URL0);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);return p;};
 const login=p=>p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};V110.auto=false;v110Paint();state.settings.v92From='2026-10-01';},PRJ);
 const sync=(p,why)=>p.evaluate(async why=>{for(let i=0;i<120&&(V110.busy||publicBusy>0);i++)await new Promise(r=>setTimeout(r,100));let r;try{r=await v110Sync(why||'test',{force:true});}catch(e){r='throw:'+e.message;}for(let i=0;i<200&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return {r,st:V110.st,big:/24MiB/.test(String(V110.err||''))};},why);
 const hl=p=>p.evaluate(async()=>{for(let i=0;i<100&&(hlcBusy||hlcBlocked());i++)await new Promise(r=>setTimeout(r,100));await hlcSync(true);for(let i=0;i<100&&publicBusy>0;i++)await new Promise(r=>setTimeout(r,100));return state.trades.length;});
 const push=list=>{for(const f of list)C.fills.push({id:C.nextId++,raw:f});};
 const tt=(d,h)=>K(d+'T'+h+':00+09:00');
 const snap=p=>p.evaluate(()=>{const c=state.settings.v126||null;setPage('dashboard');renderAll();const pd=document.getElementById('performanceDashboard');const nb=[...pd.querySelectorAll('b')].find(b=>{const m=b.closest('div');return m&&/NET REALIZED/.test(m.textContent);});
  const A=state.v126Archive;const arcJ=A?JSON.stringify(A):'';
  return {ep:c&&c.epoch||null,act:state.trades.map(t=>t.name).sort().join(','),arc:A?((A.state||{}).trades||[]).length:null,arcImg:(arcJ.match(/data:image/g)||[]).length,net:nb?nb.textContent.trim():null,gaps:v92Rows().length,open:v110Open().length};});
 const ctxP=await mkCtx(1440,'pc'),ctxM=await mkCtx(390,'mobM'),ctxO=await mkCtx(390,'mobO');
 const P=await open(ctxP,'PC'),M=await open(ctxM,'M'),O=await open(ctxO,'O',URL0+'&v158=0');
 for(const p of [P,M,O])await login(p);
 R.on={M:await M.evaluate(()=>window.V158on),O:await O.evaluate(()=>window.V158on)};
 /* 새 출발 전 거래 6(10-27~28, 각 −10) + 뒤 거래 2(10-29~30, 각 +1) */
 const L=[],coins=['ETH','DOGE','XRP','BTC','ETH','DOGE'];
 for(let i=0;i<6;i++){const day='2026-10-2'+(7+Math.floor(i/3)),h=String(2+(i%3)*6).padStart(2,'0');L.push(fill(coins[i],tt(day,h+':00'),'B',1,100,0,'Open Long',0),fill(coins[i],tt(day,h+':30'),'A',1,90,1,'Close Long',-10));}
 L.push(fill('SOL',tt('2026-10-29','10:00'),'B',1,50,0,'Open Long',0),fill('SOL',tt('2026-10-29','12:00'),'A',1,51,1,'Close Long',1));
 L.push(fill('BTC',tt('2026-10-30','10:00'),'B',1,100,0,'Open Long',0),fill('BTC',tt('2026-10-30','12:00'),'A',1,101,1,'Close Long',1));push(L);
 await hl(P);R.first=await sync(P);for(const m of [M,O]){await hl(m);await sync(m);}
 /* 폰: 지난 거래 4개에 큰 사진(합 ~26MB, 모의 — 압축이 잘 되는 글자) → 올리기 24MiB 초과 */
 const addBig=p=>p.evaluate(async()=>{const pre=state.trades.filter(t=>t.date<'2026-10-29');const big='data:image/jpeg;base64,'+'QUJD'.repeat(1.65e6);for(const t of pre.slice(0,4)){t.images=[{id:'im'+t.id,name:'a.jpg',data:big}];touch(t);}await persist();return pre.length;});
 R.preN=await addBig(M);await addBig(O);
 R.mBig=await sync(M,'edit');R.oBig=await sync(O,'edit');
 R.mSizes=await M.evaluate(async()=>{const d=await v158Debug();setPage('dashboard');renderAll();v92Mount();const f=document.querySelector('#v92Dash .v150-fail');return {sz:!!d.sizes,txt:f?f.textContent:'',limits:d.limits,skip:d.skipPre};});
 R.oLimits=await O.evaluate(()=>({all:V113T.all,remote:V113T.remote}));
 /* PC 새 출발(10-29 00:00 KST) */
 R.s1=await P.evaluate(async c=>await v126Start(c),tt('2026-10-29','00:00'));R.pPush=await sync(P);R.cloudEp=C.payload.settings.v126.epoch;
 R.m0=await snap(M);
 /* M: 가벼운 읽기 → 더 새 새 출발 → 받기 동기화 바로(v158fresh) */
 R.kick=await M.evaluate(async()=>{V158.kickAt=0;V110.auto=true;await v150Remote(true);const k=V158.st.kick;for(let i=0;i<300&&(!V110.busy);i++){if(V158.st.kick>k)break;await new Promise(r=>setTimeout(r,20));}
  for(let i=0;i<300&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));V110.auto=false;return {kick:V158.st.kick,st:V110.st,skip:V158.st.skipPre};});
 R.m1=await snap(M);
 R.casM=C.cas.filter(x=>x.dev==='mobM').slice(-1)[0]||null;
 R.cloud={z:!!(C.payload.v126Archive&&C.payload.v126Archive.v158z==='gzip-b64'),under:Buffer.byteLength(JSON.stringify(C.payload))<24*1024*1024,trades:C.payload.trades.length,ep:C.payload.settings.v126.epoch};
 /* 메인 스레드 cloudRemote 도 풀어서 읽음 */
 R.cr=await M.evaluate(async()=>{const r=await cloudRemote(await cloudToken());const A=r&&r.payload&&r.payload.v126Archive;return {n:A&&A.state?A.state.trades.length:-1,img:A?(JSON.stringify(A).match(/data:image/g)||[]).length:-1};});
 /* PC 받기 — 압축 저장본 풀어서 합침 */
 R.pPull=await sync(P,'poll');R.p1=await snap(P);
 /* O(?v158=0): 압축 저장본은 풀어서 받지만 자기 올리기는 압축 안 함 */
 R.oSync=await sync(O,'edit');R.o1=await snap(O);
 /* 그다음 M 변경 — 압축 올리기 계속 */
 R.mEdit=await M.evaluate(async()=>{const t=state.trades.find(x=>x.name==='BTC');t.review='폰 메모';touch(t);await persist();return 1;});
 R.mSync2=await sync(M,'edit');R.m2=await snap(M);
 /* 충돌 PC 우선(v150): PC 가 이긴 기록·모바일이 이긴 기록 → 열린 충돌 0 */
 R.pc=await M.evaluate(async()=>{const t=state.trades.find(x=>x.name==='SOL');t.exitComment='폰 청산';touch(t);
  state.v110Conflicts=[...(state.v110Conflicts||[]),{id:'qa-pcwin',at:Date.now(),tradeId:t.id,field:'entryComment',kept:'PC',lost:'폰',rule:'pc',keptDev:'pc',lostDev:'mobile'},{id:'qa-mobwin',at:Date.now(),tradeId:t.id,field:'exitComment',kept:'폰 청산',lost:'PC 청산',rule:'typing',keptDev:'mobile',lostDev:'pc'}];
  await persist();const o0=v110Open().length;const n=await v150ApplyPc();return {o0,n,open:v110Open().length,val:t.exitComment};});
 await M.evaluate(()=>{setPage('dashboard');renderAll();window.scrollTo(0,0);});await M.waitForTimeout(300);await M.screenshot({path:path.join(outDir,'t158-mob-dash.png')}).catch(e=>R.shotErr=e.message);
 R.over=await M.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
 R.wst=await M.evaluate(async()=>(await v158Debug()).worker);
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

/* v159 QA — 저장·동기화 중 전역 잠금 풀기: 기기 저장(IndexedDB 쓰기를 시험이 잡아 둠 = 큰 저장본 폰) 중 하단 탭·거래 열기·글 입력·칩·레버리지 폼(문서 단계 제출)이 먹고 토스트 없음,
   저장 중 입력이 저장 완료 뒤 state·기기 저장본(새로고침)·다음 올리기에 남음, 저장 중 다른 편집은 저장 대기열로 이어 저장, 단단한 구간(가져오기 중) 보기 통과·데이터 클릭 대기열 뒤 재실행,
   합치기 반영(직렬화 뒤·바꿔 끼우기 전) 중 폰 입력 보존·PC 변경 도착·같은 칸은 충돌 기록(조용한 유실 없음), ?v159=0 = 예전 잠금(토스트). PC 1440 + 폰 390 두 개. 모의 클라우드, 실제 계정·데이터 없음. */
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
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';const URL0=base+'?journal=hyperliquid&v184s=0';
 const mkCtx=async(W,dev)=>{const ctx=await browser.newContext({viewport:{width:W,height:W<500?844:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});
  await ctx.exposeBinding('__cloud',(src,req)=>cloud({...req,dev}));await ctx.addInitScript(init,[A]);return ctx;};
 const open=async(ctx,name,url)=>{const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());
  await p.goto(url||URL0);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);return p;};
 const login=p=>p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};V110.auto=false;v110Paint();state.settings.v92From='2026-10-01';},PRJ);
 const idle=p=>p.evaluate(async()=>{for(let i=0;i<300&&(V110.busy||publicBusy>0||(typeof V100!=='undefined'&&V100.pend&&V100.pend.size));i++)await new Promise(r=>setTimeout(r,100));return publicBusy;});
 const sync=(p,why)=>p.evaluate(async why=>{for(let i=0;i<150&&(V110.busy||publicBusy>0);i++)await new Promise(r=>setTimeout(r,100));let r;try{r=await v110Sync(why||'test',{force:true});}catch(e){r='throw:'+e.message;}for(let i=0;i<200&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return r;},why);
 const hl=p=>p.evaluate(async()=>{for(let i=0;i<100&&(hlcBusy||hlcBlocked());i++)await new Promise(r=>setTimeout(r,100));await hlcSync(true);for(let i=0;i<100&&publicBusy>0;i++)await new Promise(r=>setTimeout(r,100));return state.trades.length;});
 const tt=(d,h)=>K(d+'T'+h+':00+09:00');
 /* 기기 저장(IndexedDB 쓰기)을 시험이 잡아 둠 → persist 가 길게 걸린 폰과 같은 상태(publicBusy>0) */
 const gate=p=>p.evaluate(()=>{if(!window.__ws0){window.__ws0=writeSnapshot;writeSnapshot=function(s){const g=window.__gate;return g?g.then(()=>window.__ws0(s)):window.__ws0(s);};}
  window.__gate=new Promise(r=>window.__open=()=>{window.__gate=null;r();});window.__pp=persist();return new Promise(r=>setTimeout(()=>r({pb:publicBusy,ib:interactionBusy()}),150));});
 const ungate=p=>p.evaluate(()=>{window.__open&&window.__open();return 1;});
 const vis=(p,sel)=>p.locator(sel).filter({visible:true}).first();
 const ctxP=await mkCtx(1440,'pc'),ctxM=await mkCtx(390,'mobM'),ctxO=await mkCtx(390,'mobO');
 const P=await open(ctxP,'PC'),M=await open(ctxM,'M'),O=await open(ctxO,'O',URL0+'&v159=0');
 for(const p of [P,M,O])await login(p);
 R.on={M:await M.evaluate(()=>window.V159on),O:await O.evaluate(()=>window.V159on)};
 const L=[];const coins=['BTC','ETH','SOL','DOGE','XRP'];
 for(let i=0;i<5;i++){const day='2026-10-'+String(26+i).padStart(2,'0');L.push(fill(coins[i],tt(day,'10:00'),'B',1,100,0,'Open Long',0),fill(coins[i],tt(day,'11:00'),'A',1,100+i,1,'Close Long',i));}
 for(const f of L)C.fills.push({id:C.nextId++,raw:f});
 await hl(P);R.first=await sync(P);for(const m of [M,O]){await hl(m);await sync(m);}
 R.n=await M.evaluate(()=>state.trades.length);
 const id=(p,nm)=>p.evaluate(nm=>state.trades.find(t=>t.name===nm).id,nm);
 const BTC=await id(M,'BTC');
 /* ===== 1) 기기 저장 중(잡아 둠) — M(v159): 하단 탭·거래 열기·글 입력·칩·펀딩비 추가(문서 단계 버튼·폼 제출) 모두 받음 ===== */
 for(const [p,k] of [[M,'M'],[O,'O']]){await p.evaluate(()=>{setPage('dashboard');$('toast').hidden=true;});}
 R.g1=await gate(M);
 await vis(M,'button[data-page="records"]').click();await M.waitForTimeout(250);
 R.m1={page:await M.evaluate(()=>currentPage),toast:await M.evaluate(()=>$('toast').hidden?'':$('toast').textContent)};
 /* 거래 열기 */
 await M.evaluate(id=>{openTrade(id);},BTC);await M.waitForTimeout(400);
 R.m1.dlg=await M.evaluate(()=>!!$('tradeDialog').open);
 const ta=vis(M,'#tradeDialog textarea[data-v132="entryComment"]');await ta.click();await ta.pressSequentially('폰 저장중 입력',{delay:15});
 await vis(M,'#tradeDialog [data-v132-av="1"]').click();
 /* 문서 단계 폼(레버리지 직접 확인 값, 모바일 화면에선 접혀 있어 click 이벤트로) — 예전엔 저장 중 클릭을 전역 잠금이 삼킴 */
 await M.evaluate(()=>{document.querySelector('#tradeDialog form.field-grid input[name="leverage"]').value='5';});await M.locator('#tradeDialog form.field-grid button[type="submit"]').first().dispatchEvent('click');
 await M.waitForTimeout(300);
 R.m1.busy=await M.evaluate(()=>({pb:publicBusy,ib:interactionBusy(),v:v159Debug()}));
 R.m1.toast2=await M.evaluate(()=>$('toast').hidden?'':$('toast').textContent);
 await ungate(M);await M.evaluate(()=>window.__pp);await M.evaluate(()=>{const a=document.activeElement;if(a&&a.blur)a.blur();});await M.waitForTimeout(300);await idle(M);
 R.m1.after=await M.evaluate(id=>{const t=state.trades.find(x=>x.id===id);return {ec:t.entryComment,av:t.avoidable,lt:t.lossType||null,lev:t.leverage};},BTC);
 /* 새로고침 → 기기 저장본에 남았는지 */
 await M.reload();await M.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await M.waitForTimeout(400);await login(M);
 R.m1.reload=await M.evaluate(id=>{const t=state.trades.find(x=>x.id===id);return {ec:t.entryComment,av:t.avoidable,lt:t.lossType||null,lev:t.leverage};},BTC);
 /* 다음 올리기에 남는지 */
 R.m1.sync=await sync(M,'edit');
 R.m1.cloud=(()=>{const t=C.payload.trades.find(x=>x.id===BTC);return t?{ec:t.entryComment,av:t.avoidable,lt:t.lossType||null,lev:t.leverage}:null;})();
 /* O(?v159=0): 예전 잠금 그대로 */
 R.g1o=await gate(O);
 await vis(O,'button[data-page="records"]').click();await O.waitForTimeout(250);
 R.o1={page:await O.evaluate(()=>currentPage),toast:await O.evaluate(()=>$('toast').hidden?'':$('toast').textContent)};
 await ungate(O);await O.evaluate(()=>window.__pp);await idle(O);
 /* ===== 2) 저장 중 올린 편집이 이어서 저장·올라감(저장 대기열): 잡아 둔 persist 중 다른 거래 편집 ===== */
 R.g2=await gate(M);
 R.m2=await M.evaluate(()=>{const t=state.trades.find(x=>x.name==='ETH');t.review='저장 중 편집';touch(t);const p2=persist();return {ib:interactionBusy(),pend:!!p2};});
 await ungate(M);await M.evaluate(()=>window.__pp);await idle(M);
 R.m2.dev=await M.evaluate(async()=>{const r=await new Promise((res,rej)=>{const tx=db.transaction('records','readonly').objectStore('records').get('main');tx.onsuccess=()=>res(tx.result);tx.onerror=()=>rej(tx.error);});const t=(r&&r.trades||[]).find(x=>x.name==='ETH');return t?t.review:null;});
 R.m2.sync=await sync(M,'edit');R.m2.cloud=(C.payload.trades.find(x=>x.name==='ETH')||{}).review||null;
 /* ===== 3) 단단한 구간(가져오기 중): 보기 통과, 데이터 클릭은 대기열 → 끝나면 재실행, 토스트 없음 ===== */
 await M.evaluate(id=>{$('toast').hidden=true;if($('tradeDialog').open)$('tradeDialog').close();setPage('dashboard');openTrade(id);},BTC);await M.waitForTimeout(300);
 await M.evaluate(()=>{importing=true;});
 R.h={hard:await M.evaluate(()=>interactionBusy())};
 await M.evaluate(()=>{document.querySelector('#tradeDialog form.field-grid input[name="leverage"]').value='3';});await M.locator('#tradeDialog form.field-grid button[type="submit"]').first().dispatchEvent('click');await M.waitForTimeout(300);
 R.h.levWhile=await M.evaluate(id=>state.trades.find(x=>x.id===id).leverage,BTC);R.h.q=await M.evaluate(()=>V159.q.length);
 await M.evaluate(()=>{importing=false;});await M.waitForTimeout(700);await idle(M);
 R.h.levAfter=await M.evaluate(id=>state.trades.find(x=>x.id===id).leverage,BTC);R.h.replay=await M.evaluate(()=>V159.st.replay);
 await M.evaluate(()=>{if($('tradeDialog').open)$('tradeDialog').close();importing=true;});
 await vis(M,'button[data-page="calendar"]').click();await M.waitForTimeout(250);
 R.h.navPage=await M.evaluate(()=>currentPage);await M.evaluate(()=>{importing=false;});
 R.h.toast=await M.evaluate(()=>$('toast').hidden?'':$('toast').textContent);
 await idle(M);
 /* ===== 4) 합치기 반영과 동시 입력: PC 변경 → M 받는 중(직렬화 뒤·바꿔 끼우기 전 잡아 둠)에 M 입력 ===== */
 await sync(P,'poll');
 R.p4=await P.evaluate(()=>{const g=n=>state.trades.find(t=>t.name===n);g('SOL').review='PC 리뷰';touch(g('SOL'));g('DOGE').exitComment='PC 청산';touch(g('DOGE'));return persist();});
 R.p4s=await sync(P,'edit');
 const XRP=await id(M,'XRP');
 await M.evaluate(()=>{if(!window.__ld0){window.__ld0=v117Load;v117Load=async function(name,...a){if(name==='NOW'&&window.__ag){window.__inAd=(window.__inAd||0)+1;await window.__ag;}return window.__ld0.call(this,name,...a);};}
  window.__ag=new Promise(r=>window.__agOpen=()=>{window.__ag=null;r();});window.__inAd=0;window.__sp=v110Sync('poll',{force:true});});
 await M.waitForFunction(()=>window.__inAd>0,null,{timeout:30000}).catch(()=>R.noAdopt=1);
 /* 그 사이 M 입력: XRP 진입 코멘트(화면 글상자), BTC 레버리지(폼 방식 직접 바꿈+persist), DOGE 청산 코멘트(PC 와 같은 칸) */
 await M.evaluate(id=>{openTrade(id);},XRP);await M.waitForTimeout(300);
 const ta4=vis(M,'#tradeDialog textarea[data-v132="entryComment"]');await ta4.click();await ta4.fill('');await ta4.pressSequentially('합치기 중 폰 입력',{delay:10});
 await M.evaluate(()=>{const a=document.activeElement;if(a&&a.blur)a.blur();});
 R.m4in=await M.evaluate(()=>{const g=n=>state.trades.find(t=>t.name===n);const b=g('BTC');b.leverage=7;touch(b);persist();const d=g('DOGE');d.exitComment='폰 청산';touch(d);persist();return {ib:interactionBusy(),busy:V110.busy};});
 await M.waitForTimeout(300);
 await M.evaluate(()=>{window.__agOpen();return window.__sp;});await idle(M);
 R.m4=await M.evaluate(()=>{const g=n=>state.trades.find(t=>t.name===n);const cf=(state.v110Conflicts||[]).filter(c=>c&&c.field==='exitComment');
  return {xrp:g('XRP').entryComment,btcLev:g('BTC').leverage,sol:g('SOL').review,doge:g('DOGE').exitComment,cf:cf.map(c=>[c.kept,c.lost]),touch:V159.st.touch,cfN:V159.st.cf,adopt:V110.n.adopt};});
 R.m4.sync=await sync(M,'edit');
 R.m4.cloud=(()=>{const g=n=>C.payload.trades.find(t=>t.name===n)||{};const cf=(C.payload.v110Conflicts||[]).filter(c=>c&&c.field==='exitComment');return {xrp:g('XRP').entryComment,btcLev:g('BTC').leverage,sol:g('SOL').review,doge:g('DOGE').exitComment,cf:cf.map(c=>[c.kept,c.lost])};})();
 R.p4b=await (async()=>{await sync(P,'poll');return P.evaluate(()=>{const g=n=>state.trades.find(t=>t.name===n);return {xrp:g('XRP').entryComment,btcLev:g('BTC').leverage,doge:g('DOGE').exitComment};});})();
 /* 화면 */
 await M.evaluate(()=>{if($('tradeDialog').open)$('tradeDialog').close();setPage('dashboard');renderAll();window.scrollTo(0,0);});await M.waitForTimeout(400);
 await M.screenshot({path:path.join(outDir,'t159-mob-dash.png')}).catch(e=>R.shotErr=e.message);
 R.over=await M.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
 R.dbg=await M.evaluate(()=>v159Debug().st);
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

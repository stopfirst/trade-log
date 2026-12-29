/* v146 QA — 새 출발이 다른 기기(폰)에 반영되는지(PC 두 번째 새 출발 → 폰), 지난 세대 충돌·일지 빈 칸 정리. PC 1440 + 폰 390 두 대(M: 기준 사본 있음, Q: 기준 사본 없음·저장 시각 더 최근).
   모의 클라우드·hl_fills(t126 과 같은 node 메모리 모의, 가짜 주소 0x1111…). 시계 10-31 12:00 KST.
   (1) 옛 거래(10-27) → PC 1차 새 출발(10-28 00:00) → 세 기기 반영
   (2) 이후 거래 ETH·SOL·DOGE(종료)·XRP(보유) 세 기기 수집 · ETH·DOGE 진입 코멘트를 PC·폰 양쪽에서 고쳐 충돌 2건 · 일지 빈 칸 기준일 10-01
   (3) PC 2차 새 출발(지금, XRP 이월) → 올림 · 폰 M 은 그사이 SOL 복기 고침
   (4) 폰 M 동기화 → 클라우드 세대·활성 = 이월 XRP만·보관함 4·충돌 0(보관함 v146Conf 로 이동, 지우지 않음)·일지 빈 칸 0·SOL 폰 복기는 보관함으로
   (5) 폰 Q: 기준 사본 지우고 저장 시각 +60초 → 동기화 → 같은 새 세대(옛 세대가 이기지 않음)·PC 도 그대로(되돌아가지 않음)
   (6) 활성에 기준 시각 이전 거래가 끼어든 상태(병합 밖 경로 흉내) → 일지 빈 칸에 안 셈 → 다음 동기화 뒤 보관함으로
   (7) PC 새 출발 취소 → 폰도 1차 세대로 복원(genAt)
   (8) 폰 대시보드 390: 빈 칸 카드 없음·헤더 충돌 0·넘침 없음 · ?v146=0 은 v145 동작(충돌 남음) — 기준 사본 없는 폰 Q2 로 확인 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const A='0x'+'1'.repeat(40),PRJ='https://abcdefghijklmnop.supabase.co';
/* ---- 모의 클라우드 ---- */
const C={rev:0,payload:null,updated:null,hist:[],cas:[],fills:[],nextId:1};
function cloud(req){const u=new URL(req.url),p=u.pathname,q=u.search;
 if(p==='/rest/v1/journal_cloud'){if(q.includes('payload'))return C.rev?[{revision:C.rev,payload:C.payload,updated_at:C.updated}]:[];return C.rev?[{revision:C.rev,updated_at:C.updated}]:[];}
 if(p==='/rest/v1/rpc/journal_cas'){const b=req.body||{};const ok=b.p_payload&&b.p_payload.format==='trade-journal-hyperliquid'&&Array.isArray(b.p_payload.trades);C.cas.push({dev:req.dev,exp:b.p_expected_revision,cur:C.rev,ok,n:ok?b.p_payload.trades.length:-1});if(!ok)return {__status:400,message:'bad payload'};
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

const K=s=>Date.parse(s),tt=(d,h)=>K(d+'T'+h+':00+09:00');
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';const URL0=base+'?journal=hyperliquid&v184s=0';/* v184s=0: 충돌을 보관함으로 옮기는 v146·v147 동작 검사(v184 는 충돌을 PC 값으로 자동 정리) */
 const mkCtx=async(W,dev)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',acceptDownloads:true,...(W<500?{isMobile:true,hasTouch:true}:{})});
  await ctx.exposeBinding('__cloud',(src,req)=>cloud({...req,dev}));await ctx.addInitScript(init,[A]);return ctx;};
 const open=async(ctx,name,url)=>{const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>{R.errors.push(name+' 대화상자 '+d.type());d.accept();});
  await p.goto(url||URL0);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(500);return p;};
 const login=p=>p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};V110.auto=false;v110Paint();state.settings.v92From='2026-10-01';},PRJ);
 const sync=p=>p.evaluate(async()=>{for(let i=0;i<120&&(V110.busy||publicBusy>0);i++)await new Promise(r=>setTimeout(r,100));const r=await v110Sync('test',{force:true});for(let i=0;i<120&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return r;});
 const hl=p=>p.evaluate(async()=>{for(let i=0;i<100&&(hlcBusy||hlcBlocked());i++)await new Promise(r=>setTimeout(r,100));await hlcSync(true);for(let i=0;i<100&&publicBusy>0;i++)await new Promise(r=>setTimeout(r,100));return state.trades.map(t=>t.name).sort();});
 const push=list=>{for(const f of list)C.fills.push({id:C.nextId++,raw:f});};
 const snap=p=>p.evaluate(()=>{const c=state.settings.v126||null,Ar=state.v126Archive||null;let gaps=-1;try{gaps=v92Rows().length;}catch{}
  return {act:state.trades.map(t=>t.name+(t.v126Carry?'*':'')).sort(),arc:Ar?Ar.state.trades.map(t=>t.name).sort():null,arcEp:Ar&&Ar.epoch||null,ep:c&&c.epoch||null,on:!!(c&&c.on),
   conf:(state.v110Conflicts||[]).length,open:v110Open().length,kept:Ar?(Ar.v146Conf||[]).length:0,gaps,block:!!V110.block,leftover:(state.v126Leftover||[]).length,
   solRev:Ar?((Ar.state.trades.find(t=>t.name==='SOL')||{}).review||''):null};});
 const over=()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
 const ctxP=await mkCtx(1440,'pc'),ctxM=await mkCtx(390,'mob'),ctxQ=await mkCtx(390,'mob2'),ctxQ2=await mkCtx(390,'mob3');
 const P=await open(ctxP,'PC'),M=await open(ctxM,'MOB'),Q=await open(ctxQ,'MOB2'),Q2=await open(ctxQ2,'MOB3',URL0+'&v146=0&v184f=0');
 const all=[P,M,Q,Q2];for(const p of all)await login(p);
 /* (1) */
 push([fill('BTC',K('2026-10-27T19:00:00+09:00'),'B',1,100,0,'Open Long',0),fill('BTC',K('2026-10-27T21:00:00+09:00'),'A',1,98,1,'Close Long',-2)]);
 for(const p of all){await hl(p);await sync(p);}
 R.s1=await P.evaluate(async c=>await v126Start(c),K('2026-10-28T00:00:00+09:00'));await sync(P);for(const p of [M,Q,Q2])await sync(p);
 R.ep1=(await snap(P)).ep;R.ep1m=[(await snap(M)).ep,(await snap(Q)).ep,(await snap(Q2)).ep];
 /* (2) */
 push([fill('ETH',tt('2026-10-29','01:00'),'B',1,100,0,'Open Long',0),fill('ETH',tt('2026-10-29','02:00'),'A',1,103,1,'Close Long',3),
  fill('SOL',tt('2026-10-29','03:00'),'A',2,50,0,'Open Short',0),fill('SOL',tt('2026-10-29','04:00'),'B',2,51,-2,'Close Short',-2),
  fill('DOGE',tt('2026-10-30','01:00'),'B',3,10,0,'Open Long',0),fill('DOGE',tt('2026-10-30','04:00'),'A',3,9,3,'Close Long',-3),
  fill('XRP',tt('2026-10-30','05:00'),'B',5,2,0,'Open Long',0)]);
 for(const p of all){await hl(p);await sync(p);}await sync(P);
 const edit=(p,v)=>p.evaluate(async v=>{for(const n of ['ETH','DOGE']){const t=state.trades.find(x=>x.name===n);t.entryNote=n+' '+v;touch(t);}await persist();},v);
 await edit(P,'PC 글');await edit(M,'폰 글');await sync(P);await sync(M);await sync(P);for(const p of [Q,Q2])await sync(p);
 R.before={p:await snap(P),m:await snap(M),q:await snap(Q),q2:await snap(Q2)};
 /* (3) */
 R.s2=await P.evaluate(async()=>await v126Start());R.push2=await sync(P);
 R.cloud2={act:C.payload.trades.map(t=>t.name).sort(),ep:C.payload.settings.v126.epoch,conf:(C.payload.v110Conflicts||[]).length};
 await M.evaluate(async()=>{const t=state.trades.find(x=>x.name==='SOL');t.review='폰 복기';touch(t);await persist();});
 /* (4) */
 R.mSync=await sync(M);R.m=await snap(M);R.mSync2=await sync(M);
 R.pSync=await sync(P);R.p=await snap(P);R.cloudM={ep:C.payload.settings.v126.epoch,act:C.payload.trades.map(t=>t.name).sort(),conf:(C.payload.v110Conflicts||[]).length};
 /* (5) */
 R.qPrep=await Q.evaluate(async()=>{await v110Tx('kv','readwrite',s=>s.delete(v110BaseKey()));try{V117.base=null;V117.sent.delete('BASE');}catch{}state.updatedAt=Date.now()+60000;await persist();return !!(await v110GetBase());});
 R.qSync=await sync(Q);R.q=await snap(Q);R.qDbg=await Q.evaluate(()=>{const d=v146Debug();return {win:d.st.win,last:d.last&&{side:d.last.side,noBase:d.last.noBase},on:d.on};});
 R.pSync5=await sync(P);R.p5=await snap(P);R.cloudQ=C.payload.settings.v126.epoch;
 /* (6) */
 R.inj=await M.evaluate(async()=>{const ar=state.v126Archive.state.trades.find(t=>t.name==='DOGE');const x=JSON.parse(JSON.stringify(ar));delete x.v126CarryCopy;x.updatedAt=Date.now();state.trades=[...state.trades,x];
  const g=v92Rows().length,nr=v111NeedReview(x);const d=v146Debug();return {gaps:g,need:nr,pre:d.active.preCut};});
 R.injSync=await sync(M);R.inj2=await snap(M);
 /* (8) 폰 대시보드 */
 await M.evaluate(()=>{setPage('dashboard');renderAll();});await M.waitForTimeout(400);
 R.dash=await M.evaluate(()=>{const g=$('v92Dash');const cf=document.querySelector('.header-right [id*="v110"][id*="onf"], .v110-conf');const chips=[...document.querySelectorAll('.header-right *')].filter(e=>e.children.length===0&&/충돌/.test(e.textContent)&&e.getClientRects().length).map(e=>e.textContent);
  return {gapCard:!!(g&&!g.hidden&&g.getClientRects().length),chips,docScroll:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
 R.info=await M.evaluate(()=>{try{return v108Info().replace(/<[^>]+>/g,'');}catch(e){return 'ERR '+e.message;}});
 await M.screenshot({path:path.join(outDir,'mob-dash.png')}).catch(e=>R.shotErr=e.message);
 /* ?v146=0 (Q2: 기준 사본 없음·저장 시각 최근) */
 await Q2.evaluate(async()=>{await v110Tx('kv','readwrite',s=>s.delete(v110BaseKey()));try{V117.base=null;V117.sent.delete('BASE');}catch{}state.updatedAt=Date.now()+60000;await persist();});
 R.q2Off=await Q2.evaluate(async()=>{const C0=null;return {on:v146Debug().on};});
 const cloudBefore=JSON.parse(JSON.stringify(C.payload)),revBefore=C.rev;
 R.q2Sync=await sync(Q2);R.q2=await snap(Q2);
 /* v145 동작은 클라우드를 옛 세대로 되돌림 — 다음 검사를 위해 클라우드를 되돌려 둠(테스트 전용) */
 R.q2Cloud=C.payload.settings.v126.epoch;C.hist.push({revision:C.rev,payload:C.payload});C.rev++;C.payload=cloudBefore;
 /* (7) 취소 */
 await P.evaluate(async()=>{await v110Sync('test',{force:true});});
 R.undo=await P.evaluate(async()=>{const ok=await v126Undo();await new Promise(r=>setTimeout(r,300));const c=state.settings.v126;return {ok,ep:c&&c.epoch,on:!!(c&&c.on),gen:!!(c&&c.genAt)};});
 R.uSyncP=await sync(P);R.uSyncM=await sync(M);R.um=await snap(M);R.up=await snap(P);
 R.over=await P.evaluate(over);R.overM=await M.evaluate(over);
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

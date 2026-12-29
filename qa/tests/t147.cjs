/* v147 QA — PC 2차 새 출발이 폰에서 '동기화 확인 필요'(v110 차단)로 막히던 것. PC 1440 + 폰 390. 모의 클라우드·hl_fills(t146 과 같은 node 메모리 모의, 가짜 주소 0x1111…), 시계 10-31 12:00 KST.
   공통 준비: 옛 거래(10-26) → PC 1차 새 출발(10-27 00:00) → 이후 거래 12(10-27~10-29, 종료) + XRP 보유 → 두 기기 수집·동기화 → 진입 코멘트 3건 양쪽 수정(충돌 3)
   (A) PC 가 2차 전에 거래 6개를 재묶기(id·tradeKey 바뀜, 체결 키 같음) → PC 2차 새 출발 → 폰 O(?v147=0 = v146): 'blocked'·1차 세대·충돌 3 그대로(사용자 증상 재현)
       폰 M(v147): 합치기 전 클라우드 새 세대가 보이면 1차 세대 충돌 3건 배지에서 빠짐 → 동기화 'pushed'·2차 세대·활성 XRP 이월만·보관함 13·충돌 0·차단 없음·재묶음 6 찾음·못 찾음 0
       폰 M 이 옛 세대로 되돌아간 저장본(앱 저장 실패 흉내, 기준 사본은 2차) → 동기화해도 2차 세대 유지·클라우드도 2차(옛 세대가 이기지 않음)
   (B) PC 가 2차 전에 거래 6개 삭제 → 2차 새 출발 → 폰 M: 합침(2차 세대)·못 찾은 6개는 보관함 v147Kept 에 보관(클라우드·PC 에도)·폰에서 고친 복기는 보관함에
   (C) 새 출발 없이 PC 가 6개 삭제 → 폰 M: 예전처럼 멈춤('blocked') + 문구에 '어디에도 없음 6' (다른 기기 대량 삭제 안전장치 유지)
   폰 390 대시보드 넘침 없음·스크린샷 */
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

const K=s=>Date.parse(s);
const over=()=>{const d=document.documentElement;return d.scrollWidth>d.clientWidth+1;};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';const URL0=base+'?journal=hyperliquid&v184s=0';/* v184s=0: 충돌을 보관함으로 옮기는 v146·v147 동작 검사(v184 는 충돌을 PC 값으로 자동 정리) */
 const mkCtx=async(W,dev)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',acceptDownloads:true,...(W<500?{isMobile:true,hasTouch:true}:{})});
  await ctx.exposeBinding('__cloud',(src,req)=>cloud({...req,dev}));await ctx.addInitScript(init,[A]);return ctx;};
 const open=async(ctx,name,url,quietDialog)=>{const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>{if(!quietDialog)R.errors.push(name+' 대화상자 '+d.type());d.accept();});
  await p.goto(url||URL0);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);return p;};
 const login=p=>p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};V110.auto=false;v110Paint();},PRJ);
 const sync=p=>p.evaluate(async()=>{for(let i=0;i<120&&(V110.busy||publicBusy>0);i++)await new Promise(r=>setTimeout(r,100));const r=await v110Sync('test',{force:true});for(let i=0;i<120&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return r;});
 const hl=p=>p.evaluate(async()=>{for(let i=0;i<100&&(hlcBusy||hlcBlocked());i++)await new Promise(r=>setTimeout(r,100));await hlcSync(true);for(let i=0;i<100&&publicBusy>0;i++)await new Promise(r=>setTimeout(r,100));return state.trades.length;});
 const push=list=>{for(const f of list)C.fills.push({id:C.nextId++,raw:f});};
 const snap=p=>p.evaluate(()=>{const c=state.settings.v126||null,Ar=state.v126Archive||null;
  return {act:state.trades.map(t=>t.name+(t.v126Carry?'*':'')).sort(),arcN:Ar?Ar.state.trades.length:null,arcEp:Ar&&Ar.epoch||null,ep:c&&c.epoch||null,conf:(state.v110Conflicts||[]).length,open:v110Open().length,
   st:V110.st,block:!!V110.block,msg:V110.err||'',kept:Ar&&Ar.v147Kept?Ar.v147Kept.map(g=>(g.trades||[]).length):[],solRev:Ar?((Ar.state.trades.find(t=>t.review==='폰 복기')||{}).review||null):null};});
 const tt=(d,h)=>K(d+'T'+h+':00+09:00');
 const reset=()=>{C.rev=0;C.payload=null;C.updated=null;C.hist=[];C.cas=[];C.fills=[];C.nextId=1;};
 async function setup(tagS,phones){reset();const ctxP=await mkCtx(1440,'pc'+tagS);const P=await open(ctxP,'PC'+tagS);await login(P);const Ms=[];
  for(const [nm,q] of phones){const c=await mkCtx(390,'mob'+tagS+nm);const m=await open(c,nm+tagS,URL0+(q||''),true);await login(m);Ms.push(m);}
  push([fill('BTC',tt('2026-10-26','19:00'),'B',1,100,0,'Open Long',0),fill('BTC',tt('2026-10-26','21:00'),'A',1,98,1,'Close Long',-2)]);
  await hl(P);await sync(P);for(const m of Ms){await hl(m);await sync(m);}
  const s1=await P.evaluate(async c=>await v126Start(c),tt('2026-10-27','00:00'));await sync(P);for(const m of Ms)await sync(m);
  const coins=['ETH','SOL','DOGE','XRP','BTC'],L=[];
  for(let i=0;i<12;i++){const day='2026-10-'+String(27+Math.floor(i/4)).padStart(2,'0'),h=String(1+(i%4)*5).padStart(2,'0');const c=coins[i%5];L.push(fill(c,tt(day,h+':00'),'B',1,100,0,'Open Long',0),fill(c,tt(day,h+':30'),'A',1,100+(i%3-1),1,'Close Long',(i%3-1)));}
  L.push(fill('XRP',tt('2026-10-30','23:00'),'B',5,2,0,'Open Long',0));push(L);
  await hl(P);await sync(P);for(const m of Ms){await hl(m);await sync(m);}await sync(P);
  const edit=(p,v)=>p.evaluate(async v=>{const ts=state.trades.filter(t=>!t.v126Carry).sort((a,b)=>String(a.id)<String(b.id)?-1:1).slice(0,3);for(const t of ts){t.entryNote=t.name+' '+v;touch(t);}await persist();},v);
  await edit(P,'PC 글');for(const m of Ms)await edit(m,'폰 글');await sync(P);for(const m of Ms)await sync(m);await sync(P);
  return {P,Ms,s1,ep1:await P.evaluate(()=>state.settings.v126.epoch)};}
 const mut=(P,k,del)=>P.evaluate(async([k,del])=>{const ts=state.trades.filter(t=>!t.v126Carry&&calcTrade(t).done).sort((a,b)=>String(a.id)<String(b.id)?-1:1).slice(-k);
   for(const t of ts){if(del){state.graveyard=[...(state.graveyard||[]),{id:String(t.id),tradeKey:t.sync&&t.sync.tradeKey,at:Date.now()}];state.trades=state.trades.filter(x=>x!==t);continue;}
    const old=String(t.id);t.id=old.replace(/:(long|short)$/,':rg:$1');t.sync={...t.sync,tradeKey:(t.sync.tradeKey||'')+':rg'};state.sync={...(state.sync||{}),conflicts:[...((state.sync&&state.sync.conflicts)||[]),{trade:{id:old},reason:'BACKFILL_REGROUP_REQUIRES_REVIEW'}]};touch(t);}
   await persist();return state.trades.length;},[k,del]);
 /* ---- (A) 재묶기 ---- */
 {const {P,Ms:[O,M],s1,ep1}=await setup('A',[['O','&v147=0&v184f=0'],['M','']]);R.a={s1,ep1};
  R.a.before=await snap(M);R.a.mut=await mut(P,6,false);R.a.mutSync=await sync(P);
  R.a.s2=await P.evaluate(async()=>await v126Start());R.a.push2=await sync(P);R.a.ep2=C.payload.settings.v126.epoch;R.a.cloud2={act:C.payload.trades.map(t=>t.name).sort(),arcN:C.payload.v126Archive.state.trades.length};
  R.a.oSync=await sync(O);R.a.o=await snap(O);R.a.oOn=await O.evaluate(()=>v147Debug().on);
  R.a.hide=await M.evaluate(()=>{const n0=v110Open().length;const keep=V146.remote;V146.remote={cfg:{on:true,epoch:'qa-newer',cutoff:Date.now()+36e5,gen:v147Gen(state.settings.v126)+1000},at:Date.now()};const n1=v110Open().length;V146.remote=keep;return {n0,n1,n2:v110Open().length,conf:(state.v110Conflicts||[]).length,hc:V147.st.hideConf};});
  R.a.mSync=await sync(M);R.a.m=await snap(M);R.a.dbg=await M.evaluate(()=>{const d=v147Debug();return {on:d.on,newer:d.last&&d.last.newer,found:d.last&&d.last.found,lost:d.last&&d.last.lost,allow:d.st.allowNewer};});
  R.a.mSync2=await sync(M);R.a.pSync=await sync(P);R.a.p=await snap(P);R.a.cloudM={ep:C.payload.settings.v126.epoch,act:C.payload.trades.map(t=>t.name).sort()};
  /* 옛 세대로 되돌아간 저장본(기준 사본은 2차) */
  R.a.stale=await M.evaluate(async()=>{const S=JSON.parse(JSON.stringify(state));const prev=state.v126Archive.prev;const c1={...prev.prevCfg||{},on:true};
   const cfg1=prev&&{on:true,v:1,epoch:prev.epoch,cutoff:prev.cutoff,day:prev.day,at:prev.at,carry:[],market:prev.market};
   state.settings={...state.settings,v126:cfg1};state.v126Archive=prev;state.updatedAt=Date.now()+60000;await persist();return {ep:state.settings.v126.epoch};});
  R.a.staleSync=await sync(M);R.a.ms=await snap(M);R.a.cloudS=C.payload.settings.v126.epoch;R.a.pick=await M.evaluate(()=>v147Debug().st.pick+((window.V184&&V184.st.regress)||0));/* v184: 병합 없이 바로 올리는 길은 v184Regress 가 막음 */
  await M.evaluate(()=>{setPage('dashboard');renderAll();});await M.waitForTimeout(300);R.a.overM=await M.evaluate(over);
  await M.screenshot({path:path.join(outDir,'t147-mob-dash.png')}).catch(e=>R.shotErr=e.message);}
 /* ---- (B) 삭제 + 2차 새 출발 ---- */
 {const {P,Ms:[M],ep1}=await setup('B',[['M','']]);R.b={ep1};R.b.mut=await mut(P,6,true);R.b.mutSync=await sync(P);
  R.b.s2=await P.evaluate(async()=>await v126Start());R.b.push2=await sync(P);R.b.ep2=C.payload.settings.v126.epoch;
  R.b.medit=await M.evaluate(async()=>{const t=state.trades.filter(x=>!x.v126Carry).sort((a,b)=>String(a.id)<String(b.id)?-1:1)[0];t.review='폰 복기';touch(t);await persist();return t.id;});
  R.b.mSync=await sync(M);R.b.m=await snap(M);R.b.dbg=await M.evaluate(()=>{const d=v147Debug();return {lost:d.last&&d.last.lost,kept:d.st.kept};});
  R.b.where=await M.evaluate(id=>{const A=state.v126Archive;const t=A.state.trades.find(x=>x.id===id);return {inArc:!!t,kept:(t&&t.review==='폰 복기')||(A.conflicts||[]).some(c=>c.id===id&&c.copy&&c.copy.review==='폰 복기'),act:state.trades.some(x=>x.id===id)};},R.b.medit);R.b.cloudKept=(C.payload.v126Archive.v147Kept||[]).map(g=>(g.trades||[]).length);R.b.pSync=await sync(P);R.b.p=await snap(P);}
 /* ---- (C) 새 출발 없이 삭제 ---- */
 {const {P,Ms:[M],ep1}=await setup('C',[['M','']]);R.c={ep1};R.c.mut=await mut(P,6,true);R.c.mutSync=await sync(P);
  R.c.mSync=await sync(M);R.c.m=await snap(M);R.c.cloudEp=C.payload.settings.v126.epoch;}
 R.over=await (async()=>false)();
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

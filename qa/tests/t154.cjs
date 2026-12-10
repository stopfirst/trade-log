/* v154 QA — 새 출발 뒤 올리기 안전장치(v110Guard)가 '이 기기 거래 수(11)가 클라우드(858)보다 크게 적어 자동 저장을 멈췄어요'로 막던 것. PC 1440, 모의 클라우드·hl_fills(t147 과 같은 node 메모리 모의, 가짜 주소 0x1111…).
   공통 준비: 옛 거래 OLD개(09-01~, 새 출발 이전) + 이후 거래 12(10-27~10-29) 수집 → 클라우드(OLD+12) → PC 새 출발(10-27 00:00) → 클라우드 활성 12·보관함 OLD
   → 다른 기기가 옛 저장본(OLD+12, 새 출발 없음)을 다시 올림 → PC 는 이후 거래 1개를 잃은 상태(11) + 기준 사본(rev) 없음
   (A) OLD=846(클라우드 858): v154 끔(V154.on=false 흉내) → 'blocked'·문구 '(11)…클라우드(858)' 재현 → 켜고 다음 동기화 → 'pushed'(이미 멈춘 기기 자동 재판정)·
       클라우드 활성 12(클라우드에만 있던 이후 거래 1개 합쳐 옴)·옛 거래 858개 모두 활성∪보관함에 있음(삭제 없음)·기준 rev 저장·다시 동기화 'same'.
       + 가드 단위: 새 출발 이전인데 어디에도 없는 클라우드 거래 3개 → 보관함 v147Kept 에 보존(true=다시 돌림) → 두 번째 판정은 통과
   (B) OLD=20: PC 가 이후 거래 8개 삭제(무덤) + 기준 없음 + 클라우드 옛 저장본 → v154 여전히 'blocked'(새 출발 이후 12개 중 8개 빠짐)·클라우드 그대로
   (C) OLD=30, ?v154=0 → 예전처럼 'blocked'(v153 동작), v154Debug().on=false */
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
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';const URL0=base+'?journal=hyperliquid';
 const mkCtx=async(W,dev)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',acceptDownloads:true,...(W<500?{isMobile:true,hasTouch:true}:{})});
  await ctx.exposeBinding('__cloud',(src,req)=>cloud({...req,dev}));await ctx.addInitScript(init,[A]);return ctx;};
 const open=async(ctx,name,url,quietDialog)=>{const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>{if(!quietDialog)R.errors.push(name+' 대화상자 '+d.type());d.accept();});
  await p.goto(url||URL0);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);return p;};
 const login=p=>p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};V110.auto=false;v110Paint();},PRJ);
 const sync=p=>p.evaluate(async()=>{for(let i=0;i<120&&(V110.busy||publicBusy>0);i++)await new Promise(r=>setTimeout(r,100));const r=await v110Sync('test',{force:true});for(let i=0;i<120&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return r;});
 const hl=p=>p.evaluate(async()=>{for(let i=0;i<100&&(hlcBusy||hlcBlocked());i++)await new Promise(r=>setTimeout(r,100));await hlcSync(true);for(let i=0;i<100&&publicBusy>0;i++)await new Promise(r=>setTimeout(r,100));return state.trades.length;});
 const push=list=>{for(const f of list)C.fills.push({id:C.nextId++,raw:f});};
 const tt=(d,h)=>K(d+'T'+h+':00+09:00');
 const reset=()=>{C.rev=0;C.payload=null;C.updated=null;C.hist=[];C.cas=[];C.fills=[];C.nextId=1;};
 const coins=['BTC','ETH','SOL','DOGE','XRP'];
 const oldFills=n=>{const L=[];for(let i=0;i<n;i++){const d=new Date(Date.UTC(2026,8,1)+Math.floor(i/20)*864e5).toISOString().slice(0,10),h=String(i%20).padStart(2,'0'),c=coins[i%5];
   L.push(fill(c,tt(d,h+':00'),'B',1,100,0,'Open Long',0),fill(c,tt(d,h+':30'),'A',1,100+(i%3-1),1,'Close Long',(i%3-1)));}return L;};
 const postFills=()=>{const L=[];for(let i=0;i<12;i++){const day='2026-10-'+String(27+Math.floor(i/4)).padStart(2,'0'),h=String(1+(i%4)*5).padStart(2,'0');const c=coins[i%5];
   L.push(fill(c,tt(day,h+':00'),'B',1,100,0,'Open Long',0),fill(c,tt(day,h+':30'),'A',1,100+(i%3-1),1,'Close Long',(i%3-1)));}return L;};
 const noBase=p=>p.evaluate(async()=>{await v110Tx('kv','readwrite',s=>s.delete(v110BaseKey()));if(window.V117){V117.base=null;V117.sent.delete('BASE');}try{await v117Call({op:'saveBase',db:'tj-v110-'+(HL?'hl':'us'),key:v117BaseKey(),rev:0,name:'none'}).catch(()=>{});}catch{}V117.base=null;return !!(await v110GetBase());});
 const hasBase=p=>p.evaluate(async()=>{try{V117.base=null;const b=await v117GetBase();return b?b.rev:null;}catch(e){return 'err '+e.message;}});
 const cl=()=>{const P=C.payload||{};const A=P.v126Archive;const chain=[];let a=A;while(a){chain.push(a);a=a.prev;}
  const arc=new Set();for(const x of chain){for(const t of (x.state&&x.state.trades)||[])arc.add(String(t.id));for(const g of x.v147Kept||[])for(const t of g.trades||[])arc.add(String(t.id));}
  return {rev:C.rev,act:(P.trades||[]).length,arcN:A?A.state.trades.length:null,ep:P.settings&&P.settings.v126?P.settings.v126.epoch:null,arc,ids:new Set((P.trades||[]).map(t=>String(t.id)))};};
 async function setup(tagS,OLD,q,mutate){reset();const ctx=await mkCtx(1440,'pc'+tagS);const P=await open(ctx,'PC'+tagS,URL0+(q||''));await login(P);
  push(oldFills(OLD));push(postFills());let n0=await hl(P);for(let k=0;k<3&&n0!==OLD+12;k++){await P.waitForTimeout(800);n0=await hl(P);}
  let s0=await sync(P);for(let k=0;k<3&&!C.payload;k++){await P.waitForTimeout(800);s0=await sync(P);}
  if(!C.payload){console.error('t154 setup: 첫 올리기 없음 n0='+n0+' s0='+s0+' st='+JSON.stringify(await P.evaluate(()=>({st:V110.st,err:V110.err,busy:V110.busy,hlcBusy:typeof hlcBusy!=='undefined'?hlcBusy:null,cas:0}))));}
  const OLDP=JSON.parse(JSON.stringify(C.payload));const oldIds=OLDP.trades.map(t=>String(t.id));
  const st=await P.evaluate(async c=>await v126Start(c),tt('2026-10-27','00:00'));const s1=await sync(P);const after=cl();
  /* 다른 기기 옛 저장본 재업로드(새 출발 없음) */
  C.hist.push({revision:C.rev,payload:C.payload});C.rev++;C.payload=JSON.parse(JSON.stringify(OLDP));C.updated=new Date().toISOString();
  const m=await P.evaluate(mutate);await P.evaluate(async()=>{await persist();});const nb=await noBase(P);
  return {P,info:{n0,s0,st,s1,cloudAfterStart:{act:after.act,arcN:after.arcN},reup:C.payload.trades.length,mut:m,noBase:nb},oldIds};}
 const snap=p=>p.evaluate(()=>({act:state.trades.length,arcN:state.v126Archive?state.v126Archive.state.trades.length:null,st:V110.st,block:!!V110.block,msg:V110.err||'',d:v154Debug()}));
 /* ---- (A) 858 vs 11 ---- */
 {const OLD=+process.env.T154_OLD||846;const {P,info,oldIds}=await setup('A',OLD,'',()=>{const t=state.trades.filter(x=>!x.v126Carry).sort((a,b)=>String(a.id)<String(b.id)?-1:1)[0];state.trades=state.trades.filter(x=>x!==t);return {left:state.trades.length,lost:t.id};});
  R.a={...info,OLD};
  R.a.pre=await P.evaluate(()=>({...V154.st,base:!!V117.base}));R.a.flag=await P.evaluate(()=>{V154.on=false;const c0=V154.st.call;v110Guard({trades:[]},{trades:[]},{},null);return [V154.on,window.V154===V154,V154.st.call-c0,String(v110Guard).slice(0,80)];});R.a.oSync=await sync(P);R.a.post=await P.evaluate(()=>({...V154.st,n:{...V110.n},v117:{...V117.n}}));R.a.o=await snap(P);
  await P.evaluate(()=>{V154.on=true;});R.a.nSync=await P.evaluate(async()=>{const r=await v110Sync('poll',{force:true});for(let i=0;i<100&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return r;});
  if(R.a.nSync==='blocked'&&!(await P.evaluate(()=>!!V110.block)))R.a.nSync2=await sync(P);
  R.a.n=await snap(P);const c=cl();R.a.cloud={act:c.act,arcN:c.arcN,ep:c.ep,epLocal:await P.evaluate(()=>state.settings.v126.epoch)};
  R.a.missing=oldIds.filter(id=>!c.ids.has(id)&&!c.arc.has(id)).length;R.a.lostBack=c.ids.has(String(info.mut.lost));
  R.a.base=await hasBase(P);R.a.baseOk=R.a.base===C.rev;R.a.again=await sync(P);R.a.chip=await P.evaluate(()=>{const e=document.querySelector('#v110Sync .v110-st');return e?e.textContent:'';});
  /* 가드 단위: 새 출발 이전 + 어디에도 없는 클라우드 거래 */
  R.a.unit=await P.evaluate(()=>{const a=state.v126Archive.state.trades.slice(0,3).map((t,i)=>{const x=JSON.parse(JSON.stringify(t));x.id='qa-orph-'+i;x.sync={...(x.sync||{}),tradeKey:'qa-k-'+i,executionKeys:[]};x.entries=(x.entries||[]).map((e,j)=>({...e,sourceKey:'qa-x-'+i+'-'+j}));x.fills=(x.fills||[]).map((e,j)=>({...e,sourceKey:'qa-y-'+i+'-'+j}));return x;});
   const R0={trades:[...state.trades,...a],settings:state.settings};const keep=V110.again;const r1=v110Guard(R0,state,{},{R:R0,M:state});const kept=(state.v126Archive.v147Kept||[]).slice(-1)[0];
   const r2=v110Guard(R0,state,{},{R:R0,M:state});V110.again=keep;return {r1,r2,kept:kept?kept.trades.map(t=>t.id):[],why:kept?kept.why:'',stash:V154.st.stash,chip:V110.st};});
  await P.screenshot({path:path.join(outDir,'t154-pc.png')}).catch(e=>R.shotErr=e.message);}
 /* ---- (B) 새 출발 이후 거래 대량 삭제는 여전히 멈춤 ---- */
 {const {P,info}=await setup('B',20,'',()=>{const ts=state.trades.filter(x=>!x.v126Carry).sort((a,b)=>String(a.id)<String(b.id)?-1:1).slice(0,8);
   for(const t of ts){state.graveyard=[...(state.graveyard||[]),{id:String(t.id),tradeKey:t.sync&&t.sync.tradeKey,at:Date.now()}];state.trades=state.trades.filter(x=>x!==t);}return {left:state.trades.length};});
  R.b=info;const rev0=C.rev;R.b.sync=await sync(P);R.b.m=await snap(P);R.b.cloudSame=C.rev===rev0;R.b.cloudAct=C.payload.trades.length;}
 /* ---- (C) ?v154=0 ---- */
 {const {P,info}=await setup('C',30,'&v154=0',()=>{const t=state.trades.filter(x=>!x.v126Carry)[0];state.trades=state.trades.filter(x=>x!==t);return {left:state.trades.length};});
  R.c=info;R.c.sync=await sync(P);R.c.m=await snap(P);}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

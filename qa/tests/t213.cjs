/* v207-sync QA — 폰(PC 원본 아닌 기기)은 사용자가 직접 고친 변경만 클라우드에 올림 · 칩 단계 표시. 모의 클라우드(이 스크립트 node 메모리)·모의 HL만, 외부 연결 없음.
   PC(1440, tj-v119-dev=pc)가 원본을 올리고 폰(390 터치, tj-v119-dev=mobile)이 받음.
   (0) 판정: 손 입력 없음 = idle · v159 보류 폼 되풀이 = 사용자 · 자동 작업 이름 = auto · 손 입력 직후 = 사용자
   (a) 폰 자동 변경만(손 입력 없음) → 기기 저장 ○ · 올리기 0 · 칩 '동기화' 정상 · 'edit' 건너뜀
   (b) 손 입력 직후라도 자동 작업(hlcSync 이름의 비동기 작업) 안 변경 → 올리기 0
   (c) PC가 올린 변경 → 폰 받기·합치기 ○(자동 변경도 기기에 남음) · 폰 올리기 0
   (d) 폰 화면 입력(메모) + 자동 변경 섞임 → 올림(메모·자동 변경 둘 다 클라우드) · PC가 받음
   (e) 폰 입력 직후 PC가 먼저 올림(경합) → 폰 CAS 실패 → 받아 합쳐 다시 올림 → 메모 유실 없음(클라우드·PC)
   (f) 폰 입력 뒤 올리기 실패 → 새로고침 → '안 올린 사용자 변경'이 기기에 남아 다음 동기화에 올림
   (g) PC: 자동 변경도 예전처럼 올림  (h) ?v207=0 폰: 예전처럼 자동 변경도 올림 · 칩 예전 글
   (i) 칩: 받기 2.5초·올리기 3초 지연 → '받는 중 n초' → '올리는 중 n초 · ≈0.1MB', 올리는 중 초는 단계 시작부터(전체 경과 아님) · v207Debug 단계 시간 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const PRJ='https://abcdefghijklmnop.supabase.co';
const C={rev:0,payload:null,updated:null,cas:[],fulls:0,heads:0,delayFull:0,delayCas:0,failCas:false};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function cloud(req){const u=new URL(req.url),p=u.pathname,q=u.search;
 if(p==='/rest/v1/journal_cloud'){if(q.includes('payload')){C.fulls++;if(C.delayFull)await sleep(C.delayFull);return C.rev?[{revision:C.rev,payload:C.payload,updated_at:C.updated}]:[];}C.heads++;return C.rev?[{revision:C.rev,updated_at:C.updated}]:[];}
 if(p==='/rest/v1/rpc/journal_cas'){const b=req.body||{};if(C.delayCas)await sleep(C.delayCas);if(C.failCas&&req.dev==='mob'){C.cas.push({dev:req.dev,fail:true});return {__status:503,message:'qa down'};}
  const ok=b.p_payload&&Array.isArray(b.p_payload.trades);if(!ok)return {__status:400,message:'bad'};
  if(b.p_expected_revision!==C.rev){C.cas.push({dev:req.dev,exp:b.p_expected_revision,cur:C.rev,conflict:true});return null;}
  C.rev++;C.payload=b.p_payload;C.updated=new Date().toISOString();C.cas.push({dev:req.dev,rev:C.rev});return C.rev;}
 return [];}
const init=()=>{const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   switch(b.type){case 'perpDexs':return J([null]);case 'meta':return J({universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]});case 'metaAndAssetCtxs':return J([{universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]},[{markPx:'100'}]]);
    case 'spotMetaAndAssetCtxs':return J([{universe:[],tokens:[]},[]]);case 'clearinghouseState':return J({assetPositions:[],marginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},crossMarginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},withdrawable:'1000',time:Date.now()});
    default:return J([]);}}
  if(u.includes('.supabase.co/')){let body;try{body=o.body?JSON.parse(o.body):undefined;}catch{}const r=await window.__cloud({url:u,method:o.method||'GET',body});
   if(r&&r.__status)return J({message:r.message},r.__status);return J(r===undefined?null:r);}
  return J({message:'nf'},404);};
 try{window.WebSocket=class{constructor(){this.readyState=3;setTimeout(()=>{try{this.onclose&&this.onclose({});}catch{}},10);}send(){}close(){}addEventListener(){}removeEventListener(){}};}catch{}};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R=globalThis.__R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/?journal=hyperliquid';
 const mk=async(W,dev,role,q='')=>{const ctx=await browser.newContext({viewport:{width:W,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});
  await ctx.exposeBinding('__cloud',(src,req)=>cloud({...req,dev}));await ctx.addInitScript(init);await ctx.addInitScript(r=>{try{localStorage.setItem('tj-v119-dev',r);}catch{}},role);
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(dev+': '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await p.waitForTimeout(500);
  await p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};v110Paint();},PRJ);return {ctx,p};};
 const idle=p=>p.evaluate(async()=>{for(let i=0;i<150&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));});
 /* 자동 예약 끄고 직접 한 번(받기 포함 일반 실행) */
 const sync=(p,why='poll',opt)=>p.evaluate(async([why,opt])=>{let r=false;for(let k=0;k<12;k++){for(let i=0;i<150&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));clearTimeout(V110.kickT);r=await v110Sync(why,opt||undefined);if(r!==false)break;await new Promise(r=>setTimeout(r,700));}return r;},[why,opt||null]);
 const casBy=d=>C.cas.filter(c=>c.dev===d&&c.rev).length;
 const tr=(p,id,k)=>p.evaluate(([id,k])=>{const t=state.trades.find(x=>x.id===id);return t?t[k]:'NO';},[id,k]);
 const cl=(id,k)=>{const t=C.payload&&C.payload.trades.find(x=>x.id===id);return t?t[k]:'NO';};
 const saved=(p,id,k)=>p.evaluate(async([id,k])=>{const s=await v83Read();const t=s&&s.trades.find(x=>x.id===id);return t?t[k]:'NO';},[id,k]);
 const typeNote=async(p,id,k,text)=>{await p.evaluate(id=>openTrade(id,'review'),id);await p.waitForFunction(k=>!!document.querySelector(`#tradeDialog[open] [data-v71-area="${k}"]`),k,{timeout:15000});await p.waitForTimeout(250);
  const L=p.locator(`#tradeDialog [data-v71-area="${k}"]`);await L.scrollIntoViewIfNeeded();await L.tap();await p.keyboard.type(text,{delay:0});await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.waitForTimeout(600);
  await p.evaluate(()=>{const d=$('tradeDialog');if(d&&d.open)d.close();});await p.waitForTimeout(2300);};
 const auto=(p,id,k,v)=>p.evaluate(async([id,k,v])=>{const t=state.trades.find(x=>x.id===id);t[k]=v;touch(t);return persist();},[id,k,v]);
 const dbg=p=>p.evaluate(()=>{const d=v207Debug();return {on:d.on,phone:d.phone,role:d.role,pending:d.ud.pending,skip:d.skip.n,edit:d.skip.edit,push:d.skip.push,user:d.cls.user,autoBy:d.cls.autoBy,idle:d.cls.idle,err:d.err};});
 /* ---- PC 원본 시드 → 클라우드 ---- */
 const P=await mk(1440,'pc','pc');
 await P.p.evaluate(async()=>{const D=Date.now()-86400e3;const ev=(id,ts,sh,px)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.1,seq:ts/1000};};
  const mk=(id,name,open)=>normaliseTrade({schema:5,currency:CURRENCY,market:'HL',id,at:D,name,direction:'long',date:new Date(D).toISOString().slice(0,10),stop:98,stop0:98,initialRisk:null,riskR:1,setup:'눌림',leverage:5,marginMode:'cross',process:'unreviewed',review:'',violations:[],
   entryNote:'',stopNote:'',entries:[ev(id+'e',D,10,100)],fills:open?[]:[ev(id+'f',D+3600e3,10,101)],funding:[],images:[]});
  state.trades=[mk('gA','BTC'),mk('gB','SOL'),mk('gC','ETH',true),mk('gD','DOGE'),mk('gE','AVAX')];await persist();renderAll();});
 R.pc0=await sync(P.p,'test',{force:true});R.rev0=C.rev;
 const M=await mk(390,'mob','mobile');
 R.m0={r:await sync(M.p,'test',{force:true}),ids:await M.p.evaluate(()=>state.trades.map(t=>t.id).sort()),ver:await M.p.evaluate(()=>[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v]),dbg:await dbg(M.p),casMob:casBy('mob')};
 R.cls=await M.p.evaluate(()=>{const g=V207.gAt;V207.gAt=0;function v159Pump(){return v207Cls();}const idle=v207Cls(),pump=v159Pump();V207.gAt=Date.now();function hlcSync(){return v207Cls();}const hl=hlcSync(),user=v207Cls();V207.gAt=g;return {idle,pump,hl,user};});
 await idle(M.p);await M.p.waitForTimeout(1500);await idle(M.p);const cas0=casBy('mob');
 /* (a) 자동 변경만(손 입력 없음): 자동 예약(4초 디바운스) 그대로 둠 */
 R.a={persist:await auto(M.p,'gA','stop',97.5)};await M.p.waitForTimeout(7000);await idle(M.p);
 R.a.casMob=casBy('mob')-cas0;R.a.dev=await saved(M.p,'gA','stop');R.a.cloud=cl('gA','stop');R.a.st=await M.p.evaluate(()=>V110.st);R.a.poll=await sync(M.p,'poll');R.a.casMob2=casBy('mob')-cas0;R.a.dbg=await dbg(M.p);
 /* (b) 손 입력(화면 탭) 직후 자동 작업 변경 */
 await M.p.tap('body',{position:{x:5,y:300}}).catch(()=>{});
 R.b={ok:await M.p.evaluate(async()=>{/* 자동 수집과 같은 이름의 비동기 작업 안에서 저장(스택 판정) */async function hlcSync(){await new Promise(r=>setTimeout(r,30));const t=state.trades.find(x=>x.id==='gC');t.stop=97;touch(t);return persist();}return hlcSync();}),g:await M.p.evaluate(()=>v207Debug().ud.gestureAgoSec)};await M.p.waitForTimeout(500);
 R.b.stop=await tr(M.p,'gC','stop');R.b.poll=await sync(M.p,'poll');R.b.casMob=casBy('mob')-cas0;R.b.dbg=await dbg(M.p);
 /* (c) PC 변경 → 폰 받기·합치기, 폰은 안 올림 */
 await P.p.evaluate(async()=>{const t=state.trades.find(x=>x.id==='gB');v100Stage(t,{review:'PC 복기 B'},10);await v100Flush(true);});R.c={pc:await sync(P.p,'test',{force:true})};
 R.c.poll=await sync(M.p,'poll');R.c.mobB=await tr(M.p,'gB','review');R.c.mobA=await tr(M.p,'gA','stop');R.c.casMob=casBy('mob')-cas0;R.c.fulls=C.fulls;R.c.poll2=await sync(M.p,'poll');R.c.fulls2=C.fulls-R.c.fulls /* 다시 받지 않음(기준 앞당김) */;
 /* (d) 폰 화면 입력 + 자동 변경 섞임 → 올림 */
 await typeNote(M.p,'gD','exitComment','폰 스탑 메모');await auto(M.p,'gE','stop',96);
 R.d={pend:(await dbg(M.p)).pending,r:await sync(M.p,'poll')};await idle(M.p);R.d.casMob=casBy('mob')-cas0;R.d.cloudNote=cl('gD','exitComment');R.d.cloudAuto=cl('gE','stop');R.d.cloudA=cl('gA','stop');R.d.dbg=await dbg(M.p);
 R.d.pc=await sync(P.p,'test',{force:true});R.d.pcNote=await tr(P.p,'gD','exitComment');
 /* (e) 경합: 폰 입력 직후 PC가 먼저 올림 → 폰 다시 받아 합쳐 올림 */
 await M.p.evaluate(()=>{V110.auto=false;});await typeNote(M.p,'gA','entryComment','폰 진입 메모 e');
 await P.p.evaluate(async()=>{const t=state.trades.find(x=>x.id==='gE');v100Stage(t,{review:'PC 복기 E'},10);await v100Flush(true);});await sync(P.p,'test',{force:true});
 await M.p.evaluate(()=>{V110.auto=true;});const conf0=C.cas.filter(c=>c.conflict&&c.dev==='mob').length;
 R.e={r:await sync(M.p,'edit')};await idle(M.p);R.e.conflict=C.cas.filter(c=>c.conflict&&c.dev==='mob').length-conf0;R.e.cloudNote=cl('gA','entryComment');R.e.cloudPc=cl('gE','review');R.e.mobPc=await tr(M.p,'gE','review');
 R.e.pc=await sync(P.p,'test',{force:true});R.e.pcNote=await tr(P.p,'gA','entryComment');R.e.pending=(await dbg(M.p)).pending;
 /* (f) 폰 입력 → 올리기 실패 → 새로고침 → 다음 동기화에 올림 */
 C.failCas=true;await typeNote(M.p,'gB','entryComment','폰 메모 f');R.f={r1:await sync(M.p,'poll'),fails:C.cas.filter(c=>c.fail).length,pend1:(await dbg(M.p)).pending};await idle(M.p);
 await M.p.reload();await M.p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});C.failCas=false;
 await M.p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};},PRJ);
 R.f.pend2=(await dbg(M.p)).pending;R.f.dev=await tr(M.p,'gB','entryComment');R.f.r2=await sync(M.p,'poll');await idle(M.p);R.f.cloud=cl('gB','entryComment');R.f.pend3=(await dbg(M.p)).pending;
 /* (g) PC: 자동 변경도 올림 */
 {const c0=casBy('pc');await auto(P.p,'gD','stop',95.5);R.g={r:await sync(P.p,'edit'),cas:casBy('pc')-c0,cloud:cl('gD','stop'),dbg:await dbg(P.p)};}
 /* (i) 칩 단계: PC 변경 → 폰 입력 → 받기 2.5초·올리기 3초 */
 await P.p.evaluate(async()=>{const t=state.trades.find(x=>x.id==='gC');v100Stage(t,{review:'PC 복기 C'},10);await v100Flush(true);});await sync(P.p,'test',{force:true});
 await M.p.evaluate(()=>{V110.auto=false;});await typeNote(M.p,'gC','exitComment','폰 칩 메모');await M.p.evaluate(()=>{V110.auto=true;});
 C.delayFull=2500;C.delayCas=3000;
 R.i=await M.p.evaluate(async()=>{for(let i=0;i<150&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));clearTimeout(V110.kickT);const seen=[];const t0=Date.now();let on=true;
  const iv=setInterval(()=>{const el=document.querySelector('#v110Sync .v110-st');const t=el?el.textContent:'';if(V110.busy&&(!seen.length||seen[seen.length-1][1]!==t))seen.push([Date.now()-t0,t]);},200);
  const r=await v110Sync('focus');clearInterval(iv);const d=v207Debug();return {r,ms:Date.now()-t0,seen,phase:d.lastRun&&d.lastRun.phase,res:d.lastRun&&d.lastRun.res,mb:d.up.mb,v114:v114Data().filter(x=>x[0]==='v207').map(x=>x[1])};});
 C.delayFull=0;C.delayCas=0;R.i.cloud=cl('gC','exitComment');R.i.pcReview=cl('gC','review');
 await P.ctx.close();await M.ctx.close();
 /* (h) ?v207=0 폰: 예전처럼 자동 변경도 올림 · 칩 예전 글 */
 {const O=await mk(390,'off','mobile','&v207=0');R.h={r0:await sync(O.p,'test',{force:true})};await idle(O.p);const c0=C.cas.filter(c=>c.dev==='off'&&c.rev).length;
  await auto(O.p,'gA','stop',94);C.delayCas=2500;R.h.r=await O.p.evaluate(async()=>{for(let i=0;i<150&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));clearTimeout(V110.kickT);const seen=[];const iv=setInterval(()=>{const el=document.querySelector('#v110Sync .v110-st');if(V110.busy)seen.push(el?el.textContent:'');},300);const r=await v110Sync('edit');clearInterval(iv);return {r,seen:[...new Set(seen)],on:v207Debug().on};});
  C.delayCas=0;R.h.cas=C.cas.filter(c=>c.dev==='off'&&c.rev).length-c0;R.h.cloud=cl('gA','stop');await O.ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();
})().catch(e=>{const R=globalThis.__R||{errors:[]};R.errors.push('fatal '+String(e&&e.message||e).slice(0,300));console.log(JSON.stringify(R));process.exit(0);});

/* v186 QA — HL 일지 클라우드 저장이 '저장 중'에서 영원히 멈추던 것(PC, V117 Worker 경로).
   모의만: Supabase 는 ctx.route 로 node 메모리 모의(가짜 프로젝트·가짜 사용자), HL 은 fetch 모의(가짜 주소 0x1111…). 실제 Supabase·HL 호출 없음.
   준비: 거래 1040건(6시간 간격) → 클라우드 첫 올리기(1040) → 새 출발(최근 27건만 남고 1013건 보관함) → [지금 올리기]
   검사: (A) 새 출발 + 보관 1000건 업로드가 끝남(그 사이 다른 기기가 옛 일지를 고쳐 올린 상태에서 합쳐 올림 — pushed, 클라우드 거래 27·보관함 1013, pushEp 풀림, busy 해제)
         (B) 고착 재현: Worker 가 답하지 않게(모의 hang) → 상한 시간 뒤 busy 해제·V110.err 문구(영원히 '저장 중' 없음)
         (C) [지금 올리기]: busy 면 '저장 중… n초째' 안내, 고착(상한 넘김)이면 이전 실행 끊고 다시 → 결과 문구
         (O) 고침 전(?v186=0): 같은 무응답에서 6초 뒤에도 busy·'저장 중'·오류 문구 없음(사용자 증상 재현)
         (D) CSP: 수량 계산 폼 onsubmit 인라인 없음(addEventListener) · 엔터 눌러도 페이지 이동 없음 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const A='0x'+'1'.repeat(40),PRJ='https://qasync0000000000000.supabase.co',UID='11111111-2222-3333-4444-555555555555';
const C={rev:0,payload:null,cas:[],hang:false,gets:0};
function cloud(url,method,body){const u=new URL(url),p=u.pathname;
 if(p==='/rest/v1/journal_cloud'){C.gets++;const s=decodeURIComponent(u.search);if(/payload/.test(s)&&!/payload->/.test(s))return C.rev?[{revision:C.rev,payload:C.payload,updated_at:new Date().toISOString()}]:[];
  if(/v126/.test(s))return C.rev?[{revision:C.rev,v126:(C.payload&&C.payload.settings&&C.payload.settings.v126)||null}]:[];
  return C.rev?[{revision:C.rev,updated_at:new Date().toISOString()}]:[];}
 if(p==='/rest/v1/rpc/journal_cas'){const b=body||{};const pl=b.p_payload;C.cas.push({exp:b.p_expected_revision,cur:C.rev,n:pl&&Array.isArray(pl.trades)?pl.trades.length:-1,arc:pl&&pl.v126Archive&&pl.v126Archive.state?pl.v126Archive.state.trades.length:null});
  if(b.p_expected_revision!==C.rev)return null;C.rev++;C.payload=pl;return C.rev;}
 if(p==='/auth/v1/token')return {access_token:'tokP',refresh_token:'rP',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user:{id:UID,email:'qa@example.com'}};
 if(p==='/rest/v1/rpc/hl_status')return {address:A,max_fill_id:0,max_funding_id:0,fills_count:0,funding_count:0,cron_active:true,last_ok_at:new Date().toISOString()};
 if(p.startsWith('/rest/v1/rpc/'))return null;
 return [];}
const init=([A])=>{
 const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});const f0=window.fetch.bind(window);
 window.fetch=async(u,o={})=>{const us=String(u&&u.url||u);
  if(us.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   switch(b.type){case 'clearinghouseState':return J({assetPositions:[],marginSummary:{accountValue:'10000',totalNtlPos:'0',totalRawUsd:'10000',totalMarginUsed:'0'},crossMarginSummary:{accountValue:'10000',totalNtlPos:'0',totalRawUsd:'10000',totalMarginUsed:'0'},crossMaintenanceMarginUsed:'0',withdrawable:'10000',time:Date.now()});
    case 'userAbstraction':return J('default');case 'spotClearinghouseState':return J({balances:[{coin:'USDC',token:0,total:'100',hold:'0',entryNtl:'0'}]});
    case 'spotMetaAndAssetCtxs':return J([{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]]);case 'perpDexs':return J([null]);
    case 'meta':return J({universe:['ETH','BTC','SOL'].map(n=>({name:n,szDecimals:2,maxLeverage:20}))});
    case 'metaAndAssetCtxs':return J([{universe:['ETH','BTC','SOL'].map(n=>({name:n,szDecimals:2,maxLeverage:20}))},[1,2,3].map(()=>({markPx:'100',midPx:'100',funding:'0'}))]);
    case 'allMids':return J({ETH:'100',BTC:'100',SOL:'100'});
    default:return J([]);}}
  if(us.includes('.supabase.co/'))return f0(u,o);   /* 메인 경로도 ctx.route 모의로 */
  if(us.startsWith('http://127.0.0.1'))return f0(u,o);
  return J({message:'qa offline'},404);};
 try{window.WebSocket=class{constructor(){this.readyState=3;setTimeout(()=>{try{this.onclose&&this.onclose({});}catch{}},10);}send(){}close(){}addEventListener(){}removeEventListener(){}};}catch{}
};
const seed=async([N,KEEP,PRJ,UID,BIG])=>{const D=Date.now()-86400000;
 const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.12,seq:ts/1000,...(fill?{fillId:fill,sourceKey:'hyperliquid:abc:'+fill}:{})};};
 const mk=i=>{const t0=D-i*6*3600e3;return normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'p'+i,at:t0,name:['ETH','BTC','SOL'][i%3],direction:i%3?'long':'short',date:new Date(t0).toISOString().slice(0,10),stop:90,stop0:90,initialRisk:100,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:i%7?'':'복기 '+i,entryComment:i%2?'진입 코멘트 '+i+' '+'x'.repeat(BIG||200):'',violations:[],entries:[ev('p'+i+'e0',t0,10,100,'e'+i)],fills:[ev('p'+i+'f0',t0+3600e3,10,100+(i%5)-2,'f'+i)],funding:[],images:[]});};
 Object.assign(state.settings,{account:10000});state.trades=Array.from({length:N},(_,i)=>mk(i));await persist();
 localStorage.setItem('tj:supabase-config-v1',JSON.stringify({url:PRJ,key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'}));localStorage.setItem('tj:v14-keep-login','1');
 localStorage.setItem('tj:supabase-session-v1',JSON.stringify({project:PRJ,access_token:'tokP',refresh_token:'rP',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:UID,email:'qa@example.com'}}));
 return {n:state.trades.length,cut:D-(KEEP-1)*6*3600e3-3600e3};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[],csp:[]};const base='http://127.0.0.1:'+srv.address().port+'/';const URL0=base+'?journal=hyperliquid';
 const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul'});   /* bypassCSP 안 함: 실제 CSP 위반 확인 */
 await ctx.route(/\.supabase\.co\//,async r=>{const q=r.request();let body;try{body=q.postData()?JSON.parse(q.postData()):undefined;}catch{}
  if(C.hang&&/journal_cas/.test(q.url())){await new Promise(res=>setTimeout(res,C.hang));}
  const out=cloud(q.url(),q.method(),body);return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:JSON.stringify(out===undefined?null:out)});});
 await ctx.addInitScript(init,[A]);
 const P=await ctx.newPage();P.on('pageerror',e=>R.errors.push(e.message));P.on('console',m=>{const t=m.text();if(/Content Security Policy|inline event handler/i.test(t))R.csp.push(t.slice(0,200));});
 await P.goto(URL0);await P.waitForFunction(()=>window.journalReady===true,null,{timeout:60000});
 const sd=await P.evaluate(seed,[1040,27,PRJ,UID,0]);
 await P.goto(URL0);await P.waitForFunction(()=>window.journalReady===true,null,{timeout:60000});
 await P.evaluate(()=>{V110.auto=false;});
 const waitIdle=p=>p.evaluate(async()=>{for(let i=0;i<600&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return V110.busy;});
 const sync=(p,why)=>p.evaluate(async why=>{for(let i=0;i<300&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));const t=Date.now();const r=await v110Sync(why||'manual',{force:true});return {r,ms:Date.now()-t,st:V110.st,err:V110.err,busy:V110.busy,w:v117Ready()};},why);
 await waitIdle(P);R.s0=await sync(P);R.c0={rev:C.rev,n:C.payload&&C.payload.trades.length};
 /* 새 출발: 최근 27건만 남기고 보관 */
 R.fresh=await P.evaluate(async cut=>{const ok=await v126Start(cut);return {ok,n:state.trades.length,arc:state.v126Archive?state.v126Archive.state.trades.length:null,push:V126.pushEp,ep:(state.settings.v126||{}).epoch};},sd.cut);
 await waitIdle(P);
 {/* 다른 기기(폰)가 새 출발 모르는 채 옛 일지(1040건)를 고쳐 올림 → PC 는 받아 합친 뒤 올려야 함 */const pl=JSON.parse(JSON.stringify(C.payload));for(let i=0;i<pl.trades.length;i+=3){pl.trades[i].review='폰 '+i;pl.trades[i].updatedAt=Date.now();}pl.updatedAt=Date.now();C.payload=pl;C.rev++;}
 R.A=await sync(P);R.A.cloud={rev:C.rev,n:C.payload&&C.payload.trades.length,arc:C.payload&&C.payload.v126Archive?C.payload.v126Archive.state.trades.length:null,ep:C.payload&&C.payload.settings&&C.payload.settings.v126&&C.payload.settings.v126.epoch};
 R.A.pushEp=await P.evaluate(()=>V126.pushEp);R.A.cas=C.cas.slice(-3);
 R.ver=await P.evaluate(()=>({v186:typeof V186!=='undefined'?V186.on:null,app:APP_VER}));
 /* (B) 고착 재현: 클라우드 올리기 요청이 답 없음(서버 무응답 흉내 60초) → 단계 상한(시험용 3초) 뒤 busy 해제·오류 문구. v114 워치독(시험용 2초)은 V186 실행을 자르지 않음 */
 R.B=await P.evaluate(async()=>{if(typeof V186==='undefined')return {skip:true};Object.assign(V186.lim,{fixed:true,push:3000,remote:3000,ser:3000,worker:3000,base:3000,adopt:3000,head:3000,token:3000,snap:3000,all:12000,stuck:4000});
  V114T.sync=2000;state.trades[0].review='고착 시험 '+Date.now();state.updatedAt=Date.now();await persist();return {ok:true};});
 if(!R.B.skip){C.hang=60000;
  R.B.res=await P.evaluate(async()=>{const t=Date.now();const k0=V186.n.v114Skip;const r=await v110Sync('manual',{force:true});const h=V186.hist.slice(-1)[0];let free=-1;for(let i=0;i<200;i++){if(!V110.busy){free=Date.now()-t;break;}await new Promise(r=>setTimeout(r,100));}
   return {r,ms:Date.now()-t,err:h&&h.err,timeout:V186.n.timeout,v114Skip:V186.n.v114Skip-k0,free,chip:(document.querySelector('#v110Sync .v110-st')||{}).textContent||'',v110err:V110.err};});
  /* (B2) v114 워치독이 끊으면(진전 없는 단계) 이 실행의 대기 단계도 즉시 실패 → 바로 busy 해제·끊김 기록 */
  R.B2=await P.evaluate(async()=>{for(let i=0;i<100&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));const t=Date.now();const pr=v110Sync('manual',{force:true});await new Promise(r=>setTimeout(r,1200));
   const busy0=V110.busy,stage=V186.run&&V186.run.stage;v114Release('시험 멈춤','sync');const busy1=V110.busy;const r=await pr;const h=V186.hist.slice(-1)[0];
   return {busy0,stage,busy1,r,ms:Date.now()-t,killed:h&&h.killed,big:(()=>{const s0=V114T.sync,p0=V113T.push,r0=V113T.remote;V186.lim.fixed=false;V114T.sync=170000;V113T.push=180000;V113T.remote=180000;v186V114Test();const v=V114T.sync;V114T.sync=s0;V113T.push=p0;V113T.remote=r0;V186.lim.fixed=true;return v;})()};});
  /* (C) [지금 올리기]: 진행 중이면 'n초째' 안내(아무 일 없음 아님), 끝나면 결과 */
  R.C=await P.evaluate(async()=>{const out={};const p1=v110Sync('manual',{force:true});await new Promise(r=>setTimeout(r,1300));
   out.r1=await v186Now();out.msg1=V186.msg;out.toast1=(document.getElementById('toast')||{}).textContent||'';out.busy1=V110.busy;
   await p1;await new Promise(r=>setTimeout(r,300));out.msg1b=V186.msg;out.busyAfter=V110.busy;return out;});
  /* 고착 흉내(앞 실행이 끝나지 않고 busy 만 남음, 90초+ 전 시작) → [지금 올리기] = 끊고 다시 → 올림 */
  C.hang=0;
  R.C.stuck=await P.evaluate(async()=>{const ep=(state.settings.v126||{}).epoch;v126SetPush(ep);try{v126Paint();}catch{}
   const card=document.querySelector('[data-v186-now]');const before={btn:!!card,pend:V126.pushEp};
   V110.busy=true;V113S.busyAt=Date.now()-200000;V186.lim.stuck=90000;
   const n0=V186.n.now;card.click();for(let i=0;i<150&&(V186.n.now===n0||!V186.msgKind);i++)await new Promise(r=>setTimeout(r,100));const r=(V186.hist.slice(-1)[0]||{}).res;
   const cardMsg=(document.querySelector('[data-v186-msg]')||{}).textContent||'';return {before,r,cardMsg,msg:V186.msg,kind:V186.msgKind,busy:V110.busy,st:V110.st,pushEp:V126.pushEp,kill:V186.n.nowKill,toast:(document.getElementById('toast')||{}).textContent||''};});
  R.C.dbg=await P.evaluate(()=>{const d=v186Debug();return {ver:d.ver,on:d.on,busy:d.busy,n:d.n,hist:d.hist.map(h=>({why:h.why,res:h.res,err:h.err,killed:h.killed,timeout:h.timeout}))};});
 }
 /* 고침 전(?v186=0 = v185): 같은 무응답에서 6초 뒤에도 busy·'저장 중' 그대로(재현) */
 if(!R.B.skip){C.hang=60000;const O=await ctx.newPage();O.on('pageerror',e=>R.errors.push('O '+e.message));await O.goto(URL0+'&v186=0');await O.waitForFunction(()=>window.journalReady===true,null,{timeout:60000});
  R.O=await O.evaluate(async()=>{V110.auto=false;for(let i=0;i<100&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));state.trades[1].review='옛 판 '+Date.now();state.updatedAt=Date.now();await persist();
   v110Sync('manual',{force:true});await new Promise(r=>setTimeout(r,6000));return {on:V186.on,busy:V110.busy,st:V110.st,err:V110.err};});
  C.hang=0;await O.close();}
 /* (D) CSP 폼 */
 R.D=await P.evaluate(()=>{const f=document.getElementById('v46Form');return {has:!!f,inline:f?f.hasAttribute('onsubmit'):null};});
 if(R.D.has){const u0=P.url();await P.evaluate(()=>{const f=document.getElementById('v46Form');f.elements.price.value='100';f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true}));});await P.waitForTimeout(500);R.D.sameUrl=P.url()===u0;}
 await P.screenshot({path:outDir+'/t189-pc.png'}).catch(e=>R.errors.push('shot '+e.message));
 console.log(JSON.stringify(R));await browser.close();srv.close();
})().catch(e=>{console.log(JSON.stringify({fatal:String(e&&e.stack||e)}));process.exit(1);});

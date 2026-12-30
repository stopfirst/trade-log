/* v187 QA — HL 일지 클라우드 올리기: ① 화면 복귀 감시가 진행 중인 올리기를 끊지 않음 ② 새 출발 보관함을 본 저장본에서 분리(Storage PNG + 참조)
   모의만: Supabase(REST·journal_cas·Storage outlook-images)는 ctx.route 로 node 메모리 모의(가짜 프로젝트·가짜 사용자), HL 은 fetch 모의. 실제 Supabase·HL 호출 없음.
   올리기 대역폭 모의: 측정 구간에서만 요청 본문 바이트 / RATE 만큼 늦게 답함(사용자 관측 '클라우드에 올리기 30초'에 맞춘 값, 모의).
   구버전 기기: ?v187old=1 (v187 훅 전부 끔 = v186 과 같은 받기·병합·올리기 — 병합 코드는 v186 과 같음) 또는 환경변수 OLD_HTML(진짜 v186 파일)이 있으면 그 파일.
   순서: PC 거래 1040(체결 10+10) 올림 → 구버전 기기 O 받음 → PC 새 출발(27 남김·보관 1013) 통째 올리기(전 측정) → O 받음 → PC 분리 올리기(후 측정)
         → O 받기·편집·올리기(보관함 지우지 않음, 통째로 다시 올림) → PC 받기(통째 사용)·다시 분리(재업로드 없음) → 새 폰 M 받기(Storage 에서 보관함) ·
         '지난 기록 보기' → 구버전 새 기기 O2 받기(보관함 없음 → 막힘, 잃는 것 없음) → O2 가 v187 로 새로고침 → 받음 → Storage 실패 → 통째 올리기 →
         화면 복귀(진행 중 올리기 안 끊김 / v187 끔이면 끊김) → 새 출발 취소 → 폰 복원 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),zlib=require('zlib');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);const oldHtml=process.env.OLD_HTML&&fs.existsSync(process.env.OLD_HTML)?fs.readFileSync(process.env.OLD_HTML):null;
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(oldHtml&&q.url.startsWith('/old')?oldHtml:html);}).listen(0);
const A='0x'+'1'.repeat(40),PRJ='https://qaslim0000000000000.supabase.co',UID='11111111-2222-3333-4444-555555555555',BKT='outlook-images';
const RATE=Number(process.env.T190_RATE||1048576);   /* 바이트/초 (CI 기본 1MiB/s · 사용자 관측 30초 재현은 T190_RATE=262144) */
const C={rev:0,payload:null,cas:[],hang:0,rate:false,store:new Map(),post:0,get:0,dup:0,stFail:false,bad:[]};
function rowOf(){return C.rev?{revision:C.rev,payload:C.payload,updated_at:new Date().toISOString()}:null;}
function cloud(url,method,body){const u=new URL(url),p=u.pathname;
 if(p==='/rest/v1/journal_cloud'){const s=decodeURIComponent(u.search);if(/payload/.test(s)&&!/payload->/.test(s))return C.rev?[rowOf()]:[];
  if(/v126/.test(s))return C.rev?[{revision:C.rev,v126:(C.payload&&C.payload.settings&&C.payload.settings.v126)||null}]:[];
  return C.rev?[{revision:C.rev,updated_at:new Date().toISOString()}]:[];}
 if(p==='/rest/v1/rpc/journal_cas'){const b=body||{};const pl=b.p_payload;
  if(b.p_expected_revision!==C.rev)return null;C.rev++;C.payload=pl;return C.rev;}
 if(p==='/auth/v1/token')return {access_token:'tokP',refresh_token:'rP',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user:{id:UID,email:'qa@example.com'}};
 if(p==='/rest/v1/rpc/hl_status')return {address:A,max_fill_id:0,max_funding_id:0,fills_count:0,funding_count:0,cron_active:true,last_ok_at:new Date().toISOString()};
 if(p.startsWith('/rest/v1/rpc/'))return null;
 return [];}
/* PNG 검사(node zlib): 시그니처·IHDR(8비트 회색조)·CRC·IDAT 풀기 → 원래 바이트 */
function pngCheck(buf,len){const sig=Buffer.from([137,80,78,71,13,10,26,10]);if(!buf.subarray(0,8).equals(sig))return {ok:false,why:'sig'};let o=8,w=0,h=0,ct=-1,bd=0;const id=[];
 while(o<buf.length){const n=buf.readUInt32BE(o),t=buf.toString('latin1',o+4,o+8),d=buf.subarray(o+8,o+8+n),crc=buf.readUInt32BE(o+8+n);if(zlib.crc32&&zlib.crc32(buf.subarray(o+4,o+8+n))!==crc)return {ok:false,why:'crc '+t};
  if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);bd=d[8];ct=d[9];}else if(t==='IDAT')id.push(d);else if(t==='IEND')break;o+=12+n;}
 const raw=zlib.inflateSync(Buffer.concat(id));const out=Buffer.alloc(w*h);for(let y=0;y<h;y++)raw.copy(out,y*w,y*(w+1)+1,(y+1)*(w+1));
 return {ok:bd===8&&ct===0&&w===4096,w,h,bd,ct,text:out.subarray(0,len).toString('utf8')};}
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
  if(us.includes('.supabase.co/'))return f0(u,o);
  if(us.startsWith('http://127.0.0.1'))return f0(u,o);
  return J({message:'qa offline'},404);};
 try{window.WebSocket=class{constructor(){this.readyState=3;setTimeout(()=>{try{this.onclose&&this.onclose({});}catch{}},10);}send(){}close(){}addEventListener(){}removeEventListener(){}};}catch{}
};
const login=([PRJ,UID])=>{localStorage.setItem('tj:supabase-config-v1',JSON.stringify({url:PRJ,key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'}));localStorage.setItem('tj:v14-keep-login','1');
 localStorage.setItem('tj:supabase-session-v1',JSON.stringify({project:PRJ,access_token:'tokP',refresh_token:'rP',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:UID,email:'qa@example.com'}}));};
const seed=async([N,KEEP])=>{const D=Date.now()-86400000;const hx=s=>{let h='0x';for(let i=0;i<64;i++)h+='0123456789abcdef'[(s*31+i*7)%16];return h;};
 const ev=(id,ts,sh,px,k,dir)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.0123,seq:ts/1000,fillId:k,sourceKey:'hyperliquid:'+k,oid:100000+ts%99991,tid:200000+ts%77777,hash:hx(ts%997),dir,crossed:true,closedPnl:dir==='Close Long'?'1.2345':'0',startPosition:'0.0'};};
 const mk=i=>{const t0=D-i*6*3600e3;const en=[],fi=[];for(let k=0;k<10;k++){en.push(ev('p'+i+'e'+k,t0+k*60e3,1,100+k*0.1,'e'+i+'_'+k,'Open Long'));fi.push(ev('p'+i+'f'+k,t0+3600e3+k*60e3,1,101+k*0.1,'f'+i+'_'+k,'Close Long'));}
  return normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'p'+i,at:t0,name:['ETH','BTC','SOL'][i%3],direction:'long',date:new Date(t0).toISOString().slice(0,10),stop:90,stop0:90,initialRisk:100,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',
   review:i%7?'':'복기 '+i+' '+'가'.repeat(120),entryComment:i%2?'진입 코멘트 '+i+' '+'x'.repeat(200):'',violations:[],entries:en,fills:fi,funding:[],images:[]});};
 Object.assign(state.settings,{account:10000});state.trades=Array.from({length:N},(_,i)=>mk(i));await persist();
 return {n:state.trades.length,cut:D-(KEEP-1)*6*3600e3-3600e3};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[],csp:[],old:oldHtml?'file':'emu'};const base='http://127.0.0.1:'+srv.address().port+'/';
 const URL0=base+'?journal=hyperliquid',URLOLD=oldHtml?base+'old/?journal=hyperliquid':URL0+'&v187old=1';
 const dev=async(name,url)=>{const ctx=await browser.newContext({viewport:{width:1280,height:860},locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.route(/\.supabase\.co\//,async r=>{const q=r.request(),u=new URL(q.url()),buf=q.postDataBuffer()||Buffer.alloc(0);
   const hd={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:hd});
   if(C.rate&&buf.length>4096)await new Promise(res=>setTimeout(res,Math.round(buf.length/RATE*1000)));
   const m=u.pathname.match(/^\/storage\/v1\/object\/(authenticated\/)?([^/]+)\/(.+)$/);
   if(m){const path=decodeURIComponent(m[3]);if(m[2]!==BKT||path.split('/')[0]!==UID){C.bad.push(path);return r.fulfill({status:403,headers:hd,contentType:'application/json',body:'{"message":"new row violates row-level security policy"}'});}
    if(q.method()==='POST'&&!m[1]){C.post++;if(C.stFail)return r.fulfill({status:400,headers:hd,contentType:'application/json',body:'{"statusCode":"404","error":"Bucket not found","message":"Bucket not found"}'});
     const ct=q.headers()['content-type']||'';if(!/^image\/(png|jpeg|webp)/.test(ct)){C.bad.push('mime '+ct);return r.fulfill({status:400,headers:hd,contentType:'application/json',body:'{"statusCode":"415","error":"invalid_mime_type","message":"mime type not supported"}'});}
     if(buf.length>10485760)return r.fulfill({status:400,headers:hd,contentType:'application/json',body:'{"statusCode":"413","error":"Payload too large","message":"too large"}'});
     if(C.store.has(path)){C.dup++;return r.fulfill({status:400,headers:hd,contentType:'application/json',body:'{"statusCode":"409","error":"Duplicate","message":"The resource already exists"}'});}
     C.store.set(path,{buf:Buffer.from(buf),ct,dev:name});return r.fulfill({status:200,headers:hd,contentType:'application/json',body:JSON.stringify({Key:BKT+'/'+path})});}
    if(q.method()==='GET'||q.method()==='HEAD'){C.get++;C.getBy=C.getBy||{};C.getBy[name]=(C.getBy[name]||0)+1;const o=C.store.get(path);
     if(!o)return r.fulfill({status:400,headers:hd,contentType:'application/json',body:'{"statusCode":"404","error":"not_found","message":"Object not found"}'});
     return r.fulfill({status:200,headers:{...hd,'content-length':String(o.buf.length)},contentType:o.ct,body:o.buf});}
    return r.fulfill({status:400,headers:hd,body:'{}'});}
   let body;try{body=buf.length?JSON.parse(buf.toString('utf8')):undefined;}catch{}
   if(/journal_cas/.test(q.url())){if(C.hang)await new Promise(res=>setTimeout(res,C.hang));const pl=body&&body.p_payload;
    C.cas.push({dev:name,bytes:buf.length,exp:body&&body.p_expected_revision,cur:C.rev,n:pl&&Array.isArray(pl.trades)?pl.trades.length:-1,arc:pl&&pl.v126Archive&&pl.v126Archive.state?pl.v126Archive.state.trades.length:null,ref:pl&&pl.v187Arc?{n:pl.v187Arc.n,b:pl.v187Arc.b,z:pl.v187Arc.z,h:String(pl.v187Arc.h).slice(0,12)}:null});}
   const out=cloud(q.url(),q.method(),body);return r.fulfill({status:200,contentType:'application/json',headers:hd,body:JSON.stringify(out===undefined?null:out)});});
  await ctx.addInitScript(init,[A]);await ctx.addInitScript(login,[PRJ,UID]);
  const P=await ctx.newPage();P.on('pageerror',e=>R.errors.push(name+' '+e.message));P.on('console',m=>{const t=m.text();if(/Content Security Policy|inline event handler/i.test(t))R.csp.push(t.slice(0,200));});
  await P.goto(url);await P.waitForFunction(()=>window.journalReady===true,null,{timeout:60000});await P.evaluate(()=>{V110.auto=false;});return {ctx,P};};
 const waitIdle=p=>p.evaluate(async()=>{for(let i=0;i<900&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return V110.busy;});
 const sync=(p)=>p.evaluate(async()=>{for(let i=0;i<900&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));const t=Date.now();const r=await v110Sync('manual',{force:true});
  const h=typeof V186!=='undefined'&&V186.hist?V186.hist.slice(-1)[0]:null;return {r,ms:Date.now()-t,st:V110.st,err:V110.err,busy:V110.busy,n:state.trades.length,arc:state.v126Archive&&state.v126Archive.state?state.v126Archive.state.trades.length:null,
   stages:h&&h.stages?Object.fromEntries(Object.entries(h.stages).map(([k,v])=>[k,Math.round(v)])):null};});
 const edit=(p,i)=>p.evaluate(async i=>{state.trades[i].review='편집 '+Date.now();state.trades[i].updatedAt=Date.now();state.updatedAt=Date.now();await persist();return true;},i);
 const cloudNow=()=>({rev:C.rev,n:C.payload&&C.payload.trades.length,arc:C.payload&&C.payload.v126Archive&&C.payload.v126Archive.state?C.payload.v126Archive.state.trades.length:null,ref:C.payload&&C.payload.v187Arc?{n:C.payload.v187Arc.n,h:String(C.payload.v187Arc.h).slice(0,12)}:null,ep:C.payload&&C.payload.settings&&C.payload.settings.v126&&C.payload.settings.v126.epoch||null});
 /* 1) PC: 1040건 올림 */
 const pc=await dev('pc',URL0);const P=pc.P;const sd=await P.evaluate(seed,[1040,27]);await P.reload();await P.waitForFunction(()=>window.journalReady===true,null,{timeout:60000});await P.evaluate(()=>{V110.auto=false;});
 await waitIdle(P);R.s0=await sync(P);R.c0=cloudNow();R.ver=await P.evaluate(()=>({app:APP_VER,on:V187.on,v186:V186.on}));
 /* 2) 구버전 기기 O */
 const od=await dev('old',URLOLD);const O=od.P;R.oVer=await O.evaluate(()=>({app:APP_VER,v187:typeof V187!=='undefined'?{on:V187.on,old:!!V187.old}:null}));await waitIdle(O);R.o1=await sync(O);
 /* 3) PC 새 출발 → 통째 올리기(전 측정: v187 끔) */
 R.fresh=await P.evaluate(async cut=>{const ok=await v126Start(cut);return {ok,n:state.trades.length,arc:state.v126Archive?state.v126Archive.state.trades.length:null};},sd.cut);await waitIdle(P);
 await P.evaluate(()=>{V187.on=false;});C.rate=true;R.before=await sync(P);C.rate=false;R.before.cas=C.cas.slice(-1)[0];R.before.cloud=cloudNow();
 R.size=await P.evaluate(async()=>{const d=await v187Debug();return d.size&&d.size.bytes;});
 /* 4) O 받음(구버전: 통째 보관함) */
 R.o2=await sync(O);
 /* 5) PC 분리 올리기(후 측정) */
 await P.evaluate(()=>{V187.on=true;});await edit(P,0);const post0=C.post;C.rate=true;R.after=await sync(P);C.rate=false;R.after.cas=C.cas.slice(-1)[0];R.after.cloud=cloudNow();R.after.post=C.post-post0;R.after.small=R.after.cas&&R.before.cas?R.after.cas.bytes*10<R.before.cas.bytes:false;R.after.faster=R.after.ms<R.before.ms;
 R.after.dbg=await P.evaluate(async()=>{const d=await v187Debug();return {size:d.size&&d.size.bytes,lastPush:d.lastPush,prep:d.lastPrep,err:d.err,n:d.n,v186:v186Debug().v187};});
 {const ks=[...C.store.keys()];const k=ks[ks.length-1];const o=C.store.get(k);const ref=C.payload&&C.payload.v187Arc;R.png={key:k&&k.replace(UID,'UID'),bytes:o&&o.buf.length,ct:o&&o.ct};
  if(o&&ref){const c=pngCheck(o.buf,ref.b);R.png.ok=c.ok;R.png.w=c.w;R.png.h=c.h;let A2=null;try{A2=JSON.parse(c.text);}catch{}R.png.arcN=A2&&A2.state&&A2.state.trades?A2.state.trades.length:null;R.png.ep=A2&&A2.epoch===ref.e;
   R.png.sha=require('crypto').createHash('sha256').update(Buffer.from(c.text,'utf8')).digest('hex')===ref.h;}}
 /* 6) O(구버전) 받기 → 보관함 지우지 않음 · 편집해 올림(통째) */
 R.o3=await sync(O);await edit(O,1);R.o4=await sync(O);R.o4.cloud=cloudNow();
 /* 7) PC 받기(통째 보관함 사용) → 편집 → 다시 분리(같은 해시면 재업로드 없음) */
 const post1=C.post;R.p7=await sync(P);await edit(P,2);R.p8=await sync(P);R.p8.cloud=cloudNow();R.p8.post=C.post-post1;R.p8.prep=await P.evaluate(()=>V187.lastPrep&&{up:V187.lastPrep.up,have:V187.lastPrep.have});
 /* 8) 새 폰 M(v187) 받기 → Storage 에서 보관함 → 지난 기록 보기 */
 const md=await dev('phone',URL0);const M=md.P;await waitIdle(M);const g0=C.get;R.m1=await sync(M);R.m1.get=C.get-g0;R.m1.lastIn=await M.evaluate(()=>V187.lastIn);
 R.m1.w=await M.evaluate(async()=>{try{return await v117Call({op:'v187st'});}catch(e){return String(e);}});
 R.view=await M.evaluate(async()=>{const ok=await v126ViewOpen('arc',0);const n=state.trades.length,mode=V126.mode;await v126ViewClose();return {ok,n,mode,after:state.trades.length,arc:state.v126Archive&&state.v126Archive.state.trades.length};});
 /* 9) 구버전 새 기기 O2: 보관함 없는 참조 저장본 → 잃는 것 없음(막힘 또는 그대로) → v187 로 새로고침 → 받음 */
 const o2d=await dev('old2',URLOLD);const O2=o2d.P;await waitIdle(O2);R.q1=await sync(O2);R.q1.cloud=cloudNow();
 await O2.goto(URL0);await O2.waitForFunction(()=>window.journalReady===true,null,{timeout:60000});await O2.evaluate(()=>{V110.auto=false;});await waitIdle(O2);R.q2=await sync(O2);R.q2.heal=await O2.evaluate(()=>({n:V187.n.heal,last:V187.lastHeal,key:state.v187Arc!==undefined,err:V187.err}));R.q2.cloud=cloudNow();
 /* 10) Storage 실패(버킷 없음) → 통째로 올림(실패 아님) → 복구 뒤 다시 분리 */
 C.stFail=true;await P.evaluate(async()=>{const A=state.v126Archive;state.v126Archive={...A,editedAt:Date.now(),v187qa:1};state.updatedAt=Date.now();await persist();});
 R.f1=await sync(P);R.f1.cloud=cloudNow();R.f1.err=await P.evaluate(()=>V187.err);C.stFail=false;
 await edit(P,3);R.f2=await sync(P);R.f2.cloud=cloudNow();
 const g1=C.getBy&&C.getBy.phone||0;R.m2=await sync(M);R.m2.get=(C.getBy.phone||0)-g1;R.m2.qa=await M.evaluate(()=>state.v126Archive&&state.v126Archive.v187qa);
 /* 11) 화면 복귀: 진행 중 올리기(4초) 를 끊지 않음 · v187 끄면 예전처럼 끊음 */
 C.hang=4000;R.vis=await P.evaluate(async()=>{V113T.visStale=1000;const v0=V113S.n.visAbort;state.trades[4].review='화면 '+Date.now();state.updatedAt=Date.now();await persist();
  const pr=v110Sync('manual',{force:true});await new Promise(r=>setTimeout(r,2200));const stage=V186.run&&V186.run.stage;document.dispatchEvent(new Event('visibilitychange'));const r=await pr;
  return {r,stage,visAbort:V113S.n.visAbort-v0,keep:V187.n.visKeep,err:V110.err};});
 R.visOff=await P.evaluate(async()=>{for(let i=0;i<200&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));V187.on=false;const v0=V113S.n.visAbort;state.trades[5].review='화면2 '+Date.now();state.updatedAt=Date.now();await persist();
  const pr=v110Sync('manual',{force:true});await new Promise(r=>setTimeout(r,2200));document.dispatchEvent(new Event('visibilitychange'));const r=await pr;const out={r,visAbort:V113S.n.visAbort-v0,err:String((V186.hist.slice(-1)[0]||{}).err||V110.err)};V187.on=true;
  /* 단계가 상한을 넘었으면(멈춤) 감시가 끊게 둠 */const R0={at:Date.now()-1000,stageAt:Date.now()-500000,stage:'클라우드에 올리기',end:0,dead:false};const keepR=V186.run;V186.run=R0;const b0=V110.busy;V110.busy=true;out.stuckKeep=v187VisKeep({});R0.stageAt=Date.now()-1000;out.upKeep=v187VisKeep({});R0.stage='클라우드 버전 확인';out.headKeep=v187VisKeep({});V186.run=keepR;V110.busy=b0;return out;});
 C.hang=0;await waitIdle(P);await P.evaluate(async()=>{for(let i=0;i<50&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));});
 /* 12) 새 출발 취소 → 폰 복원 */
 R.undo=await P.evaluate(async()=>{const ok=await v126Undo();return {ok,n:state.trades.length,arc:!!state.v126Archive};});await waitIdle(P);
 R.u1=await sync(P);R.u1.cloud=cloudNow();R.u2=await sync(M);
 R.bad=C.bad;R.store=[...C.store.values()].map(o=>({b:o.buf.length,dev:o.dev}));R.dup=C.dup;
 await P.screenshot({path:outDir+'/t190-pc.png'}).catch(e=>R.errors.push('shot '+e.message));
 console.log(JSON.stringify(R));await browser.close();srv.close();
})().catch(e=>{console.log(JSON.stringify({fatal:String(e&&e.stack||e)}));process.exit(1);});

/* v160 QA — 사진 저장본 밖으로: 버킷 없으면 인라인 그대로(기기 캐시만), 버킷 있으면 기기 IndexedDB + 모의 Storage(해시 이름, 같은 사진 1번) 확인 뒤 참조로 —
   거래·지운 거래 보관·새 출발 보관함 모두, 클라우드 저장본 작아짐, 폰(인라인)이 메모 고친 채 받아도 참조 + 메모·사진 충돌 없음, 화면은 기기 캐시/표시 때만 내려받기,
   JSON 백업은 사진 다시 붙임, ?v160=0(구버전 흉내)도 참조·사진 객체 보존, 새로고침 뒤 참조. 모의 클라우드·모의 Storage, 실제 계정·데이터 없음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const A='0x'+'1'.repeat(40),PRJ='https://abcdefghijklmnop.supabase.co';
/* ---- 모의 클라우드 ---- */
const C={rev:0,payload:null,updated:null,hist:[],cas:[],fills:[],nextId:1,fail:new Set(),sel:[],bytes:0};
const UID='11111111-2222-3333-4444-555555555555';
const S={obj:new Map(),down:false,failDev:new Set(),reqs:[]};
function storage(req){const u=new URL(req.url),p=decodeURIComponent(u.pathname);S.reqs.push(req.dev+' '+req.method+' '+p.replace(/^\/storage\/v1\/object\//,'').slice(0,60));
 if(S.down||S.failDev.has(req.dev))return {status:404,body:{statusCode:'404',error:'Bucket not found',message:'Bucket not found'}};
 let m=p.match(/^\/storage\/v1\/object\/authenticated\/outlook-images\/(.+)$/);
 if(m){const o=S.obj.get(m[1]);if(req.method==='HEAD')return o?{status:200,len:Buffer.from(o.b64,'base64').length}:{status:400};if(!o)return {status:400,body:{error:'not_found',message:'Object not found'}};return {bin:o.b64,ct:o.ct};}
 m=p.match(/^\/storage\/v1\/object\/outlook-images\/(.+)$/);
 if(m&&req.method==='POST'){if(!m[1].startsWith(UID+'/'))return {status:403,body:{message:'new row violates row-level security policy'}};if(S.obj.has(m[1]))return {status:400,body:{statusCode:'409',error:'Duplicate',message:'The resource already exists'}};S.obj.set(m[1],{b64:req.b64,ct:req.ct,dev:req.dev});return {status:200,body:{Key:'outlook-images/'+m[1]}};}
 return {status:400,body:{message:'unknown storage call'}};}
function cloud(req){if(req.storage)return storage(req);const u=new URL(req.url),p=u.pathname,q=u.search;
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
  if(u.includes('.supabase.co/storage/v1/')){let b64=null;if(o.body instanceof Blob){const buf=new Uint8Array(await o.body.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));b64=btoa(s);}
   const h=o.headers||{};const r=await window.__cloud({url:u,method:o.method||'GET',storage:true,b64,ct:h['Content-Type']||h['content-type']||''});
   if(r&&r.bin){const bs=atob(r.bin);const a=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)a[i]=bs.charCodeAt(i);return new Response(a,{status:200,headers:{'Content-Type':r.ct||'application/octet-stream'}});}
   return new Response((o.method==='HEAD'||!r||r.body===undefined)?null:JSON.stringify(r.body),{status:(r&&r.status)||200,headers:{'Content-Type':'application/json',...(r&&r.len!=null?{'Content-Length':String(r.len)}:{})}});}
  if(u.includes('.supabase.co/')){let body;try{body=o.body?JSON.parse(o.body):undefined;}catch{}const r=await window.__cloud({url:u,method:o.method||'GET',body});
   if(r&&r.__status)return J({message:r.message},r.__status);return J(r===undefined?null:r);}
  return J({message:'not found'},404);};
 class FakeWS{constructor(url){this.url=url;this.readyState=0;setTimeout(()=>{this.readyState=1;this.onopen&&this.onopen({});},30);}
  send(d){const m=JSON.parse(d);if(m.method==='subscribe')setTimeout(()=>this.onmessage&&this.onmessage({data:JSON.stringify({channel:'userFills',data:{isSnapshot:true,user:m.subscription.user,fills:[]}})}),25);if(m.method==='ping')setTimeout(()=>this.onmessage&&this.onmessage({data:JSON.stringify({channel:'pong'})}),5);}
  close(){this.readyState=3;setTimeout(()=>this.onclose&&this.onclose({code:1000}),0);}}
 FakeWS.CONNECTING=0;FakeWS.OPEN=1;FakeWS.CLOSING=2;FakeWS.CLOSED=3;window.WebSocket=FakeWS;
};
let TID=9100000;
const fill=(coin,ms,side,sz,px,start,dir,pnl)=>({coin,px:String(px),sz:String(sz),side,time:ms,startPosition:String(start),dir,closedPnl:String(pnl),hash:'0x'+(TID).toString(16).padStart(64,'0'),oid:880000+TID%1000,crossed:true,fee:'0.0',tid:TID++,feeToken:'USDC',twapId:null});
const K=s=>Date.parse(s);
const crypto=require('crypto');
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';const URL0=base+'?journal=hyperliquid&v207=0'; /* v207: 폰 편집을 코드로 흉내 → 예전 올리기 규칙(손 입력 판정은 t213) */
 const mkCtx=async(W,dev)=>{const ctx=await browser.newContext({viewport:{width:W,height:W<500?844:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',acceptDownloads:true,...(W<500?{isMobile:true,hasTouch:true}:{})});
  await ctx.exposeBinding('__cloud',(src,req)=>cloud({...req,dev}));await ctx.addInitScript(init,[A]);return ctx;};
 const open=async(ctx,name,url)=>{const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());
  await p.goto(url||URL0);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);return p;};
 const login=p=>p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};V110.auto=false;v110Paint();state.settings.v92From='2026-10-01';},PRJ);
 const idle=p=>p.evaluate(async()=>{for(let i=0;i<300&&(V110.busy||publicBusy>0||V160.busy);i++)await new Promise(r=>setTimeout(r,100));return publicBusy;});
 const sync=(p,why)=>p.evaluate(async why=>{for(let i=0;i<150&&(V110.busy||publicBusy>0||V160.busy);i++)await new Promise(r=>setTimeout(r,100));let r;try{r=await v110Sync(why||'test',{force:true});}catch(e){r='throw:'+e.message;}for(let i=0;i<200&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));return r;},why);
 const hl=p=>p.evaluate(async()=>{for(let i=0;i<100&&(hlcBusy||hlcBlocked());i++)await new Promise(r=>setTimeout(r,100));await hlcSync(true);for(let i=0;i<100&&publicBusy>0;i++)await new Promise(r=>setTimeout(r,100));return state.trades.length;});
 const pump=p=>p.evaluate(async()=>{for(let i=0;i<200&&V160.busy;i++)await new Promise(r=>setTimeout(r,100));const r=await v160Test.pump('qa');for(let i=0;i<300&&(publicBusy>0||V160.busy);i++)await new Promise(r=>setTimeout(r,100));return r;});
 const tt=(d,h)=>K(d+'T'+h+':00+09:00');
 /* 사진 세기: 거래·보관함·지운 거래 */
 const cnt=p=>p.evaluate(()=>{const o={inl:0,ref:0,ph:0,n:0};const st=[state],seen=new Set();while(st.length){const x=st.pop();if(!x||typeof x!=='object'||seen.has(x))continue;seen.add(x);
   if(typeof x.data==='string'&&x.data.startsWith('data:image/')){o.n++;if(v160Test.inline(x))o.inl++;else if(v160Test.isRef(x))o.ref++;if(x.data===v160Test.ph)o.ph++;continue;}for(const k of Object.keys(x)){const y=x[k];if(y&&typeof y==='object')st.push(y);}}return o;});
 const cloudCnt=()=>{const s=JSON.stringify(C.payload);return {inl:(s.match(/"data:image\/jpeg;base64,/g)||[]).length,ref:(s.match(/"v160":\{"h":"[0-9a-f]{64}"/g)||[]).length,bytes:Buffer.byteLength(s)};};
 const ctxP=await mkCtx(1440,'pc'),ctxM=await mkCtx(390,'mobM'),ctxO=await mkCtx(390,'mobO');
 const P=await open(ctxP,'PC'),M=await open(ctxM,'M'),O=await open(ctxO,'O',URL0+'&v160=0');
 for(const p of [P,M,O])await login(p);
 R.on={P:await P.evaluate(()=>window.V160on),O:await O.evaluate(()=>window.V160on)};
 const L=[];const coins=['BTC','ETH','SOL','DOGE','XRP'];
 for(let i=0;i<5;i++){const day='2026-10-'+String(26+i).padStart(2,'0');L.push(fill(coins[i],tt(day,'10:00'),'B',1,100,0,'Open Long',0),fill(coins[i],tt(day,'11:00'),'A',1,100+i,1,'Close Long',i));}
 for(const f of L)C.fills.push({id:C.nextId++,raw:f});
 S.down=true;   // 처음엔 버킷 없음(SQL 실행 전과 같음)
 await hl(P);
 /* PC: 사진 넣기 — BTC·ETH, SOL 은 BTC 와 같은 사진(다른 id), 지운 거래 보관(archive)·새 출발 보관함(v126Archive) 안 사진 */
 R.add=await P.evaluate(async()=>{const mk=(seed,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');let s=seed;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
   for(let i=0;i<500;i++){g.fillStyle=`hsl(${Math.floor(rnd()*360)},60%,${30+Math.floor(rnd()*40)}%)`;g.fillRect(rnd()*w,rnd()*h,rnd()*120,rnd()*80);}g.fillStyle='#fff';g.font='bold 40px sans-serif';g.fillText('QA chart '+seed,30,60);return c.toDataURL('image/jpeg',0.92);};
  const A=mk(7,900,560),B=mk(11,900,560),Cc=mk(13,700,440),D=mk(17,700,440);const im=(id,d)=>({id,data:d,phase:'진입 전',caption:'',date:'2026-10-26',width:900,height:560,updatedAt:1761400000000});
  const g=n=>state.trades.find(t=>t.name===n);g('BTC').images.push(im('imA',A));g('ETH').images.push(im('imB',B));g('SOL').images.push(im('imA2',A));
  state.archive=[...(state.archive||[]),{id:'del1',reason:'QA 지운 거래',raw:{id:'del1',name:'ADA',images:[im('imC',Cc)]}}];
  state.v126Archive={epoch:'qa-e1',at:1761300000000,state:{trades:[{id:'arcT',name:'LINK',images:[im('imD',D)]}]},conflicts:[]};
  for(const n of ['BTC','ETH','SOL'])touch(g(n));await persist();return {A:A.length,B:B.length,tot:A.length*2+B.length+Cc.length+D.length};});
 R.first=await sync(P);for(const m of [M,O]){await hl(m);await sync(m);}
 R.c0=cloudCnt();R.mc0=await cnt(M);
 /* 1) 버킷 없음 → 인라인 그대로·이 기기 캐시만 */
 R.down={r:await pump(P),c:await cnt(P),obj:S.obj.size};R.down.why=await P.evaluate(()=>V160.err);
 R.downM=await pump(M);   // 폰: 해시·기기 저장만(이후 30분 올리기 쉼)
 R.downDbg=await M.evaluate(()=>({cache:V160.hk.size,idbPut:V160.st.idbPut}));
 /* 2) 버킷 생김 → PC 올리고 참조로 */
 S.down=false;await P.evaluate(()=>{V160.block=0;});
 R.up={r:await pump(P),c:await cnt(P),obj:S.obj.size,st:await P.evaluate(()=>({up:V160.st.up,exist:V160.st.exist,conv:V160.st.conv,convTop:V160.st.convTop}))};
 R.hashOk=[...S.obj.entries()].every(([k,o])=>k.startsWith(UID+'/photos/')&&k.endsWith('/'+crypto.createHash('sha256').update(Buffer.from(o.b64,'base64')).digest('hex')+'.jpg')||k.endsWith(crypto.createHash('sha256').update(Buffer.from(o.b64,'base64')).digest('hex')+'.jpg'));
 R.again=await pump(P);   // 다시 돌려도 올리기 없음
 R.p1=await sync(P,'edit');R.c1=cloudCnt();
 R.sameRef=await P.evaluate(()=>{const g=n=>state.trades.find(t=>t.name===n).images[0];return g('BTC').v160.h===g('SOL').v160.h&&g('BTC').v160.h!==g('ETH').v160.h;});
 /* 3) 폰(인라인 보유, 올리기 쉼) — BTC 사진 메모를 고친 채 받음 → 참조 + 폰 메모, 사진 충돌 없음 */
 await M.evaluate(()=>{const t=state.trades.find(t=>t.name==='BTC');t.images[0].caption='폰 메모';t.images[0].updatedAt=Date.now();touch(t);return persist();});await idle(M);
 R.m1=await sync(M,'poll');await idle(M);
 R.m={c:await cnt(M),...await M.evaluate(()=>{const t=state.trades.find(t=>t.name==='BTC');const im=t.images[0];return {cap:im.caption,ref:v160Test.isRef(im),imgConf:(state.v110Conflicts||[]).filter(c=>c&&String(c.field||'').startsWith('images')).length,mergeUp:V160.st.mergeUp};})};
 R.m2=await sync(M,'edit');R.mCloud=(()=>{const t=C.payload.trades.find(t=>t.name==='BTC');const im=t.images[0];return {cap:im.caption,ref:!!(im.v160&&im.v160.h)};})();R.c2=cloudCnt();
 /* 폰 화면: 사진 탭 — 기기 캐시에서 바로(내려받기 0) */
 R.mShow=await M.evaluate(async()=>{const t=state.trades.find(t=>t.name==='BTC');if($('tradeDialog').open)$('tradeDialog').close();let qa=document.getElementById('qaPh');if(!qa){qa=document.createElement('div');qa.id='qaPh';document.body.appendChild(qa);}qa.innerHTML='<div id="detailPhotos">'+imageHTML(t.images,t.id)+'</div>';qa.querySelectorAll('img').forEach(i=>i.loading='eager');for(let i=0;i<50;i++){const im=document.querySelector('#detailPhotos img');if(im&&im.src.startsWith('blob:')&&im.complete&&im.naturalWidth>0)break;await new Promise(r=>setTimeout(r,100));}
  const im=document.querySelector('#detailPhotos img');return {blob:!!im&&im.src.startsWith('blob:'),w:im?im.naturalWidth:0,dl:V160.st.dl};});
 R.mStat=await M.evaluate(async()=>{document.getElementById('qaPh')?.remove();setPage('settings');renderAll();await new Promise(r=>setTimeout(r,300));const tb=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.textContent.trim()==='백업·데이터');if(tb)tb.click();await new Promise(r=>setTimeout(r,300));v160Paint();$('toast').hidden=true;const p=document.getElementById('v160Stat');if(p)p.scrollIntoView({block:'center'});return p?p.textContent:null;});
 await M.waitForTimeout(300);await M.screenshot({path:path.join(outDir,'t160-mob-settings.png')}).catch(e=>R.shotErr=e.message);
 R.over=await M.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
 /* 폰도 쉼이 끝나면 스스로 맞춤(이미 있음 → 올리기 없이) → 클라우드 인라인 0 */
 await M.evaluate(()=>{V160.block=0;});R.mConv={r:await pump(M),c:await cnt(M),st:await M.evaluate(()=>({up:V160.st.up,exist:V160.st.exist}))};R.mConv.s=await sync(M,'edit');R.c3=cloudCnt();R.obj3=S.obj.size;
 /* 4) 새 폰(빈 기기) — 받아서 표시 때만 내려받기, 백업은 사진 다시 붙임 */
 const ctxN=await mkCtx(390,'mobN');const N=await open(ctxN,'N');await login(N);await hl(N);R.n1=await sync(N,'poll');
 R.nShow=await N.evaluate(async()=>{const t=state.trades.find(t=>t.name==='ETH');if($('tradeDialog').open)$('tradeDialog').close();let qa=document.getElementById('qaPh');if(!qa){qa=document.createElement('div');qa.id='qaPh';document.body.appendChild(qa);}qa.innerHTML='<div id="detailPhotos">'+imageHTML(t.images,t.id)+'</div>';qa.querySelectorAll('img').forEach(i=>i.loading='eager');for(let i=0;i<80;i++){const im=document.querySelector('#detailPhotos img');if(im&&im.src.startsWith('blob:')&&im.complete&&im.naturalWidth>0)break;await new Promise(r=>setTimeout(r,100));}
  const im=document.querySelector('#detailPhotos img');const out={blob:!!im&&im.src.startsWith('blob:'),w:im?im.naturalWidth:0,dl:V160.st.dl};return out;});
 const [dl]=await Promise.all([N.waitForEvent('download',{timeout:60000}),N.evaluate(()=>backup())]);
 {const f=await dl.path();const s=fs.readFileSync(f,'utf8');const o=JSON.parse(s);let inl=0,ref=0,tot=0;const st=[o];while(st.length){const x=st.pop();if(!x||typeof x!=='object')continue;if(typeof x.data==='string'&&x.data.startsWith('data:image/')){if(x.data.length>4096)inl++;if(x.v160)ref++;tot+=x.data.length;continue;}for(const k of Object.keys(x))st.push(x[k]);}R.backup={inl,ref,bytesOk:tot>=R.add.tot};}
 /* 5) ?v160=0(구버전 흉내): 참조를 받아도 사진 객체·참조 그대로, 편집 올려도 클라우드 참조 그대로 */
 R.o1=await sync(O,'poll');R.o={c:await cnt(O),pump:await O.evaluate(()=>v160Test.pump('qa'))};
 await O.evaluate(()=>{const t=state.trades.find(t=>t.name==='ETH');t.review='구버전 편집';touch(t);return persist();});await idle(O);R.o2=await sync(O,'edit');
 R.oCloud={...cloudCnt(),tr:C.payload.trades.flatMap(t=>t.images||[]).map(im=>!!(im.v160&&im.v160.h)&&im.data.length<4096),rev:(C.payload.trades.find(t=>t.name==='ETH')||{}).review};
 R.oValid=await O.evaluate(P=>{try{validatePayloadShape(JSON.parse(JSON.stringify(P)));return true;}catch(e){return e.message;}},C.payload);
 /* 6) PC 새로고침 → 기기 저장본도 참조, 표시는 기기 캐시 */
 await P.reload();await P.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await P.waitForTimeout(400);await login(P);
 R.prPump=await pump(P);   // 남은 인라인(병합 충돌 사본·구버전이 올린 칸)은 다음 차례에 참조로
 R.pr={c:await cnt(P),...await P.evaluate(async()=>{const t=state.trades.find(t=>t.name==='SOL');if($('tradeDialog').open)$('tradeDialog').close();let qa=document.getElementById('qaPh');if(!qa){qa=document.createElement('div');qa.id='qaPh';document.body.appendChild(qa);}qa.innerHTML='<div id="detailPhotos">'+imageHTML(t.images,t.id)+'</div>';qa.querySelectorAll('img').forEach(i=>i.loading='eager');for(let i=0;i<50;i++){const im=document.querySelector('#detailPhotos img');if(im&&im.src.startsWith('blob:'))break;await new Promise(r=>setTimeout(r,100));}const im=document.querySelector('#detailPhotos img');return {blob:!!im&&im.src.startsWith('blob:'),dl:V160.st.dl};})};
 R.objEnd=S.obj.size;R.dbgP=await P.evaluate(()=>{const d=v160Debug();return {count:d.count};});
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

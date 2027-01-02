/* v210-slim QA — 충돌 사본(sync.conflicts) 얇게 + 칩 실제 크기. 모의 클라우드(이 스크립트 node 메모리)·모의 HL만, 외부 연결 없음.
   사본 6개(체결 300줄씩): c1 사본에만 있는 복기 · c2 사용자 글 없음(버림) · c3 청산 한 줄 계획 메모 · c4 손실 유형+사진 참조+손 체결+수동 스탑
   c5 재묶기(새 거래 gY 와 진입 체결 키 공유, 사본에만 메모) · c6 손 체결 기록 보관(manualExecutionArchive)
   (a) 기기 저장(persist) → 얇게: 사본 5개(c2 버림) · 사용자 칸 전부 그대로 · 자동 체결 줄 빠짐 · 원본 6개 IndexedDB 백업 · 크기 전후
   (b) 되살림(v110RestoreOnce): 얇은 사본 c5 → 새 거래 gY 빈 칸(review) 채움(진입 체결 키 짝)
   (c) PC 올리기 → 클라우드 사본도 얇음 · 칩 '올리는 중 · ≈MB' ≈ 실제 본문 · v210 시도 기록(크기·성공)
   (d) 두 기기 교차: 옛 버전처럼 정리 안 하는 기기 B(?v210=0)가 무거운 원본 + B에만 있는 메모 사본 c7 을 올림(되살림) → A 받기·합치기 → 다시 얇게(c2 다시 버림) · c7 메모 보존 · A 가 올림 · B 는 얇은 사본 받아도 오류 없음
   (e) CAS 실패: A 올리는 사이 클라우드에 무거운 사본 c8(메모) 끼어듦 → 경합 → 다시 받아 합쳐 얇게 올림 · c8 메모 보존 · 실패 시도도 기록
   (f) 되돌리기 v210Undo() → 원본 사본(버린 c2 포함) 복원 · 정리 꺼짐, v210Resume()
   (g) ?v210=0 → 정리 없음(무거운 사본 그대로 올림) · 칩 예전 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const PRJ='https://abcdefghijklmnop.supabase.co';
const C={rev:0,payload:null,updated:null,cas:[],delayCas:0,injectOnce:null};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function cloud(req){const u=new URL(req.url),p=u.pathname,q=u.search;
 if(p==='/rest/v1/journal_cloud'){if(q.includes('payload'))return C.rev?[{revision:C.rev,payload:C.payload,updated_at:C.updated}]:[];return C.rev?[{revision:C.rev,updated_at:C.updated}]:[];}
 if(p==='/rest/v1/rpc/journal_cas'){const b=req.body||{};if(C.delayCas)await sleep(C.delayCas);
  if(C.injectOnce){const f=C.injectOnce;C.injectOnce=null;f();}
  const bytes=Buffer.byteLength(JSON.stringify(b.p_payload||null),'utf8');
  if(b.p_expected_revision!==C.rev){C.cas.push({dev:req.dev,conflict:true,bytes});return null;}
  C.rev++;C.payload=b.p_payload;C.updated=new Date().toISOString();C.cas.push({dev:req.dev,rev:C.rev,bytes});return C.rev;}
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
 try{window.WebSocket=class{constructor(){this.readyState=3;setTimeout(()=>{try{this.onclose&&this.onclose({});}catch{}},10);}send(){}close(){}addEventListener(){}removeEventListener(){}};}catch{}
 /* 무거운 사본 만들기(앱 core.project record()/create() 모양) */
 window.__mkCopy=(id,nF,extra,keyBase)=>{const ACC='0xqa';const D=Date.parse('2026-12-10T00:00:00Z');let s=0;const kb=keyBase||id;
  const t={id:'auto:hyperliquid:'+ACC+':'+kb+':long',source:'hyperliquid',name:'BTC',market:'HL',currency:'USDC',direction:'long',leverage:5,marginMode:'cross',entries:[],fills:[],funding:[],date:'2026-12-10',at:D,updatedAt:D+1000,schema:5,
   setup:'미분류',trigger:'미분류',regime:'미분류',entryNote:'',originalEntryNote:'',review:'',process:'unreviewed',stop:null,stop0:null,initialRisk:null,riskR:1,images:[],violations:[],plans:{stop:'',failure:'',strength:'',runner:''},originalPlans:{stop:'',failure:'',strength:'',runner:''},planHistory:[],issues:[],acctAt:null,
   v63x:{v:1,iv:'5m',big:'x'.repeat(2000)},sync:{source:'hyperliquid',account:ACC,tradeKey:'',executionKeys:[],fundingKeys:[],reviewStatus:'복기 필요',historyComplete:true,feeComplete:true,exchangePnlComplete:true,warnings:[],positionStatus:'CLOSED',journalPnl:1.2}};
  t.sync.tradeKey=t.id;
  const ev=(kind,i)=>{const ts=D+i*60e3,k='hyperliquid:'+ACC+':'+kb+':'+i,d=new Date(ts).toISOString();const e={id:k+':'+(kind==='fills'?'close':'open'),date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,seq:++s,shares:0.5,price:100+i,fee:0.01,sharesText:'0.5',priceText:String(100+i),feeText:'0.01',feeKnown:true,sourceKey:k,fillId:i,executionId:null,orderId:'o'+i,account:ACC,exchange:'hyperliquid'};
   if(kind==='fills')Object.assign(e,{planKey:'other',planned:'',actual:'API 체결 · 복기 필요',compliance:'unreviewed'});t[kind].push(e);t.sync.executionKeys.push(k);return e;};
  for(let i=0;i<nF;i++)ev(i<nF/2?'entries':'fills',i);
  for(let i=0;i<Math.round(nF/3);i++){const ts=D+i*3600e3,k='hyperliquid:'+ACC+':funding:0x'+'ab'.repeat(32)+':'+ts+':BTC';t.funding.push({id:k,date:'2026-12-10',time:'00:00:00',timestamp:ts,seq:++s,amount:-0.01,amountText:'-0.01',sourceKey:k,memo:'API funding'});t.sync.fundingKeys.push(k);}
  if(extra)extra(t);return {trade:t,reason:'BACKFILL_REGROUP_REQUIRES_REVIEW'};};
};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R=globalThis.__R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/?journal=hyperliquid';
 const mk=async(dev,q='')=>{const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.exposeBinding('__cloud',(src,req)=>cloud({...req,dev}));await ctx.addInitScript(init);await ctx.addInitScript(()=>{try{localStorage.setItem('tj-v119-dev','pc');}catch{}});
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(dev+': '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});
  await p.waitForFunction(()=>!window.V210||!V210.on||V210.idbOk!==null,null,{timeout:20000});await p.waitForTimeout(300);return {ctx,p};};
 const login=p=>p.evaluate(P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};v110Paint();},PRJ);
 const sync=(p,why='poll',opt)=>p.evaluate(async([why,opt])=>{let r=false;for(let k=0;k<12;k++){for(let i=0;i<150&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));clearTimeout(V110.kickT);r=await v110Sync(why,opt||undefined);if(r!==false)break;await new Promise(r=>setTimeout(r,700));}return r;},[why,opt||null]);
 /* 사용자 칸 기대값(테스트가 따로 정함) */
 const USER={c1:{review:'사본에만 있는 복기: 손절 늦음'},c3:{fill:['planned','2차 목표 분할 청산']},c4:{lossType:'C',stop:97.5,stop0:96,images:[{id:'im1',url:'u/img/abc.png',name:'차트'}],manual:'manual-e1'},
  c5:{review:'재묶기 전 메모 — 되살려야 함'},c6:{mea:true},c7:{entryNote:'B 기기에서만 쓴 진입 근거'},c8:{exitNote:'경합 중 끼어든 청산 이유'}};
 const seed=(p,mode)=>p.evaluate(async([mode])=>{const D=Date.parse('2026-12-10T00:00:00Z');
  const L=[__mkCopy('c1',300,t=>{t.review='사본에만 있는 복기: 손절 늦음';}),__mkCopy('c2',300),__mkCopy('c3',300,t=>{t.fills[3].planned='2차 목표 분할 청산';}),
   __mkCopy('c4',300,t=>{t.lossType='C';t.stop=97.5;t.stop0=96;t.images=[{id:'im1',url:'u/img/abc.png',name:'차트'}];t.entries.push({id:'manual-e1',date:'2026-12-10',time:'01:00:00',shares:1,price:99,fee:0});}),
   __mkCopy('c5',300,t=>{t.review='재묶기 전 메모 — 되살려야 함';}),__mkCopy('c6',300,t=>{t.sync.manualExecutionArchive={entries:[{id:'m1',date:'2026-12-09',shares:1,price:98}],fills:[],funding:[]};})];
  /* 새 거래 gY: c5 와 같은 포지션을 백필로 다시 묶음(첫 체결이 앞당겨져 id 바뀜, 나머지 체결 키 공유) */
  const c5=L[4].trade;const gY=JSON.parse(JSON.stringify(c5));gY.id='auto:hyperliquid:0xqa:c5pre:long';gY.sync.tradeKey=gY.id;gY.review='';gY.entries.unshift({...gY.entries[0],id:'pre:open',sourceKey:'hyperliquid:0xqa:c5pre:0',timestamp:D-60e3});delete gY.v63x;
  state.trades=[normaliseTrade(gY)];state.sync=state.sync||{};state.sync.conflicts=L;window.__orig=JSON.parse(JSON.stringify(L));
  const sz=JSON.stringify(L).length;return {n:L.length,mb:+(sz/1048576).toFixed(2)};},[mode]);
 /* 사용자 글 보존 검사: 목록(사본들) → 기대 칸이 그대로인지 */
 const checkUser=(list,want)=>{const by={};for(const c of list||[]){const m=/:(c\d)(pre)?:long$/.exec(c&&c.trade&&c.trade.id||'');if(m&&!m[2])by[m[1]]=c;}const bad=[];
  for(const k of want){const c=by[k],u=USER[k];if(!c){bad.push(k+' 없음');continue;}const t=c.trade;
   for(const f of Object.keys(u)){if(f==='fill'){const x=(t.fills||[]).find(e=>e[u.fill[0]]===u.fill[1]);if(!x)bad.push(k+' fill 메모 없음');continue;}
    if(f==='manual'){if(!(t.entries||[]).some(e=>e.id===u.manual&&e.price===99))bad.push(k+' 손 체결 없음');continue;}
    if(f==='mea'){if(!(t.sync&&t.sync.manualExecutionArchive&&t.sync.manualExecutionArchive.entries.length===1))bad.push(k+' 손 체결 보관 없음');continue;}
    if(JSON.stringify(t[f])!==JSON.stringify(u[f]))bad.push(k+'.'+f+' '+JSON.stringify(t[f]));}}
  return {ids:Object.keys(by).sort(),bad,heavy:(list||[]).filter(c=>c&&c.trade&&(c.trade.fills||[]).length>5).length,marked:(list||[]).filter(c=>c&&c.v210&&c.v210.r===1).length};};
 const stateConf=p=>p.evaluate(()=>((state.sync&&state.sync.conflicts)||[]));
 /* ===== A: PC(정리 켬) ===== */
 const A=await mk('A');R.ver=await A.p.evaluate(()=>[APP_VER,(document.querySelector('meta[name="theme-color"]')||{}).dataset.v]);R.idb=await A.p.evaluate(()=>V210.idbOk);
 R.seed=await seed(A.p);
 /* (a) 기기 저장 → 얇게 */
 await A.p.evaluate(async()=>{await persist();for(let i=0;i<40&&(V210.pend.size||V210.flushing);i++)await new Promise(r=>setTimeout(r,100));});
 const la=await stateConf(A.p);R.a={chk:checkUser(la,['c1','c3','c4','c5','c6']),n:la.length,mb:+(JSON.stringify(la).length/1048576).toFixed(3),
  d:await A.p.evaluate(async()=>{const d=v210Debug();const all=await (async()=>{const db=await new Promise(r=>{const q=indexedDB.open('tj-v210:'+KEY,1);q.onsuccess=()=>r(q.result);});return new Promise(r=>{const q=db.transaction('orig','readonly').objectStore('orig').getAll();q.onsuccess=()=>r(q.result);});})();
   const saved=await v83Read();return {last:d.conflicts.last,backed:d.backup.backed,idbN:all.length,idbHeavy:all.filter(x=>x.c&&x.c.trade&&x.c.trade.fills.length>=150).length,savedN:((saved&&saved.sync&&saved.sync.conflicts)||[]).length,savedHeavy:((saved&&saved.sync&&saved.sync.conflicts)||[]).filter(c=>c.trade.fills.length>5).length,
    c3fills:(state.sync.conflicts.find(c=>/c3:long$/.test(c.trade.id))||{trade:{fills:[]}}).trade.fills.length,c1entries:(state.sync.conflicts.find(c=>/c1:long$/.test(c.trade.id))||{trade:{entries:[]}}).trade.entries.length,
    c1keys:(state.sync.conflicts.find(c=>/c1:long$/.test(c.trade.id))||{trade:{sync:{}}}).trade.sync.executionKeys.length,v63x:state.sync.conflicts.some(c=>'v63x' in c.trade),funding:state.sync.conflicts.reduce((a,c)=>a+c.trade.funding.length,0)};})};
 /* 멱등: 한 번 더 저장해도 그대로 */
 R.a.again=await A.p.evaluate(async()=>{const j=JSON.stringify(state.sync.conflicts);await persist();return JSON.stringify(state.sync.conflicts)===j;});
 /* (b) 되살림 */
 R.b=await A.p.evaluate(async()=>{const n=await v110RestoreOnce();return {n,review:state.trades[0].review};});
 /* (c) 올리기 · 칩 */
 await login(A.p);C.delayCas=2500;
 const pr=A.p.evaluate(()=>v110Sync('test',{force:true}));
 let chip='';for(let i=0;i<40;i++){await sleep(150);chip=await A.p.evaluate(()=>{try{return v207Chip()||'';}catch{return '';}});if(/올리는/.test(chip))break;}
 await sleep(300);chip=await A.p.evaluate(()=>{try{return v207Chip()||'';}catch{return '';}})||chip;
 R.c={r:await pr,chip};C.delayCas=0;
 const last=C.cas.filter(x=>x.rev).slice(-1)[0];R.c.cloud=checkUser(C.payload.sync.conflicts,['c1','c3','c4','c5','c6']);R.c.cloudN=C.payload.sync.conflicts.length;R.c.bodyMB=+((last?last.bytes:0)/1048576).toFixed(3);
 R.c.chipMB=+(/≈([\d.]+)MB/.exec(chip)||[0,0])[1];R.c.tries=await A.p.evaluate(()=>v210Debug().tries.map(t=>({res:t.res,est:t.est,mb:t.mb})));
 R.c.diag=await A.p.evaluate(()=>{const L=v114Data();const x=L.find(r=>r[0]==='v210');return x?x[1]:'';});
 /* (d) 두 기기 교차: B(?v210=0, 정리 안 함) */
 const B=await mk('B','&v210=0');R.dB={on:await B.p.evaluate(()=>V210.on)};
 await B.p.evaluate(async()=>{state.sync=state.sync||{};state.sync.conflicts=[...JSON.parse(JSON.stringify(window.__orig||[]))];await persist();});
 await B.p.evaluate(o=>{window.__orig=o;},await A.p.evaluate(()=>window.__orig));
 await B.p.evaluate(async()=>{state.sync.conflicts=JSON.parse(JSON.stringify(window.__orig));state.sync.conflicts.push(__mkCopy('c7',300,t=>{t.entryNote='B 기기에서만 쓴 진입 근거';}));await persist();});
 await login(B.p);R.dB.r=await sync(B.p,'test',{force:true});
 R.dB.cloud=checkUser(C.payload.sync.conflicts,['c1','c7']);R.dB.cloudHeavy=R.dB.cloud.heavy;R.dB.cloudN=C.payload.sync.conflicts.length;
 R.d={r:await sync(A.p,'test',{force:true})};const ld=await stateConf(A.p);R.d.local=checkUser(ld,['c1','c3','c4','c5','c6','c7']);R.d.cloud=checkUser(C.payload.sync.conflicts,['c1','c3','c4','c5','c6','c7']);R.d.cloudN=C.payload.sync.conflicts.length;
 R.d.c2=C.payload.sync.conflicts.some(c=>/c2:long$/.test(c.trade.id));
 /* B 가 얇은 사본을 받아도 문제 없음 */
 R.dB.r2=await sync(B.p,'test',{force:true});R.dB.after=checkUser(await stateConf(B.p),['c1','c3','c4','c5','c6','c7']);
 /* (e) CAS 실패 — A 올리기 도중 다른 기기가 무거운 c8 을 넣음 */
 const c8=await A.p.evaluate(()=>__mkCopy('c8',300,t=>{t.exitNote='경합 중 끼어든 청산 이유';}));
 C.injectOnce=()=>{const pl=JSON.parse(JSON.stringify(C.payload));pl.sync.conflicts.push(c8);pl.updatedAt=Date.now();C.rev++;C.payload=pl;};
 const cas0=C.cas.length;
 R.e={r:await A.p.evaluate(async()=>{const t=state.trades[0];t.review=(t.review||'')+' +편집';touch(t);await persist();for(let i=0;i<150&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));clearTimeout(V110.kickT);return v110Sync('edit');})};
 for(let i=0;i<30&&C.cas.filter(x=>x.rev&&x.dev==='A').length<1;i++)await sleep(200);
 await sync(A.p,'test',{force:true});
 R.e.conflict=C.cas.slice(cas0).some(x=>x.conflict);R.e.cloud=checkUser(C.payload.sync.conflicts,['c1','c3','c4','c5','c6','c7','c8']);R.e.review=(C.payload.trades.find(t=>t.id==='auto:hyperliquid:0xqa:c5pre:long')||{}).review;
 R.e.tries=await A.p.evaluate(()=>v210Debug().tries.map(t=>t.res));
 /* (f) 되돌리기 */
 R.f=await A.p.evaluate(async()=>{const r=await v210Undo();const L=state.sync.conflicts;const out={r,n:L.length,heavy:L.filter(c=>c.trade.fills.length>=150).length,c2:L.some(c=>/c2:long$/.test(c.trade.id)),off:V210.slimOff};await persist();out.still=state.sync.conflicts.filter(c=>c.trade.fills.length>=150).length;v210Resume();out.on2=!V210.slimOff;return out;});
 await A.ctx.close();await B.ctx.close();
 /* (g) ?v210=0 */
 C.rev=0;C.payload=null;C.cas=[];
 const G=await mk('G','&v210=0');await seed(G.p);await G.p.evaluate(()=>persist());await login(G.p);const rg=await sync(G.p,'test',{force:true});
 R.g={r:rg,on:await G.p.evaluate(()=>V210.on),local:checkUser(await stateConf(G.p),['c1']),cloudHeavy:(C.payload.sync.conflicts||[]).filter(c=>c.trade.fills.length>=150).length,bodyMB:+((C.cas.filter(x=>x.rev).slice(-1)[0]||{bytes:0}).bytes/1048576).toFixed(3),chipB:await G.p.evaluate(()=>v210ChipBytes())};
 await G.ctx.close();
 console.log(JSON.stringify(R));await browser.close();srv.close();
})().catch(e=>{const R=globalThis.__R||{errors:[]};R.errors.push('fatal '+String(e&&e.stack||e).slice(0,400));console.log(JSON.stringify(R));process.exit(0);});

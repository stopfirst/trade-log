/* t185 v184-mobile QA (2026-12-30 사용자 보고 06:58·07:02, 요청 07:16·07:18). 모의 데이터만(가짜 주소·가짜 Supabase·fetch 모의), CSP 그대로.
   재현: 이 기기 일지엔 새 출발 없음 · 서버는 옛 월간 중단(ep1 세대) · 위반 진입 2건 · 복기 대기 = 새 출발 이전 거래 포함.
   (F) 새 출발 소스: digest = 클라우드 요약 행 fresh(ep2, 1일 전) · server = 서버 riskStart.fresh ep2 · cloud = 클라우드 일지(V150.rc) ep2 · none = 어디에도 없음
       → 받아들임(설정 v126 ep2 · 보관함으로 이전 거래 이동 · 배너 없음 · 복기 대기 = 이후만 · 원장 이후만 · 요약(전체 탭) 이번 달 = 이후만)
   (G) 병합: 기준 사본에 있고 한쪽에 없어도 안 지워짐 · 세대 다르면 최근 · 같은 세대면 진짜 값이 받아들인 값보다 우선 · 요약 올리기에 더 최근 fresh 유지
   (S) PC 원본: 모바일은 같은 칸 충돌에서 클라우드(PC) 값, PC 는 이 기기 값 · 충돌 목록 0 · 진 값 백업 키 · 쌓인 충돌 정리(PC 값 복원)
   (P) 포지션: HL 실제 포지션 SNDK·RKLB(숏) vs 일지 열린 MRNA(롱, HL 없음)·RKLB → 헤더·목록·요약 모두 2 · MRNA 접힘 · HL에만 SNDK 안내 · 스탑 주문만 남은 ZEC 는 셈 안 함 · dex 찾기(최근 io 거래)
   (M) 탄창 카드·설정·칩 없음  (A) 분석·복기 기본 숨김 + 설정으로 되살림  (L) 모바일 지연 그리기  (K) ?v184=0 예전 그대로 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const now=Date.now(),D=864e5,M=sessionStorage.getItem('qa-mode')||'none';window.__T={now,cut2:now-D};window.__puts=[];
 const stop={id:'HL:monthr:2026-10@2026-10-01.ep1aaa',rule:'month',label:'월간 실현 −10% (마감 판정)',from:now-11*D,until:now+40*3600e3,untilText:'01/01(금) 09:00 KST',fromText:'',active:true,reason:'월간 실현 −10.35%'};
 const rs=M==='server'?{fresh:true,ep:'ep2bbb',date:'x',day:'x',at:now-D,base:{equity:10297.36,source:'앱 새 출발 시점'}}:{date:'2026-10-26',day:'2026-10-26',at:now-60*D};
 const st={stops:[stop],stopped:true,riskStart:rs,config:{rulesVersion:'v1.6'}};
 const v=(tid,t)=>({market:'hl',ref:'HL:viol:hl:'+tid,kind:'violation',rule:'month',at:new Date(t).toISOString(),detail:{symbol:'BTC',key:'hl:'+tid,tid,t,stopId:stop.id,until:stop.until,label:'x'}});
 const ev=[v(701,now-5*D),v(702,now-12*3600e3)];
 const fr2={on:true,epoch:'ep2bbb',cutoff:now-D,day:new Date(now-D).toISOString().slice(0,10),at:now-D+500,eq:10297.36,carry:['C']};
 const pos=(coin,szi,px)=>({type:'oneWay',position:{coin,szi:String(szi),entryPx:String(px),positionValue:String(Math.abs(szi)*px),unrealizedPnl:'0',returnOnEquity:'0',liquidationPx:null,leverage:{type:'isolated',value:5},marginUsed:'1'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,5));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}window.__hl=(window.__hl||[]);window.__hl.push(b.type+(b.dex?':'+b.dex:''));
   if(b.type==='perpDexs')return J('[null,{"name":"xyz"},{"name":"io"}]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');
   if(b.type==='clearinghouseState')return J({assetPositions:b.dex==='xyz'?[pos('xyz:SNDK',-3,90),pos('xyz:RKLB',-10,60)]:[],marginSummary:{accountValue:'10000'},time:Date.now()});return J('[]');}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];
   if(p.startsWith('/rest/v1/risk_state'))return J([{market:'hl',status:st,updated_at:new Date(now-60e3).toISOString()}]);
   if(p.startsWith('/rest/v1/risk_events'))return J(ev);
   if(p.startsWith('/rest/v1/journal_digest'))return J(M==='digest'||M==='put'?[{fresh:fr2}]:[]);
   if(p.startsWith('/rest/v1/rpc/journal_digest_put')){try{window.__puts.push(JSON.parse(o.body));}catch{}return J('"2026-12-30T00:00:00Z"');}
   if(p.startsWith('/rest/v1/journal_cloud')&&decodeURIComponent(p).includes('v126'))return J(M==='cloud'?[{revision:3,v126:fr2}]:[{revision:3,v126:null}]);
   return J('[]');}
  return J('{"message":"nf"}',404);};
};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
const seed=async()=>{const T=window.__T,D=864e5;const mk=(id,tid,t,o={})=>{const d=new Date(t).toISOString();return normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:t,name:o.name||'BTC',direction:o.dir||'long',date:d.slice(0,10),stop:90,stop0:90,initialRisk:50,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',violations:[],
  entries:[{id:id+'e',date:d.slice(0,10),time:d.slice(11,19),timestamp:t,shares:1,price:100,fee:0,seq:1,fillId:tid}],fills:o.open?[]:[{id:id+'f',date:new Date(t+3600e3).toISOString().slice(0,10),time:new Date(t+3600e3).toISOString().slice(11,19),timestamp:t+3600e3,shares:1,price:o.px||95,fee:0,seq:2,fillId:tid+1000}],funding:[],images:[]});};
 state.trades=[mk('A',701,T.now-5*D),mk('B',702,T.now-3*D,{name:'io:IONQ'}),mk('C',703,T.now-2*D,{name:'xyz:MRNA',open:true}),mk('E',705,T.now-12*3600e3,{px:110}),mk('R',706,T.now-6*3600e3,{name:'xyz:RKLB',dir:'short',open:true})];
 delete state.settings.v126;delete state.v126Archive;state.v110Conflicts=[];await persist();};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async(mode,W)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:W<500,hasTouch:W<500,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-mode',${JSON.stringify(mode)})`);await ctx.addInitScript(init);return ctx;};
 const open=async(key,mode,q='',W=1440)=>{const ctx=await ctxOf(mode,W);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(key+': '+e.message));
  await p.goto(base+'?journal=hyperliquid'+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await p.evaluate(seed);await p.evaluate(login);return {ctx,p};};
 /* (F) 새 출발 소스 */
 const fresh=async(key,mode,q='',W=1440)=>{const {ctx,p}=await open(key,mode,q,W);
  await p.evaluate(async()=>{await v21Load(true);if(typeof v150Remote==='function')await v150Remote(true);if(window.v184Test){await v184Test.dread(true);await v184Test.adopt();}setPage('dashboard');renderAll();try{v21Paint();}catch{}});await p.waitForTimeout(600);
  const o=await p.evaluate(()=>{const b=document.getElementById('v21Banner');const row=b&&b.querySelector('.v21-row.stop');const c=state.settings.v126||null;
   let dg=null;try{dg=v174Digest();}catch{}const today=marketNow().date,mon=today.slice(0,7);
   return {stop:!!row,ep:c&&c.epoch,adopt:c&&c.v184Adopt?c.v184Adopt.src:null,carry:c&&c.carry,active:state.trades.map(t=>t.id).sort(),arc:((state.v126Archive&&state.v126Archive.state&&state.v126Archive.state.trades)||[]).map(t=>t.id).sort(),
    review:state.trades.filter(t=>v111NeedReview(t)).length,queue:((document.querySelector('#reviewQueue b')||{}).textContent||'').trim(),
    ledgerMin:Math.min(...ledgerOf().map(e=>Number(e.timestamp)||Infinity)),cut:c?c.cutoff:null,
    dgMonth:dg?Object.entries(dg.days||{}).filter(([d])=>d.startsWith(mon)).reduce((s,[,v])=>s+v,0):null,dgReview:dg?dg.review:null,
    note:(document.getElementById('v184FreshNote')||{}).textContent||null,head:(document.querySelector('#page-dashboard .perf-heading h2')||{}).textContent||'',
    sweep:(()=>{const out={};const mon=marketNow().date.slice(0,7);
      try{setPage('records');renderRecords();out.rec=[...new Set([...document.querySelectorAll('#page-records [data-open]')].map(e=>e.dataset.open))].sort();}catch(e){out.rec='err '+e.message;}
      try{const d=dailyCalendarData(mon);out.cal={usd:Math.round(Object.values(d).reduce((s,v)=>s+v.usd,0)*100)/100,ids:[...new Set(Object.values(d).flatMap(v=>[...v.tradeIds]))].sort()};}catch(e){out.cal='err '+e.message;}
      try{const a=analysisData();out.ana={trades:a.trades.map(t=>t.id).sort(),ledger:Math.round(a.ledger.reduce((s,e)=>s+Number(e.usd||0),0)*100)/100};}catch(e){out.ana='err '+e.message;}
      try{out.lim=limitStatus().map(x=>Math.round(x.sum*100)/100);}catch(e){out.lim='err '+e.message;}
      try{out.v99=[...v99Model().keys()].sort();}catch(e){out.v99='err '+e.message;}
      setPage('dashboard');return out;})(),
    dbg:window.v184Debug?v184Debug().best:null,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  await p.screenshot({path:path.join(outDir,key+'.png')}).catch(()=>{});await ctx.close();return o;};
 R.digest=await fresh('digest','digest');R.digest390=await fresh('digest390','digest','',390);R.server=await fresh('server','server');R.cloud=await fresh('cloud','cloud');R.none=await fresh('none','none');
 R.off=await fresh('off','digest','&v184=0');R.offF=await fresh('offF','digest','&v184f=0');
 /* (G) 병합·요약 올리기 */
 {const {ctx,p}=await open('merge','put');R.merge=await p.evaluate(async()=>{const c1={on:true,epoch:'ep1aaa',cutoff:Date.now()-30*864e5,at:Date.now()-30*864e5};const c2={on:true,epoch:'ep2bbb',cutoff:Date.now()-864e5,at:Date.now()-864e5};
   const S=(v126)=>({...clone(state),settings:{...state.settings,...(v126!==undefined?{v126}:{})}});const noV=()=>{const s=clone(state);delete s.settings.v126;return s;};
   const r1=v110MergeState(S(c1),noV(),S(c1),{src:'cloud'}).state.settings.v126;            // 기준·클라우드에 있고 이 기기에 없음
   const r2=v110MergeState(S(c1),S(c1),noV(),{src:'cloud'}).state.settings.v126;            // 기준·이 기기에 있고 클라우드에 없음
   const r3=v110MergeState(S(c1),S(c1),S(c2),{src:'cloud'}).state.settings.v126;            // 세대 다름 → 최근
   const r4=v110MergeState(null,S({...c2,carry:['x'],v184Adopt:{src:'server'}}),S({...c2,carry:['C']}),{src:'cloud'}).state.settings.v126; // 같은 세대: 진짜 값
   await v184Test.dread(true);const d=v174Digest();
   return {r1:r1&&r1.epoch,r2:r2&&r2.epoch,r3:r3&&r3.epoch,r4:r4&&r4.carry,r4a:!!(r4&&r4.v184Adopt),dfresh:d.fresh&&d.fresh.epoch};});
  await ctx.close();}
 /* (S) PC 원본 */
 const pcfirst=async(key,role,W)=>{const {ctx,p}=await open(key,'none','',W);const o=await p.evaluate(async(role)=>{localStorage.setItem('tj-v119-dev',role);localStorage.removeItem(V184_LOST);
   const B=clone(state),m=clone(state),o=clone(state);const tm=m.trades.find(t=>t.id==='E'),to=o.trades.find(t=>t.id==='E');
   tm.entryComment='모바일 글';tm.updatedAt=Date.now();m.trades.find(t=>t.id==='E').v119E={entryComment:role};to.entryComment='PC 글';to.updatedAt=Date.now()-1000;to.v119E={entryComment:'pc'};
   m.settings={...m.settings,limD:3};o.settings={...o.settings,limD:2.5};
   const r=v110MergeState(B,m,o,{src:'cloud'});const L=JSON.parse(localStorage.getItem(V184_LOST)||'[]');
   /* 쌓인 충돌 정리 */
   const t=state.trades.find(x=>x.id==='E');t.entryComment='모바일이 이김';await persist();
   state.v110Conflicts=[{id:'cf1',at:Date.now(),src:'cloud',tradeId:'E',name:'BTC',field:'entryComment',kept:'모바일이 이김',lost:'PC 값',keptSide:'mine',rule:'latest',keptDev:'mobile',lostDev:'pc'},{id:'cf2',at:Date.now(),src:'cloud',tradeId:'A',name:'BTC',field:'review',kept:'x',lost:'y',keptSide:'mine',rule:'latest',keptDev:null,lostDev:null}];
   await persist();await v184Test.tidy();await new Promise(r=>setTimeout(r,300));if(typeof v100Flush==='function'){try{await v100Flush(true);}catch{}}
   return {comment:r.state.trades.find(t=>t.id==='E').entryComment,limD:r.state.settings.limD,newConf:r.ctx?null:(r.state.v110Conflicts||[]).length,lost:L.length,lostKinds:[...new Set(L.map(x=>x.kind))].sort(),
    open:v110Open().length,after:(state.v110Conflicts||[]).length,restored:state.trades.find(x=>x.id==='E').entryComment,backup:JSON.parse(localStorage.getItem(V184_LOST)||'[]').filter(x=>x.kind==='conflict').length,role:v184Role(),
    badge:(document.getElementById('v110Sync')||{}).textContent||''};},role);await ctx.close();return o;};
 R.mobile=await pcfirst('mobile','mobile',390);R.pc=await pcfirst('pc','pc',1440);
 /* (P) 포지션 · (M) 탄창 · (A) 화면 항목 · (L) 지연 그리기 */
 const posT=async(key,W,q='')=>{const {ctx,p}=await open(key,'none',q,W);const o=await p.evaluate(async()=>{v23Pos={at:Date.now(),addr:'',positions:v23ParsePos([{assetPositions:[
    {position:{coin:'xyz:SNDK',szi:'-3',entryPx:'90',positionValue:'270',liquidationPx:null,leverage:{type:'isolated',value:5}}},{position:{coin:'xyz:RKLB',szi:'-10',entryPx:'60',positionValue:'600',liquidationPx:null,leverage:{type:'isolated',value:5}}}]}])};
   setPage('dashboard');renderAll();await new Promise(r=>setTimeout(r,200));
   const tile=[...document.querySelectorAll('#v12Hero .v12-tile')].find(x=>/^보유 포지션/.test((x.querySelector('span')||{}).textContent||''));
   const mr=[...document.querySelectorAll('#holdings [data-open="C"]')];const R=v184Test.pos();let d=null;try{d=v174Digest();}catch{}
   const dex=v184Test.dexAdd([],new Set());
   setPage('settings');await new Promise(r=>setTimeout(r,100));const set={v123Set:!!document.getElementById('v123Set'),v184Set:!!document.getElementById('v184Set'),role:!!document.getElementById('v184Role')};
   setPage('dashboard');
   return {tileN:tile?(tile.querySelector('b')||{}).textContent.replace(/\s+/g,''):null,tileSmall:tile?(tile.querySelector('small')||{}).textContent:null,count:(document.getElementById('holdingCount')||{}).textContent,
    mrnaHidden:mr.length?mr.every(el=>{const row=el.closest('.v184-stale');return !!row&&row.hidden;}):null,note:(document.getElementById('v184PosNote')||{}).textContent||'',
    src:R.src,n:R.n,stale:R.stale.map(x=>x.t.id),hlOnly:R.hlOnly.map(x=>x.coin),dgN:d&&d.openN,dgOpen:d&&d.open.map(x=>x.n),dgSrc:d&&d.openSrc,dex:dex.sort(),
    v123Card:!!document.getElementById('v123Card'),set,mag:(()=>{try{return v37Detect(state.trades.find(t=>t.id==='R'),ledgerOf()).some(x=>x.code==='v123mag');}catch(e){return 'err';}})(),
    over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  await p.screenshot({path:path.join(outDir,key+'.png'),fullPage:true}).catch(()=>{});
  const a=await p.evaluate(async()=>{setPage('analysis');await new Promise(r=>setTimeout(r,300));const vis=id=>{const e=document.getElementById(id);if(!e)return null;return !!e.offsetParent;};
   const r1={hist:vis('performanceHistogram'),compare:vis('compareTable'),stats:vis('v71Stats'),cost:vis('v46Cost'),curve:vis('curveContainer')};
   setPage('weekly');await new Promise(r=>setTimeout(r,300));const wb=(document.getElementById('v63WeekBody')||{}).innerText||'';const w={v63:vis('v63Week'),grp:/셋업별|확신도별|컨디션별/.test(wb),brk:vis('v18Breakdown'),pnl:vis('v18Pnl'),write:vis('v18Write'),calc:V184.st.hideCalc>0};
   state.settings={...state.settings,v184Show:{'a-dist':true}};setPage('analysis');renderAnalysis();await new Promise(r=>setTimeout(r,200));const back=vis('performanceHistogram');
   return {a:r1,w,back};});
  o.view=a;
  await ctx.close();return o;};
 R.pos=await posT('pos',1440);R.pos390=await posT('pos390',390);R.posOff=await posT('posOff',1440,'&v184=0');
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

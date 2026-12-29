/* v184 성능 예산(느슨한 기준 — CI 흔들림 고려, 회귀가 크게 났을 때만 걸림). 모의 데이터만(가짜 Supabase·HL, 외부 연결 없음).
   폰 412×915(터치) · HL 일지 거래 850건(대부분 종료) 시드 →
   (1) renderAll 3회 중앙값 < 6000ms · 거래 기록 탭 전환(두 프레임) < 6000ms
   (2) 변경 없는 동기화 건너뛰기: 지난 동기화 지문·클라우드 revision 같으면 v184SyncSkip true(직렬화·병합 없음) · 저장(persist) 뒤엔 false · revision 바뀌면 false · ?v184perf=0 이면 false */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});window.__rev=7;window.__heads=0;
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,3));
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];if(p.startsWith('/rest/v1/journal_cloud')&&/select=revision,updated_at/.test(p)){window.__heads++;return J([{revision:window.__rev,updated_at:new Date().toISOString()}]);}return J('[]');}
  return J('{"message":"nf"}',404);};};
const seed=async(N)=>{const now=Date.now(),D0=Date.parse(new Date(now-864e5).toISOString().slice(0,10)+'T00:00:00Z');
 const ev=(id,ts,sh,px,f)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.1,seq:ts/1000,fillId:f};};
 state.trades=Array.from({length:N},(_,i)=>{const t0=D0-i*6*3600e3,px=100+(i%7)-3;return normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'p'+i,at:t0,name:['ETH','BTC','SOL'][i%3],direction:i%3?'long':'short',date:new Date(t0).toISOString().slice(0,10),stop:90,stop0:90,initialRisk:100,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',violations:[],
  entries:[ev('p'+i+'e',t0,1,100,i*2+1)],fills:i<3?[]:[ev('p'+i+'f',t0+3600e3,1,px,i*2+2)],funding:[],images:[]});});
 Object.assign(state.settings,{account:10000,limD:2,limW:6,limM:10});await persist();return state.trades.length;};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(key,q)=>{const ctx=await browser.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(key+': '+e.message));await p.goto(base+'?journal=hyperliquid'+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:60000});
  const o={n:await p.evaluate(seed,850)};await p.waitForTimeout(800);
  o.render=await p.evaluate(()=>{const a=[];for(let i=0;i<3;i++){const t=performance.now();renderAll();a.push(Math.round(performance.now()-t));}a.sort((x,y)=>x-y);return a[1];});
  o.tab=await p.evaluate(async()=>{setPage('dashboard');await new Promise(r=>setTimeout(r,200));const t=performance.now();setPage('records');await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return Math.round(performance.now()-t);});
  await p.evaluate(login);o.skip=await p.evaluate(async()=>{try{localStorage.setItem(cloudRevisionKey(),'7');}catch{}if(typeof V110!=='undefined'){V110.busy=false;V110.block=null;V110.again=false;}
   const ready=typeof v110Ready==='function'?v110Ready():null;if(typeof v184SyncSkip!=='function'||typeof v184LocSig!=='function')return {ready,fn:false};
   V184.syncSig={loc:v184LocSig(),rev:7,at:Date.now()};const s1=await v184SyncSkip('poll',{});
   await persist();const s2=await v184SyncSkip('poll',{});
   V184.syncSig={loc:v184LocSig(),rev:7,at:Date.now()};window.__rev=8;const s3=await v184SyncSkip('poll',{});window.__rev=7;
   const s4=await v184SyncSkip('edit',{});const s5=await v184SyncSkip('poll',{force:true});
   return {ready,fn:true,s1,s2,s3,s4,s5,st:V110.st,perf:V184.perf};});
  await ctx.close();return o;};
 R.on=await run('on','');R.off=await run('off','&v184perf=0');
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

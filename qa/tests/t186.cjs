/* v184 QA — '전체' 화면(home.html)과 일지 요약(digest)이 새 출발 이후만 세는지. 모의 데이터만(외부 연결 없음, 환율 캐시·Supabase 모의). 시계 10-31 12:00 KST.
   (A) home.html 1440·390: HL 요약 fresh(10-20) + 10-05 큰 손실(−3000, 새 출발 전) → HL 카드 이번 달 = −120(10-25 −100 · 10-31 −20)·원화 합계 이번 달 = −120×1400 · 카드에 '새 출발 10/20 이후'
       같은 요약에 fresh 없음(?off) → −3120 (예전 그대로)
       클라우드 요약이 더 늦게 썼지만 옛 새 출발(10-01)이면 이 기기 요약(새 출발 10-20)을 고름
   (B) 앱: 이 기기가 아직 받지 않은 새 출발이 클라우드 요약에 있으면 옛 기준 숫자를 올리지 않음('v184wait') → 받아들인 뒤엔 올림 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),home=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?home:html);}).listen(0);
const CUT=Date.parse('2026-10-20T00:00:00Z');
const dig=(fresh,at)=>({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',tz:'UTC',j:'hyperliquid',today:'2026-10-31',at,acct:1000,
 days:{'2026-10-05':-3000,'2026-10-25':-100,'2026-10-31':-20},rd:{'2026-10-05':-30,'2026-10-25':-1,'2026-10-31':-0.2},
 lim:[{label:'하루',limit:2,sum:-20,pct:-2,budget:20,hit:true}],open:[],openN:0,recent:[],gaps:0,review:0,ver:'v184',...(fresh?{fresh}:{})});
const initHome=([mode,now,CUT])=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async()=>J('{"message":"nf"}',404);
 try{localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:Date.now(),src:'qa'}));localStorage.setItem('tj-v175-pool',JSON.stringify({on:true,lighter:false}));
  const d=window.__mk(mode==='off'?null:{on:true,epoch:'eNew',cutoff:CUT,day:'2026-10-20',at:CUT+5000},Date.now()-60000);localStorage.setItem('tj-v174-sum:HL',JSON.stringify(d));}catch(e){window.__err=String(e);}};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const mkSrc='window.__mk='+(function(fresh,at){return ({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',tz:'UTC',j:'hyperliquid',today:'2026-10-31',at,acct:1000,
  days:{'2026-10-05':-3000,'2026-10-25':-100,'2026-10-31':-20},rd:{'2026-10-05':-30,'2026-10-25':-1,'2026-10-31':-0.2},
  lim:[{label:'하루',limit:2,sum:-20,pct:-2,budget:20,hit:true}],open:[],openN:0,recent:[],gaps:0,review:0,ver:'v184',...(fresh?{fresh}:{})});}).toString()+';';
 const homeT=async(key,W,mode)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:W<500,hasTouch:W<500,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(mkSrc);await ctx.addInitScript(initHome,[mode,0,CUT]);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(key+': '+e.message));
  await p.goto(base+'home.html?v200unit=0');await p.waitForTimeout(900);
  const o=await p.evaluate(()=>{const d=homeDebug();const hl=d.cards.find(c=>c.scope==='HL');const card=document.querySelector('.card[data-j="hyperliquid"]');const tot=document.getElementById('total');
   const cells=tot?[...tot.querySelectorAll('.cell')].map(c=>c.querySelector('b').textContent):[];
   return {ver:d.ver,m:hl&&hl.m,w:hl&&hl.w,t:hl&&hl.t,src:hl&&hl.src,meta:card?card.querySelector('.meta').textContent:'',monthCell:card?[...card.querySelectorAll('.cell')].map(c=>c.querySelector('i').textContent)[2]:'',
    totMonth:cells[2]||null,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  if(mode==='pick'){o.pick=await p.evaluate(()=>{const loc=JSON.parse(localStorage.getItem('tj-v174-sum:HL'));
    S.cloud.HL={...loc,at:Date.now(),fresh:{on:true,epoch:'eOld',cutoff:Date.parse('2026-10-01T00:00:00Z'),day:'2026-10-01',at:Date.parse('2026-10-01T00:00:00Z')}};render();
    const c=homeDebug().cards.find(c=>c.scope==='HL');const r1={src:c.src,m:c.m};
    S.cloud.HL={...loc,at:Date.now(),days:{...loc.days,'2026-10-30':-7},fresh:{...loc.fresh}};render();const c2=homeDebug().cards.find(c=>c.scope==='HL');
    return {old:r1,same:{src:c2.src,m:c2.m}};});}
  await p.screenshot({path:path.join(outDir,key+'.png'),fullPage:true}).catch(()=>{});await ctx.close();return o;};
 R.home=await homeT('home',1440,'on');R.home390=await homeT('home390',390,'on');R.off=await homeT('off',1440,'off');R.pick=await homeT('pick',1440,'pick');
 /* (B) 앱 요약 올리기 보류 */
 {const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});window.__put=[];
   window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,5));
    if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
    if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];if(p.startsWith('/rest/v1/rpc/journal_digest_put')){try{window.__put.push(JSON.parse(o.body||'{}'));}catch{}return J('null');}
     if(p.startsWith('/rest/v1/journal_digest'))return J(window.__dg?[{fresh:window.__dg}]:[]);return J('[]');}
    return J('{"message":"nf"}',404);};});
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push('app: '+e.message));await p.goto(base+'?journal=hyperliquid');await p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await p.waitForTimeout(500);
  R.app=await p.evaluate(async()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};
   const cut=Date.now()-3*3600e3;window.__dg={on:true,epoch:'eNewQA',cutoff:cut,day:new Date(cut).toISOString().slice(0,10),at:cut+1000};
   const had=!!(state.settings&&state.settings.v126);V184.dReadAt=0;
   const r1=await v174Put(v174Digest(),true);const n1=window.__put.length;
   for(let i=0;i<40&&!(state.settings.v126&&state.settings.v126.epoch==='eNewQA');i++)await new Promise(r=>setTimeout(r,100));
   V174.putAt=0;const r2=await v174Put(v174Digest(),true);const last=window.__put.at(-1);
   return {had,r1,n1,adopted:state.settings.v126&&state.settings.v126.epoch,r2,putFresh:last&&last.p_digest&&last.p_digest.fresh&&last.p_digest.fresh.epoch,hold:V184.st.dHold};});
  await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

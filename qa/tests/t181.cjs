/* v181 QA — Lighter 기본 숨김(사용자 요청 "Lighter는 제외해줘"). 모의만(외부 연결 없음), CSP 그대로.
   (A) HL 1440: 설정 '다른 일지' = Bybit 만 + 'Lighter 일지 표시' 체크(꺼짐) · '1R 합산 기준' 상자에 Lighter 줄 없음 · 저장된 lighter:true 도 끔으로 읽음 · 요약 r1.lighter=false
   (B) 체크 켬(change) → Lighter 버튼 돌아옴 · 합산 설정 lighter 원래 값(true) · 이 기기 키 '1'
   (C) 숨김 상태로 ?journal=lighter → Hyperliquid 일지로 옮김
   (D) 표시 켬 상태 ?journal=lighter → 그대로 Lighter · 거기서 체크 끔 → Hyperliquid 로
   (E) 전체(home.html): 기본 = Lighter 버튼·카드 없음(이 기기 Lighter 요약 있어도) · 원화 합계에서 빠짐 / 표시 켬·?v181=0 = 예전처럼 보임
   (F) ?v181=0: 예전 그대로(Lighter 버튼, 체크 없음, 합산 Lighter 줄) */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),home=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?home:html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,5));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://mainnet.zklighter'))return J('{"code":200}');
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');
  return J('{"message":"nf"}',404);};
 try{if(!localStorage.getItem('tj-v175-pool'))localStorage.setItem('tj-v175-pool',JSON.stringify({on:true,lighter:true}));localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:Date.now()}));
  const now=Date.now(),dg=(scope,cur,acct,t)=>({v:1,scope,label:scope,cur,tz:scope==='NAMUH'?'Asia/Seoul':'UTC',j:scope.toLowerCase(),today:new Date(now).toISOString().slice(0,10),at:now-60e3,acct,days:{[new Date(now).toISOString().slice(0,10)]:t},rd:{},lim:[],open:[],openN:0,recent:[],gaps:0,review:0});
  localStorage.setItem('tj-v174-sum:HL',JSON.stringify(dg('HL','USDC',10000,-50)));localStorage.setItem('tj-v174-sum:LIGHTER',JSON.stringify(dg('LIGHTER','USDC',2000,-100)));}catch{}
};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async(W,show)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);
  if(show)await ctx.addInitScript(()=>{try{localStorage.setItem('tj-v175-v181-lighter','1');}catch{}});return ctx;};
 const ready=p=>p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000}).then(()=>p.waitForTimeout(400));
 const settings=async p=>{await p.evaluate(()=>{setPage('settings');renderAll();});await p.waitForTimeout(500);
  return p.evaluate(()=>({other:[...document.querySelectorAll('#v161Other [data-v161-j]')].map(b=>b.dataset.v161J),chk:(()=>{const i=document.querySelector('#v161Other input[data-v181="lighter"]');return i?i.checked:null;})(),
   poolLighterRow:!!document.querySelector('#v175Box input[data-v175="lighter"]'),pool:v175Cfg(),r1:(()=>{try{return v174Test.digest().r1;}catch{return null;}})(),key:localStorage.getItem('tj-v175-v181-lighter'),
   over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,ver:[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v]}));};
 const toggle=async(p,on)=>p.evaluate(on=>{const i=document.querySelector('#v161Other input[data-v181="lighter"]');i.checked=on;i.dispatchEvent(new Event('change',{bubbles:true}));},on);
 /* (A)(B) */
 for(const W of [1440,390]){const ctx=await ctxOf(W,false);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push('A'+W+': '+e.message));await p.goto(base+'?journal=hyperliquid');await ready(p);
  R['a'+W]=await settings(p);await p.screenshot({path:path.join(outDir,'settings-'+W+'.png')}).catch(()=>{});
  await toggle(p,true);await p.waitForTimeout(500);R['b'+W]=await settings(p);await ctx.close();}
 /* (C) */
 {const ctx=await ctxOf(1440,false);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push('C: '+e.message));await p.goto(base+'?journal=lighter');await p.waitForURL(/journal=hyperliquid/,{timeout:20000}).catch(()=>{});await ready(p);
  R.c={url:new URL(p.url()).search,lt:await p.evaluate(()=>!!(window.V151&&V151.lt))};await ctx.close();}
 /* (D) */
 {const ctx=await ctxOf(1440,true);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push('D: '+e.message));await p.goto(base+'?journal=lighter');await ready(p);
  R.d={url:new URL(p.url()).search,lt:await p.evaluate(()=>!!(window.V151&&V151.lt)),s:await settings(p)};
  await Promise.all([p.waitForURL(/journal=hyperliquid/,{timeout:20000}).catch(e=>R.dErr=e.message),toggle(p,false)]);await ready(p);R.d.after=new URL(p.url()).search;R.d.afterLt=await p.evaluate(()=>!!(window.V151&&V151.lt));await ctx.close();}
 /* (E) home */
 const homeOf=async(key,q,show,W=1440)=>{const ctx=await ctxOf(W,show);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(key+': '+e.message));await p.goto(base+'home.html'+q);await p.waitForTimeout(900);
  const o=await p.evaluate(()=>({nav:[...document.querySelectorAll('#sw a')].map(a=>a.textContent),cards:[...document.querySelectorAll('#cards .card')].map(c=>c.dataset.j),total:(document.getElementById('total')||{}).innerText||'',dbg:homeDebug().lighter,
   over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1}));await p.screenshot({path:path.join(outDir,key+'.png')}).catch(()=>{});await ctx.close();return o;};
 R.home=await homeOf('home','',false);R.home390=await homeOf('home390','',false,390);R.homeShow=await homeOf('homeShow','',true);R.homeOff=await homeOf('homeOff','?v181=0',false);
 /* (F) */
 {const ctx=await ctxOf(1440,false);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push('F: '+e.message));await p.goto(base+'?journal=hyperliquid&v181=0');await ready(p);R.f=await settings(p);await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

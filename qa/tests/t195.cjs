/* t195 v191 QA — 전체 탭(home.html) 일지 카드 '열린 포지션' 줄: 수량 단위 · 현재 스탑(원래 통화) · '+N개 더' · 하위호환. 모의 데이터만(외부 연결 없음).
   (A) 앱(미국 일지): 열린 거래 4개(AKAM 57주 스탑 $90 · LSCC 스탑 없음 · TXG 스탑 $20.5 · ZZZ 스탑 $5) → 요약 open[].st = 같은 값(합산 위험 카드 행 v182Own) · openN 4.
       ?v191=0 → open[] 에 st 칸 없음.
   (B) home.html 1440·390: 미국 요약(st 있음, 4개) → 3줄 '57주 · 스탑 $90' · '스탑 없음'(경고색) · '+1개 더'
       국내 요약(예전 모양: st·heat 없음) → '100주', 스탑 표시 없음
       HL 요약(st 없음, heat 행 있음 — 예전 앱 v182~v190 요약) → heat 에서 스탑 '95,000 USDC' · 코인 단위 '0.25 BTC' · 'xyz:NVDA' → 'NVDA' · 긴 이름 → '개' · heat 에 stop null → '스탑 없음'
       390px: 각 줄 한 줄(줄바꿈 없음) · 오른쪽이 카드 밖으로 안 나감 · 가로 스크롤 없음. ?v191=0 → 예전 줄(단위·스탑 없음, 3줄, '더' 없음). */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),home=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?home:html);}).listen(0);
const base0={v:1,today:'2026-10-31',acct:10000,days:{},rd:{},lim:[],recent:[],gaps:0,review:0};
const DG={
 US:{...base0,scope:'US',label:'미국 주식',cur:'USD',tz:'UTC',j:'us',acct:10000,ver:'v191',v191:1,openN:4,open:[
  {n:'AKAM',s:'long',q:57,avg:100,risk:570,d:'2026-10-30',st:90},{n:'LSCC',s:'long',q:12,avg:60,risk:null,d:'2026-10-30',st:null},
  {n:'TXG',s:'long',q:40,avg:21,risk:20,d:'2026-10-29',st:20.5},{n:'ZZZ',s:'long',q:3,avg:6,risk:3,d:'2026-10-29',st:5}]},
 NAMUH:{...base0,scope:'NAMUH',label:'국내 주식',cur:'KRW',tz:'Asia/Seoul',j:'namuh',acct:20000000,ver:'v185',openN:1,open:[{n:'삼현',s:'long',q:100,avg:77700,risk:50000,d:'2026-10-30'}]},
 HL:{...base0,scope:'HL',label:'Hyperliquid',cur:'USDC',tz:'UTC',j:'hyperliquid',acct:1000,ver:'v190',openN:3,openSrc:'hl',open:[
  {n:'BTC',s:'long',q:0.25,avg:96000,risk:12345.67,d:'2026-10-30'},{n:'xyz:NVDA',s:'short',q:1.5,avg:180,risk:null,d:'2026-10-30'},{n:'kPEPEPEPE',s:'long',q:1000,avg:0.01,risk:1,d:'2026-10-30'}],
  heat:{v:1,mode:'hl',cur:'USDC',amount:251,excl:1,n:3,at:0,rows:[{n:'BTC',s:'long',stop:95123.5,loss:12345.67,src:'hl',excl:false},{n:'xyz:NVDA',s:'short',stop:null,loss:null,src:'none',excl:true},{n:'kPEPEPEPE',s:'long',stop:0.009,loss:1,src:'journal',excl:false}]}}};
const initHome=(DG)=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async()=>J('{"message":"nf"}',404);
 try{localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:Date.now(),src:'qa'}));for(const [k,d] of Object.entries(DG))localStorage.setItem('tj-v174-sum:'+k,JSON.stringify({...d,at:Date.now()-60000}));}catch(e){window.__err=String(e);}};
const init=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,5));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');
  return J('{"message":"nf"}',404);};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[],csp:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async(key,W,scripts)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:W<500,hasTouch:W<500,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  for(const [f,a] of scripts)await ctx.addInitScript(f,a);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(key+': '+e.message));
  p.on('console',m=>{if(/Content Security Policy/i.test(m.text()))R.csp.push(key+': '+m.text().slice(0,160));});return {ctx,p};};
 /* (A) 앱 요약 */
 const app=async(key,q)=>{const {ctx,p}=await ctxOf(key,1440,[[init]]);await p.goto(base+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});
  const o=await p.evaluate(async()=>{const mk=(id,q,stop)=>normaliseTrade({schema:5,currency:CURRENCY,market:'US',id,name:id,direction:'long',date:'2026-10-30',stop,stop0:stop||90,initialRisk:10,riskR:1,setup:'미분류',process:'unreviewed',review:'',violations:[],
    entries:[{id:id+'e',date:'2026-10-30',time:'10:00:00',shares:q,price:100,fee:0,seq:1}],fills:[],funding:[],images:[]});
   state.trades=[mk('AKAM',57,90),mk('LSCC',12,null),mk('TXG',40,20.5),mk('ZZZ',3,5)];await persist();renderAll();
   const d=v174Digest();return {ver:[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v],openN:d.openN,v191:d.v191||0,
    open:d.open.map(o=>[o.n,o.q,'st' in o?o.st:'none']).sort((a,b)=>a[0]<b[0]?-1:1),dbg:window.v191Debug?v191Debug().on:null};});
  await ctx.close();return o;};
 R.app=await app('app','?journal=us');R.appOff=await app('appOff','?journal=us&v191=0');
 /* (B) home.html */
 const homeT=async(key,W,q)=>{const {ctx,p}=await ctxOf(key,W,[[initHome,DG]]);await p.goto(base+'home.html'+(q||''));await p.waitForTimeout(900);
  const o=await p.evaluate(()=>{const card=j=>document.querySelector('.card[data-j="'+j+'"]');
   const rows=j=>{const c=card(j);if(!c)return null;const ul=[...c.querySelectorAll('.sec')].find(s=>s.textContent==='열린 포지션');const L=ul?ul.nextElementSibling:null;return L?[...L.children].map(li=>li.innerText.replace(/\s+/g,' ').trim()):[];};
   const lay=j=>{const c=card(j);if(!c)return null;const out=[];for(const li of c.querySelectorAll('li.op,li.more')){const r=li.getBoundingClientRect(),a=li.children[0].getBoundingClientRect(),b=li.children[1].getBoundingClientRect(),cr=c.getBoundingClientRect();
     out.push({more:li.classList.contains('more'),h:Math.round(r.height),one:r.height<34,inside:b.right<=cr.right-1&&b.right<=r.right+0.5,left:Math.round(a.width),bw:li.children[1].scrollWidth<=li.children[1].clientWidth+1,qty:(()=>{const q=li.querySelector('b');if(!q)return true;const qb=q.getBoundingClientRect();return qb.right<=b.right+0.5&&qb.height<22;})()});}return out;};
   const no=j=>{const c=card(j);return c?[...c.querySelectorAll('.st.no')].map(e=>getComputedStyle(e).color):[];};
   return {ver:homeDebug().ver,v191:homeDebug().v191,us:rows('us'),nh:rows('namuh'),hl:rows('hyperliquid'),lay:{us:lay('us'),nh:lay('namuh'),hl:lay('hyperliquid')},noColor:no('us'),
    over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  await p.screenshot({path:path.join(outDir,key+'.png'),fullPage:true}).catch(()=>{});await ctx.close();return o;};
 R.h1440=await homeT('h1440',1440);R.h390=await homeT('h390',390);R.hoff=await homeT('hoff',390,'?v191=0');
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

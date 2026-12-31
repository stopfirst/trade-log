/* v199 QA — 합산 카드 '스탑 시 손익' 줄 깨짐(모의만, 외부 연결 없음). 미국(키움) 일지: ZETA 25주 평단 40.11 일지 손절 35.81(−$107.50) · APP 2주 523.05/481.49(−$83.12)
   + 다른 일지 요약 HL xyz:SILVER(−12.98 USDC) · 국내 삼현 스탑 77,279(−₩42,108).
   ① 모든 줄 스탑 칸 1개·한 줄·같은 높이, ZETA '· 스탑 시 손익 −$107.50' (예전: 금액이 '$1…'이면 replace '$1' 로 스탑 칸이 한 번 더 끼워짐)
   ② 국내 스탑 표시 KRX 호가(5만~20만 100원) → ₩77,300 (손익 −₩42,108 그대로). 전체 탭(home.html)도. ?v199=0 = 예전(재현), ?v198=0 에서도 재현(v198 무관). PC 1440 · 폰 390. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),homeHtml=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?homeHtml:html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};
 const now=Date.now();
 localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:now,src:'qa'}));
 localStorage.setItem('tj-v174-sum:HL',JSON.stringify({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',at:now-60e3,acct:10000,days:{},rd:{},lim:[],open:[{n:'xyz:SILVER',s:'short',q:3,st:43.123,risk:12.98}],openN:1,recent:[],
  heat:{v:1,mode:'hl',cur:'USDC',amount:12.98,excl:0,n:1,at:now-60e3,rows:[{n:'xyz:SILVER',s:'short',stop:43.123,loss:12.98,src:'hl',excl:false}]}}));
 localStorage.setItem('tj-v174-sum:NAMUH',JSON.stringify({v:1,scope:'NAMUH',label:'국내 주식',cur:'KRW',at:now-300e3,acct:14000000,days:{},rd:{},lim:[],open:[{n:'삼현',s:'long',q:100,st:77279,risk:42108}],openN:1,recent:[],
  heat:{v:1,mode:'journal',cur:'KRW',amount:42108,excl:0,n:1,at:now-300e3,rows:[{n:'삼현',s:'long',stop:77279,loss:42108,src:'journal',excl:false}]}}));
};
const seedUS=()=>{const A='0123456789abcdef',D='2026-12-30',T=s=>Date.parse(D+'T'+s+'+09:00');
 const snap=(asOf,positions)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:D,asOf,
  realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows:[],reportedTotal:'0'},
  positions:positions.map(([symbol,q,px])=>({symbol,currency:'USD',quantity:q,averagePrice:px,currentPrice:px,reportedValue:null,reportedPnl:'0'})),
  summary:{currency:'USD',reportedSecuritiesValue:'10000'},orders:[]});
 state.settings.account=37000;state.settings.openMax=6;state.trades=[];
 const s=KJ.apply(state,[snap(T('09:30:00'),[['ZETA','25','40.11'],['APP','2','523.05']])]);s.trades=s.trades.map(normaliseTrade);
 for(const t of s.trades){if(t.name==='ZETA'){t.stop0=35.81;t.stop=35.81;}if(t.name==='APP'){t.stop0=481.49;t.stop=481.49;}}
 state=s;return s.trades.map(t=>t.name+':'+KJ.kind(t)).sort();};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async W=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);return ctx;};
 const us=async(W,q)=>{const ctx=await ctxOf(W);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('us'+W+q+': '+e.message));
  await page.goto(URL0+'?journal=us'+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await sleep(600);
  const seed=await page.evaluate(seedUS);await page.evaluate(async()=>{await persist();setPage('dashboard');renderAll();});await sleep(900);await page.evaluate(()=>renderDashboard());await sleep(700);
  const r=await page.evaluate(()=>{const L=[...document.querySelectorAll('#v182List li.v182-item')].filter(li=>li.getClientRects().length);
   const rows=L.map(li=>{const st=li.querySelectorAll('.v34-stop');const s0=st[0];const lh=s0?parseFloat(getComputedStyle(s0).lineHeight)||16:0;
    return {n:li.dataset.v182Name,stops:st.length,text:s0?s0.textContent.replace(/\s+/g,' ').trim():'',oneLine:!!s0&&s0.getBoundingClientRect().height<=lh*1.5,h:Math.round(li.getBoundingClientRect().height),
     val:(li.querySelector('.v182-r b')||{}).textContent||'',sm:(li.querySelector('.v200-sm')||{}).textContent||''};});
   const hs=rows.map(x=>x.h);return {ver:[APP_VER,(document.querySelector('[data-v]')||{dataset:{}}).dataset.v],rows,names:rows.map(x=>x.n),sameH:hs.length>0&&Math.max(...hs)-Math.min(...hs)<=2,
    dbg:typeof v199Debug==='function'?v199Debug():null,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  r.seed=seed;await page.screenshot({path:path.join(outDir,'us-dash-'+W+(q?q.replace(/[&=]/g,'_'):'')+'.png'),fullPage:true});
  await ctx.close();return r;};
 rep.pc=await us(1440,'');rep.ph=await us(390,'');rep.off=await us(1440,'&v199=0&v200=0');rep.off198=await us(1440,'&v198=0&v199=0&v200=0') /* v200 끄면 예전 줄(재현) */;rep.on198=await us(1440,'&v198=0');
 const home=async(W,q)=>{const ctx=await ctxOf(W);const p=await ctx.newPage();p.on('pageerror',e=>rep.errors.push('home'+W+q+': '+e.message));await p.goto(URL0+'home.html'+q);await sleep(1500);
  const o=await p.evaluate(()=>({ver:(document.querySelector('[data-v]')||{dataset:{}}).dataset.v,heat:[...document.querySelectorAll('#heat li.hr')].map(li=>li.innerText.replace(/\s+/g,' ').trim()),
   open:[...document.querySelectorAll('#cards .card[data-j="namuh"] li.op')].map(li=>li.innerText.replace(/\s+/g,' ').trim()),over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1}));
  await p.screenshot({path:path.join(outDir,'home-'+W+(q?'-off':'')+'.png'),fullPage:true});await ctx.close();return o;};
 rep.home1440=await home(1440,'');rep.home390=await home(390,'');rep.homeOff=await home(1440,'?v199=0');
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

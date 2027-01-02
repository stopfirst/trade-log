/* v200 A QA — ① 지금 할 일 ② 카드 다이어트 ④ R/금액 ⑨ 상태 점 (모의만, 외부 연결 없음)
   미국(키움) 일지: ZETA·APP(일지 손절) + TXG(스탑 없음) + 종료 수동 거래 2건(복기 미작성) · 다른 일지 요약 HL(ETH 스탑·BTC 스탑 없음)·국내 삼현.
   PC 1440 · 폰 390, HL·국내 일지(빈 일지 + 요약), 전체 탭(home.html), 킬스위치 ?v200=0. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),homeHtml=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?homeHtml:html);}).listen(0);
const init=(unit)=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};
 const now=Date.now();if(unit)localStorage.setItem('tj-v200-unit',unit);
 localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:now,src:'qa'}));
 localStorage.setItem('tj-v174-sum:HL',JSON.stringify({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',at:now-60e3,acct:10000,days:{},rd:{},lim:[],open:[{n:'ETH',s:'short',q:2,st:3500,risk:160},{n:'BTC',s:'long',q:0.1,st:null,risk:null}],openN:2,recent:[],review:3,
  heat:{v:1,mode:'hl',cur:'USDC',amount:160,excl:1,n:2,at:now-60e3,rows:[{n:'ETH',s:'short',stop:3500,loss:160,src:'hl',excl:false},{n:'BTC',s:'long',stop:null,loss:null,src:'none',excl:true}]}}));
 localStorage.setItem('tj-v174-sum:NAMUH',JSON.stringify({v:1,scope:'NAMUH',label:'국내 주식',cur:'KRW',at:now-300e3,acct:14000000,days:{},rd:{},lim:[],open:[{n:'삼현',s:'long',q:100,st:77279,risk:42108}],openN:1,recent:[],review:1,
  heat:{v:1,mode:'journal',cur:'KRW',amount:42108,excl:0,n:1,at:now-300e3,rows:[{n:'삼현',s:'long',stop:77279,loss:42108,src:'journal',excl:false}]}}));
};
const seedUS=()=>{const A='0123456789abcdef',D='2026-10-30',T=s=>Date.parse(D+'T'+s+'+09:00');
 const snap=(asOf,positions)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:D,asOf,
  realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows:[],reportedTotal:'0'},
  positions:positions.map(([symbol,q,px])=>({symbol,currency:'USD',quantity:q,averagePrice:px,currentPrice:px,reportedValue:null,reportedPnl:'0'})),
  summary:{currency:'USD',reportedSecuritiesValue:'10000'},orders:[]});
 state.settings.account=37000;state.settings.openMax=6;state.trades=[];
 const s=KJ.apply(state,[snap(T('09:30:00'),[['ZETA','25','40.11'],['APP','2','523.05'],['TXG','10','20']])]);s.trades=s.trades.map(normaliseTrade);
 for(const t of s.trades){if(t.name==='ZETA'){t.stop0=35.81;t.stop=35.81;}if(t.name==='APP'){t.stop0=481.49;t.stop=481.49;}}
 state=s;
 const ev=(id,ts,sh,px)=>{const d=new Date(ts);return {id,date:d.toISOString().slice(0,10),time:d.toISOString().slice(11,19),timestamp:ts,shares:sh,price:px,fee:1,seq:ts/1000};};
 for(let i=0;i<2;i++){const t0=Date.parse('2026-10-2'+(6+i)+'T15:00:00Z');const p=150+i*10;
  state.trades.push(normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'m'+i,at:t0,name:['TSLA','MSFT'][i],direction:'long',date:new Date(t0).toISOString().slice(0,10),stop:p*0.97,stop0:p*0.97,initialRisk:+(p*0.03*20).toFixed(2),setup:'돌파',process:'unreviewed',review:'',violations:[],
   entries:[ev('me'+i,t0,20,p)],fills:[ev('mf'+i,t0+3*36e5,20,p*1.05)],funding:[],images:[]}));}
 return state.trades.map(t=>t.name).sort();};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const probe=()=>{const vis=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';const now=document.getElementById('v200Now'),hero=document.getElementById('v12Hero');
 const L=[...document.querySelectorAll('#v182List li.v182-item')].filter(vis);const dot=document.getElementById('v200Dot');
 return {ver:[APP_VER,(document.querySelector('[data-v]')||{dataset:{}}).dataset.v],now:vis(now)?[...now.querySelectorAll('.v200-k')].map(b=>b.innerText.replace(/\s+/g,' ').trim()):null,
  nowTop:vis(now)&&vis(hero)?now.getBoundingClientRect().top<hero.getBoundingClientRect().top:null,
  rows:L.map(li=>({n:li.dataset.v182Name,big:(li.querySelector('.v200-big')||li.querySelector('.v182-r b')||{}).textContent||'',sm:(li.querySelector('.v200-sm')||{}).textContent||'',h:Math.round(li.getBoundingClientRect().height),bar:!!li.querySelector('.v200-bar,.v182-mbar'),no:li.querySelectorAll('.v32-chip.bad').length})),
  src:document.querySelectorAll('#v182List .v34-src,#v182List .v35-under').length,accts:((document.getElementById('v182Accts')||{}).innerText||'').replace(/\s+/g,' '),
  dot:dot?{vis:vis(dot),cls:dot.className}:null,live:vis(document.getElementById('v93Live')),syncOk:vis(document.querySelector('#v110Sync .v110-st.ok')),
  over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,dbgErr:window.v200Debug?v200Debug().err:null};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const v205Nav=(p,re)=>{let req=null;const h=r=>{if(r.isNavigationRequest()&&r.frame()===p.mainFrame()&&re.test(r.url()))req=r.url();};p.on('request',h);return p.waitForURL(re,{timeout:8000,waitUntil:'domcontentloaded'}).then(async()=>{p.off('request',h);const g=await p.evaluate(()=>window.__v205go||'').catch(()=>'');const u=new URL(req||p.url());return {req:req?u.pathname+u.search:null,go:u.pathname+g};}).catch(()=>null);};
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async(W,unit)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init,unit||'');return ctx;};
 const us=async(W,q,unit,more)=>{const ctx=await ctxOf(W,unit);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('us'+W+q+': '+e.message));
  await page.goto(URL0+'?journal=us'+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await sleep(600);
  const seed=await page.evaluate(seedUS);await page.evaluate(async()=>{await persist();setPage('dashboard');renderAll();});await sleep(900);await page.evaluate(()=>renderDashboard());await sleep(700);
  const r=await page.evaluate(probe);r.seed=seed;
  await page.screenshot({path:path.join(outDir,'us-'+W+(q?q.replace(/[&=]/g,'_'):'')+(unit||'')+'.png'),fullPage:false});
  if(more){/* 점 누르기 → 세부 */
   if(r.dot){await page.click('#v200Dot');await sleep(300);r.pop=await page.evaluate(()=>{const p=document.getElementById('v200Pop');return p?[...p.querySelectorAll('.v200-pl')].map(x=>x.innerText.replace(/\s+/g,' ').trim()):null;});
    await page.mouse.click(5,890);await sleep(200);r.popClosed=await page.evaluate(()=>!document.getElementById('v200Pop'));}
   /* 복기 미작성 → 거래 기록(그 거래만) → × */
   await page.click('#v200Now [data-v200go="review"]');await sleep(700);
   r.rv=await page.evaluate(()=>{const vis=e=>e.getClientRects().length>0;const L=[...document.querySelectorAll('#recordList .record-card[data-open],#recordList .record-desktop tbody tr[data-open]')].filter(vis);
    return {page:currentPage,chip:(document.getElementById('v200Rvf')||{}).innerText||null,ids:[...new Set(L.map(e=>e.dataset.open))].sort(),allNeed:L.every(e=>v111NeedReview(state.trades.find(t=>t.id===e.dataset.open)))};});
   await page.click('#v200Rvf [data-v200rvx]');await sleep(500);
   r.rvClear=await page.evaluate(()=>({chip:!!document.getElementById('v200Rvf'),n:new Set([...document.querySelectorAll('#recordList .record-card[data-open],#recordList .record-desktop tbody tr[data-open]')].filter(e=>e.getClientRects().length).map(e=>e.dataset.open)).size}));
   /* 스탑 없음 → 대시보드 합산 카드 */
   await page.evaluate(()=>setPage('dashboard'));await sleep(300);await page.click('#v200Now [data-v200go="nostop"]');await sleep(500);r.nsFlash=await page.evaluate(()=>[...document.querySelectorAll('#v182List li.v200-flash')].map(li=>li.dataset.v182Name));
   /* 설정 '합산 표시' 금액 → 합산 줄 금액 */
   await page.evaluate(()=>{setPage('settings');try{v12SelectTab('account');}catch{}});await sleep(500);r.ucard=await page.evaluate(()=>{const c=document.getElementById('v200UnitCard');return c&&c.getClientRects().length?c.innerText.replace(/\s+/g,' ').trim():null;});
   if(r.ucard){await page.click('#v200UnitCard [data-v200u="amt"]');await sleep(300);await page.evaluate(()=>{setPage('dashboard');renderDashboard();});await sleep(500);
    r.afterAmt=await page.evaluate(()=>({st:localStorage.getItem('tj-v200-unit'),rows:[...document.querySelectorAll('#v182List li.v182-item')].map(li=>(li.querySelector('.v200-big')||{}).textContent||'')}));}}
  await ctx.close();return r;};
 rep.pc=await us(1440,'','',true);rep.ph=await us(390,'','',true);rep.amt=await us(1440,'','amt');rep.off=await us(1440,'&v200=0');rep.offPh=await us(390,'&v200=0');
 const jr=async(j,W,q)=>{const ctx=await ctxOf(W);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push(j+W+q+': '+e.message));
  await page.goto(URL0+'?journal='+j+(q||''));await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await sleep(1500);await page.evaluate(()=>{setPage('dashboard');renderAll();});await sleep(800);
  const r=await page.evaluate(probe);await page.screenshot({path:path.join(outDir,j+'-'+W+(q||'').replace(/[&=]/g,'_')+'.png'),fullPage:false});await ctx.close();return r;};
 rep.hl1440=await jr('hyperliquid',1440);rep.hl390=await jr('hyperliquid',390);rep.nh1440=await jr('namuh',1440);rep.nh390=await jr('namuh',390);rep.hlOff=await jr('hyperliquid',1440,'&v200=0');
 const home=async(W,q)=>{const ctx=await ctxOf(W);const p=await ctx.newPage();p.on('pageerror',e=>rep.errors.push('home'+W+q+': '+e.message));await p.goto(URL0+'home.html'+q);await sleep(1500);
  const o=await p.evaluate(()=>{const vis=e=>!!e&&!e.hidden&&e.getClientRects().length>0;const n=document.getElementById('now');return {ver:(document.querySelector('[data-v]')||{dataset:{}}).dataset.v,
   now:vis(n)?[...n.querySelectorAll('button')].map(b=>b.innerText.replace(/\s+/g,' ').trim()):null,heat:[...document.querySelectorAll('#heat li.hr .hv')].map(x=>x.innerText.replace(/\s+/g,' ').trim()),
   cell:((document.querySelector('#cards .card[data-j="hyperliquid"] .cell')||{}).innerText||'').replace(/\s+/g,' '),meta:((document.querySelector('#cards .card[data-j="hyperliquid"] .meta')||{}).innerText||'').replace(/\s+/g,' '),
   dot:vis(document.getElementById('dot'))?document.getElementById('dot').className:null,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  if(o.dot){await p.click('#dot');await sleep(200);o.pop=await p.evaluate(()=>{const x=document.getElementById('pop');return x?x.querySelectorAll('.pl').length:0;});await p.mouse.click(3,600);await sleep(200);o.popClosed=await p.evaluate(()=>!document.getElementById('pop'));}
  if(o.now){const [x]=await Promise.all([v205Nav(p,/journal=/),p.click('#now [data-go="review"]')]);o.go=x?x.go.replace(/^.*\?/,''):null;o.req=x?x.req:null;}
  await p.screenshot({path:path.join(outDir,'home-'+W+(q?'-off':'')+'.png'),fullPage:true}).catch(()=>{});await ctx.close();return o;};
 rep.home1440=await home(1440,'');rep.home390=await home(390,'');rep.homeOff=await home(1440,'?v200=0');
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

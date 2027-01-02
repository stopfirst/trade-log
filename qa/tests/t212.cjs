/* v205-perf QA — ① 상태 점 가벼운 계산 = 전체 모델과 같은 결과 ② 일회용 의도(sessionStorage) 도착·무시·?v205=0 예전 주소
   ④ HL 표기 바꾸기 바뀐 곳만 → 문서 전체 한 번 더 돌려도 바뀌는 글 0 · v202 대시보드 2열 판단 같은 결과. 모의만, 외부 연결 없음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),homeHtml=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?homeHtml:html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');if(b.type==='candleSnapshot')return J('[]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};
 const now=Date.now();localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:now,src:'qa'}));
 localStorage.setItem('tj-v174-sum:HL',JSON.stringify({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',at:now-60e3,acct:10000,days:{},rd:{},lim:[],open:[{n:'ETH',s:'short',q:2,st:3500,risk:160},{n:'BTC',s:'long',q:0.1,st:null,risk:null}],openN:2,recent:[],review:3,
  heat:{v:1,mode:'hl',cur:'USDC',amount:160,excl:1,n:2,at:now-60e3,rows:[{n:'ETH',s:'short',stop:3500,loss:160,src:'hl',excl:false},{n:'BTC',s:'long',stop:null,loss:null,src:'none',excl:true}]}}));
 localStorage.setItem('tj-v174-sum:NAMUH',JSON.stringify({v:1,scope:'NAMUH',label:'국내 주식',cur:'KRW',at:now-30*3600e3,acct:14000000,days:{},rd:{},lim:[],open:[{n:'삼현',s:'long',q:100,st:77279,risk:42108}],openN:1,recent:[],review:1,
  heat:{v:1,mode:'journal',cur:'KRW',amount:42108,excl:0,n:1,at:now-30*3600e3,rows:[{n:'삼현',s:'long',stop:77279,loss:42108,src:'journal',excl:false}]}}));};
const seedUS=()=>{const A='0123456789abcdef',D='2026-10-30',T=s=>Date.parse(D+'T'+s+'+09:00');
 const snap=(asOf,positions)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:D,asOf,
  realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows:[],reportedTotal:'0'},
  positions:positions.map(([symbol,q,px])=>({symbol,currency:'USD',quantity:q,averagePrice:px,currentPrice:px,reportedValue:null,reportedPnl:'0'})),
  summary:{currency:'USD',reportedSecuritiesValue:'10000'},orders:[]});
 state.settings.account=37000;state.settings.openMax=6;state.trades=[];
 const s=KJ.apply(state,[snap(T('09:30:00'),[['ZETA','25','40.11'],['APP','2','523.05'],['TXG','10','20']])]);s.trades=s.trades.map(normaliseTrade);
 for(const t of s.trades){if(t.name==='ZETA'){t.stop0=35.81;t.stop=35.81;}if(t.name==='APP'){t.stop0=481.49;t.stop=481.49;}}
 state=s;return state.trades.map(t=>t.name).sort();};
const seedHL=()=>{const D=Date.parse('2026-10-30T00:00:00Z');const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.12,seq:ts/1000,...(fill?{fillId:fill,sourceKey:'src:'+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'}:{})};};
 const names=['ETH','BTC','SOL','xyz:INTC'];state.settings.account=10000;
 state.trades=Array.from({length:24},(_,i)=>{const t0=D-i*8*3600e3,px=100+(i%7)-3,open=i<3,sh=i%3===0;return normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'p'+i,at:t0,name:names[i%4],direction:sh?'short':'long',date:new Date(t0).toISOString().slice(0,10),stop:sh?110:90,stop0:sh?110:90,initialRisk:100,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:i%2?'복기 메모 '+i:'',violations:[],
  entries:[ev('p'+i+'e0',t0,10,100,'e'+i),ev('p'+i+'e1',t0+600e3,5,101,'e2'+i)],fills:open?[]:[ev('p'+i+'f0',t0+3600e3,15,px,'f'+i)],funding:i%4===0?[{id:'fd'+i,date:new Date(t0+1800e3).toISOString().slice(0,10),time:new Date(t0+1800e3).toISOString().slice(11,19),amount:-0.3,seq:(t0+1800e3)/1000}]:[],images:[]});});
 return state.trades.length;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async(W)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);return ctx;};
 const ready=p=>p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});
 const hook=(p,k)=>{p.on('pageerror',e=>rep.errors.push(k+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))rep.errors.push(k+' console: '+m.text().slice(0,160));});};
 /* ---------- 미국(1440): ① 점 · ② 의도 · v202 2열 ---------- */
 {const ctx=await ctxOf(1440);const page=await ctx.newPage();hook(page,'us');
  await page.goto(URL0+'?journal=us');await ready(page);await sleep(600);
  rep.seed=await page.evaluate(seedUS);await page.evaluate(async()=>{await persist();setPage('dashboard');renderAll();});await sleep(1200);
  rep.dot=await page.evaluate(()=>{const J=x=>JSON.stringify(x);V182.memo=null;const light=v200DotModel();v182Model(true);const full=v200DotModel();
   const s=JSON.parse(localStorage.getItem('tj-v174-sum:HL'));localStorage.removeItem('tj-v174-sum:HL');V182.memo=null;const l2=v200DotModel();v182Model(true);const f2=v200DotModel();localStorage.setItem('tj-v174-sum:HL',JSON.stringify(s));
   return {same:J(light)===J(full),same2:J(l2)===J(f2),lines:light.L.map(x=>x.k+'|'+x.l),lines2:l2.L.map(x=>x.k+'|'+x.l),lv:light.lv,dotCls:($('v200Dot')||{}).className||null};});
  await sleep(3300);rep.dotN=await page.evaluate(()=>v200Debug().v205.n.dot);
  rep.d2=await page.evaluate(async()=>{renderAll();await new Promise(r=>setTimeout(r,0));const pg=$('page-dashboard'),a=$('accountRiskDashboard'),g=pg.querySelector(':scope>.grid-dashboard');const vis=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none';
   const want=vis(a)&&vis(g)&&g.classList.contains('v195-full')&&![...pg.children].some(c=>c!==a&&c!==g&&c.matches('.v12-perf,.v12-acct')&&vis(c));return {want,has:pg.classList.contains('v202-d2'),n:v200Debug().v205.n.dash>0};});
  /* 의도: 그 거래 상세 */
  await page.evaluate(()=>sessionStorage.setItem('tj-v205-go',JSON.stringify({j:'us',open:'ZETA',s:'long',t:Date.now()})));
  await page.goto(URL0+'?journal=us');await ready(page);await sleep(2500);
  rep.open=await page.evaluate(()=>({g:window.__v205go||null,open:$('tradeDialog').open,name:(state.trades.find(t=>t.id===selectedId)||{}).name||null,url:location.search,left:sessionStorage.getItem('tj-v205-go')}));
  await page.evaluate(()=>{$('tradeDialog').close();});
  /* 다른 일지 의도는 무시(지움) · 오래된 의도 무시 */
  await page.evaluate(()=>sessionStorage.setItem('tj-v205-go',JSON.stringify({j:'hyperliquid',open:'ZETA',s:'long',t:Date.now()})));
  await page.goto(URL0+'?journal=us');await ready(page);await sleep(1500);
  rep.other=await page.evaluate(()=>({g:window.__v205go||null,open:$('tradeDialog').open,left:sessionStorage.getItem('tj-v205-go')}));
  await page.evaluate(()=>sessionStorage.setItem('tj-v205-go',JSON.stringify({j:'us',go:'weekly',t:Date.now()-120e3})));
  await page.goto(URL0+'?journal=us');await ready(page);await sleep(1500);
  rep.old=await page.evaluate(()=>({g:window.__v205go||null,page:currentPage}));
  /* 의도: 복기 */
  await page.evaluate(()=>sessionStorage.setItem('tj-v205-go',JSON.stringify({j:'us',go:'weekly',t:Date.now()})));
  await page.goto(URL0+'?journal=us');await ready(page);await sleep(1500);
  rep.weekly=await page.evaluate(()=>({g:window.__v205go||null,page:currentPage,url:location.search}));
  /* 다른 일지 종목 줄(HL ETH) → 주소 ?journal=hyperliquid 하나 + 의도 */
  await page.evaluate(()=>{setPage('dashboard');renderAll();});await sleep(1000);
  const row=page.locator('#v182List li.v194-click').filter({hasText:'ETH'}).first();
  if(await row.count()){let req=null;page.on('request',r=>{if(r.isNavigationRequest()&&/journal=hyperliquid/.test(r.url()))req=r.url().replace(/^http:\/\/127\.0\.0\.1:\d+/,'');});
   await row.locator('.v182-r').first().click();await page.waitForURL(/journal=hyperliquid/,{timeout:8000,waitUntil:'domcontentloaded'}).catch(()=>{});
   rep.go={req,g:await page.evaluate(()=>window.__v205go||null).catch(()=>null)};}else rep.go='no row';
  await ctx.close();}
 /* ---------- ?v205=0: 예전 주소 ---------- */
 {const ctx=await ctxOf(1440);const page=await ctx.newPage();hook(page,'off');
  await page.goto(URL0+'?journal=us&v205=0');await ready(page);await sleep(600);await page.evaluate(seedUS);await page.evaluate(async()=>{await persist();setPage('dashboard');renderAll();});await sleep(1200);
  rep.offDbg=await page.evaluate(()=>v200Debug().v205.on);
  const row=page.locator('#v182List li.v194-click').filter({hasText:'ETH'}).first();
  if(await row.count()){const nav=page.waitForURL(/v194open=/,{timeout:8000}).then(()=>page.url().replace(/^http:\/\/127\.0\.0\.1:\d+/,'')).catch(()=>null);await row.locator('.v182-r').first().click();rep.offGo=await nav;}else rep.offGo='no row';
  await ctx.close();}
 /* ---------- HL(1440·390): ④ 바뀐 곳만 HL 표기 → 전체 한 번 더 = 바뀌는 글 0 ---------- */
 for(const W of [1440,390]){const ctx=await ctxOf(W);const page=await ctx.newPage();hook(page,'hl'+W);
  await page.goto(URL0+'?journal=hyperliquid');await ready(page);await sleep(800);
  await page.evaluate(seedHL);await page.evaluate(async()=>{await persist();renderAll();});await sleep(1200);
  const r={};r.c0=await page.evaluate(()=>V205.locFullCheck());
  for(const pg of ['records','calendar','weekly','analysis','settings','dashboard']){await page.evaluate(pg=>{setPage(pg);},pg);await sleep(500);}
  await page.evaluate(()=>renderAll());await sleep(500);
  await page.evaluate(()=>openTrade('p5'));await sleep(900);
  await page.evaluate(()=>{for(const b of document.querySelectorAll('#tradeDialog [data-detail-tab],#tradeDialog .segmented button'))if(!/삭제/.test(b.textContent))try{b.click();}catch{}});await sleep(700);
  r.cDetail=await page.evaluate(()=>V205.locFullCheck());
  await page.evaluate(()=>{$('tradeDialog').close();openNew();});await sleep(600);await page.evaluate(()=>{const f=$('newForm');f.elements.price.value='100';f.elements.stop.value='95';f.elements.price.dispatchEvent(new Event('input',{bubbles:true}));});await sleep(400);
  r.cNew=await page.evaluate(()=>V205.locFullCheck());await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  r.cEnd=await page.evaluate(()=>V205.locFullCheck());
  r.n=await page.evaluate(()=>{const n=v200Debug().v205.n;return {part:n.locPart>0,full:n.locFull};});r.err=await page.evaluate(()=>v200Debug().v205.err);
  r.over=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
  rep['hl'+W]=r;await ctx.close();}
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.log(JSON.stringify({errors:['fatal '+e.message]}));process.exit(0);});

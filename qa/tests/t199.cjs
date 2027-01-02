/* v194 QA — 모의 데이터만(가짜 키움 계좌·요약·환율), 외부 연결 없음. PC(1440 표)·폰(390 카드) 둘 다.
   (US) 미국 주식 거래 기록: KJ.apply 두 번(실제 수집기 반영과 같은 경로)
     ① 12-29 장중: 잔고 GDXU 10 · QNT 5 · NVDA 5 · AAPL 3 → '현재 잔고' 4개. GDXU·QNT 에 STOP 에서 자동으로 채운 것 같은 stop0·stop·1R, AAPL 에 한줄평가.
     ② 같은 날 뒤: GDXU 전량 매도(일별 청산 −111.11) · 잔고 NVDA 만 → GDXU·QNT·AAPL '보관'. 그리고 수량 0 '현재 잔고' TXG(모양만 주입).
     켜면: 목록 = GDXU 일별 청산 · NVDA 현재 잔고 · AAPL 보관(글 있음) — 'GDXU 보관'·'QNT 보관'·'TXG 0주' 숨김(바 '3건 숨김') · AAPL 은 '보관' 표시(보유 중·0주 보유 아님).
     ?v194=0: 예전처럼 GDXU·QNT 보관·TXG 0주 보유가 '보유 중'으로 보임.
   (D) 대시보드(미국 일지, 다른 일지 요약 HL·국내 + 환율): 합산 카드 순서 HL(BTC 200 → ETH 스탑 없음) → 미국(NVDA 50 → MSFT 스탑 없음) → 국내,
       '보유 포지션' 카드 숨김, 키움 안내 줄, NVDA 줄(값 쪽) 누르면 거래 상세 열림, HL 줄 누르면 ?journal=hyperliquid&v194open=BTC 로 이동,
       ?v194open=NVDA 로 들어오면 NVDA 상세 열림. ?v194=0: '보유 포지션' 카드 보임 · 예전 순서.
   (K) 국내 일지: 상자로 저장된 스탑 77,279(최초 손절도)·상자 → 화면 다시 그릴 때 77,300 으로 저장, 77,200 은 그대로, ?v194=0 은 그대로. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};
 const now=Date.now();
 if(sessionStorage.getItem('qa-dig')==='1'){
  localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:now,src:'qa'}));
  localStorage.setItem('tj-v174-sum:HL',JSON.stringify({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',at:now-60e3,acct:10000,days:{},rd:{},lim:[],open:[],openN:2,recent:[],
   heat:{v:1,mode:'hl',cur:'USDC',amount:200,excl:1,n:2,at:now-60e3,rows:[{n:'ETH',s:'short',stop:null,loss:null,src:'none',excl:true},{n:'BTC',s:'long',stop:98000,loss:200,src:'hl',excl:false}]}}));
  localStorage.setItem('tj-v174-sum:NAMUH',JSON.stringify({v:1,scope:'NAMUH',label:'국내 주식',cur:'KRW',at:now-300e3,acct:1400000,days:{},rd:{},lim:[],open:[],openN:1,recent:[],
   heat:{v:1,mode:'journal',cur:'KRW',amount:70000,excl:0,n:1,at:now-300e3,rows:[{n:'삼현',s:'long',stop:77200,loss:70000,src:'journal',excl:false}]}}));}
};
const seedUS=()=>{const A='0123456789abcdef',D='2026-12-29',T=s=>Date.parse(D+'T'+s+'+09:00');
 const snap=(asOf,positions,rows,orders)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:D,asOf,
  realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows,reportedTotal:rows.length?rows.map(r=>r.reportedNet).reduce((a,b)=>(Number(a)+Number(b)).toFixed(2)):'0'},
  positions:positions.map(([symbol,q,px])=>({symbol,currency:'USD',quantity:q,averagePrice:px,currentPrice:px,reportedValue:null,reportedPnl:'0'})),
  summary:{currency:'USD',reportedSecuritiesValue:'10000'},orders});
 const sell={key:'k2',orderId:'1002',orderDate:D,currency:'USD',symbol:'GDXU',side:'매도',reportedQuantity:'10',reportedPrice:'98.889',reportedTime:'23:50:00',status:'체결'};
 state.settings.account=5000;state.settings.openMax=6;state.trades=[];
 let s=KJ.apply(state,[snap(T('23:15:00'),[['GDXU','10','110'],['QNT','5','100'],['NVDA','5','180'],['AAPL','3','250']],[],[])]);s.trades=s.trades.map(normaliseTrade);
 for(const t of s.trades){if(t.name==='GDXU'){t.stop0=100;t.stop=100;t.initialRisk=100;t.stop0Src='v169';}if(t.name==='QNT'){t.stop0=90;t.stop=90;t.initialRisk=50;}if(t.name==='AAPL')t.oneLine='메모 AAPL';}
 s=KJ.apply(s,[snap(T('23:55:00'),[['NVDA','5','180']],[{date:D,symbol:'GDXU',currency:'USD',quantity:'10',reportedNet:'-111.11',averageBuyPrice:'110',averageSellPrice:'98.889',commission:'0',tax:'0'}],[sell])]);
 s.trades=s.trades.map(normaliseTrade);
 const nv=s.trades.find(t=>t.name==='NVDA');nv.stop=170;
 const tx=JSON.parse(JSON.stringify(nv));tx.id=nv.id.replace('NVDA','TXG');tx.name='TXG';tx.sync.tradeKey=tx.id;tx.sync.broker={...tx.sync.broker,symbol:'TXG',quantity:'0'};tx.stop=null;s.trades.push(tx);
 const ms=JSON.parse(JSON.stringify(nv));ms.id=nv.id.replace('NVDA','MSFT');ms.name='MSFT';ms.sync.tradeKey=ms.id;ms.sync.broker={...ms.sync.broker,symbol:'MSFT',quantity:'2',averagePrice:'400'};ms.stop=null;s.trades.push(ms);
 state=s;return s.trades.map(t=>t.name+':'+KJ.kind(t)).sort();};
const listed=()=>[...document.querySelectorAll('#recordList .record-desktop tbody tr[data-open], #recordList .record-card[data-open]')].filter(e=>e.getClientRects().length).map(e=>{
 const t=state.trades.find(x=>x.id===e.dataset.open);return t?t.name+':'+(KJ.isBroker(t)?KJ.kind(t):'manual'):e.dataset.open;}).sort();
const texts=()=>{const o={};for(const e of document.querySelectorAll('#recordList .record-desktop tbody tr[data-open], #recordList .record-card[data-open]')){if(!e.getClientRects().length)continue;const t=state.trades.find(x=>x.id===e.dataset.open);if(t)o[t.name+':'+KJ.kind(t)]=e.textContent.replace(/\s+/g,' ').trim();}return o;};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const v205Nav=(p,re)=>{let req=null;const h=r=>{if(r.isNavigationRequest()&&r.frame()===p.mainFrame()&&re.test(r.url()))req=r.url();};p.on('request',h);return p.waitForURL(re,{timeout:8000,waitUntil:'domcontentloaded'}).then(async()=>{p.off('request',h);const g=await p.evaluate(()=>window.__v205go||'').catch(()=>'');const u=new URL(req||p.url());return {req:req?u.pathname+u.search:null,go:u.pathname+g};}).catch(()=>null);};
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async(W,dig)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-dig',${JSON.stringify(dig?'1':'0')})`);await ctx.addInitScript(init);return ctx;};
 const ready=p=>p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});
 /* (US) 거래 기록 */
 const recs=async(W,q)=>{const ctx=await ctxOf(W,false);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('rec'+W+q+': '+e.message));
  await page.goto(URL0+'?journal=us'+q);await ready(page);await page.waitForTimeout(600);
  const r={W};r.seed=await page.evaluate(seedUS);
  await page.evaluate(async()=>{await persist();setPage('records');recordStatus='all';renderRecords();});await page.waitForTimeout(500);
  const L='return '+listed.toString(),X='return '+texts.toString();
  const look=()=>page.evaluate(([L,X])=>{const b=document.getElementById('v171Bar');return {listed:(new Function(L))()(),txt:(new Function(X))()(),bar:b&&!b.hidden&&b.getClientRects().length?b.textContent.trim():null,
   over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1};},[L,X]);
  r.a=await look();await page.screenshot({path:path.join(outDir,`rec-${W}${q?'-off':''}.png`),fullPage:false});
  await page.evaluate(()=>{recordStatus='open';renderRecords();});await page.waitForTimeout(300);r.open=(await look()).listed;
  r.dbg=await page.evaluate(()=>typeof v194Debug==='function'?{on:v194Debug().on,us:v194Debug().us,junk:v194Debug().junk.map(x=>x.name+':'+x.kind).sort(),err:v194Debug().err}:null);
  r.kinds=await page.evaluate(()=>state.trades.map(t=>t.name+':'+KJ.kind(t)).sort());
  await ctx.close();return r;};
 for(const W of [1440,390])rep['rec'+W]=await recs(W,'');
 rep.recOff=await recs(1440,'&v194=0');rep.recOff390=await recs(390,'&v194=0');
 /* (D) 대시보드 */
 const dash=async(W,q)=>{const ctx=await ctxOf(W,true);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('dash'+W+q+': '+e.message));
  await page.goto(URL0+'?journal=us'+q);await ready(page);await page.waitForTimeout(600);
  await page.evaluate(seedUS);await page.evaluate(async()=>{await persist();setPage('dashboard');renderAll();});await page.waitForTimeout(900);await page.evaluate(()=>renderDashboard());await page.waitForTimeout(300);
  const r={W};
  r.a=await page.evaluate(()=>{const p=$('accountRiskDashboard');const h=$('holdings');const c=h&&h.closest('.card');const vis=e=>!!(e&&e.getClientRects().length);
   return {v182:!!(p&&p.classList.contains('v182-on')),rows:[...document.querySelectorAll('#v182List li.v182-item')].map(li=>li.querySelector('.v182-badge').textContent.trim()+':'+li.dataset.v182Name+(li.dataset.v194Open?':open':li.dataset.v194Go?':go':'')),
    holdVis:vis(c),kw:!!document.getElementById('v194Kw'),tap:!!document.querySelector('#accountRiskDashboard .v194-tap'),
    over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1};});
  if(!q){const box=await page.locator('#v182List li.v182-item[data-v182-name="NVDA"] .v182-r').first();await box.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(outDir,`dash-${W}.png`)});
   await box.click();await page.waitForTimeout(500);
   r.click=await page.evaluate(()=>({open:$('tradeDialog').open,name:(state.trades.find(t=>t.id===selectedId)||{}).name||null,title:$('detailTitle').textContent}));
   await page.evaluate(()=>{$('tradeDialog').close();});await page.waitForTimeout(200);
   const nav=v205Nav(page,/journal=hyperliquid/);
   await page.locator('#v182List li.v182-item[data-v182-name="BTC"] .v182-r').first().click();{const x=await nav;r.go=x?x.go:null;r.req=x?x.req:null;}
   /* 넘어온 경우: 이 일지 NVDA */
   await page.goto(URL0+'?journal=us&v194open=NVDA&v194s=long');await ready(page);await page.waitForTimeout(3500);
   r.arrive=await page.evaluate(()=>({open:$('tradeDialog').open,name:(state.trades.find(t=>t.id===selectedId)||{}).name||null,url:location.search,n:V194.n.goOpen}));}
  await ctx.close();return r;};
 rep.dash1440=await dash(1440,'');rep.dash390=await dash(390,'');rep.dashOff=await dash(1440,'&v194=0');
 /* (K) 국내 호가 */
 const kr=async q=>{const ctx=await ctxOf(1440,false);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('kr'+q+': '+e.message));
  await page.goto(URL0+'?journal=namuh'+q);await ready(page);await page.waitForTimeout(800);
  await page.evaluate(async()=>{const at=Date.parse('2026-12-30T10:00:00+09:00');const d='2026-12-30';
   const mk=(id,stop)=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at,name:id==='S1'?'삼현':'대한',direction:'long',date:d,stop,stop0:stop,initialRisk:null,setup:'미분류',process:'unreviewed',review:'',violations:[],
    stopHistory:[{at,from:null,to:stop,src:'v43'}],chartNotes:[{id:'b'+id,kind:'rr',side:'long',ts:at,ts2:at+36e5,px:78000,sl:stop,tp:80123,text:'',at}],
    entries:[{id:id+'e',date:d,time:'10:00:00',timestamp:at,shares:100,price:78000,fee:0,seq:1}],fills:[],funding:[],images:[]});
   state.trades=[mk('S1',77279),mk('S2',77200)];await persist();renderAll();});
  await page.waitForTimeout(4000);
  const r=await page.evaluate(()=>Object.fromEntries(state.trades.map(t=>{const b=(t.chartNotes||[]).find(x=>x.kind==='rr')||{};const h=t.stopHistory||[];return [t.id,{stop:t.stop,stop0:t.stop0,box:[b.px,b.sl,b.tp],snap:!!t.v194Snap,hist:h.length,last:h.length?h[h.length-1].to:null}];})));
  r.dbg=await page.evaluate(()=>typeof v194Debug==='function'?{kr:v194Debug().kr,todo:v194Debug().krTodo.length,snap:V194.n.snap,err:V194.err}:null);
  await ctx.close();return r;};
 rep.kr=await kr('');rep.krOff=await kr('&v194=0');
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

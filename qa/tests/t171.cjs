/* v171 QA — 미국 주식 거래 기록에 같은 종목·같은 날 '$0.00 · 보관 · 통계 제외' 키움 자동기록 행이 하나 더 생기던 것. 모의 데이터만(가짜 키움 계좌, 외부 연결 없음).
   재현: 키움 자동기록 모델에 실제 수집기 반영과 같은 KJ.apply 두 번 —
     ① 2026-12-28 장중 조회: LLY 10주 매수 체결 · 잔고 LLY 10주(+NVDA 5주) → LLY '현재 잔고(holding)' 거래(날짜 = 잔고 조회일 12-28)
     ② 같은 날 뒤 조회: LLY 전량 매도 · 일별 실현손익 LLY +18.41 · 잔고 NVDA 만 → LLY '일별 청산(day)' 거래 + 잔고에서 사라진 LLY holding 이 '보관(retired)'(손익 0) 로 남음
     (그 사이 손으로 메모를 쓴 AAPL holding 도 같이 사라져 보관 — 메모 있는 보관은 보여야 함)
   (A) ?v171=0 = 사용자 증상: 거래 기록(전체)에 LLY 12-28 두 줄('일별 청산' + '보관 · 통계 제외' $0).
   (B) 켜면: LLY 한 줄(일별 청산)만, 메모 있는 AAPL 보관·NVDA 현재 잔고 그대로, 목록 위 '보관 자동기록 1건 숨김 [보기]'(36px↑) → 누르면 LLY 보관 보임·[숨기기] → 다시 숨김.
       데이터 그대로(state.trades id·종류 같음, 저장 뒤 새로고침해도 같은 결과), 상태 '보유 중' 필터면 줄 없음.
   (C) HL 일지는 해당 없음(줄 없음). 360/390/412/1440 넘침 없음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(t,{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,20));
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};};
const seed=()=>{const A='0123456789abcdef',D='2026-12-28',T=s=>Date.parse(D+'T'+s+'+09:00');
 const snap=(asOf,positions,rows,orders)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:D,asOf,
  realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows,reportedTotal:rows.length?rows.map(r=>r.reportedNet).reduce((a,b)=>(Number(a)+Number(b)).toFixed(2)):'0'},
  positions:positions.map(([symbol,q,px])=>({symbol,currency:'USD',quantity:q,averagePrice:px,currentPrice:px,reportedValue:null,reportedPnl:'0'})),
  summary:{currency:'USD',reportedSecuritiesValue:'10000'},orders});
 const buy={key:'k1',orderId:'1001',orderDate:D,currency:'USD',symbol:'LLY',side:'매수',reportedQuantity:'10',reportedPrice:'1000',reportedTime:'23:10:00',status:'체결'};
 const sell={key:'k2',orderId:'1002',orderDate:D,currency:'USD',symbol:'LLY',side:'매도',reportedQuantity:'10',reportedPrice:'1001.9',reportedTime:'23:50:00',status:'체결'};
 state.trades=[];
 /* ① 장중 조회(보유 중) */
 let s=KJ.apply(state,[snap(T('23:15:00'),[['LLY','10','1000'],['NVDA','5','180'],['AAPL','3','250']],[],[buy])]);s.trades=s.trades.map(normaliseTrade);
 const aapl=s.trades.find(t=>t.name==='AAPL');aapl.oneLine='메모 AAPL';
 const after1=s.trades.map(t=>[t.name,KJ.kind(t),t.date]);
 /* ② 같은 날 전량 매도 뒤 조회 */
 s=KJ.apply(s,[snap(T('23:55:00'),[['NVDA','5','180']],[{date:D,symbol:'LLY',currency:'USD',quantity:'10',reportedNet:'18.41',averageBuyPrice:'1000',averageSellPrice:'1001.9',commission:'0.5',tax:'0.09'}],[buy,sell])]);
 s.trades=s.trades.map(normaliseTrade);state=s;
 return {after1,after2:state.trades.map(t=>[t.name,KJ.kind(t),t.date,calcTrade(t).pnl]).sort((a,b)=>(a[0]+a[1]).localeCompare(b[0]+b[1]))};};
const listed=()=>[...document.querySelectorAll('#recordList .record-desktop tbody tr[data-open], #recordList .record-card[data-open]')].filter(e=>e.getClientRects().length).map(e=>{
 const t=state.trades.find(x=>x.id===e.dataset.open);return t?t.name+':'+(KJ.isBroker(t)?KJ.kind(t):'manual'):e.dataset.open;}).sort();
const barInfo=()=>{const b=document.getElementById('v171Bar');if(!b||b.hidden||!b.getClientRects().length)return null;const x=b.querySelector('button');const R=x&&x.getBoundingClientRect();
 return {txt:b.textContent.trim(),btn:x?x.textContent.trim():null,w:R?Math.round(R.width):0,h:R?Math.round(R.height):0};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(W,journal,extra)=>{
  const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',hasTouch:W<500});await ctx.addInitScript(init);const page=await ctx.newPage();
  page.on('pageerror',e=>rep.errors.push(W+' '+journal+(extra||'')+': '+e.message));
  const url=URL0+'?journal='+journal+(extra||'');await page.goto(url);await page.waitForTimeout(2200);
  const L='return '+listed.toString(),B='return '+barInfo.toString();
  const look=async()=>page.evaluate(([L,B])=>({listed:(new Function(L))()(),bar:(new Function(B))()(),over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1}),[L,B]);
  const r={W,journal};
  if(journal==='hyperliquid'){await page.evaluate(()=>{setPage('records');recordStatus='all';renderRecords();});await page.waitForTimeout(300);
   r.a=await look();r.dbg=await page.evaluate(()=>typeof v171Debug==='function'?{journal:v171Debug().journal,hidden:v171Debug().hiddenInList}:null);await ctx.close();return r;}
  r.seed=await page.evaluate(seed);
  await page.evaluate(async()=>{await persist();setPage('records');recordStatus='all';renderRecords();});await page.waitForTimeout(400);
  r.ids0=await page.evaluate(()=>state.trades.map(t=>t.id+'|'+KJ.kind(t)).sort());
  r.a=await look();r.dbg=await page.evaluate(()=>typeof v171Debug==='function'?v171Debug():null);
  await page.screenshot({path:path.join(outDir,`us-${W}${extra?'-off':''}-a.png`)});
  if(r.a.bar){await page.click('#v171Bar button');await page.waitForTimeout(300);r.b=await look();
   await page.screenshot({path:path.join(outDir,`us-${W}-b.png`)});
   await page.click('#v171Bar button');await page.waitForTimeout(300);r.c=await look();}
  await page.evaluate(()=>{recordStatus='open';renderRecords();});await page.waitForTimeout(200);r.open=await look();
  r.ids1=await page.evaluate(()=>state.trades.map(t=>t.id+'|'+KJ.kind(t)).sort());
  /* 새로고침 뒤(기기 저장본) 같은 결과 */
  await page.goto(url);await page.waitForTimeout(2500);
  await page.evaluate(()=>{setPage('records');recordStatus='all';renderRecords();});await page.waitForTimeout(400);
  r.reload=await look();r.ids2=await page.evaluate(()=>state.trades.map(t=>t.id+'|'+KJ.kind(t)).sort());
  r.same=JSON.stringify(r.ids0)===JSON.stringify(r.ids1)&&JSON.stringify(r.ids1)===JSON.stringify(r.ids2);
  await ctx.close();return r;};
 for(const W of [360,390,412,1440])rep['us'+W]=await run(W,'us','');
 rep.off=await run(390,'us','&v171=0');
 rep.hl=await run(390,'hyperliquid','');
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

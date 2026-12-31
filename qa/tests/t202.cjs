/* v196 QA — 모의 데이터만(가짜 키움 계좌), 외부 연결 없음. PC(1440 표)·폰(390 카드).
   (US) KJ.apply 세 번(실제 수집기 반영과 같은 경로):
     12-29: AKAM 20·LSCC 30·TXG 50 매수(22:40~23:00 KST).
     12-30 중간(12-31 01:00 KST): AKAM 8 매도(+419.34) · ANF 왕복(−27.12) · LSCC 13 매도(+88.62) · NAVN 100 매수(23:46) → 잔고 AKAM12 LSCC17 TXG50 NAVN100 AAPL3.
       NAVN 현재 잔고에 자동으로 채워지는 것들(스탑·1R·손익비 상자(글 없음)·체결 시각·텔레그램 복기·규칙 위반 표시), AAPL 에 한줄평가.
     12-30 끝(12-31 03:00 KST): NAVN 01:32 매도 · 01:56 매수 · 02:03 매도(두 구간) → NAVN·AAPL '보관'.
   켜면: NAVN 보관 숨김(AAPL 보관은 글 있어 보임) · AKAM·LSCC 일별 청산은 각 보유 카드로 합침(실현 합계·R·펼치기·상세 칸) ·
        목록 = 진입 최신순(NAVN 2/2 → AAPL 보관 → NAVN 1/2 → ANF → AKAM(12-29 23:00) → TXG(22:50) → LSCC(22:40)) · 통계는 ?v196=0 과 같음.
   (K) 국내: 삼현 보유 + 부분 청산 → 한 카드.  (H) HL: 같은 날 두 거래 → 진입 시각 최신순. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};};
/* 브라우저 안에서 실행(문자열로 넘김) */
const seedKJ=(nh)=>{const A='0123456789abcdef',K=(d,c)=>Date.parse(d+'T'+c+'+09:00');
 const row=(date,symbol,q,net,ab,as)=>({date,symbol,currency:'USD',quantity:q,reportedNet:net,averageBuyPrice:ab,averageSellPrice:as,commission:null,tax:null});
 const ord=(id,date,symbol,side,q,px,tm)=>({key:'k'+id,orderId:String(1000+id),orderDate:date,currency:'USD',symbol,side,reportedQuantity:q,reportedPrice:px,reportedTime:tm,status:'체결'});
 const tot=rows=>rows.length?rows.reduce((s,r)=>s+Math.round(Number(r.reportedNet)*100),0)/100+'':'0';
 const snap=(d,asOf,pos,rows,orders)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:d,asOf,
  realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows,reportedTotal:Number(tot(rows)).toFixed(2)},
  positions:pos.map(([symbol,q,px])=>({symbol,currency:'USD',quantity:q,averagePrice:px,currentPrice:px,reportedValue:null,reportedPnl:'0'})),summary:{currency:'USD',reportedSecuritiesValue:'10000'},orders});
 state.settings.account=nh?14000000:10000;state.trades=[];
 const D1='2026-12-29',D2='2026-12-30';
 if(nh){ /* 국내: 005930 20주 매수(12-29 09:10) → 12-30 10:00 8주 매도 */
  let s=KJ.apply(state,[snap(D1,K(D1,'15:40:00'),[['005930','20','70000']],[],[ord(1,D1,'005930','매수','20','70000','09:10:00')])]);
  s=KJ.apply(s,[snap(D2,K(D2,'15:40:00'),[['005930','12','70000']],[row(D2,'005930','8','40000','70000','75000')],[ord(2,D2,'005930','매도','8','75000','10:00:00')])]);
  s.trades=s.trades.map(normaliseTrade);state=s;return s.trades.map(t=>t.name+':'+KJ.kind(t)).sort();}
 const o1=[ord(1,D1,'LSCC','매수','30','50','22:40:00'),ord(2,D1,'TXG','매수','50','10','22:50:00'),ord(3,D1,'AKAM','매수','20','100','23:00:00')];
 let s=KJ.apply(state,[snap(D1,K(D1,'23:59:00'),[['AKAM','20','100'],['LSCC','30','50'],['TXG','50','10']],[],o1)]);
 const o2=[ord(11,D2,'AKAM','매도','8','152.4175','23:10:00'),ord(12,D2,'ANF','매수','10','100','23:20:00'),ord(13,D2,'ANF','매도','10','97.288','23:40:00'),ord(14,D2,'LSCC','매도','13','56.8169','23:30:00'),ord(15,D2,'NAVN','매수','100','10','23:46:00')];
 const r2=[row(D2,'AKAM','8','419.34','100','152.4175'),row(D2,'ANF','10','-27.12','100','97.288'),row(D2,'LSCC','13','88.62','50','56.8169')];
 s=KJ.apply(s,[snap(D2,K('2026-12-31','01:00:00'),[['AKAM','12','100'],['LSCC','17','50'],['TXG','50','10'],['NAVN','100','10'],['AAPL','3','250']],r2,o2)]);s.trades=s.trades.map(normaliseTrade);
 const at=K(D2,'23:50:00');
 for(const t of s.trades){if(t.name==='NAVN'&&KJ.kind(t)==='holding'){Object.assign(t,{stop0:9.5,stop:9.5,initialRisk:50,stop0Src:'v169',process:'compliant',violations:['손절 지연'],
   chartNotes:[{id:'bx1',kind:'rr',side:'long',ts:at,ts2:at+36e5,px:10,sl:9.5,tp:11,text:'',at},{id:'hl1',kind:'hline',ts:null,px:10.5,text:'',at}],
   v193Time:{k15:{ts:at,at}},quickReview:{ref:'q1',decision:'compliant',violations:[],answeredAt:'x',appliedAt:at,source:'telegram'},plans:{stop:'',failure:'',strength:'',runner:''},emo:{pre:[],mid:[],post:[]}});}
  if(t.name==='AAPL')t.oneLine='메모 AAPL';}
 const o3=[...o2,ord(16,D2,'NAVN','매도','100','9.25','01:32:00'),ord(17,D2,'NAVN','매수','100','10','01:56:00'),ord(18,D2,'NAVN','매도','100','9.24','02:03:00')];
 s=KJ.apply(s,[snap(D2,K('2026-12-31','03:00:00'),[['AKAM','12','100'],['LSCC','17','50'],['TXG','50','10']],[...r2,row(D2,'NAVN','200','-153.93','10','9.245')],o3)]);
 s.trades=s.trades.map(normaliseTrade);state=s;return s.trades.map(t=>t.name+(t.sync&&t.sync.segment?'#'+t.sync.segment.index:'')+':'+KJ.kind(t)).sort();};
const look=()=>{const out=[],txt={};for(const e of document.querySelectorAll('#recordList .record-desktop tbody tr[data-open], #recordList .record-card[data-open]')){if(!e.getClientRects().length)continue;
  const t=state.trades.find(x=>x.id===e.dataset.open);if(!t)continue;const k=t.name+(t.sync&&t.sync.segment?'#'+t.sync.segment.index:'')+':'+(typeof KJ!=='undefined'&&KJ.isBroker(t)?KJ.kind(t):'manual');out.push(k);txt[k]=e.textContent.replace(/\s+/g,' ').trim();}
 const b=document.getElementById('v171Bar');return {list:out,txt,bar:b&&!b.hidden&&b.getClientRects().length?b.textContent.trim():null,count:($('recordCount')||{}).textContent||'',
  over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1};};
const stats=()=>{const L=ledgerOf(),ps=performanceScope('all');const m=metric(state.trades),c=cashMetric(state.trades);
 return {led:L.length,sum:Math.round(L.reduce((s,e)=>s+e.usd,0)*100)/100,scope:ps.ledger.length,ssum:Math.round(ps.ledger.reduce((s,e)=>s+e.usd,0)*100)/100,mN:m.n,cN:c.n,
  trades:state.trades.length,kinds:state.trades.map(t=>t.name+':'+(KJ.isBroker(t)?KJ.kind(t):'m')).sort().join(',')};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async W=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);return ctx;};
 const ready=p=>p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});
 const L='return '+look.toString(),S='return '+stats.toString();
 const run=async(W,j,q,nh)=>{const ctx=await ctxOf(W);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push(j+W+q+': '+e.message));
  await page.goto(URL0+'?journal='+j+q);await ready(page);await page.waitForTimeout(700);
  const r={W};r.seed=await page.evaluate('('+seedKJ.toString()+')('+(nh?'true':'false')+')');
  await page.evaluate(async()=>{await persist();setPage('records');recordStatus='all';$('recordSort').value='recent';renderRecords();});await page.waitForTimeout(600);
  r.a=await page.evaluate(L=>(new Function(L))()(),L);r.stats=await page.evaluate(S=>(new Function(S))()(),S);
  await page.screenshot({path:path.join(outDir,`${j}-${W}${q?'-off':''}.png`),fullPage:true});
  r.dbg=await page.evaluate(()=>typeof v196Debug==='function'?v196Debug():null);
  if(!q&&!nh){
   /* 펼치기 → 부분 청산 줄 → 그 청산 상세 */
   const ak=await page.evaluate(()=>{const t=state.trades.find(x=>x.name==='AKAM'&&KJ.kind(x)==='holding');return t&&t.id;});
   const tog=page.locator(`#recordList [data-v196-tog="${ak}"]`).filter({visible:true}).first();
   r.togN=await page.locator(`#recordList [data-v196-tog="${ak}"]`).count();
   if(r.togN){await tog.scrollIntoViewIfNeeded();await tog.click();await page.waitForTimeout(250);
    r.tog=await page.evaluate(ak=>{const el=[...document.querySelectorAll(`#recordList [data-v196-tog="${ak}"]`)].find(e=>e.getClientRects().length);const L=el&&el.nextElementSibling;
     return {exp:el&&el.getAttribute('aria-expanded'),shown:!!(L&&!L.hidden&&L.getClientRects().length),rows:L?[...L.querySelectorAll('.v196-row')].map(x=>x.textContent.replace(/\s+/g,' ').trim()):[],dlg:$('tradeDialog').open};},ak);
    await page.screenshot({path:path.join(outDir,`us-${W}-open.png`)});
    await page.locator(`#recordList .v196-list:not([hidden]) .v196-row`).filter({visible:true}).first().click();await page.waitForTimeout(500);
    r.row=await page.evaluate(()=>{const t=state.trades.find(x=>x.id===selectedId)||{};const d=document.getElementById('v196Det');return {open:$('tradeDialog').open,name:t.name,kind:KJ.kind(t),det:d?d.textContent.replace(/\s+/g,' ').trim():null};});
    /* 상세에서 '보유 기록 열기' */
    const go=page.locator('#v196Det .v196-go');if(await go.count()){await go.click();await page.waitForTimeout(500);}
    r.hold=await page.evaluate(()=>{const t=state.trades.find(x=>x.id===selectedId)||{};const d=document.getElementById('v196Det');return {open:$('tradeDialog').open,name:t.name,kind:KJ.kind(t),det:d?d.textContent.replace(/\s+/g,' ').trim():null,rows:d?d.querySelectorAll('.v196-row').length:0};});
    await page.screenshot({path:path.join(outDir,`us-${W}-detail.png`)});
    await page.evaluate(()=>$('tradeDialog').close());}
   /* 오래된 진입순 */
   await page.evaluate(()=>{$('recordSort').value='oldest';renderRecords();});await page.waitForTimeout(300);r.old=(await page.evaluate(L=>(new Function(L))()(),L)).list;
   /* 보관 보기 */
   await page.evaluate(()=>{$('recordSort').value='recent';const S=v171S();S.show=true;renderRecords();});await page.waitForTimeout(300);r.show=(await page.evaluate(L=>(new Function(L))()(),L)).list;}
  await ctx.close();return r;};
 for(const W of [1440,390])rep['us'+W]=await run(W,'us','',false);
 rep.usOff=await run(1440,'us','&v196=0',false);rep.usOff390=await run(390,'us','&v196=0',false);
 for(const W of [1440,390])rep['nh'+W]=await run(W,'namuh','',true);
 rep.nhOff=await run(1440,'namuh','&v196=0',true);
 /* (H) HL 정렬 */
 const hl=async(W,q)=>{const ctx=await ctxOf(W);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('hl'+W+q+': '+e.message));
  await page.goto(URL0+'?journal=hyperliquid'+q);await ready(page);await page.waitForTimeout(700);
  await page.evaluate(async()=>{const at=Date.parse('2026-12-29T00:00:00Z');
   const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.1,seq:ts/1000,...(fill?{fillId:fill,sourceKey:'hyperliquid:abc:'+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'}:{})};};
   const mk=(id,name,day,h)=>{const ts=Date.parse(day+'T'+h+':00:00Z');return normaliseTrade({schema:5,currency:CURRENCY,market:'HL',id,at,name,direction:'long',date:day,stop:null,stop0:null,initialRisk:null,riskR:1,setup:'미분류',leverage:5,marginMode:'cross',process:'unreviewed',review:'',violations:[],
    entries:[ev(id+'e',ts,1,100,id+'1')],fills:[ev(id+'f',ts+3600e3,1,101,id+'2')],funding:[],images:[]});};
   state.trades=[mk('x','AAA','2026-12-29','01'),mk('y','BBB','2026-12-29','09'),mk('z','CCC','2026-12-28','12')];await persist();setPage('records');recordStatus='all';$('recordSort').value='recent';renderRecords();});
  await page.waitForTimeout(500);const r=(await page.evaluate(L=>(new Function(L))()(),L)).list;await ctx.close();return r;};
 rep.hl1440=await hl(1440,'');rep.hl390=await hl(390,'');rep.hlOff=await hl(1440,'&v196=0');
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

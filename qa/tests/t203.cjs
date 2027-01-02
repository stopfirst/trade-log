/* v197 QA — 모의 데이터만(가짜 키움 계좌), 외부 연결 없음. PC(1440 표)·폰(390 카드).
   (1) '보관 자동기록 N건 숨김 [보기]' 줄 = 목록 맨 아래(#recordList 마지막, 모든 카드 뒤), [보기] → 보관 카드는 그 줄 아래 따로, [숨기기] → 사라짐.
       폰: 맨 아래까지 내렸을 때 줄이 '새 매매' 버튼과 안 겹침. 목록 맨 아래 '앱 v197'.
   (2) NAVN 보관 재현 여러 형태(같은 종목 일별 청산 있음): 손실 유형만·칩(실수·진입 이유·감정·등급·태그)·공백/null/옛 칸 제목만 글·차트 메모 글·
       추매 사유·빈 사진·텔레그램 복기·위반 → 모두 숨김. 한줄평가 글·진짜 사진 → 보임. 일별 청산 없는 종목: 손실 유형만 → 보임, 아무것도 없음 → 숨김.
   (3) 정렬: 처음 = 최근 진입순(이름도), 예전 기본값 저장 → 1회 진입순, 사용자가 고른 '오래된 진입순'은 새로고침 뒤에도 유지, 다른 값(종목명순)은 이전 때 안 바꿈.
   (4) 국내(나무) 같은 규칙 · ?v197=0 은 v196 그대로(줄 위) · HL 은 줄 없음. */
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

/* NAVN 보관 여러 형태 + 다른 종목 */
const addArch=()=>{const base=state.trades.find(t=>t.name==='NAVN'&&KJ.kind(t)==='retired');const mk=(suf,name,extra)=>{const t=JSON.parse(JSON.stringify(base));t.id=base.id+'~'+suf;t.name=name;t.sync.tradeKey=t.id;
  for(const k of ['oneLine','lossType','avoidable','v99Why','emo','grade','tags','chartNotes','pyrNotes','images','quickReview','violations','stopNote','review','entryComment'])delete t[k];
  t.images=[];t.violations=[];Object.assign(t,extra);t.v197Case=suf;const n=normaliseTrade(t);if(extra.images)n.images=extra.images;return n;};
 const img='data:image/png;base64,'+'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
 const L=[mk('a','NAVN',{lossType:'B'}),mk('b','NAVN',{avoidable:false,v99Why:'strong',emo:{pre:['조급'],mid:[],post:[]},grade:'C',tags:['x']}),
  mk('c','NAVN',{oneLine:'   ',stopNote:' \n ',review:'null',entryComment:'진입 근거:\n\n스탑 이유: '}),mk('d','NAVN',{chartNotes:[{id:'n1',kind:'note',ts:1,px:10,text:'차트 메모',at:1}]}),
  mk('e','NAVN',{pyrNotes:{k1:'추매 사유'}}),mk('f','NAVN',{images:[{id:'i0',data:''}]}),mk('g','NAVN',{quickReview:{ref:'q',decision:'violation',violations:['x'],source:'telegram'},violations:['손절 지연'],process:'violation'}),
  mk('h','NAVN',{oneLine:'NAVN 한줄'}),mk('i','NAVN',{images:[{id:'i1',name:'c.png',data:img,updatedAt:1}]}),mk('z','ZZZ',{lossType:'C'}),mk('y','YYY',{})];
 state.trades.push(...L);return L.length;};
const addArchNh=()=>{const h=state.trades.find(t=>KJ.kind(t)==='holding');const mk=(suf,extra)=>{const t=JSON.parse(JSON.stringify(h));t.id=h.id+'~'+suf;t.sync.journalKind='retired';t.sync.tradeKey=t.id;t.sync.broker.quantity='0';Object.assign(t,extra);return t;};
 state.trades.push(mk('a',{}),mk('b',{lossType:'A',avoidable:true}));return 2;};
const look=()=>{const L=$('recordList'),cards=[...L.querySelectorAll('.record-desktop tbody tr[data-open], .record-card[data-open]')].filter(e=>e.getClientRects().length);
 const nm=e=>{const t=state.trades.find(x=>x.id===e.dataset.open);return t?t.name+(t.v197Case?'~'+t.v197Case:t.sync&&t.sync.segment?'#'+t.sync.segment.index:'')+':'+(typeof KJ!=='undefined'&&KJ.isBroker(t)?KJ.kind(t):'manual'):'?';};
 const E=$('v197End'),b=$('v171Bar');const main=cards.filter(e=>!E||!E.contains(e)),arch=cards.filter(e=>E&&E.contains(e));
 const after=b?main.every(e=>!!(e.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)):null;
 const archAfter=b?arch.every(e=>!!(b.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)):null;
 const so=$('recordSort');
 return {main:main.map(nm),arch:arch.map(nm),bar:b&&b.getClientRects().length?b.textContent.replace(/\s+/g,' ').trim():null,inList:!!(b&&L.contains(b)),endLast:!!(E&&L.lastElementChild===E),
  barAfterCards:after,archAfterBar:archAfter,prevSib:!!(b&&b.nextElementSibling===L),ver:E?(E.querySelector('.v197-ver')||{}).textContent:null,count:($('recordCount')||{}).textContent||'',
  sort:so.value,label:so.selectedOptions[0].textContent,labels:[...so.options].slice(0,2).map(o=>o.textContent),over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async W=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);return ctx;};
 const ready=p=>p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});
 const L='return '+look.toString();const LK=p=>p.evaluate(L=>(new Function(L))()(),L);
 const run=async(W,j,q,nh)=>{const ctx=await ctxOf(W);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push(j+W+q+': '+e.message));
  await page.goto(URL0+'?journal='+j+q);await ready(page);await page.waitForTimeout(700);
  const r={W};r.sort0=await page.evaluate(()=>({v:$('recordSort').value,l:$('recordSort').selectedOptions[0].textContent,mig:localStorage.getItem(KEY+':v197-sortmig'),st:localStorage.getItem(KEY+':v197-sort')}));
  await page.evaluate('('+seedKJ.toString()+')('+(nh?'true':'false')+')');r.added=await page.evaluate('('+(nh?addArchNh:addArch).toString()+')()');
  await page.evaluate(async()=>{await persist();setPage('records');recordStatus='all';renderRecords();});await page.waitForTimeout(600);
  r.a=await LK(page);
  if(W<500){await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(1300);
   r.fab=await page.evaluate(()=>{const b=$('v171Bar'),f=document.querySelector('.header-right [data-action=new]');if(!b||!f)return null;const x=b.getBoundingClientRect(),y=f.getBoundingClientRect(),nav=document.documentElement.classList.contains('v204nav')?document.querySelector('.sidebar') /* v204: 하단 = 페이지 줄 */:document.querySelector('.v200-tab')&&document.querySelector('.v200-tab').getClientRects().length?document.querySelector('.v200-tab'):document.querySelector('.nav') /* v201 ③: 폰 아래는 하단 탭 */;const z=nav?nav.getBoundingClientRect():{top:1e9};
    const hit=(p,q)=>!(p.right<=q.left||q.right<=p.left||p.bottom<=q.top||q.bottom<=p.top);return {overlapFab:hit(x,y),overlapNav:x.bottom>z.top+0.5,visible:x.top>=0&&x.bottom<=innerHeight};});
   await page.screenshot({path:path.join(outDir,`${j}-${W}${q?'-off':''}-bottom.png`)});}
  await page.screenshot({path:path.join(outDir,`${j}-${W}${q?'-off':''}.png`),fullPage:true});
  r.dbg=await page.evaluate(()=>typeof v197Debug==='function'?v197Debug():null);
  if(!q){const btn=page.locator('#v171Bar button[data-v171="show"]');r.btnN=await btn.count();
   if(r.btnN){await btn.scrollIntoViewIfNeeded();await btn.click();await page.waitForTimeout(400);r.show=await LK(page);
    await page.screenshot({path:path.join(outDir,`${j}-${W}-show.png`),fullPage:true});
    /* 펼친 보관 카드 누르면 상세 */
    const c=page.locator('#v197End [data-open]').filter({visible:true}).first();if(await c.count()){await c.click({position:{x:24,y:18}});await page.waitForTimeout(400);r.openArch=await page.evaluate(()=>{const t=state.trades.find(x=>x.id===selectedId)||{};return {open:$('tradeDialog').open,kind:KJ.kind(t)};});await page.evaluate(()=>$('tradeDialog').close());}
    await page.locator('#v171Bar button[data-v171="hide"]').click();await page.waitForTimeout(400);r.hide=await LK(page);}}
  await ctx.close();return r;};
 for(const W of [1440,390])rep['us'+W]=await run(W,'us','',false);
 rep.usOff=await run(1440,'us','&v197=0',false);rep.usOff390=await run(390,'us','&v197=0',false);
 for(const W of [1440,390])rep['nh'+W]=await run(W,'namuh','',true);
 /* (3) 정렬 기억·이전 */
 const sortRun=async(pre)=>{const ctx=await ctxOf(1440);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('sort: '+e.message));
  if(pre)await ctx.addInitScript(p=>{if(!sessionStorage.getItem('pre')){sessionStorage.setItem('pre','1');for(const [k,v] of Object.entries(p))localStorage.setItem(k,v);}},pre);
  await page.goto(URL0+'?journal=us');await ready(page);await page.waitForTimeout(500);
  const g=()=>page.evaluate(()=>({v:$('recordSort').value,l:$('recordSort').selectedOptions[0].textContent,st:localStorage.getItem(KEY+':v197-sort'),mig:localStorage.getItem(KEY+':v197-sortmig')}));
  const r={first:await g()};await page.evaluate(()=>setPage('records'));await page.evaluate(()=>{const b=$('v153Filt');if(b&&b.getAttribute('aria-expanded')!=='true')b.click();});await page.waitForTimeout(200);await page.selectOption('#recordSort','oldest');await page.waitForTimeout(200);r.picked=await g();
  await page.reload();await ready(page);await page.waitForTimeout(500);r.reload=await g();
  await page.evaluate(()=>{setPage('records');const b=$('v153Filt');if(b&&b.getAttribute('aria-expanded')!=='true')b.click();});await page.waitForTimeout(200);await page.click('#resetFilters').catch(async()=>{await page.evaluate(()=>$('resetFilters').click());});await page.waitForTimeout(200);r.reset=await g();
  await ctx.close();return r;};
 rep.sNew=await sortRun(null);
 rep.sOld=await sortRun({'tl:journal:usd-v1:v197-sort':'recent'});
 rep.sTick=await sortRun({'tl:journal:usd-v1:v197-sort':'ticker'});
 /* HL: 줄 없음, 버전 줄·이름 */
 {const ctx=await ctxOf(390);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('hl: '+e.message));await page.goto(URL0+'?journal=hyperliquid');await ready(page);await page.waitForTimeout(600);
  await page.evaluate(()=>{setPage('records');renderRecords();});await page.waitForTimeout(400);rep.hl=await LK(page);rep.hlKey=await page.evaluate(()=>KEY);await ctx.close();}
 rep.usKey=await (async()=>{const ctx=await ctxOf(1440);const page=await ctx.newPage();await page.goto(URL0+'?journal=us');await ready(page);const k=await page.evaluate(()=>KEY);await ctx.close();return k;})();
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

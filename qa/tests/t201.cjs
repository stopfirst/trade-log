/* v195 QA — 미국(키움)·국내 일지(모의만, 외부 연결 없음). 시드 = t199 와 같음(KJ.apply 두 번: NVDA 현재 잔고 스탑 170·평단 180·5주, AAPL 보관(한줄평가), GDXU 일별 청산 −111.11 + 다른 일지 요약 HL·국내).
   ③ NVDA 상세 '스탑 시 원금 위험' = 합산 카드 값(−$50.00) · 차트 없으면 이유 · ⑳ '위 탭에서' 안내 숨김 · ㉓ AAPL 보관 '마지막 조회 수량'·'잔고 없음'
   ⑧ 타일 = 합산 5건 · ⑪ 시계 옆 '일지 날짜 · UTC 기준' · ㉕ 합산 카드 바닥 설명 짧게(자세히 접힘) · ㉗ NVDA 줄 '스탑 시 손익 −$50.00' · ㉘ '복기 필요' 배지 아래 줄
   ⑨ 국내 일지 진입 전 점검: '국내 주식' 눌림. ?v195=0 = 예전('—'). PC 1440 · 폰 390. */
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
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async(W,dig)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-dig',${JSON.stringify(dig?'1':'0')})`);await ctx.addInitScript(init);return ctx;};
 const ready=p=>p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});
 const us=async(W,q)=>{const ctx=await ctxOf(W,true);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('us'+W+q+': '+e.message));
  await page.goto(URL0+'?journal=us'+q);await ready(page);await sleep(600);
  await page.evaluate(seedUS);await page.evaluate(async()=>{await persist();setPage('dashboard');renderAll();});await sleep(900);await page.evaluate(()=>renderDashboard());await sleep(500);
  const r={W};
  r.dash=await page.evaluate(()=>{const tile=[...document.querySelectorAll('#v12Hero .v12-tile')].find(x=>{const sp=x.querySelector(':scope>span');return sp&&sp.firstChild&&sp.firstChild.nodeValue.trim()==='보유 포지션';});
   const li=document.querySelector('#v182List li.v182-item[data-v182-name="NVDA"]');const bs=$('v182Basis');const day=$('v195Day');
   return {tile:tile?parseInt(tile.querySelector('b').textContent)+'|'+tile.querySelector('small').textContent:null,rows:document.querySelectorAll('#v182List li.v182-item').length,
    nvda:li?(li.querySelector('.v182-orig')||{}).textContent||'':null,basisShort:bs?(bs.querySelector('.v195-bs')||{}).innerText||'':'',basisDet:!!(bs&&bs.querySelector('details:not([open])')),basisLen:bs?bs.innerText.length:0,
    day:day&&day.getClientRects().length?day.textContent:(day?'hidden:'+day.textContent:null),dayKey:typeof v188Today==='function'?v188Today():null};});
  await page.screenshot({path:path.join(outDir,'us-dash-'+W+(q?'-off':'')+'.png'),fullPage:true});
  const det=async name=>{await page.evaluate(n=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());setPage('records');openTrade(state.trades.find(t=>t.name===n&&KJ.kind(t)!=='day').id);},name);await sleep(1800);
   return page.evaluate(()=>{const d=$('tradeDialog'),pos=$('v45Pos');const tile=k=>{const x=pos&&[...pos.querySelectorAll('.v45-tile')].find(t=>t.querySelector('small').textContent.trim()===k);return x?x.innerText.replace(/\s+/g,' ').trim():null;};
    return {risk:tile('스탑 시 원금 위험'),tgt:tile('목표가'),qty:tile('보유 수량'),sum:$('detailSummary').innerText.replace(/\s+/g,' '),stale:[...d.querySelectorAll('p')].some(p=>p.getClientRects().length&&/위 탭에서 작성할 수 있습니다/.test(p.textContent))};});};
  r.nvda=await det('NVDA');await page.screenshot({path:path.join(outDir,'us-nvda-'+W+(q?'-off':'')+'.png')});
  r.aapl=await det('AAPL');
  await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());setPage('records');recordStatus='all';renderRecords();});await sleep(600);
  r.badge=await page.evaluate(()=>{const row=[...document.querySelectorAll('#recordList [data-open]')].find(e=>e.getClientRects().length&&/GDXU/.test(e.textContent)&&e.querySelector('.v111-need'));if(!row)return null;
   const b=row.querySelector('.v111-need').getBoundingClientRect(),k=row.querySelector('.v111-need+.kj-label,.v111-need+small');if(!k)return 'no-label';const kr=k.getBoundingClientRect();return kr.top>=b.bottom-0.5||kr.left>=b.right+3;});
  await ctx.close();return r;};
 rep.us1440=await us(1440,'');rep.us390=await us(390,'');rep.usOff=await us(1440,'&v195=0');
 /* 국내 일지: 진입 전 점검 일지 고르기 */
 {const ctx=await ctxOf(1440,true);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('nh: '+e.message));await page.goto(URL0+'?journal=namuh');await ready(page);await sleep(800);
  await page.evaluate(()=>{state.settings.account=20000000;});await page.evaluate(()=>v13OpenPre());await sleep(600);
  rep.nh=await page.evaluate(()=>[...document.querySelectorAll('#v13PreDialog [data-v13-market]')].map(b=>b.textContent.trim()+':'+b.getAttribute('aria-pressed')));
  await page.screenshot({path:path.join(outDir,'nh-pre.png')});await ctx.close();}
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

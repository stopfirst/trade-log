/* v152 QA — 모바일 화면 정리. 모의 HL 봉(마지막 봉 = 지금 − 40분, 보유 중 거래), 시계 10-31 12:00 KST(qa/lib/pw.cjs).
   (1) 거래 기록 카드 오른쪽 위 실현손익(보유 중 '보유 중'+'실현', 이익·손실 색, % · R), 아래 알약 금액 중복 없음, PC 표 순손익 열(보유 중 실현 0 → 0).
   (4) 종목명 아래 '미분류' 없음(셋업 있으면 이름).
   (2) 차트 컨트롤 모바일: 봉·도구 그룹 각각 한 줄(가로 스크롤)·왼쪽 정렬·버튼 높이 ≥36.
   (3) 차트 기하: 가격축 폭 = 라벨 너비(<90), 범례 띠(T 34/24)·범례가 플롯과 안 겹침, 보유 중 오른쪽 끝 = 마지막 봉 + 여백, 평균 진입 점선 = data-v40g 좌표.
   390·412·1440 + Lighter·미국 주식 카드 + ?v152=0(예전 화면). */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const path=require('path');const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=(LAG)=>{try{localStorage.setItem('tj.v38.chartIv','1m');}catch{}
 const J=(t,s=200)=>new Response(t,{status:s,headers:{'Content-Type':'application/json'}});
 const IV={'1m':6e4,'3m':18e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'2h':72e5,'4h':144e5,'8h':288e5,'1d':864e5,'3d':2592e5,'1w':6048e5};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   let out;
   if(b.type==='candleSnapshot'){const iv=IV[b.req.interval]||6e4;out=[];
    for(let t=Math.ceil(b.req.startTime/iv)*iv,i=0;t<=Math.min(b.req.endTime,Date.now()-LAG*6e4)&&i<5000;t+=iv,i++){const k=t/iv,o2=35+Math.sin(k/9)*0.3,c=35+Math.sin((k+1)/9)*0.3;out.push({t,T:t+iv-1,s:b.req.coin,i:b.req.interval,o:o2.toFixed(3),c:c.toFixed(3),h:(Math.max(o2,c)+0.03+((k*13)%5)*0.01).toFixed(3),l:(Math.min(o2,c)-0.03-((k*7)%5)*0.01).toFixed(3),v:'100',n:10});}}
   else if(b.type==='perpDexs')out=[null];
   else if(b.type==='meta')out={universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]};
   else if(b.type==='metaAndAssetCtxs')out=[{universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]},[{markPx:'2300'}]];
   else if(b.type==='spotMetaAndAssetCtxs')out=[{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]];
   else if(/user|Fills|Funding|OpenOrders|clearinghouse|Abstraction|Role/.test(b.type||''))out=[];
   else out={};
   await new Promise(r=>setTimeout(r,30));return J(JSON.stringify(out));}
  if(u.startsWith('https://mainnet.zklighter'))return J('{"code":200}');
  if(u.includes('.supabase.co/'))return J('[]');
  return J('{"message":"nf"}',404);};
};
const seed=async()=>{
 const now=Date.now(),M=6e4,H=36e5;
 const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.11,seq:ts/1000,...(fill?{fillId:fill,sourceKey:'hyperliquid:abc:'+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'}:{})};};
 const mk=(id,a,nm,dir,ents,fills,ex)=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:a,name:nm,direction:dir,date:new Date(a).toISOString().slice(0,10),stop:null,initialRisk:null,riskR:1,setup:'미분류',leverage:20,marginMode:'isolated',process:'unreviewed',review:'',violations:[],entries:ents,fills,funding:[],images:[],...(ex||{})});
 const a=Math.floor((now-3*H)/M)*M;
 state.trades=[
  mk('soxl',a+2*H,'SOXL','short',[ev('s0',a+2*H,11.228,35.03)],[]),
  mk('part',a,'ETH','long',[ev('p0',a,2,35.0)],[ev('p1',a+H,1,35.2,'px1')],{stop:34.8,initialRisk:0.4,setup:'눌림'}),
  mk('win',a-30*H,'BTC','long',[ev('w0',a-30*H,1,35.0)],[ev('w1',a-28*H,1,35.4,'wx1')],{stop:34.8,initialRisk:0.2}),
  mk('loss',a-50*H,'SOL','short',[ev('l0',a-50*H,3,35.0)],[ev('l1',a-49*H,3,35.3,'lx1')],{stop:35.2,initialRisk:0.6,setup:'베이스 돌파'}),
 ];
 Object.assign(state.settings,{account:1000});await persist();setPage('records');renderAll();
};

const CARD=()=>{const g=id=>{const b=document.querySelector('.record-card[data-open="'+id+'"]');if(!b)return null;const r=b.querySelector('.v152-res');const pn=r&&r.querySelector('.v152-pnl');
  return {res:r?r.textContent.replace(/\s+/g,' ').trim():null,old:(b.querySelector('.top .result')||{}).textContent||null,cls:pn?pn.className.replace('v152-pnl','').trim():null,small:(b.querySelector('.ticker small')||{}).textContent||'',pill:[...b.querySelectorAll('.bottom .pill')].map(x=>x.textContent.trim())};};
 return {soxl:g('soxl'),part:g('part'),win:g('win'),loss:g('loss'),miss:[...document.querySelectorAll('.record-card .ticker small')].filter(x=>x.textContent.trim()==='미분류').length};};
const ROW=()=>{const r=document.querySelector('.record-desktop tr[data-open="soxl"]');if(!r)return null;const h=[...document.querySelectorAll('.record-desktop thead th')].map(x=>x.textContent.trim());const i=h.indexOf('순손익');return {i,cell:i>=0?r.children[i].textContent.trim():null,small:(r.querySelector('.ticker small')||{}).textContent||''};};
const CHART=()=>{const box=document.querySelector('#v37Chart'),svg=box&&box.querySelector('svg.v37-svg');if(!svg)return null;const a=svg.getAttribute('data-v40g').split(',').map(Number);const [W,H,L,T,pw,ph,t0,t1,lo,hi]=a;
 const t=state.trades.find(x=>x.id===box.dataset.trade),p=v37ChartPlan(t),C=V37_CHART.get(p.key),K=C&&C.K||[];const last=K.length?K.at(-1).t+p.ivMs:null;
 const e=svg.querySelector('line.v37-line.entry'),avg=v43Avg(t),ey=e?+e.getAttribute('y1'):NaN,gy=T+(hi-avg)/(hi-lo)*ph;
 const row=sel=>{const r=box.querySelector(sel);if(!r)return null;const bs=[...r.querySelectorAll('button')].filter(b=>b.offsetParent);const rr=r.getBoundingClientRect();const tops=new Set(bs.map(b=>Math.round(b.getBoundingClientRect().top)));
  return {lines:tops.size,minH:Math.round(Math.min(...bs.map(b=>b.getBoundingClientRect().height))),scroll:r.scrollWidth>r.clientWidth+1,left:bs.length?Math.round(bs[0].getBoundingClientRect().left-rr.left):null,wrap:getComputedStyle(r).flexWrap,g:r.getAttribute('data-v152g')};};
 const D=window.v152Debug?v152Debug():{};
 return {T,Rr:W-L-pw,H,tailBars:last?Math.round((t1-last)/p.ivMs*10)/10:null,entryDy:Math.round(Math.abs(ey-gy)*100)/100,legOverlap:D.legOverlap,iv:row('.v38-iv'),tools:row('.v40-tools'),
  docOver:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const mk=async(W)=>{const c=await browser.newContext({viewport:{width:W,height:W<500?860:900},deviceScaleFactor:W<500?2:1,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init,40);return c;};
 const open=async(c,q,name)=>{const p=await c.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q);
  await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);await p.evaluate(seed);await p.waitForTimeout(700);return p;};
 const detail=async(p,id,W,nm)=>{await p.evaluate(id=>openTrade(id),id);await p.waitForFunction(()=>!!document.querySelector('#v37Chart svg.v37-svg .v37-body'),null,{timeout:20000}).catch(()=>{});await p.waitForTimeout(700);
  await p.evaluate(()=>{const b=document.querySelector('#v37Chart');b&&b.scrollIntoView({block:'start'});});await p.waitForTimeout(300);
  await p.screenshot({path:path.join(outDir,nm+'.png')}).catch(e=>R.shotErr=e.message);const r=await p.evaluate(CHART);await p.evaluate(()=>{const d=document.getElementById('tradeDialog');d&&d.close&&d.close();});await p.waitForTimeout(300);return r;};
 for(const W of [390,412,1440]){const c=await mk(W);const p=await open(c,'?journal=hyperliquid','H'+W);
  await p.evaluate(()=>{const el=document.querySelector('#recordList');el&&el.scrollIntoView();});await p.waitForTimeout(200);await p.screenshot({path:path.join(outDir,'t152-list-'+W+'.png')}).catch(e=>R.shotErr=e.message);
  R['c'+W]=W<600?await p.evaluate(CARD):await p.evaluate(ROW);R['d'+W]=await detail(p,'soxl',W,'t152-detail-'+W);R['over'+W]=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);await c.close();}
 /* Lighter·미국 주식 카드(390) */
 {const c=await mk(390);for(const j of ['lighter','us']){const p=await open(c,'?journal='+j+(j==='lighter'?'&v181=0':''),j);R['j'+j]=await p.evaluate(CARD);R['jo'+j]=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);await p.close();}await c.close();}
 /* ?v152=0 */
 {const c=await mk(390);const p=await open(c,'?journal=hyperliquid&v152=0','off');R.off=await p.evaluate(CARD);const d=await detail(p,'soxl',390,'t152-off-detail-390');R.offD={T:d&&d.T,Rr:d&&d.Rr,H:d&&d.H};R.offOn=await p.evaluate(()=>window.V152on);await c.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

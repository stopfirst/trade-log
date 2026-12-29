/* v153 QA — 화면 단순화(화면만, 데이터 보존). 모의 HL 봉, 시계 10-31 12:00 KST(qa/lib/pw.cjs). 390·412·1440 + Lighter·미국 주식 + ?v153=0.
   (1) 필터: 기본 접힘(검색창 + [필터]만), 누르면 펼침·이 기기 기억, 적용 중 개수 배지(보유 중·정렬 → 2), 초기화 → 0.
   (2) 경고 배지 하나: 손실 직후 재진입 카드 = '경고 N'(v99 줄·규칙 위반 알약 숨김), 누르면 이유(v99 줄 그대로 + 규칙 위반) 펼침(상세 안 열림), 다시 누르면 접힘.
   (3) 상세: 부제목 미확정·READ ONLY 없음, 값 '—' 초기 1R·최초 줄 숨김(값 있으면 보임).
   (4) 모바일 하단 탭 5개(대시보드·거래 기록·월간 캘린더·복기·더보기) → 더보기 시트 분석·아침 전망·설정 → 이동·더보기 활성, PC 사이드 7개 그대로.
   (5) 차트 도구: 보기·가로선·추세선·롱/숏 손익비·자석 + [도구 더보기] → 메모·직사각형·지그재그·곡선 펼침·기억.
   버튼 높이(≥36) · 가로 넘침 없음. */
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
  mk('rev',a-49*H+30e3,'SOL','short',[ev('r0',a-49*H+30e3,6,35.3)],[ev('r1',a-48*H,6,35.5,'rx1')],{stop:35.5,initialRisk:0.6,process:'규칙 위반',violations:['계획 외 진입']}),
 ];
 Object.assign(state.settings,{account:1000});{const s0=state.trades.find(x=>x.id==='soxl');s0.sync={exchangePnl:0};s0.leverage=null;s0.marginMode='unknown';}await persist();setPage('records');renderAll();
};


const over=()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
const FILT=()=>{const f=document.querySelector('#page-records .filters'),b=document.getElementById('v153Filt');const vis=[...f.children].filter(x=>x.getBoundingClientRect().height>0).map(x=>x.id||x.className.split(' ')[0]);
 return {vis,btn:b?b.textContent.trim():null,exp:b&&b.getAttribute('aria-expanded'),h:b?Math.round(b.getBoundingClientRect().height):0,ls:localStorage.getItem('tj-v153-filt')};};
const WARN=()=>{const el=document.querySelector('.record-card[data-open="rev"]')||document.querySelector('.record-desktop tr[data-open="rev"]');if(!el)return null;const w=el.querySelector('.v153-w'),l=el.querySelector('.v153-wl'),ln=el.querySelector('.v99-line');
 const vis=x=>!!x&&x.getBoundingClientRect().height>0;return {w:w?w.textContent.trim():null,list:[...(vis(ln)?ln.querySelectorAll('.v99-gap,.v99-b'):[]),...(vis(l)?l.querySelectorAll('li'):[])].map(x=>x.textContent.trim()),open:vis(ln)||vis(l),v99:vis(el.querySelector('.v99-line')),bad:vis(el.querySelector('.bottom .pill.bad')),h:w?Math.round(w.getBoundingClientRect().height):0,
  others:[...document.querySelectorAll('.record-card[data-open]')].filter(c=>c.dataset.open!=='rev').map(c=>c.dataset.open+':'+(c.querySelector('.v153-w')||{}).textContent)};};
const NAV=()=>{const n=document.querySelector('nav.nav');return [...n.children].filter(b=>b.getBoundingClientRect().width>0).map(b=>(b.getAttribute('aria-label')||b.textContent.trim())+(b.classList.contains('active')?'*':'')+':'+Math.round(b.getBoundingClientRect().height));};
const TOOLS=()=>[...document.querySelectorAll('#v37Chart .v40-tools button')].filter(b=>b.getBoundingClientRect().width>0).map(b=>b.textContent.trim());
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const mk=async(W)=>{const c=await browser.newContext({viewport:{width:W,height:W<500?860:900},deviceScaleFactor:W<500?2:1,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init,0);return c;};
 const open=async(c,q,name)=>{const p=await c.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q);
  await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);await p.evaluate(seed);await p.waitForTimeout(900);return p;};
 const shot=(p,n)=>p.screenshot({path:path.join(outDir,n+'.png')}).catch(e=>R.shotErr=e.message);
 for(const W of [390,412,1440]){const c=await mk(W);const p=await open(c,'?journal=hyperliquid&v156=0','H'+W);const r={};
  r.f0=await p.evaluate(FILT);await p.evaluate(()=>window.scrollTo(0,0));await shot(p,'t153-list-'+W);
  await p.click('#v153Filt');await p.waitForTimeout(200);r.f1=await p.evaluate(FILT);
  await p.evaluate(()=>{document.querySelector('#recordStatus [data-status="open"]').click();const s=document.getElementById('recordSort');s.value='ticker';s.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(400);r.f2=await p.evaluate(FILT);await shot(p,'t153-filter-'+W);
  await p.click('#v153Filt');await p.waitForTimeout(200);r.f3=await p.evaluate(FILT);
  await p.click('#v153Filt');await p.waitForTimeout(150);await p.click('#resetFilters');await p.waitForTimeout(400);r.f4=await p.evaluate(FILT);await p.click('#v153Filt');await p.waitForTimeout(200);
  r.w0=await p.evaluate(WARN);
  if(r.w0&&r.w0.w){await p.evaluate(()=>{const e=document.querySelector('[data-open="rev"] .v153-w');e.scrollIntoView({block:'center'});});await p.waitForTimeout(150);await p.click('[data-open="rev"] .v153-w');await p.waitForTimeout(300);r.w1=await p.evaluate(WARN);r.dlg1=await p.evaluate(()=>!!document.querySelector('#tradeDialog[open]'));await shot(p,'t153-warn-'+W);
   await p.click('[data-open="rev"] .v153-w');await p.waitForTimeout(200);r.w2=await p.evaluate(WARN);}
  r.nav=await p.evaluate(NAV);
  if(W<600){await p.click('.v153-more');await p.waitForTimeout(250);r.sheet=await p.evaluate(()=>[...document.querySelectorAll('#v153Sheet button')].filter(b=>b.getBoundingClientRect().height>0).map(b=>b.textContent.trim()+':'+Math.round(b.getBoundingClientRect().height)));await shot(p,'t153-more-'+W);
   await p.click('#v153Sheet [data-v153go="analysis"]');await p.waitForTimeout(400);r.afterGo={page:await p.evaluate(()=>!document.getElementById('page-analysis').hidden),nav:await p.evaluate(NAV),sheet:await p.evaluate(()=>!document.getElementById('v153Sheet')||document.getElementById('v153Sheet').hidden)};
   await p.evaluate(()=>document.querySelector('nav.nav [data-page="records"]').click());await p.waitForTimeout(300);}
  /* 상세 */
  await p.evaluate(()=>openTrade('soxl'));await p.waitForFunction(()=>!!document.querySelector('#v37Chart .v40-tools'),null,{timeout:20000}).catch(()=>{});await p.waitForTimeout(800);
  r.sub=await p.evaluate(()=>document.getElementById('detailSubtitle').textContent);r.sum=await p.evaluate(()=>[...document.querySelectorAll('#detailSummary small')].filter(x=>x.getBoundingClientRect().height>0).map(x=>x.textContent.trim()));
  r.t0=await p.evaluate(TOOLS);await p.evaluate(()=>document.querySelector('#v37Chart').scrollIntoView({block:'start'}));await p.waitForTimeout(200);await shot(p,'t153-detail-'+W);
  await p.click('#v37Chart .v153-tmore');await p.waitForTimeout(300);r.t1=await p.evaluate(TOOLS);r.tls=await p.evaluate(()=>localStorage.getItem('tj-v153-tools'));
  await p.click('#v37Chart [data-v40mode="rect"]');await p.waitForTimeout(200);await p.click('#v37Chart .v153-tmore');await p.waitForTimeout(300);r.t2=await p.evaluate(TOOLS);r.mode=await p.evaluate(()=>V40.mode);
  await p.evaluate(()=>{const d=document.getElementById('tradeDialog');d&&d.close&&d.close();});await p.waitForTimeout(300);
  /* 초기 1R 값 있는 거래 → 보임 */
  await p.evaluate(()=>openTrade('win'));await p.waitForTimeout(900);r.sumWin=await p.evaluate(()=>[...document.querySelectorAll('#detailSummary small')].filter(x=>x.getBoundingClientRect().height>0).map(x=>x.textContent.trim()));
  await p.evaluate(()=>{const d=document.getElementById('tradeDialog');d&&d.close&&d.close();});
  r.over=await p.evaluate(over);R['w'+W]=r;await c.close();}
 /* 다른 일지 */
 {const c=await mk(390);for(const j of ['lighter','us']){const p=await open(c,'?journal='+j+(j==='lighter'?'&v181=0':''),j);R['j'+j]={f:await p.evaluate(FILT),w:await p.evaluate(WARN),nav:await p.evaluate(NAV),over:await p.evaluate(over)};await p.close();}await c.close();}
 /* ?v153=0 (v163: 모바일 카드 과정 알약을 숨기므로 v153 꺼짐의 규칙 위반 알약 확인은 &v163=0 — v163 숨김은 t163 off390.rec.cardPill) */
 {const c=await mk(390);const p=await open(c,'?journal=hyperliquid&v153=0&v163=0','off');R.off={btn:await p.evaluate(()=>!!document.getElementById('v153Filt')),nav:(await p.evaluate(NAV)).length,w:await p.evaluate(WARN),on:await p.evaluate(()=>window.V153on)};await c.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

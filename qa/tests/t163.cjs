/* v163 QA — 화면 간소화 추가(화면만 숨김). 모의 데이터·모의 HL(외부 연결 없음).
   숨김: 헤더 위젯 띄우기·거래기록 가져오기, 대시보드 진입 전 수량 계산·Performance 블록·보유 비중·최근 거래, 거래 기록 과정·차트 열(PC)·모바일 카드 과정 알약·사진 N장.
   ?v163=0 이면 모두 보임. 유지: 휴식 배너·계좌 위험·오늘/이번 주(v12Hero)·보유 포지션·손실 한도·다음 복기·탄창·한줄평가·손실 유형·실현손익·상세·설정·분석 Performance.
   CSV 켜짐/꺼짐 같음, 390·1440 가로 넘침 없음, 스크린샷. */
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
  if(u.startsWith('https://mainnet.zklighter')){window.__zk=(window.__zk||0)+1;return J('{"code":200}');}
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
  mk('sc',a-20*H,'ETH','long',[ev('c0',a-20*H,1,35.0)],[ev('c1',a-20*H+10*M,1,34.9,'cx1')],{stop:34.8,initialRisk:0.2}),
  mk('rev',a-49*H+30e3,'SOL','short',[ev('r0',a-49*H+30e3,6,35.3)],[ev('r1',a-48*H,6,35.5,'rx1')],{stop:35.5,initialRisk:0.6,process:'규칙 위반',violations:['계획 외 진입']}),
 ];
 Object.assign(state.settings,{account:1000});{const s0=state.trades.find(x=>x.id==='soxl');s0.sync={exchangePnl:0};s0.leverage=null;s0.marginMode='unknown';}for(let i=0;i<40;i++){const t0=a-(60+i*7)*H,px=35+((i*7)%5-2)*0.1;state.trades.push(mk('g'+i,t0,['ETH','BTC','SOL'][i%3],i%2?'long':'short',[ev('g'+i+'e',t0,1,35.0)],[ev('g'+i+'x',t0+2*H,1,px,'gx'+i)],{stop:34.8,initialRisk:0.2,oneLine:i%4?'':'한줄 '+i}));}
 await persist();setPage('dashboard');renderAll();
};




const over=()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
const PROBE=()=>{const v=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;const q=s=>document.querySelector(s);const D=q('#page-dashboard');
 const ph=[...D.querySelectorAll(':scope > .perf-heading')].find(x=>/Performance/.test(x.textContent));
 return {hide:{widget:v(q('#v36Open')),pull:v(q('#v52Pull')),calc:v(q('#v46Calc')),perfHead:v(ph),perfCards:v(q('#performanceDashboard')),alloc:v(q('#v22Alloc')),recent:v(q('#recentTrades')&&q('#recentTrades').closest('.card'))},
  keep:{rest:v(q('#v95Rest')),acct:v(q('#accountRiskDashboard')),hero:v(q('#v12Hero')),hold:v(q('#holdings')&&q('#holdings').closest('.card')),limits:v(q('#riskLimits')&&q('#riskLimits').closest('.card')),review:v(q('#reviewQueue')&&q('#reviewQueue').closest('.card')),mag:v(q('#v123Card')),newBtn:v(q('.page-head [data-action="new"]'))||v(q('.v200-tab .v200-tnew'))/* v201 ③: 폰은 하단 탭 '＋' */},
  heroTxt:/오늘 실현손익/.test(q('#v12Hero')?q('#v12Hero').innerText:'')&&/이번 주 실현손익/.test(q('#v12Hero')?q('#v12Hero').innerText:''),
  live:!!q('#v93Live'),liveDisp:q('#v93Live')?getComputedStyle(q('#v93Live')).display:null};};
const REC=()=>{const v=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;
 const th=[...document.querySelectorAll('#recordList th')].filter(v).map(x=>x.textContent.trim());
 const td={proc:[...document.querySelectorAll('#recordList td[data-label="과정"]')].filter(v).length,chart:[...document.querySelectorAll('#recordList td[data-label="차트"]')].filter(v).length,one:[...document.querySelectorAll('#recordList td[data-label="한줄평가"]')].filter(v).length,lt:[...document.querySelectorAll('#recordList td[data-label="손실 유형"]')].filter(v).length};
 const cards=[...document.querySelectorAll('#recordList .record-card')].filter(v);const rev=cards.find(c=>c.dataset.open==='rev');
 return {th,td,cards:cards.length,cardPh:cards.filter(c=>/사진 \d+장/.test(c.innerText)).length,cardPill:cards.filter(c=>[...c.querySelectorAll('.bottom > .pill')].some(v)).length,
  cardOne:cards.filter(c=>v(c.querySelector('.v135-cline'))).length,rev:rev?{pnl:v(rev.querySelector('.v152-pnl')),lt:v(rev.querySelector('.v142-cs')),bottom:rev.querySelector('.bottom small').innerText.replace(/\s+/g,' ')}:null,
  phDom:document.querySelectorAll('#recordList .v163-ph').length};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const mk=async(W)=>{const c=await browser.newContext({viewport:{width:W,height:W<500?860:900},deviceScaleFactor:W<500?2:1,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init,0);return c;};
 const ready=async p=>{await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(500);};
 const shot=(p,n)=>p.screenshot({path:path.join(outDir,n+'.png'),fullPage:false}).catch(e=>R.shotErr=e.message);
 for(const [W,q,k] of [[1440,'?journal=hyperliquid','w1440'],[390,'?journal=hyperliquid','w390'],[1440,'?journal=us','us1440'],[1440,'?journal=hyperliquid&v163=0','off1440'],[390,'?journal=hyperliquid&v163=0','off390']]){
  const c=await mk(W);const p=await c.newPage();p.on('pageerror',e=>R.errors.push(k+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q);await ready(p);
  await p.evaluate(seed);await p.evaluate(async()=>{const g=state.trades.find(x=>x.id==='g1');g.process='compliant';const t=state.trades.find(x=>x.id==='rev');t.images=[{id:'i1',data:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',phase:'entry',caption:'',date:'2026-10-30'}];await persist();renderAll();});await p.waitForTimeout(1200);
  const O={on:await p.evaluate(()=>!!window.V163on)};O.dash=await p.evaluate(PROBE);O.overDash=await p.evaluate(over);
  if(k==='w1440'||k==='w390'){await shot(p,'t163-dash-'+W);await p.screenshot({path:path.join(outDir,'t163-dash-'+W+'-full.png'),fullPage:true}).catch(()=>{});}
  O.dbg=await p.evaluate(()=>window.v163Debug?v163Debug():null);
  /* 분석 화면 Performance 그대로 */
  await p.evaluate(()=>setPage('analysis'));await p.waitForTimeout(1200);
  O.ana=await p.evaluate(()=>{const v=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;const m=document.getElementById('analysisMetrics');return {metrics:v(m),n:m?m.querySelectorAll('.metric').length:0};});
  await p.evaluate(()=>setPage('records'));await p.waitForTimeout(1200);O.rec=await p.evaluate(REC);O.overRec=await p.evaluate(over);
  if(k==='w1440'||k==='w390')await shot(p,'t163-records-'+W);
  /* CSV(데이터) 그대로 */
  O.csv=await p.evaluate(()=>new Promise(res=>{const d=window.download;window.download=function(name,data,type){window.download=d;res(String(data).split('\n').map(l=>l.split(',"{')[0]).join('\n'));};try{exportCSV();}catch(e){window.download=d;res('ERR '+e.message);}setTimeout(()=>{window.download=d;res(null);},3000);}));
  /* 거래 상세 그대로 */
  await p.evaluate(()=>openTrade('rev'));await p.waitForTimeout(1500);
  O.det=await p.evaluate(()=>{const v=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;const d=document.getElementById('tradeDialog');return {open:!!d.open,chart:!!d.querySelector('svg'),len:(d.innerText||'').length};});
  await p.evaluate(()=>{const d=document.getElementById('tradeDialog');d&&d.close&&d.close();});await p.waitForTimeout(300);
  await p.evaluate(()=>setPage('settings'));await p.waitForTimeout(600);
  O.set=await p.evaluate(()=>{const v=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;return {page:v(document.getElementById('page-settings')),importFile:!!document.getElementById('importFile'),exportBtn:!!document.getElementById('exportCsv')||/CSV/.test(document.getElementById('page-settings').innerText)};});
  O.overSet=await p.evaluate(over);
  R[k]=O;await c.close();}
 R.csvSame=R.w1440.csv===R.off1440.csv&&R.w390.csv===R.off390.csv&&!!R.w1440.csv&&!String(R.w1440.csv).startsWith('ERR');R.csvHasProc=/과정|차트|사진/.test((R.w1440.csv||'').split('\n')[0]);
 R.detSame=R.w1440.det.len===R.off1440.det.len;
 if(process.env.T163CSV)R.csvDbg=[R.w1440.csv,R.off1440.csv];for(const k of ['w1440','w390','us1440','off1440','off390'])delete R[k].csv;
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

/* v156 QA — 거래 기록(PC 표·모바일 카드)·상세 제목 줄의 '⚠ 경고 N'(v153)·'단타' 칩·펼침 영역 숨김, PC 표 손실 유형 '미분류' 글자 숨김(A~F 칩·분류 이름은 그대로).
   화면만: 경고·단타 판정·손실 유형 계산은 그대로(DOM 에는 있고 안 보임, v121Info·v99 줄 존재). 390·1440 + ?v156=0(v155 화면). 스크린샷. */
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
  mk('sc',a-20*H,'ETH','long',[ev('c0',a-20*H,1,35.0)],[ev('c1',a-20*H+10*M,1,34.9,'cx1')],{stop:34.8,initialRisk:0.2}),
  mk('rev',a-49*H+30e3,'SOL','short',[ev('r0',a-49*H+30e3,6,35.3)],[ev('r1',a-48*H,6,35.5,'rx1')],{stop:35.5,initialRisk:0.6,process:'규칙 위반',violations:['계획 외 진입']}),
 ];
 Object.assign(state.settings,{account:1000});{const s0=state.trades.find(x=>x.id==='soxl');s0.sync={exchangePnl:0};s0.leverage=null;s0.marginMode='unknown';}await persist();setPage('records');renderAll();
};



const over=()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
const LIST=()=>{const L=document.getElementById('recordList');const vis=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;const n=s=>[...L.querySelectorAll(s)].filter(vis).length,d=s=>L.querySelectorAll(s).length;
 return {warnV:n('.v153-w'),wlV:n('.v153-wl'),v99V:n('.v99-line'),scalpV:n('.v121-b'),badV:n('.record-card .bottom .pill.bad'),vtagV:n('.v21-vtag'),warnD:d('.v153-w')+d('.v99-line'),scalpD:d('.v121-b'),
  unV:n('.record-desktop .v142-st'),unD:d('.record-desktop .v142-st'),chipsV:n('.record-desktop .v142-c'),stTxt:[...L.querySelectorAll('.record-desktop .v142-st')].filter(vis).map(x=>x.textContent.trim()),
  scalpInfo:!!(typeof v121Info==='function'&&(v121Info(state.trades.find(t=>t.id==='sc'))||{}).scalp),cards:L.querySelectorAll('.record-card[data-open],.record-desktop tr[data-open]').length};};
const DET=()=>{const D=document.getElementById('detailTitle');const vis=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;return {title:D?D.textContent.replace(/\s+/g,' ').trim():null,scalpV:D?[...D.querySelectorAll('.v121-b')].filter(vis).length:null,scalpD:D?D.querySelectorAll('.v121-b').length:null};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const mk=async(W)=>{const c=await browser.newContext({viewport:{width:W,height:W<500?860:900},deviceScaleFactor:W<500?2:1,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init,0);return c;};
 const open=async(c,q,name)=>{const p=await c.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q+'&v168=0');/* v168: 단타 판정·배지를 끔 → v156 의 '단타 칩 화면만 숨김' 검사는 ?v168=0(v168 화면은 t168) */
  await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);await p.evaluate(seed);await p.waitForTimeout(900);return p;};
 const shot=(p,n)=>p.screenshot({path:path.join(outDir,n+'.png'),fullPage:false}).catch(e=>R.shotErr=e.message);
 const detail=async(p,id)=>{await p.evaluate(id=>openTrade(id),id);await p.waitForTimeout(900);const r=await p.evaluate(DET);return r;};
 const close=p=>p.evaluate(()=>{const d=document.getElementById('tradeDialog');d&&d.close&&d.close();});
 for(const [W,q,k] of [[390,'','w390'],[1440,'','w1440'],[390,'&v156=0','off390'],[1440,'&v156=0','off1440']]){const c=await mk(W);const p=await open(c,'?journal=hyperliquid'+q,k);const O={};
  O.on=await p.evaluate(()=>!!window.V156on);await p.evaluate(()=>{const el=document.querySelector('#recordList');el&&el.scrollIntoView();});await p.waitForTimeout(200);
  O.list=await p.evaluate(LIST);if(!q)await shot(p,'t156-list-'+W);
  if(W>600){/* 손실 유형 B 고르면 이름은 보임 */await p.evaluate(()=>{const b=document.querySelector('.record-desktop tr[data-open="loss"] .v142-c[data-v142-lt="B"]');b&&b.click();});await p.waitForTimeout(500);O.afterB=await p.evaluate(LIST);}
  O.det=await detail(p,'sc');if(!q)await shot(p,'t156-detail-'+W);await close(p);await p.waitForTimeout(300);
  O.over=await p.evaluate(over);R[k]=O;await c.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

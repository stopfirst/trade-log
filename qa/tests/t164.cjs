/* v164 QA — 미국 주식(키움) 거래 상세 캔들 차트. 모의 Supabase kw_bars·kw_chart_status·kw_chart_request·kw_chart_req, 모의 HL(외부 연결 없음), 시계 10-31 12:00 KST.
   (1) 키움 자동기록 '하루' 거래 NVDA: 주문 23:41(매수)·00:12:30(매도) — 12-07 전 날짜라 기본 해석은 KST 그대로지만 1분봉 고가~저가에 맞는 쪽(KST 다음날)으로 바뀜,
       ▲·● 마크 2개·봉·평균 진입선, coin KW:NVDA 는 HL 로 안 나감, 봉 버튼(1분 비활성 아님)·5분 전환, 휠 확대, [롱 손익비] 상자(chartNotes rr), 1440·390 넘침 없음.
   (2) 보유(holding) AAPL: 지금까지(open) 차트. (3) 직접 쓴 거래 TSLA: entries 날짜·시각 = 미국 동부.
   (4) 봉 없는 AMD: '차트 준비 중(수집기가 봉을 받는 중)' + kw_chart_request(AMD,1m) → 수집기 완료(모의) → 상태 확인(v164Poll) 뒤 차트가 그려짐.
   (5) SQL 미설치(상태 404) + 봉 없음: '차트 준비 중(수집기 설치 필요)', 요청 안 보냄. (6) 로그인 전: '(클라우드 로그인 필요)'.
   (7) ?v164=0: 미국 거래 차트 없음(= v163), kw_bars 요청 0. (8) HL 일지: 차트는 HL 봉 그대로, V164on false, kw 요청 0. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const path=require('path');const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=(MODE)=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const IV={'1m':6e4,'3m':18e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'2h':72e5,'4h':144e5,'8h':288e5,'1d':864e5,'3d':2592e5,'1w':6048e5};
 const K=window.__kw={mode:MODE,hlCandle:0,hlKW:0,bars:0,barsQ:[],status:0,req:[],poll:0,amdReady:false};
 const P=t=>100+((Math.floor(t/6e4)*7919)%1000)/100; /* 분마다 다른 가격 100~110 */
 const AV={NVDA:[Date.UTC(2026,9,28,23),Date.UTC(2026,9,30,5)],AAPL:[Date.UTC(2026,9,29,23),Date.UTC(2026,9,31,5)],TSLA:[Date.UTC(2026,9,28,0),Date.UTC(2026,9,31,0)],AMD:[Date.UTC(2026,9,28,23),Date.UTC(2026,9,30,5)]};
 window.__P=P;
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   let out;
   if(b.type==='candleSnapshot'){K.hlCandle++;if(String(b.req.coin).startsWith('KW:'))K.hlKW++;const iv=IV[b.req.interval]||6e4;out=[];
    for(let t=Math.ceil(b.req.startTime/iv)*iv,i=0;t<=Math.min(b.req.endTime,Date.now())&&i<5000;t+=iv,i++){const k=t/iv,o2=35+Math.sin(k/9)*0.3,c=35+Math.sin((k+1)/9)*0.3;out.push({t,T:t+iv-1,s:b.req.coin,i:b.req.interval,o:o2.toFixed(3),c:c.toFixed(3),h:(Math.max(o2,c)+0.03).toFixed(3),l:(Math.min(o2,c)-0.03).toFixed(3),v:'100',n:10});}}
   else if(b.type==='perpDexs')out=[null];
   else if(b.type==='meta')out={universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]};
   else if(b.type==='metaAndAssetCtxs')out=[{universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]},[{markPx:'2300'}]];
   else if(b.type==='spotMetaAndAssetCtxs')out=[{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]];
   else if(/user|Fills|Funding|OpenOrders|clearinghouse|Abstraction|Role/.test(b.type||''))out=[];
   else out={};
   await new Promise(r=>setTimeout(r,20));return J(out);}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];await new Promise(r=>setTimeout(r,15));
   if(p.startsWith('/rest/v1/rpc/kw_chart_status')){K.status++;if(K.mode==='nosql')return J({code:'PGRST202',message:'not found'},404);
    return J({version:1,installed:true,registered:true,collector:true,last_seen_at:new Date(Date.now()-60e3).toISOString(),tz:'America/New_York',pending:K.amdReady?0:1});}
   if(p.startsWith('/rest/v1/rpc/kw_chart_request')){let b={};try{b=JSON.parse(o.body);}catch{}K.req.push(b);if(K.mode==='nosql')return J({message:'nf'},404);return J({ok:true,id:40+K.req.length,dup:false});}
   if(p.startsWith('/rest/v1/kw_chart_req')){K.poll++;const ids=((p.match(/id=in\.\(([^)]*)\)/)||[])[1]||'').split(',').filter(Boolean);return J(ids.map(id=>({id:+id,status:K.amdReady?'done':'taken',bars:K.amdReady?500:null})));}
   if(p.startsWith('/rest/v1/kw_bars')){K.bars++;const q=new URLSearchParams(p.split('?')[1]);const sym=(q.get('symbol')||'').replace(/^eq\./,''),res=(q.get('res')||'').replace(/^eq\./,'');
    const ts=q.getAll('t');let gt=-Infinity,le=Infinity;for(const x of ts){if(x.startsWith('gt.'))gt=+x.slice(3);if(x.startsWith('lte.'))le=+x.slice(4);}const lim=+(q.get('limit')||1000);K.barsQ.push(sym+'|'+res);
    if(K.mode==='nosql'||(sym==='AMD'&&!K.amdReady))return J([]);
    const av=AV[sym];if(!av)return J([]);const ms=res==='1m'?6e4:res==='60m'?36e5:864e5;const out=[];
    if(res==='1d'){for(let d=Date.UTC(2026,8,1,4);d<=Math.min(le,Date.now());d+=864e5){if(d>gt){const p0=P(d);out.push({t:d,o:p0,h:p0+1,l:p0-1,c:P(d+36e5),v:1e6,tz:'America/New_York'});if(out.length>=lim)break;}}}
    else for(let t=Math.max(av[0],Math.floor(gt/ms)*ms+ms);t<=Math.min(av[1],le,Date.now());t+=ms){const p0=P(t);out.push({t,o:p0,h:p0+0.02,l:p0-0.02,c:p0+0.01,v:100,tz:'America/New_York'});if(out.length>=lim)break;}
    return J(out);}
   return J('[]');}
  if(u.startsWith('https://mainnet.zklighter'))return J('{"code":200}');
  return J('{"message":"nf"}',404);};
};
const seed=async(login)=>{
 const H=36e5,M=6e4,acct='0123456789abcdef',now=Date.now();
 if(login){cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(now/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};}
 const P=window.__P;const buyTs=Date.UTC(2026,9,29,14,41),sellTs=Date.UTC(2026,9,29,15,12,30);
 const bp=P(Math.floor(buyTs/M)*M),sp=P(Math.floor(sellTs/M)*M);
 const amdB=Date.UTC(2026,9,29,14,50),amdS=Date.UTC(2026,9,29,15,40);
 const aaplB=Date.UTC(2026,9,30,13,35),ap=P(aaplB);
 const order=(sym,no,side,q,px,tm,day)=>({key:day+':'+sym+':'+no,orderDate:day,orderId:String(no),symbol:sym,side,currency:'USD',orderQuantity:String(q),reportedQuantity:String(q),reportedPrice:String(px),remaining:'0',status:'체결',reportedTime:tm,granularity:'order_snapshot',fee:null,executionId:null,executionDate:null,timeZone:null});
 const row=(sym,q,buy,sell,net)=>({date:'2026-10-29',symbol:sym,currency:'USD',quantity:String(q),averageBuyPrice:String(buy),averageSellPrice:String(sell),reportedNet:String(net),commission:'0.1',tax:'0'});
 const r1=row('NVDA',2,bp,sp,((sp-bp)*2-0.1).toFixed(4)),r2=row('AMD',1,101,102,'0.9');
 const days={'2026-10-29':{asOf:now-30*H,orders:[order('NVDA',101,'매수',2,bp,'23:41:00','2026-10-29'),order('NVDA',102,'매도',2,sp,'00:12:30','2026-10-29'),order('AMD',103,'매수',1,101,'23:50:00','2026-10-29'),order('AMD',104,'매도',1,102,'00:40:00','2026-10-29')],
   realized:{rows:[r1,r2],reportedTotal:(Number(r1.reportedNet)+0.9).toFixed(4),currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date'}},
  '2026-10-30':{asOf:now-6*H,orders:[order('AAPL',201,'매수',3,ap,'22:35:00','2026-10-30')],realized:{rows:[],reportedTotal:'0',currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date'}}};
 state.sync={...(state.sync||{}),kiwoomBroker:{account:acct,version:1,days,holdings:{asOf:now-H,positions:[{symbol:'AAPL',currency:'USD',quantity:'3',averagePrice:String(ap),currentPrice:String(ap),reportedValue:'300',reportedPnl:'0'}],summary:{currency:'USD',reportedSecuritiesValue:'300'}},lastSync:now-H}};
 const bk=(id,kind,sym,date,broker)=>({schema:5,market:'US',currency:'USD',direction:'long',setup:'키움 자동기록',trigger:'미분류',review:'',entryNote:'',images:[],plans:{},id,name:sym,date,time:'',entries:[],fills:[],funding:[],initialRisk:null,issues:[],
   sync:{source:'kiwoom',account:acct,tradeKey:id,journalKind:kind,feeComplete:true,broker,asOf:now-H}});
 const man={schema:5,market:'US',currency:'USD',id:'man',at:Date.UTC(2026,9,29,14,5),name:'TSLA',direction:'long',date:'2026-10-29',stop:0,initialRisk:null,riskR:1,setup:'미분류',process:'unreviewed',review:'',violations:[],
   entries:[{id:'me',date:'2026-10-29',time:'10:05:00',shares:1,price:P(Date.UTC(2026,9,29,14,5)),fee:0,seq:1}],fills:[{id:'mx',date:'2026-10-29',time:'11:20:00',shares:1,price:P(Date.UTC(2026,9,29,15,20)),fee:0,seq:2}],funding:[],images:[]};
 state.trades=[bk('kj:'+acct+':day:2026-10-29:NVDA','day','NVDA','2026-10-29',r1),bk('kj:'+acct+':day:2026-10-29:AMD','day','AMD','2026-10-29',r2),
  bk('kj:'+acct+':holding::AAPL','holding','AAPL','2026-10-31',{symbol:'AAPL',currency:'USD',quantity:'3',averagePrice:String(ap),currentPrice:String(ap),reportedValue:'300',reportedPnl:'0'}),man].map(normaliseTrade);
 Object.assign(state.settings,{account:10000});await persist();setPage('records');renderAll();
 return {bp,sp,buyTs,sellTs,n:state.trades.length};
};
const GEO=()=>{const box=document.querySelector('#v37Chart'),svg=box&&!box.hidden&&box.querySelector('svg.v37-svg');const msg=box&&box.querySelector('.v37-chart-msg');
 if(!svg)return {svg:false,hidden:!box||box.hidden,msg:msg?msg.textContent:null};
 const a=String(svg.getAttribute('data-v40g')||'').split(',').map(Number);const [W,H,L,T,pw,ph,t0,t1,lo,hi]=a;const r=svg.getBoundingClientRect(),k=r.width/W;
 return {svg:true,left:r.left,top:r.top,k,L,T,pw,ph,W,t0,t1,lo,hi,span:t1-t0,bodies:svg.querySelectorAll('.v37-body').length,mk:svg.querySelectorAll('.v96-mk').length,
  buy:svg.querySelectorAll('.v96-mk.buy').length,sell:svg.querySelectorAll('.v96-mk.sell').length,entryName:/평균 진입/.test(svg.textContent),msg:msg?msg.textContent:null,
  ivOn:(box.querySelector('.v38-ivb.on')||{}).dataset?.v38iv||null,dis1m:!!(box.querySelector('[data-v38iv="1m"]')||{}).disabled,head:(box.querySelector('.v37-chart-head')||{}).textContent||''};};
const over=()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
const dlgOver=()=>{const d=document.getElementById('tradeDialog');if(!d)return false;const r=d.getBoundingClientRect();return r.right>document.documentElement.clientWidth+1||d.scrollWidth>d.clientWidth+1;};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const mk=async(W,mode)=>{const c=await browser.newContext({viewport:{width:W,height:W<500?860:900},deviceScaleFactor:W<500?2:1,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init,mode||'ok');return c;};
 const open=async(c,q,name,login=true)=>{const p=await c.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q+'&v170=0');/* v170: 정규장만은 t170 */
  await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);const s=await p.evaluate(seed,login);await p.waitForTimeout(500);return [p,s];};
 const detail=async(p,id,want='svg')=>{await p.evaluate(id=>openTrade(id),id);
  if(want==='svg')await p.waitForFunction(()=>!!document.querySelector('#v37Chart svg.v37-svg .v37-body'),null,{timeout:20000}).catch(()=>{});
  else await p.waitForFunction(()=>/차트 준비 중/.test((document.querySelector('#v37Chart .v37-chart-msg')||{}).textContent||''),null,{timeout:20000}).catch(()=>{});
  await p.waitForTimeout(900);await p.evaluate(()=>{const b=document.querySelector('#v37Chart');const d=document.getElementById('tradeDialog');if(b&&d&&!b.hidden){const r=b.getBoundingClientRect();d.scrollTop+=r.top-120;}});await p.waitForTimeout(300);};
 const close=p=>p.evaluate(()=>{const d=document.getElementById('tradeDialog');if(d&&d.open)d.close();});
 const NV='kj:0123456789abcdef:day:2026-10-29:NVDA',AMD='kj:0123456789abcdef:day:2026-10-29:AMD',AAPL='kj:0123456789abcdef:holding::AAPL';
 /* (1)~(4) 1440 */
 {const c=await mk(1440);const [p,s]=await open(c,'?journal=us','us1440');const O={seed:s};
  O.on=await p.evaluate(()=>!!window.V164on);
  await detail(p,NV);O.nv=await p.evaluate(GEO);O.dbg=await p.evaluate(id=>{const d=v164Debug(id);return {way:d.way,coin:d.plan&&d.plan.coin,iv:d.plan&&d.plan.iv,open:d.plan&&d.plan.open,marks:d.plan&&d.plan.marks.map(m=>[m.k,m.ts]),st:d.st};},NV);
  O.nvOver=await p.evaluate(over);O.nvDlgOver=await p.evaluate(dlgOver);await p.screenshot({path:path.join(outDir,'t164-nvda-1440.png')}).catch(e=>R.shotErr=e.message);
  /* 봉 버튼 5분 */
  await p.evaluate(()=>{const b=document.querySelector('#v37Chart [data-v38iv="5m"]');if(b)b.click();});await p.waitForTimeout(1200);
  O.iv5=await p.evaluate(id=>({iv:(v164Debug(id).plan||{}).iv,g:(()=>{const s=document.querySelector('#v37Chart svg.v37-svg');return s?s.querySelectorAll('.v37-body').length:0;})()}),NV);
  await p.evaluate(()=>{const b=document.querySelector('#v37Chart [data-v38iv="auto"]');if(b)b.click();});await p.waitForTimeout(1200);
  /* 롱 손익비 상자 */
  await p.evaluate(()=>{const b=document.querySelector('#v37Chart [data-v40mode="rrl"]');if(b)b.click();});await p.waitForTimeout(1500);
  O.rr=await p.evaluate(id=>{const t=state.trades.find(x=>x.id===id);const rr=(t.chartNotes||[]).find(x=>x.kind==='rr');return {mode:V40.mode,btn:!!document.querySelector('#v37Chart [data-v40mode="rrl"]'),toast:(document.getElementById('toast')||{}).textContent||'',has:!!rr,side:rr&&rr.side,px:rr&&rr.px,box:!!document.querySelector('#v37Chart svg [data-v40id="'+(rr&&rr.id)+'"]')};},NV);
  /* 휠 확대 */
  {const g=await p.evaluate(GEO);const x=g.left+(g.L+0.5*g.pw)*g.k,y=g.top+(g.T+0.5*g.ph)*g.k;await p.mouse.move(x,y);await p.mouse.wheel(0,-300);await p.waitForTimeout(500);const g1=await p.evaluate(GEO);O.wheel=Math.round(g1.span/g.span*100)/100;}
  await close(p);
  /* 보유 AAPL */
  await detail(p,AAPL);O.aapl=await p.evaluate(GEO);O.aaplDbg=await p.evaluate(id=>{const d=v164Debug(id);return {open:d.plan&&d.plan.open,marks:d.plan&&d.plan.marks.length};},AAPL);await close(p);
  /* 직접 쓴 TSLA(ET) */
  await detail(p,'man');O.man=await p.evaluate(GEO);O.manDbg=await p.evaluate(()=>{const d=v164Debug('man');return d.plan&&d.plan.marks.map(m=>[m.k,m.ts]);});await close(p);
  /* 봉 없는 AMD → 요청 → 완료 → 다시 그림 */
  await detail(p,AMD,'msg');O.amd0=await p.evaluate(GEO);O.amdReq=await p.evaluate(()=>window.__kw.req.map(r=>[r.p_symbol,r.p_res,r.p_to>r.p_from]));
  await p.screenshot({path:path.join(outDir,'t164-amd-wait-1440.png')}).catch(e=>R.shotErr=e.message);
  await p.evaluate(async()=>{window.__kw.amdReady=true;await v164Poll();});
  await p.waitForFunction(()=>!!document.querySelector('#v37Chart svg.v37-svg .v37-body'),null,{timeout:20000}).catch(()=>{});await p.waitForTimeout(600);
  O.amd1=await p.evaluate(GEO);O.amdSt=await p.evaluate(()=>({poll:window.__kw.poll,done:V164.st.done,inval:V164.st.inval}));await close(p);
  O.kw=await p.evaluate(()=>({hlKW:window.__kw.hlKW,bars:window.__kw.bars>0,status:window.__kw.status>0}));
  R.us1440=O;await c.close();}
 /* 390 */
 {const c=await mk(390);const [p]=await open(c,'?journal=us','us390');const O={};
  await detail(p,NV);O.nv=await p.evaluate(GEO);O.over=await p.evaluate(over);O.dlgOver=await p.evaluate(dlgOver);
  await p.screenshot({path:path.join(outDir,'t164-nvda-390.png')}).catch(e=>R.shotErr=e.message);await close(p);
  await detail(p,AMD,'msg');O.amd=await p.evaluate(GEO);O.overAmd=await p.evaluate(over);R.us390=O;await c.close();}
 /* SQL 미설치 */
 {const c=await mk(1440,'nosql');const [p]=await open(c,'?journal=us','nosql');const O={};await detail(p,NV,'msg');O.g=await p.evaluate(GEO);O.req=await p.evaluate(()=>window.__kw.req.length);R.nosql=O;await c.close();}
 /* 로그인 전 */
 {const c=await mk(1440);const [p]=await open(c,'?journal=us','nologin',false);const O={};await detail(p,NV,'msg');O.g=await p.evaluate(GEO);O.bars=await p.evaluate(()=>window.__kw.bars);R.nologin=O;await c.close();}
 /* ?v164=0 */
 {const c=await mk(1440);const [p]=await open(c,'?journal=us&v164=0','off');const O={};O.on=await p.evaluate(()=>!!window.V164on);await p.evaluate(id=>openTrade(id),NV);await p.waitForTimeout(2500);
  O.g=await p.evaluate(GEO);O.kw=await p.evaluate(()=>({bars:window.__kw.bars,hlKW:window.__kw.hlKW}));O.over=await p.evaluate(over);R.off=O;await c.close();}
 /* HL 일지 회귀 */
 {const c=await mk(1440);const p=await c.newPage();p.on('pageerror',e=>R.errors.push('hl '+e.message));await p.goto(base+'?journal=hyperliquid');await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);
  await p.evaluate(async()=>{const now=Date.now(),a=Math.floor((now-30*36e5)/6e4)*6e4,ev=(id,ts,sh,px,f)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0,seq:ts/1000,...(f?{fillId:f}:{})};};
   state.trades=[normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'hl1',at:a,name:'BTC',direction:'long',date:new Date(a).toISOString().slice(0,10),stop:34.8,initialRisk:0.2,riskR:1,setup:'미분류',leverage:20,marginMode:'isolated',process:'unreviewed',review:'',violations:[],entries:[ev('e',a,1,35)],fills:[ev('x',a+2*36e5,1,35.2,'f1')],funding:[],images:[]})];
   Object.assign(state.settings,{account:1000});await persist();renderAll();});
  await detail(p,'hl1');R.hl={on:await p.evaluate(()=>!!window.V164on),g:await p.evaluate(GEO),kw:await p.evaluate(()=>({hlCandle:window.__kw.hlCandle>0,hlKW:window.__kw.hlKW,bars:window.__kw.bars}))};await c.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

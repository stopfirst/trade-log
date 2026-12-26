/* v165 QA — 미국 주식 차트 '거래 시간 축'(주말·NYSE 휴장일·장 없는 시간 빼기) + 봉 불러오기 속도/캐시.
   시계 12-02 12:00 KST(QA_NOW). 모의 Supabase kw_bars: 평일·휴장일 제외(7/3·9/7·11/26), 분봉은 04:00~20:00 ET 만, 일봉은 거래일 + 가짜 행(11/26 추수감사절·11/28 토요일, 거래량 0·가격 그대로).
   kw_bars 응답 지연 120ms(실제 Supabase 비슷하게).
   (1) 직접 쓴 TSLA: 금 11-20 15:30 ET 진입 → 월 11-23 10:00 ET 청산(주말 낌) — 자동 봉, 봉 사이 빈 칸 없음(최대 간격 ÷ 보통 간격), 마크 실제 시각 그대로·마크 자리 봉 안,
       30분 칸 배움(04:00~20:00 ET), 시간 눈금 글자(v165-ax), 십자선 글자 = 실제 시각, [롱 손익비] 상자 저장 시각 = 실제 진입 시각, 다시 열어도 상자 보임, 휠 확대.
   (2) 같은 거래 일봉: 추수감사절·주말 가짜 봉 없음, 봉 간격 고름, 눈금 날짜가 모두 평일·휴장일 아님.
   (3) 보유 중 AMD(11-25 10:00 ET 진입, 지금까지): 추수감사절·주말 빈 칸 없음, 오른쪽 끝 = 지금.
   (4) 속도: 처음 열기 kw_bars 요청 수·시간, 1시간·일봉 전환(미리 받은 봉 → 요청 0), 새로고침 뒤 다시 열기(IndexedDB → 요청 0). ?v165=0(v164)과 비교.
   (5) ?v165=0 = v164 그대로(주말 빈 칸 있음 = 신고 재현), (6) HL 일지 그대로, (7) 390·1440 넘침 없음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const path=require('path');const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const IV={'1m':6e4,'5m':3e5,'15m':9e5,'1h':36e5,'4h':144e5,'1d':864e5,'1w':6048e5};
 const K=window.__kw={bars:0,barsT:[],status:0,req:[],lat:120};
 const off=t=>t<Date.UTC(2026,10,1,6)?-4*36e5:-5*36e5,HOL=new Set(['2026-07-03','2026-09-07','2026-11-26']);
 const etDate=t=>new Date(t+off(t)).toISOString().slice(0,10),etMin=t=>{const d=new Date(t+off(t));return d.getUTCHours()*60+d.getUTCMinutes();};
 const trading=ds=>{const w=new Date(ds+'T12:00:00Z').getUTCDay();return w>=1&&w<=5&&!HOL.has(ds);};
 const P=t=>100+((Math.floor(t/6e4)*7919)%1000)/100;window.__P=P;
 window.__mock={off,etDate,trading};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}let out;
   if(b.type==='candleSnapshot'){const iv=IV[b.req.interval]||6e4;out=[];
    for(let t=Math.ceil(b.req.startTime/iv)*iv,i=0;t<=Math.min(b.req.endTime,Date.now())&&i<5000;t+=iv,i++){const k=t/iv,o2=35+Math.sin(k/9)*0.3,c=35+Math.sin((k+1)/9)*0.3;out.push({t,T:t+iv-1,s:b.req.coin,i:b.req.interval,o:o2.toFixed(3),c:c.toFixed(3),h:(Math.max(o2,c)+0.03).toFixed(3),l:(Math.min(o2,c)-0.03).toFixed(3),v:'100',n:10});}}
   else if(b.type==='perpDexs')out=[null];else if(b.type==='meta')out={universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]};
   else if(b.type==='metaAndAssetCtxs')out=[{universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]},[{markPx:'2300'}]];
   else if(b.type==='spotMetaAndAssetCtxs')out=[{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]];
   else if(/user|Fills|Funding|OpenOrders|clearinghouse|Abstraction|Role/.test(b.type||''))out=[];else out={};
   await new Promise(r=>setTimeout(r,20));return J(out);}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];
   if(p.startsWith('/rest/v1/rpc/kw_chart_status')){K.status++;await new Promise(r=>setTimeout(r,K.lat));return J({version:1,installed:true,registered:true,collector:true,last_seen_at:new Date(Date.now()-60e3).toISOString(),tz:'America/New_York',pending:0});}
   if(p.startsWith('/rest/v1/rpc/kw_chart_request')){let b={};try{b=JSON.parse(o.body);}catch{}K.req.push(b);return J({ok:true,id:70+K.req.length,dup:false});}
   if(p.startsWith('/rest/v1/kw_chart_req')){K.poll=(K.poll||0)+1;K.pollAt=(K.pollAt||[]);K.pollAt.push(Date.now());const ids=((p.match(/id=in\.\(([^)]*)\)/)||[])[1]||'').split(',').filter(Boolean);return J(ids.map(id=>({id:+id,status:K.metaReady?'done':'taken',bars:K.metaReady?500:null})));}
   if(p.startsWith('/rest/v1/kw_bars')){K.bars++;const t0=performance.now();await new Promise(r=>setTimeout(r,K.lat));const q=new URLSearchParams(p.split('?')[1]);const sym=(q.get('symbol')||'').replace(/^eq\./,''),res=(q.get('res')||'').replace(/^eq\./,'');
    let gt=-Infinity,le=Infinity;for(const x of q.getAll('t')){if(x.startsWith('gt.'))gt=+x.slice(3);if(x.startsWith('lte.'))le=+x.slice(4);}const lim=+(q.get('limit')||1000);K.barsT.push(sym+'|'+res);(K.barsQ=K.barsQ||[]).push(sym+'|'+res+'|'+new Date(Math.max(gt,0)).toISOString().slice(5,16)+'~'+new Date(Math.min(le,Date.now())).toISOString().slice(5,16));
    const out=[],now=Date.now(),hi=Math.min(le,now);if(sym==='META'&&!K.metaReady)return J([]);
    if(res==='1d'){for(let d=Date.UTC(2026,5,1);d<=hi+864e5;d+=864e5){const ds=new Date(d).toISOString().slice(0,10),t=d-off(d+12*36e5);if(t<=gt||t>hi)continue;
      if(trading(ds)){const p0=P(t+14*36e5);out.push({t,o:p0,h:p0+2,l:p0-2,c:P(t+19*36e5),v:1e6,tz:'America/New_York'});}
      else if(ds==='2026-11-26'||ds==='2026-11-28'){const pc=out.length?out.at(-1).c:100;out.push({t,o:pc,h:pc,l:pc,c:pc,v:0,tz:'America/New_York'});}
      if(out.length>=lim)break;}}
    else{const ms=res==='1m'?6e4:36e5;for(let t=Math.floor(gt/ms)*ms+ms;t<=hi;t+=ms){const ds=etDate(t),mn=etMin(t);if(!trading(ds)||mn<240||mn>=1200)continue;
      const p0=P(t);out.push({t,o:p0,h:p0+0.05,l:p0-0.05,c:p0+0.01,v:100,tz:'America/New_York'});if(out.length>=lim)break;}}
    K.busy=(K.busy||0)+(performance.now()-t0);return J(out);}
   return J('[]');}
  if(u.startsWith('https://mainnet.zklighter'))return J('{"code":200}');
  return J('{"message":"nf"}',404);};
};
const login=()=>{const now=Date.now();cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};
 cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(now/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
const seed=async()=>{
 const now=Date.now();cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};
 cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(now/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};
 const P=window.__P,inT=Date.UTC(2026,10,20,20,30),outT=Date.UTC(2026,10,23,15,0),amdT=Date.UTC(2026,10,25,15,0);
 const ip=P(inT),op=P(outT),ap=P(amdT);
 const man=(id,name,ents,fills)=>({schema:5,market:'US',currency:'USD',id,at:ents[0].at,name,direction:'long',date:ents[0].date,stop:0,initialRisk:null,riskR:1,setup:'미분류',process:'unreviewed',review:'',violations:[],
   entries:ents.map((e,i)=>({id:id+'e'+i,date:e.date,time:e.time,shares:10,price:e.px,fee:0,seq:i+1})),fills:fills.map((e,i)=>({id:id+'x'+i,date:e.date,time:e.time,shares:10,price:e.px,fee:0,seq:10+i})),funding:[],images:[]});
 state.trades=[man('tsla','TSLA',[{at:inT,date:'2026-11-20',time:'15:30:00',px:ip}],[{date:'2026-11-23',time:'10:00:00',px:op}]),
  man('amd','AMD',[{at:amdT,date:'2026-11-25',time:'10:00:00',px:ap}],[]),man('meta','META',[{at:inT,date:'2026-11-20',time:'15:30:00',px:ip}],[{date:'2026-11-20',time:'16:30:00',px:op}])].map(normaliseTrade);
 Object.assign(state.settings,{account:10000});await persist();setPage('records');renderAll();return {inT,outT,amdT,ip,op};
};
const GEO=()=>{const box=document.querySelector('#v37Chart'),svg=box&&!box.hidden&&box.querySelector('svg.v37-svg');const msg=box&&box.querySelector('.v37-chart-msg');
 if(!svg)return {svg:false,msg:msg?msg.textContent:null};
 const [W,H,L,T,pw,ph,t0,t1]=String(svg.getAttribute('data-v40g')||'').split(',').map(Number);const r=svg.getBoundingClientRect(),k=r.width/W;
 const xs=[...svg.querySelectorAll('rect.v37-body')].map(e=>+e.getAttribute('x')+(+e.getAttribute('width'))/2).sort((a,b)=>a-b),d=[];for(let i=1;i<xs.length;i++)d.push(xs[i]-xs[i-1]);
 const ds=d.slice().sort((a,b)=>a-b),med=ds.length?ds[Math.floor(ds.length/2)]:0,mx=ds.length?ds.at(-1):0;
 return {svg:true,left:r.left,top:r.top,k,W,L,T,pw,ph,t0,t1,span:t1-t0,bodies:xs.length,gapRatio:med>0?Math.round(mx/med*100)/100:null,
  v165ax:[...svg.querySelectorAll('text.v165-ax')].map(e=>e.textContent),ax:[...svg.querySelectorAll('text.v96-ax[text-anchor="middle"]')].map(e=>e.textContent),
  ivOn:(box.querySelector('.v38-ivb.on')||{}).dataset?.v38iv||null,mk:svg.querySelectorAll('.v96-mk').length};};
const over=()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
const dlgOver=()=>{const d=document.getElementById('tradeDialog');if(!d)return false;const r=d.getBoundingClientRect();return r.right>document.documentElement.clientWidth+1||d.scrollWidth>d.clientWidth+1;};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const mk=async(W)=>{const c=await browser.newContext({viewport:{width:W,height:W<500?860:900},deviceScaleFactor:W<500?2:1,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init);return c;};
 const boot=async(p,q,name)=>{p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q+'&v170=0');/* v170: 정규장만(기본 켬)이 30분 칸을 줄임 → v165 축 검사는 ?v170=0(v170 화면은 t170) */
  await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(300);};
 const detail=async(p,id)=>{const t0=Date.now();await p.evaluate(id=>{window.__kw.bars=0;window.__kw.barsT=[];window.__kw.barsQ=[];openTrade(id);},id);
  await p.waitForFunction(()=>!!document.querySelector('#v37Chart svg.v37-svg .v37-body'),null,{timeout:20000}).catch(()=>{});const ms=Date.now()-t0,paint=await p.evaluate(()=>window.__kw.bars);
  await p.waitForTimeout(1500);await p.evaluate(()=>{const b=document.querySelector('#v37Chart');const d=document.getElementById('tradeDialog');if(b&&d&&!b.hidden){const r=b.getBoundingClientRect();d.scrollTop+=r.top-120;}});await p.waitForTimeout(200);
  return {ms,paint,req:await p.evaluate(()=>window.__kw.bars),q:await p.evaluate(()=>window.__kw.barsQ||[])};};
 const iv=async(p,k)=>{await p.evaluate(()=>{window.__kw.bars=0;});const t0=Date.now();await p.evaluate(k=>{const b=document.querySelector('#v37Chart [data-v38iv="'+k+'"]');if(b)b.click();},k);
  await p.waitForFunction(k=>{const b=document.querySelector('#v37Chart .v38-ivb.on');return b&&b.dataset.v38iv===k&&!!document.querySelector('#v37Chart svg.v37-svg .v37-body');},k,{timeout:15000}).catch(()=>{});const ms=Date.now()-t0;await p.waitForTimeout(800);
  return {ms,req:await p.evaluate(()=>window.__kw.bars)};};
 const close=p=>p.evaluate(()=>{const d=document.getElementById('tradeDialog');if(d&&d.open)d.close();});
 const speed=async(q,tag)=>{const c=await mk(1440);const p=await c.newPage();await boot(p,'?journal=us'+q,tag);const s=await p.evaluate(seed);await p.waitForTimeout(400);
  const O={};O.cold=await detail(p,'tsla');O.coldQ=await p.evaluate(()=>window.__kw.barsT.slice());O.h1=await iv(p,'1h');O.d1=await iv(p,'1d');O.m1=await iv(p,'1m');O.m1dis=await p.evaluate(()=>!!(document.querySelector('#v37Chart [data-v38iv="1m"]')||{}).disabled);
  O.m1g=await p.evaluate(GEO);await iv(p,'auto');await close(p);O.again=await detail(p,'tsla');await close(p);O.amd=await detail(p,'amd');await close(p);
  await p.reload();await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.evaluate(login);await p.waitForTimeout(400);
  O.reload=await detail(p,'tsla');O.g=await p.evaluate(GEO);await close(p);O.st=await p.evaluate(()=>window.V165?{...V165.st}:null);await c.close();return O;};
 const speed2=async(q,tag)=>{const c=await mk(1440);const p=await c.newPage();await boot(p,'?journal=us'+q,tag);await p.evaluate(seed);await p.evaluate(()=>localStorage.setItem('tj.v38.chartIv','15m'));await p.waitForTimeout(400);
  const O={};O.m15=await detail(p,'tsla');O.m15g=await p.evaluate(GEO);
  /* 왼쪽으로 끌기(가로 휠 2번) */
  await p.evaluate(()=>{window.__kw.bars=0;window.__kw.barsQ=[];});const g=O.m15g;const x=g.left+(g.L+0.5*g.pw)*g.k,y=g.top+(g.T+0.5*g.ph)*g.k;await p.mouse.move(x,y);
  for(let i=0;i<2;i++){await p.mouse.wheel(-400,0);await p.waitForTimeout(500);}await p.waitForTimeout(1200);O.pan={req:await p.evaluate(()=>window.__kw.bars),q:await p.evaluate(()=>window.__kw.barsQ)};await c.close();return O;};
 /* (4) 속도: v164 먼저 */
 R.speedOff=await speed('&v165=0','speedOff');R.speedOn=await speed('','speedOn');R.speed15Off=await speed2('&v165=0','s15off');R.speed15On=await speed2('','s15on');
 /* (1)(2)(3) 1440 */
 {const c=await mk(1440);const p=await c.newPage();await boot(p,'?journal=us','us1440');const s=await p.evaluate(seed);await p.waitForTimeout(400);const O={seed:s};
  O.on=await p.evaluate(()=>({v164:!!window.V164on,v165:!!window.V165on,ver:APP_VER}));
  await detail(p,'tsla');O.a=await p.evaluate(GEO);await p.screenshot({path:path.join(outDir,'t165-tsla-auto-1440.png')}).catch(()=>{});
  O.aDbg=await p.evaluate(()=>{const d=v164Debug('tsla'),t=state.trades.find(x=>x.id==='tsla'),pl=v37ChartPlan(t),C=V37_CHART.get(pl.key),K=(C&&C.K)||[];
   const inBar=m=>{const s=Math.floor(m.ts/pl.ivMs)*pl.ivMs,k=K.find(x=>x.t===s);return !!k&&n(m.e.price)>=k.l-1e-9&&n(m.e.price)<=k.h+1e-9;};
   return {iv:d.plan.iv,mode:d.plan.v165m,marks:d.plan.marks.map(m=>[m.k,m.ts]),inBar:pl.marks.map(inBar),inView:pl.marks.every(m=>m.ts>=pl.start&&m.ts<=pl.end),
    kst:pl.marks.map(m=>v165Kst(m.ts,true)===v37Kst(m.rts,true)),mask:v165Debug().mask};});
  /* 십자선 글자 */
  {const g=O.a;const x=g.left+(g.L+0.5*g.pw)*g.k,y=g.top+(g.T+0.5*g.ph)*g.k;await p.evaluate(()=>{V40.mode='hline';});await p.mouse.move(x-3,y);await p.waitForTimeout(150);await p.mouse.move(x,y);await p.waitForTimeout(250);
   O.xh=await p.evaluate(([cx])=>{const el=document.querySelector('#v37Chart .v45-xh');const tx=el?[...el.querySelectorAll('text')].map(e=>e.textContent):[];const svg=document.querySelector('#v37Chart svg.v37-svg'),g=v43G(svg),r=svg.getBoundingClientRect();
    const sx=(cx-r.left)*g.W/r.width,ts=g.t0+(sx-g.L)/g.pw*(g.t1-g.t0),S=V165.sym.get('TSLA'),real=v165R(S,'i',ts);
    return {has:[-2,-1,0,1,2].some(d=>tx.includes(v37Kst(real+d*6e4,true))),realOpen:window.__mock.trading(window.__mock.etDate(real)),tx};},[x]);
   await p.evaluate(()=>{V40.mode='view';});await p.mouse.move(5,5);}
  /* 롱 손익비 */
  await p.evaluate(()=>{const b=document.querySelector('#v37Chart [data-v40mode="rrl"]');if(b)b.click();});await p.waitForTimeout(1500);
  O.rr=await p.evaluate(s=>{const t=state.trades.find(x=>x.id==='tsla');const rr=(t.chartNotes||[]).find(x=>x.kind==='rr');const vis=v40Notes(t).find(x=>x.kind==='rr');
   return {has:!!rr,tsReal:rr?Math.abs(rr.ts-s.inT)<1000:null,visV:vis?vis.ts!==rr.ts:null,box:!!document.querySelector('#v37Chart svg [data-v40id="'+(rr&&rr.id)+'"]')};},s);
  await close(p);await detail(p,'tsla');O.rr2=await p.evaluate(()=>{const t=state.trades.find(x=>x.id==='tsla');const rr=(t.chartNotes||[]).find(x=>x.kind==='rr');return !!document.querySelector('#v37Chart svg [data-v40id="'+(rr&&rr.id)+'"]');});
  /* 휠 */
  {const g=await p.evaluate(GEO);const x=g.left+(g.L+0.5*g.pw)*g.k,y=g.top+(g.T+0.5*g.ph)*g.k;await p.mouse.move(x,y);await p.mouse.wheel(0,-300);await p.waitForTimeout(700);const g1=await p.evaluate(GEO);O.wheel=Math.round(g1.span/g.span*100)/100;O.wheelBodies=g1.bodies;
   await p.mouse.wheel(0,600);await p.waitForTimeout(700);}
  O.over=await p.evaluate(over);O.dlgOver=await p.evaluate(dlgOver);
  /* (2) 일봉 */
  await iv(p,'1d');O.d=await p.evaluate(GEO);await p.screenshot({path:path.join(outDir,'t165-tsla-1d-1440.png')}).catch(()=>{});
  O.dDbg=await p.evaluate(()=>{const t=state.trades.find(x=>x.id==='tsla'),pl=v37ChartPlan(t),C=V37_CHART.get(pl.key),K=(C&&C.K)||[],S=V165.sym.get('TSLA'),M=window.__mock;
   const days=K.map(k=>M.etDate(v165R(S,'d',k.t)+12*36e5));return {mode:pl.v165m,n:K.length,bad:days.filter(d=>!M.trading(d)),fake:V165.st.fake>0,
    labOk:[...document.querySelectorAll('#v37Chart text.v165-ax')].map(e=>e.textContent).filter(x=>/^\d\d\/\d\d$/.test(x)).every(x=>M.trading('2026-'+x.replace('/','-')))};});
  await iv(p,'auto');await close(p);
  /* (3) 보유 중 AMD */
  await detail(p,'amd');O.amd=await p.evaluate(GEO);O.amdDbg=await p.evaluate(()=>{const t=state.trades.find(x=>x.id==='amd'),pl=v37ChartPlan(t),S=V165.sym.get('AMD');
   return {open:pl.open,iv:pl.iv,mode:pl.v165m,endNow:Math.abs(pl.end-v165V(S,pl.v165m,Date.now()))<pl.ivMs};});
  await p.screenshot({path:path.join(outDir,'t165-amd-1440.png')}).catch(()=>{});await close(p);
  /* (8) 봉 없는 META → 수집기 요청 → 완료(모의) 뒤 다시 그리기까지 */
  await p.evaluate(()=>openTrade('meta'));await p.waitForFunction(()=>/차트 준비 중/.test((document.querySelector('#v37Chart .v37-chart-msg')||{}).textContent||''),null,{timeout:15000}).catch(()=>{});
  O.metaReq=await p.evaluate(()=>window.__kw.req.filter(r=>r.p_symbol==='META').length);const tr=Date.now();await p.evaluate(()=>{window.__kw.metaReady=true;});
  await p.waitForFunction(()=>!!document.querySelector('#v37Chart svg.v37-svg .v37-body'),null,{timeout:25000}).catch(()=>{});O.metaWait=Date.now()-tr;O.meta=await p.evaluate(GEO);await close(p);
  R.us1440=O;await c.close();}
 /* 390 */
 {const c=await mk(390);const p=await c.newPage();await boot(p,'?journal=us','us390');await p.evaluate(seed);await p.waitForTimeout(400);const O={};
  await detail(p,'tsla');O.g=await p.evaluate(GEO);O.over=await p.evaluate(over);O.dlgOver=await p.evaluate(dlgOver);await p.screenshot({path:path.join(outDir,'t165-tsla-390.png')}).catch(()=>{});
  await iv(p,'1d');O.d=await p.evaluate(GEO);O.overD=await p.evaluate(over);R.us390=O;await c.close();}
 /* (5) ?v165=0 */
 {const c=await mk(1440);const p=await c.newPage();await boot(p,'?journal=us&v165=0','off');await p.evaluate(seed);await p.waitForTimeout(400);const O={};
  O.on=await p.evaluate(()=>({v164:!!window.V164on,v165:!!window.V165on}));await detail(p,'tsla');O.g=await p.evaluate(GEO);
  O.marks=await p.evaluate(()=>v164Debug('tsla').plan.marks.map(m=>[m.k,m.ts]));await iv(p,'1d');O.d=await p.evaluate(GEO);R.off=O;await c.close();}
 /* (6) HL */
 {const c=await mk(1440);const p=await c.newPage();await boot(p,'?journal=hyperliquid','hl');
  await p.evaluate(async()=>{const now=Date.now(),a=Math.floor((now-30*36e5)/6e4)*6e4,ev=(id,ts,sh,px,f)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0,seq:ts/1000,...(f?{fillId:f}:{})};};
   state.trades=[normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'hl1',at:a,name:'BTC',direction:'long',date:new Date(a).toISOString().slice(0,10),stop:34.8,initialRisk:0.2,riskR:1,setup:'미분류',leverage:20,marginMode:'isolated',process:'unreviewed',review:'',violations:[],entries:[ev('e',a,1,35)],fills:[ev('x',a+2*36e5,1,35.2,'f1')],funding:[],images:[]})];
   Object.assign(state.settings,{account:1000});await persist();renderAll();});
  await detail(p,'hl1');const g=await p.evaluate(GEO);R.hl={on:await p.evaluate(()=>!!window.V165on),svg:g.svg,v165ax:g.v165ax.length,ax:g.ax.length>0,bars:await p.evaluate(()=>window.__kw.bars)};await c.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

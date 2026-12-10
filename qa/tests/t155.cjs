/* v155 QA — 폰 차트 터치(CDP Input.dispatchTouchEvent). 모의 HL 봉, 시계 10-31 12:00 KST. 390·412(DPR 2, 터치) + 1440 마우스 회귀 + ?v155=0.
   핀치 벌리기(가로 시간 확대, 두 손가락 중심 시각 고정)·세로로 흔들린 핀치·오므리기, 핀치 중 상세 스크롤·페이지 확대 없음, 한 손가락 가로 끌기 = 이동,
   자동 배율 세로 스와이프 = 상세 스크롤(차트 보기 그대로), 가격축 위로 끌기 = 세로 확대(스크롤 없음) → 수동 배율(touch-action none)에서 한 손가락 = 상하좌우,
   축 두 번 탭 = 자동 배율, 빈 곳 두 번 탭 = 처음 화면, 길게 누르기 = 십자선 유지, 평균 진입선 = data-v40g 좌표, 안내 문구. */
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


const GEO=()=>{const box=document.querySelector('#v37Chart'),svg=box&&box.querySelector('svg.v37-svg');if(!svg)return null;const a=svg.getAttribute('data-v40g').split(',').map(Number);const [W,H,L,T,pw,ph,t0,t1,lo,hi]=a;const r=svg.getBoundingClientRect(),k=r.width/W;
 const t=state.trades.find(x=>x.id===box.dataset.trade);const e=svg.querySelector('line.v37-line.entry'),avg=v43Avg(t),ey=e?+e.getAttribute('y1'):NaN,gy=T+(hi-avg)/(hi-lo)*ph;
 const d=document.getElementById('tradeDialog');const D=v155Debug?v155Debug():{};
 return {left:r.left,top:r.top,k,L,T,pw,ph,W,t0,t1,lo,hi,span:t1-t0,entryDy:Math.round(Math.abs(ey-gy)*100)/100,man:box.classList.contains('v155-man'),ta:getComputedStyle(svg).touchAction,
  hint:(box.querySelector('.v40-hint')||{}).textContent||'',dsc:d?d.scrollTop:0,wsc:scrollY,vv:window.visualViewport?visualViewport.scale:1,yz:D.yz,yoff:(()=>{try{const p=v37ChartPlan(t);return V48Y.get(v44Key(t,p))||0;}catch{return null;}})(),
  xh:!!(V96.touch&&V96.touch.locked),st:D.st,on:D.on};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const mk=async(W)=>{const c=await browser.newContext({viewport:{width:W,height:W<500?860:900},deviceScaleFactor:W<500?2:1,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init,40);return c;};
 const open=async(c,q,name)=>{const p=await c.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q);
  await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);await p.evaluate(seed);await p.waitForTimeout(700);return p;};
 const detail=async(p,id)=>{await p.evaluate(id=>openTrade(id),id);await p.waitForFunction(()=>!!document.querySelector('#v37Chart svg.v37-svg .v37-body'),null,{timeout:20000}).catch(()=>{});await p.waitForTimeout(700);
  await p.evaluate(()=>{const b=document.querySelector('#v37Chart svg.v37-svg');const d=document.getElementById('tradeDialog');if(b&&d){const r=b.getBoundingClientRect();d.scrollTop+=r.top-120;}});await p.waitForTimeout(400);};
 const W8=ms=>new Promise(r=>setTimeout(r,ms));
 /* 터치 도우미(CDP) */
 const T=async(p)=>{const s=await p.context().newCDPSession(p);const tp=(pts)=>pts.map((q,i)=>({x:q[0],y:q[1],id:i,radiusX:4,radiusY:4,force:1}));
  const ev=(type,pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:tp(pts)});
  return {
   async gesture(from,to,steps=8,hold=0){await ev('touchStart',from);if(hold)await W8(hold);for(let i=1;i<=steps;i++){const f=i/steps;await ev('touchMove',from.map((a,j)=>[a[0]+(to[j][0]-a[0])*f,a[1]+(to[j][1]-a[1])*f]));await W8(16);}await ev('touchEnd',[]);await W8(250);},
   async tap(x,y){await ev('touchStart',[[x,y]]);await W8(40);await ev('touchEnd',[]);},
   async dtap(x,y){await this.tap(x,y);await W8(120);await this.tap(x,y);await W8(400);},
   async press(x,y,ms){await ev('touchStart',[[x,y]]);await W8(ms);await ev('touchEnd',[]);await W8(300);}};};
 const pt=(g,fx,fy)=>[g.left+(g.L+fx*g.pw)*g.k,g.top+(g.T+fy*g.ph)*g.k];
 const ax=(g,fy)=>[g.left+(g.L+g.pw+Math.min(24,(g.W-g.L-g.pw)/2))*g.k,g.top+(g.T+fy*g.ph)*g.k];
 for(const W of [390,412]){const c=await mk(W);const p=await open(c,'?journal=hyperliquid','H'+W);await detail(p,'win');const t=await T(p);const O={};
  let g=await p.evaluate(GEO);O.g0={span:g.span,hint:g.hint,man:g.man,ta:g.ta,on:g.on};
  /* 1) 핀치 벌리기: 중심 시각 고정 */
  const cx=0.4,c0=pt(g,cx,0.5),tc=g.t0+cx*g.span;
  await t.gesture([[c0[0]-40,c0[1]],[c0[0]+40,c0[1]]],[[c0[0]-100,c0[1]],[c0[0]+100,c0[1]]]);await p.waitForTimeout(300);
  let g1=await p.evaluate(GEO);O.pinchOut={ratio:Math.round(g1.span/g.span*100)/100,anchorErr:Math.round(Math.abs((g1.t0+cx*g1.span)-tc)/g.span*1000)/1000,dsc:g1.dsc-g.dsc,wsc:g1.wsc-g.wsc,vv:g1.vv,entryDy:g1.entryDy,pinch:g1.st.pinch};
  await p.screenshot({path:path.join(outDir,'t155-pinch-'+W+'.png')}).catch(e=>R.shotErr=e.message);
  /* 2) 세로로 흔들리며 오므리기 + 중심 이동 */
  g=g1;const c1=pt(g,0.5,0.4);
  await t.gesture([[c1[0]-100,c1[1]],[c1[0]+100,c1[1]+10]],[[c1[0]-50,c1[1]+60],[c1[0]+50,c1[1]+75]]);
  let g2=await p.evaluate(GEO);O.pinchIn={ratio:Math.round(g2.span/g.span*100)/100,dsc:g2.dsc-g.dsc,wsc:g2.wsc-g.wsc,vv:g2.vv,entryDy:g2.entryDy};
  /* 3) 한 손가락 가로 끌기 = 이동 */
  g=g2;const a1=pt(g,0.6,0.5);await t.gesture([[a1[0],a1[1]]],[[a1[0]-90,a1[1]+4]],8);
  let g3=await p.evaluate(GEO);O.pan={moved:Math.round((g3.t0-g.t0)/g.span*100)/100,same:Math.abs(g3.span-g.span)<1,dsc:g3.dsc-g.dsc};
  /* 4) 자동 배율 세로 스와이프 = 상세 스크롤 */
  g=g3;const a2=pt(g,0.5,0.7);await t.gesture([[a2[0],a2[1]]],[[a2[0]+3,a2[1]-160]],10);await p.waitForTimeout(400);
  let g4=await p.evaluate(GEO);O.vswipe={dsc:Math.round(g4.dsc-g.dsc),view:g4.t0===g.t0&&g4.span===g.span,yz:g4.yz,yoff:g4.yoff};
  await p.evaluate(()=>{const b=document.querySelector('#v37Chart svg.v37-svg');const d=document.getElementById('tradeDialog');const r=b.getBoundingClientRect();d.scrollTop+=r.top-120;});await p.waitForTimeout(300);
  /* 5) 가격축 위로 끌기 = 세로 확대 · 스크롤 없음 */
  g=await p.evaluate(GEO);const y0=ax(g,0.75);await t.gesture([[y0[0],y0[1]]],[[y0[0],y0[1]-90]],8);
  let g5=await p.evaluate(GEO);O.axis={yz:Math.round(g5.yz*1000)/1000,dsc:g5.dsc-g.dsc,man:g5.man,ta:g5.ta,hint:g5.hint,entryDy:g5.entryDy};
  await p.screenshot({path:path.join(outDir,'t155-axis-'+W+'.png')}).catch(e=>R.shotErr=e.message);
  /* 6) 수동 배율: 한 손가락 = 상하좌우 */
  g=g5;const a3=pt(g,0.5,0.5);await t.gesture([[a3[0],a3[1]]],[[a3[0]-40,a3[1]+70]],8);
  let g6=await p.evaluate(GEO);O.man={yoff:Math.round(g6.yoff*1000)/1000,x:g6.t0!==g.t0,dsc:g6.dsc-g.dsc,entryDy:g6.entryDy};
  /* 7) 축 두 번 탭 = 자동 배율 */
  g=g6;const y1=ax(g,0.5);await t.dtap(y1[0],y1[1]);let g7=await p.evaluate(GEO);O.axisDtap={yz:g7.yz,yoff:Math.round(g7.yoff*1000)/1000};
  /* 8) 빈 곳 두 번 탭 = 처음 화면 */
  const a4=pt(g7,0.3,0.3);await t.dtap(a4[0],a4[1]);let g8=await p.evaluate(GEO);O.dtap={span:g8.span===O.g0.span,yz:g8.yz,yoff:g8.yoff,man:g8.man,ta:g8.ta,dt:g8.st.dtap};
  /* 9) 길게 누르기 = 십자선 유지 */
  const a5=pt(g8,0.5,0.5);await t.press(a5[0],a5[1],700);O.xh=await p.evaluate(()=>({lock:!!(V96.touch&&V96.touch.locked),xh:!!document.querySelector('#v37Chart .v96-xh:not([hidden])')||!!V96.xh}));
  O.over=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
  R['w'+W]=O;await c.close();}
 /* 1440 마우스 회귀: 휠 확대·가격축 끌기·안내 문구 */
 {const c=await mk(1440);const p=await open(c,'?journal=hyperliquid','H1440');await detail(p,'part');let g=await p.evaluate(GEO);const O={hint:g.hint,on:g.on};
  const m=pt(g,0.5,0.5);await p.mouse.move(m[0],m[1]);await p.mouse.wheel(0,-300);await p.waitForTimeout(400);let g1=await p.evaluate(GEO);O.wheel=Math.round(g1.span/g.span*100)/100;
  const y0=ax(g1,0.7);await p.mouse.move(y0[0],y0[1]);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(y0[0],y0[1]-i*12);await W8(20);}await p.mouse.up();await p.waitForTimeout(300);
  let g2=await p.evaluate(GEO);O.axis=Math.round(g2.yz*1000)/1000;O.man=g2.man;O.entryDy=g2.entryDy;O.over=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);R.w1440=O;await c.close();}
 /* ?v155=0 */
 {const c=await mk(390);const p=await open(c,'?journal=hyperliquid&v155=0','off');await detail(p,'part');const g=await p.evaluate(GEO);R.off={on:g.on,hint:g.hint,ta:g.ta};await c.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

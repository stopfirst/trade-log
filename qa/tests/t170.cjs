/* v170 QA — 미국 주식 차트 '정규장만'(기본 켬): 분봉·60분봉 09:30–16:00 ET 밖 봉 숨김·축에서 뺌(t165 모의 kw_bars: 04:00~20:00 ET), 60분봉 09:00 봉 → 09:30 자리, 일봉 그대로,
   장외 체결(08:00 매수·17:00 매도) 마크 숨기지 않고 '장외' 글자·풍선 실제 시각, 스위치 36px↑·기기 기억(새로고침 유지)·끄면 전체, 차트 메모 실제 시각 그대로,
   360/390/412/1440 넘침 없음, ?v170=0 = v169, HL 영향 없음. 시계 12-02 12:00 KST(QA_NOW). */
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
  man('amd','AMD',[{at:amdT,date:'2026-11-25',time:'10:00:00',px:ap}],[]),man('pre','NVDA',[{at:Date.UTC(2026,10,20,13,0),date:'2026-11-20',time:'08:00:00',px:P(Date.UTC(2026,10,20,13,0))}],[{date:'2026-11-20',time:'17:00:00',px:P(Date.UTC(2026,10,20,22,0))}])].map(normaliseTrade);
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

const ETM=()=>{/* 그려진 봉들의 실제 미국 동부 분(0~1439) */const box=$('v37Chart');const t=state.trades.find(x=>x.id===box.dataset.trade),pl=v37ChartPlan(t),C=V37_CHART.get(pl.key),K=(C&&C.K)||[],S=V165.sym.get(v164Sym(t));
 const M=window.__mock;return {mode:pl.v165m,iv:pl.iv,n:K.length,min:K.map(k=>{const r=v165R(S,pl.v165m,k.t);const d=new Date(r+M.off(r));return d.getUTCHours()*60+d.getUTCMinutes();})};};
const BTN=()=>{const b=document.querySelector('#v37Chart [data-v170rth]');if(!b)return null;const r=b.getBoundingClientRect();return {txt:b.textContent,on:b.getAttribute('aria-pressed'),h:Math.round(r.height),w:Math.round(r.width),vis:r.width>0};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const mk=async(W)=>{const c=await browser.newContext({viewport:{width:W,height:W<500?860:900},deviceScaleFactor:W<500?2:1,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init);return c;};
 const boot=async(p,q,name)=>{p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(300);};
 const detail=async(p,id)=>{await p.evaluate(id=>openTrade(id),id);await p.waitForFunction(()=>!!document.querySelector('#v37Chart svg.v37-svg .v37-body'),null,{timeout:20000}).catch(()=>{});await p.waitForTimeout(1800);
  await p.evaluate(()=>{const b=document.querySelector('#v37Chart');const d=document.getElementById('tradeDialog');if(b&&d&&!b.hidden){const r=b.getBoundingClientRect();d.scrollTop+=r.top-120;}});await p.waitForTimeout(200);};
 const iv=async(p,k)=>{await p.evaluate(k=>{const b=document.querySelector('#v37Chart [data-v38iv="'+k+'"]');if(b)b.click();},k);await p.waitForFunction(k=>{const b=document.querySelector('#v37Chart .v38-ivb.on[data-v38iv]');return b&&b.dataset.v38iv===k&&!!document.querySelector('#v37Chart svg.v37-svg .v37-body');},k,{timeout:15000}).catch(()=>{});await p.waitForTimeout(1200);};
 const close=p=>p.evaluate(()=>{const d=document.getElementById('tradeDialog');if(d&&d.open)d.close();});
 const tap=async(p,W)=>{const b=await p.evaluate(()=>{const e=document.querySelector('#v37Chart [data-v170rth]');if(!e)return null;e.scrollIntoView({block:'center',inline:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});if(!b)return false;
  if(W<500)await p.touchscreen.tap(b.x,b.y);else await p.mouse.click(b.x,b.y);await p.waitForTimeout(1800);return true;};
 {const c=await mk(1440);const p=await c.newPage();await boot(p,'?journal=us&v193us=0','w1440');await p.evaluate(seed);await p.waitForTimeout(400);const O={};
  await detail(p,'tsla');O.a=await p.evaluate(GEO);O.am=await p.evaluate(ETM);O.btn=await p.evaluate(BTN);O.dbg=await p.evaluate(()=>v170Debug());
  await p.screenshot({path:path.join(outDir,'t170-tsla-rth-1440.png')}).catch(()=>{});
  await iv(p,'1h');O.h=await p.evaluate(ETM);O.hg=await p.evaluate(GEO);
  await iv(p,'1d');O.d=await p.evaluate(ETM);O.dg=await p.evaluate(GEO);await iv(p,'auto');await close(p);
  /* 장외 체결 거래 */
  await p.evaluate(async()=>{const t=state.trades.find(x=>x.id==='pre');t.chartNotes=[{id:'m1',kind:'note',ts:Date.UTC(2026,10,20,13,5),px:100,text:'장 전 메모',at:1}];touch(t);await persist();});
  await detail(p,'pre');O.preG=await p.evaluate(GEO);O.pre=await p.evaluate(()=>{const svg=document.querySelector('#v37Chart svg.v37-svg');if(!svg)return {svg:false};const off=[...svg.querySelectorAll('.v96-mk.v170-off')];
   return {mk:svg.querySelectorAll('.v96-mk').length,off:off.length,lab:[...svg.querySelectorAll('text.v170-offt')].map(e=>e.textContent),tip:off.map(e=>/정규장 밖 체결/.test(e.dataset.v96tip)&&/ET/.test(e.dataset.v96tip)),bodies:svg.querySelectorAll('.v37-body').length};});
  O.preM=await p.evaluate(ETM);await p.screenshot({path:path.join(outDir,'t170-pre-rth-1440.png')}).catch(()=>{});
  /* 끄기 → 전체(장외 봉 보임, 장외 표시 없음) */
  O.tapOff=await tap(p,1440);O.offBtn=await p.evaluate(BTN);O.offM=await p.evaluate(ETM);O.offLs=await p.evaluate(()=>localStorage.getItem('tj.v170.rth'));
  O.offLab=await p.evaluate(()=>document.querySelectorAll('#v37Chart text.v170-offt').length);await p.screenshot({path:path.join(outDir,'t170-pre-all-1440.png')}).catch(()=>{});
  await close(p);await p.reload();await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.evaluate(login);await p.waitForTimeout(400);
  await detail(p,'pre');O.reloadBtn=await p.evaluate(BTN);O.reloadM=await p.evaluate(ETM);
  O.tapOn=await tap(p,1440);O.onBtn=await p.evaluate(BTN);O.onM=await p.evaluate(ETM);
  O.note=await p.evaluate(()=>{const t=state.trades.find(x=>x.id==='pre');return (t.chartNotes||[]).map(x=>[x.id,x.ts]);});
  O.over=await p.evaluate(over);O.dlgOver=await p.evaluate(dlgOver);R.w1440=O;await c.close();}
 if(process.env.T170_ONLY){console.log(JSON.stringify(R));await browser.close();srv.close();return;}
 for(const W of [360,390,412]){const c=await mk(W);const p=await c.newPage();await boot(p,'?journal=us&v193us=0','w'+W);await p.evaluate(seed);await p.waitForTimeout(400);const O={};
  await detail(p,'pre');O.btn=await p.evaluate(BTN);O.m=await p.evaluate(ETM);O.over=await p.evaluate(over);O.dlgOver=await p.evaluate(dlgOver);
  if(W===390){await p.screenshot({path:path.join(outDir,'t170-pre-390.png')}).catch(()=>{});O.tapOff=await tap(p,W);O.offBtn=await p.evaluate(BTN);O.overOff=await p.evaluate(over);}
  R['w'+W]=O;await c.close();}
 {const c=await mk(1440);const p=await c.newPage();await boot(p,'?journal=us&v170=0','off');await p.evaluate(seed);await p.waitForTimeout(400);const O={};
  await detail(p,'pre');O.btn=await p.evaluate(BTN);O.m=await p.evaluate(ETM);O.lab=await p.evaluate(()=>document.querySelectorAll('#v37Chart text.v170-offt').length);O.mask=await p.evaluate(()=>v165Debug().mask);R.off=O;await c.close();}
 {const c=await mk(390);const p=await c.newPage();await boot(p,'?journal=hyperliquid','hl');R.hl=await p.evaluate(()=>({on:window.V170.on}));await c.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

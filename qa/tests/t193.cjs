/* v189 QA — 국내(나무) 일지 거래 상세 캔들 차트: chart-viewer Worker 1차 + CNBC 백업. 모의만(Supabase nh_*, Worker, CNBC), 외부 연결 없음, CSP 그대로.
   시계 QA_NOW = 2026-12-30(수) 14:00 KST(장중). 모의 가격 P(t) = 70,000 + 10 × (09:00 KST 부터 분) — 분마다 10원 오름, 봉 고저 ±5 → 체결가가 닿는 1분봉은 하나.
   거래(나무 스냅샷, 체결 시각 없음): 12/29 삼성전자(005930·거래소) 10:30 가격 70,900 매수 → 13:15 가격 72,550 매도 · 12/29 에코프로비엠(247540·코스닥) ·
     12/29 196170(시장 칸 없음, CNBC 에 없음) · 11/10 SK하이닉스(000660·거래소, 36세션 전).
   (1) Worker 정상: 삼성 상세 → 캔들, 소스 '실시간', Worker 1건(&src=journal·credentials include), 마크 = 체결가 닿은 봉(10:30·13:15 KST) 안, 눈금 KST, 축에 밤·주말 빈 칸 없음
       다시 열기(60초 안) 요청 0 · 새로고침 뒤 다시 열기(IndexedDB, 끝난 세션) 요청 0 · 하이닉스(36세션 전) = 1분·5분 버튼 비활성, 자동 = 15분 이상, Worker 1건.
   (2) Worker CORS 실패 → CNBC: 소스 '20분 지연 · 코스피만' + 차트 뷰어 링크, 분봉 시각 −20분(09:00 봉 = P(09:00), 08:59 동시호가 봉 없음), Worker 10분 쉼 →
       코스닥 상세: Worker 0·CNBC 0 · '차트 소스 없음' · 196170: CNBC 'Security Master not found' → '차트 소스 없음'.
   (3) 302(로그인)·403·429·500 → 모두 CNBC 로 바뀜.  (4) 유량: 같은 상세에서 옛 구간 6번 동시 요청 → Worker ≤3, 동시 1, 시작 간격 ≥1.1초.
   (5) ?v189=0 = 국내 차트 없음(v188 그대로) · 미국 일지 V189 꺼짐 · 390px 넘침 없음 · CSP 위반 0. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const KST=9*36e5,DAY=864e5,HOL=new Set(['2026-12-25','2026-12-31']);
 const ymd=t=>new Date(t+KST).toISOString().slice(0,10),mos=t=>{const x=(t+KST)%DAY;return x/6e4-540;};
 const open=ds=>{const w=new Date(ds+'T12:00:00Z').getUTCDay();return w>=1&&w<=5&&!HOL.has(ds);};
 const P=t=>70000+10*Math.floor(mos(t));window.__P=P;
 const L=window.__qa={w:[],c:[],wIn:0,wMax:0,wStarts:[],snap:0};
 const BASE={'1m':6e4,'5m':3e5,'15m':9e5,'30m':18e5,'1H':36e5,'1D':DAY};
 const bars=(tf,hi,n,lo)=>{/* hi 이전(미만) 정규장 봉을 최신부터 n 개 */const b=BASE[tf],out=[];let D=Math.floor((hi+KST)/DAY);
  for(let i=0;i<3000&&out.length<n;i++,D--){const ds=new Date(D*DAY).toISOString().slice(0,10);if(!open(ds))continue;const d0=D*DAY-KST;
   if(tf==='1D'){if(d0+15.5*36e5<=hi||d0<hi)out.push({timestamp:d0,open:P(d0+9*36e5),high:P(d0+15.5*36e5-6e4)+5,low:P(d0+9*36e5)-5,close:P(d0+15.5*36e5-6e4),volume:1e6});continue;}
   for(let t=d0+9*36e5+Math.floor((6.5*36e5-1)/b)*b;t>=d0+9*36e5&&out.length<n;t-=b){if(t>=hi)continue;if(lo!=null&&t<lo)break;const e=Math.min(t+b,hi,d0+15.5*36e5)-6e4;
    out.push({timestamp:t,open:P(t),high:Math.max(P(t),P(e))+5,low:Math.min(P(t),P(e))-5,close:P(e),volume:100});}
   if(tf!=='1D'&&tf==='1m'&&d0+15.5*36e5<hi&&out.length<n)out.splice(out.length,0);}
  return out.reverse();};
 window.__bars=bars;
 const A='0123456789abcdef',mk=(D,orders,rows)=>({version:1,journalVersion:1,source:'namuh',executionImport:false,account:A,orderDate:D,asOf:Date.parse('2026-12-30T13:00:00+09:00'),collector:'1.1.3',
  orders:orders.map(([id,sym,name,side,q,px,mkt])=>({key:D+':'+sym+':'+id,orderDate:D,orderId:id,symbol:sym,name,side,currency:'KRW',orderQuantity:String(q),reportedQuantity:String(q),reportedPrice:String(px),remaining:'0',status:'체결',reportedTime:null,granularity:'order_snapshot',fee:null,executionId:null,executionDate:null,timeZone:null,venue:'KRX',market:mkt})),
  realized:{rows:rows.map(([sym,name,q,b,s,net])=>({date:D,symbol:sym,name,currency:'KRW',quantity:String(q),averageBuyPrice:String(b),averageSellPrice:String(s),reportedNet:String(net),commission:'100',tax:'200',market:'KOSPI',taxEstimated:false,feeEstimated:false,netComputed:false})),reportedTotal:String(rows.reduce((a,r)=>a+r[5],0)),currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date'},
  positions:[],summary:{currency:'KRW',reportedSecuritiesValue:'0',netAsset:'10000000',totalAsset:'10000000',cash:{apiId:'balance',currency:'KRW',d0:'10000000',d1:'10000000',d2:'10000000',withdrawable:'9000000',loan:'0',unpaid:'0'}},warnings:[]});
 const SN=[mk('2026-11-10',[['0000000301','000660','SK하이닉스','매수',2,70500,'거래소'],['0000000302','000660','SK하이닉스','매도',2,72000,'거래소']],[['000660','SK하이닉스',2,70500,72000,2700]]),
  mk('2026-12-29',[['0000000201','005930','삼성전자','매수',10,70900,'거래소'],['0000000202','005930','삼성전자','매도',10,72550,'거래소'],
   ['0000000203','247540','에코프로비엠','매수',5,70300,'코스닥'],['0000000204','247540','에코프로비엠','매도',5,71000,'코스닥'],
   ['0000000205','196170','알테오젠','매수',1,70400,''],['0000000206','196170','알테오젠','매도',1,70800,'']],
   [['005930','삼성전자',10,70900,72550,16200],['247540','에코프로비엠',5,70300,71000,3200],['196170','알테오젠',1,70400,70800,100]])];
 window.__mode='ok';
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://chart-viewer.stopfirst-cv.workers.dev/')){const q=new URL(u),m=window.__mode;L.w.push({u:u.slice(u.indexOf('/api')),cred:o.credentials||null,redir:o.redirect||null,at:Date.now()});
   L.wIn++;L.wMax=Math.max(L.wMax,L.wIn);L.wStarts.push(Date.now());try{await new Promise(r=>setTimeout(r,150));
    if(m==='cors')throw new TypeError('Failed to fetch');
    if(m==='302')return new Response('',{status:302});if(m==='403')return J({error:'forbidden'},403);if(m==='429')return J({error:'rate'},429);if(m==='500')return J({error:'nh'},502);
    const tf=q.searchParams.get('tf'),cts=q.searchParams.get('cts'),hi=cts?Number(cts):Date.now(),B=bars(tf,hi,1500);
    return J({code:q.searchParams.get('code'),tf,bars:B,label:'start',cts:B.length?String(B[0].timestamp):null,more:B.length>=1500,name:'x'});}finally{L.wIn--;}}
  if(u.startsWith('https://ts-api.cnbc.com/harmony/app/bars/')){const p=u.split('/harmony/app/bars/')[1].split('/'),sym=p[0],tf=p[1];L.c.push({sym,tf,at:Date.now()});await new Promise(r=>setTimeout(r,80));
   const code=sym.replace('-KR','');if(code!=='005930'&&code!=='000660')return J({requestDetails:{symbol:sym},status:'ERROR',statusMessage:'Error in getting bars for symbol: '+sym+' and barType: X Security Master not found'});
   const et=s=>Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8),+s.slice(8,10),+s.slice(10,12))+5*36e5,from=et(p[2]),to=et(p[3]);
   const b={'1M':'1m','5M':'5m','1D':'1D'}[tf];const sh=tf==='1D'?0:20*6e4;const B=bars(b,Math.min(to-sh,Date.now()-20*6e4),20000,from-sh);
   const pb=B.map(x=>({open:String(x.open),high:String(x.high),low:String(x.low),close:String(x.close),volume:x.volume,tradeTimeinMills:x.timestamp+sh,
    tradeTime:tf==='1D'?new Date(x.timestamp+KST).toISOString().slice(0,10).replace(/-/g,'')+'000000':''}));
   if(tf!=='1D'){/* 08:59 동시호가 봉(실제 08:39 로 옮겨져 빠져야 함) */const d0=Math.floor((from+KST)/DAY)*DAY-KST+DAY;if(d0+8.98*36e5<to)pb.unshift({open:'1',high:'1',low:'1',close:'1',volume:3,tradeTimeinMills:d0+(8*60+59)*6e4,tradeTime:''});}
   return J({barData:{companyName:'x',priceBars:pb}});}
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz'))return J('[]');
  if(u.includes('.supabase.co/')){const p=decodeURIComponent(u.split('.supabase.co')[1]);
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J({registered:true,created_at:new Date(Date.now()-864e5).toISOString(),last_push_at:new Date(Date.now()-6e4).toISOString(),last_seen_at:new Date(Date.now()-3e4).toISOString(),snapshot_count:SN.length,latest_date:SN.at(-1).orderDate});
   if(p.startsWith('/rest/v1/nh_snapshots')){L.snap++;const m=p.match(/order_date=in\.\(([^)]*)\)/);const want=m?m[1].split(','):null;const rows=SN.filter(s=>!want||want.includes(s.orderDate));
    if(/select=[^&]*snapshot/.test(p))return J(rows.map(s=>({order_date:s.orderDate,as_of:s.asOf,snapshot:s})));return J(rows.map(s=>({order_date:s.orderDate,as_of:s.asOf})).reverse());}
   if(p.startsWith('/rest/v1/rpc/journal_cas'))return J('1');if(p.startsWith('/rest/v1/rpc/journal_digest_put'))return J('"ok"');
   if(/kw_bars|kw_chart/.test(p)){(window.__qa.kw=(window.__qa.kw||0)+1);}
   return J('[]');}
  return J('{"message":"nf"}',404);};
 document.addEventListener('securitypolicyviolation',e=>{(window.__csp=window.__csp||[]).push(e.violatedDirective+' '+e.blockedURI);});
};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
const GEO=()=>{const box=document.querySelector('#v37Chart'),svg=box&&!box.hidden&&box.querySelector('svg.v37-svg');const msg=box&&box.querySelector('.v37-chart-msg');const src=box&&box.querySelector('.v189-src'),tm=box&&box.querySelector('.v193-tm');
 const base={box:!!(box&&!box.hidden),msg:msg?msg.textContent:null,src:src?(src.innerText+(tm?' '+tm.innerText:'')).replace(/\s+/g,' '):null,link:src&&src.querySelector('a')?src.querySelector('a').href:null};
 if(!svg)return {...base,svg:false};
 const xs=[...svg.querySelectorAll('rect.v37-body')].map(e=>+e.getAttribute('x')+(+e.getAttribute('width'))/2).sort((a,b)=>a-b),d=[];for(let i=1;i<xs.length;i++)d.push(xs[i]-xs[i-1]);
 const ds=d.slice().sort((a,b)=>a-b),med=ds.length?ds[Math.floor(ds.length/2)]:0,mx=ds.length?ds.at(-1):0;
 return {...base,svg:true,bodies:xs.length,gapRatio:med>0?Math.round(mx/med*100)/100:null,ax:[...svg.querySelectorAll('text.v165-ax')].map(e=>e.textContent),mk:svg.querySelectorAll('.v96-mk,.v37-mk').length,
  ivOn:(box.querySelector('.v38-ivb.on')||{}).dataset?.v38iv||null,dis:[...box.querySelectorAll('.v38-ivb[disabled]')].map(b=>b.dataset.v38iv)};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const open=async(key,q,W=1440)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(init);const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(key+': '+e.message));page.on('dialog',d=>d.accept());
  await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await page.evaluate(login);return {ctx,page,E:(f,a)=>page.evaluate(f,a)};};
 const pull=E=>E(async()=>{kwcLastRun=0;await kwcSync(true);return ($('kwcState')||{}).textContent||'';});
 const idOf=(E,sym)=>E(s=>{const t=state.trades.find(t=>String(t.name).startsWith(s));return t?t.id:null;},sym);
 const detail=async(p,E,id,waitSvg=true)=>{await E(()=>{window.__qa.w=[];window.__qa.c=[];});await E(id=>{openTrade(id);},id);
  if(waitSvg)await p.waitForFunction(()=>!!document.querySelector('#v37Chart svg.v37-svg .v37-body')||/소스 없음|봉 데이터가 없/.test((document.querySelector('#v37Chart')||{}).innerText||''),null,{timeout:20000}).catch(()=>{});
  await p.waitForTimeout(1800);return {w:await E(()=>window.__qa.w.slice()),c:await E(()=>window.__qa.c.slice()),g:await E(GEO)};};
 const close=E=>E(()=>{const d=document.getElementById('tradeDialog');if(d&&d.open)d.close();});
 /* (1) Worker 정상 */
 for(const W of [1440,390]){const k='ok'+W,o=R[k]={};const {ctx,page,E}=await open(k,'?journal=namuh',W);
  o.ver=await E(()=>[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v]);o.on=await E(()=>({v164:!!window.V164on,v165:!!window.V165on,v189:!!(window.V189&&V189.on)}));
  o.pull=await pull(E);o.trades=await E(()=>state.trades.map(t=>t.name.split(' ')[0]+':'+t.date).sort());
  const ss=await idOf(E,'005930'),hy=await idOf(E,'000660');
  const d1=await detail(page,E,ss);o.d1={w:d1.w.length,u:d1.w.map(x=>x.u.replace(/&cts=[^&]*/,'&cts=…')),cred:d1.w.map(x=>x.cred),c:d1.c.length,g:d1.g};
  await page.screenshot({path:path.join(outDir,'t193-'+k+'-samsung.png')}).catch(()=>{});
  o.dbg=await E(id=>{const d=v189Debug(id),t=state.trades.find(x=>x.id===id),pl=v37ChartPlan(t),C=V37_CHART.get(pl.key),K=(C&&C.K)||[],S=V165.sym.get('005930');
   const kst=ms=>new Date(ms+9*36e5).toISOString().slice(5,16);
   const inBar=m=>{const s=Math.floor(m.ts/pl.ivMs)*pl.ivMs,k=K.find(x=>x.t===s);return !!k&&n(m.e.price)>=k.l-1e-9&&n(m.e.price)<=k.h+1e-9;};
   return {src:d.src,mask:d.mask,iv:pl.iv,mode:pl.v165m,marks:d.plan.marks.map(m=>[m.k,kst(m.ts),m.px,m.how]),inBar:pl.marks.map(inBar),minIv:d.minIv,
    xh:pl.marks.map(m=>v165Kst(m.ts,true)===v37Kst(m.rts,true)),kw:window.__qa.kw||0};},ss);
  if(W===1440){
   /* 여러 날: 1시간봉·5분봉 → 밤·주말 접힘(봉 간격 고름), 눈금에 날짜 */
   const ivc=async k=>{await E(k=>{const b=document.querySelector('#v37Chart [data-v38iv="'+k+'"]');if(b)b.click();},k);await page.waitForFunction(k=>{const b=document.querySelector('#v37Chart .v38-ivb.on');return b&&b.dataset.v38iv===k&&!!document.querySelector('#v37Chart svg.v37-svg .v37-body');},k,{timeout:15000}).catch(()=>{});await page.waitForTimeout(1500);
    const g=await E(GEO);const span=await E(()=>{const t=state.trades.find(x=>x.id===document.querySelector('#v37Chart').dataset.trade),p=v37ChartPlan(t),S=V165.sym.get('005930');return {days:new Set((V37_CHART.get(p.key)||{K:[]}).K.map(k=>new Date(v165R(S,p.v165m,k.t)+9*36e5).toISOString().slice(0,10))).size,mode:p.v165m};});
    return {svg:g.svg,gap:g.gapRatio!=null&&g.gapRatio<=1.5,days:span.days>=2,mode:span.mode,date:g.ax.some(x=>/^\d\d\/\d\d$/.test(x)),g:g.gapRatio,n:span.days};};
   o.multi={h1:await ivc('1h')};
   o.multi.m5=await E(async()=>{const S=v165S('005930'),now=Date.now(),a=v165V(S,'i',Date.parse('2026-12-24T13:00:00+09:00')),b=v165V(S,'i',Date.parse('2026-12-29T11:00:00+09:00'));
    const K=await v164Serve({coin:'KW:005930',interval:'5m',startTime:a,endTime:b});let bad=0;for(let i=1;i<K.length;i++)if(K[i].t-K[i-1].t!==3e5)bad++;
    const days=new Set(K.map(k=>new Date(v165R(S,'i',k.t)+9*36e5).toISOString().slice(0,10)));return {n:K.length,gaps:bad,days:[...days].sort()};});await page.screenshot({path:path.join(outDir,'t193-5m-multi.png')}).catch(()=>{});await E(()=>{try{localStorage.removeItem('tj.v38.chartIv');}catch{}});
   await close(E);const d2=await detail(page,E,ss);o.again={w:d2.w.length,c:d2.c.length,svg:d2.g.svg};
   await close(E);const d3=await detail(page,E,hy);o.hy={w:d3.w.length,u:d3.w.map(x=>x.u),g:d3.g,minIv:await E(id=>v189Debug(id).minIv,hy),iv:await E(id=>v37ChartPlan(state.trades.find(x=>x.id===id)).iv,hy)};
   await page.screenshot({path:path.join(outDir,'t193-hynix.png')}).catch(()=>{});await close(E);
   /* (4) 유량: 같은 상세에서 옛 1분봉 구간 6번 동시 */
   await E(id=>{openTrade(id);},ss);await page.waitForTimeout(1200);
   o.flow=await E(async()=>{window.__qa.w=[];window.__qa.wStarts=[];window.__qa.wMax=0;V189.cur={id:'flow',w:0,c:0,at:Date.now()};const now=Date.now();
    const reqs=[1,2,3,4,5,6].map(i=>v164Serve({coin:'KW:005930',interval:'1m',startTime:v165V(v165S('005930'),'i',now-(4+i*4)*864e5),endTime:v165V(v165S('005930'),'i',now-(3+i*4)*864e5)}).then(K=>K.length).catch(e=>'err'));
    const n2=await Promise.all(reqs);const st=window.__qa.wStarts,gaps=[];for(let i=1;i<st.length;i++)gaps.push(st[i]-st[i-1]);
    return {w:window.__qa.w.length,max:window.__qa.wMax,minGap:gaps.length?Math.min(...gaps):null,n:n2.map(x=>x>0),budget:V189.st.budget>0};});
   /* 오늘 봉: 60초 안 다시 안 받음, 60초 뒤 1건 */
   const today=async()=>E(async()=>{window.__qa.w=[];V189.cur={id:'today',w:0,c:0,at:Date.now()};const S=v165S('005930'),now=Date.now();
    const K=await v164Serve({coin:'KW:005930',interval:'1m',startTime:v165V(S,'i',now-3600e3),endTime:v165V(S,'i',now)});return {w:window.__qa.w.length,n:K.length};});
   o.today=[await today(),await today()];await page.clock.fastForward(61000);o.today.push(await today());
   await close(E);
   /* 메모리 봉을 비우고 다시 열기 → IndexedDB(끝난 세션)에서 → 요청 0 */
   await page.waitForTimeout(1500);await E(()=>{V189.store.clear();V189.est.clear();V37_CHART.clear();});
   const d4=await detail(page,E,ss);o.reload={w:d4.w.length,c:d4.c.length,svg:d4.g.svg,idb:await E(()=>V189.st.idbRows>0)};await close(E);
   o.over=await E(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
  }else{o.over=await E(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
   o.dlgOver=await E(()=>{const d=document.getElementById('tradeDialog');return !!d&&(d.scrollWidth>d.clientWidth+1);});}
  o.csp=await E(()=>window.__csp||[]);await ctx.close();}
 /* (2) CORS 실패 → CNBC */
 {const o=R.cors={};const {ctx,page,E}=await open('cors','?journal=namuh');await E(()=>{window.__mode='cors';});await pull(E);
  const ss=await idOf(E,'005930'),ec=await idOf(E,'247540'),al=await idOf(E,'196170');
  const d1=await detail(page,E,ss);o.ss={w:d1.w.length,c:d1.c.map(x=>x.sym+'/'+x.tf),g:d1.g};await page.screenshot({path:path.join(outDir,'t193-cnbc.png')}).catch(()=>{});
  o.shift=await E(()=>{const s=V189.store.get('005930|1m')||V189.store.get('005930|5m');if(!s)return null;const A=[...s.M.values()].sort((a,b)=>a.t-b.t),d0=Date.parse('2026-12-29T09:00:00+09:00');
   const k=A.find(x=>x.t===d0);return {tf:s.tf,n:A.length,at0900:k?k.o===window.__P(d0):null,pre:A.filter(x=>{const m=((x.t+9*36e5)%864e5)/6e4;return m<540||m>=930;}).length};});
  o.dbg=await E(id=>{const d=v189Debug(id);return {src:d.src,wOff:d.wOff>500&&d.wOff<=600,wWhy:d.wWhy,marks:d.plan.marks.map(m=>m.how)};},ss);await close(E);
  const d2=await detail(page,E,ec);o.ec={w:d2.w.length,c:d2.c.length,g:d2.g,why:await E(()=>V189.why.get('247540'))};await page.screenshot({path:path.join(outDir,'t193-kosdaq.png')}).catch(()=>{});await close(E);
  const d3=await detail(page,E,al);o.al={w:d3.w.length,c:d3.c.length,g:d3.g,why:await E(()=>V189.why.get('196170'))};await close(E);
  o.csp=await E(()=>window.__csp||[]);await ctx.close();}
 /* (3) 302·403·429·500 */
 R.modes={};for(const m of ['302','403','429','500']){const {ctx,page,E}=await open('m'+m,'?journal=namuh');await E(m=>{window.__mode=m;},m);await pull(E);const ss=await idOf(E,'005930');
  const d=await detail(page,E,ss);R.modes[m]={w:d.w.length,cred:d.w.map(x=>x.cred+'/'+x.redir),c:d.c.length,src:await E(()=>V189.src.get('005930')),svg:d.g.svg,wOff:await E(()=>V189.wOff>Date.now())};await ctx.close();}
 /* (5) ?v189=0 · 미국 일지 */
 {const {ctx,page,E}=await open('off','?journal=namuh&v189=0');await pull(E);const ss=await idOf(E,'005930');const d=await detail(page,E,ss,false);
  R.off={on:await E(()=>({v164:!!window.V164on,v189:!!(window.V189&&V189.on)})),w:d.w.length,c:d.c.length,box:d.g.box,ver:await E(()=>APP_VER)};await ctx.close();}
 {const {ctx,E}=await open('us','?journal=us');R.us=await E(()=>({v164:!!window.V164on,v189:!!(window.V189&&V189.on),mask:V165.mask?[...V165.mask].join(''):''}));await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

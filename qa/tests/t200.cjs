/* v195 QA — 검수 보고서 항목(모의 데이터만, 외부 연결 없음). HL 일지(audit hl 시드 28건·포지션 2) PC 1440 · 폰 390 + 전체 탭(home.html).
   PC: 대시보드 빈 칸 → 손실 한도·다음 복기 전체 폭(①) · 보유 포지션 타일 = 합산 개수(⑧) · '전체 변동(근사)' 겹침(④) · 손실 한도 표기(⑯) · 기록 '0.1 BTC 보유'(⑤)·'HL 스탑 손익' USDC(⑥)·'(−0.03%)'(⑮)
       · '체결 확인 필요' 이유(㉙) · 상세 '0 BTC'·타임라인 KST(㉖)·같은 경고 1번(㉒) · 캘린더 한글(⑬)·합계 = 하루 반올림 합(⑰)·띄어쓰기(⑭) · 설정 Bybit 숨김(⑦)·파일 선택 한글(㉑)·낡은 안내(⑳)·동기화 버튼(㉔) · 진입 전 점검 국내(⑨)
   폰: 손익비 상자 손잡이·몸통 터치 끌기 → 저장(②, ?v195=0 이면 예전처럼 저장 안 됨 = 재현), 상자 밖 세로 끌기 = 스크롤 그대로 · 새 매매 버튼 스크롤 중 축소·알림 위로(⑩) · 더보기 Bybit 없음(⑦)
   전체 탭: 합산 '총 보유 포지션 · 계좌 위험' 카드(⑫, HL→미국→국내 · 위험 큰 순 · 줄 → ?v194open=) · 부호 −/+(⑮) · 'R 없음'(⑲) · USDC 단위 한 줄(⑱) · ?v195=0 카드 없음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),homeHtml=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?homeHtml:html);}).listen(0);
const A='0x'+'3'.repeat(40);
const init=([A])=>{const J=(v,s=200)=>new Response(typeof v==='string'?v:JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 const PRJ='https://qa0000000000000000.supabase.co';
 localStorage.setItem('tj:supabase-config-v1',JSON.stringify({url:PRJ,key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'}));localStorage.setItem('tj:v14-keep-login','1');
 localStorage.setItem('tj:supabase-session-v1',JSON.stringify({project:PRJ,access_token:'tokP',refresh_token:'rP',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:'qa@example.com'}}));
 const now=Date.now();localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1450,at:now,src:'qa'}));
 localStorage.setItem('tj-v174-sum:US',JSON.stringify({v:1,scope:'US',label:'미국 주식',cur:'USD',at:now-120e3,acct:8000,days:{},rd:{},lim:[],open:[{n:'NVDA',s:'long',q:20,avg:180,risk:160},{n:'TSLA',s:'long',q:5,avg:420,risk:null}],openN:2,recent:[],
  heat:{v:1,mode:'journal',cur:'USD',amount:160,excl:1,n:2,at:now-120e3,rows:[{n:'NVDA',s:'long',stop:172,loss:160,src:'journal',excl:false},{n:'TSLA',s:'long',stop:null,loss:null,src:'none',excl:true}]}}));
 localStorage.setItem('tj-v174-sum:NAMUH',JSON.stringify({v:1,scope:'NAMUH',label:'국내 주식',cur:'KRW',at:now-300e3,acct:20000000,days:{},rd:{},lim:[],open:[{n:'삼현',s:'long',q:100,avg:72700,risk:55000}],openN:1,recent:[],
  heat:{v:1,mode:'journal',cur:'KRW',amount:55000,excl:0,n:1,at:now-300e3,rows:[{n:'삼현',s:'long',stop:72150,loss:55000,src:'journal',excl:false}]}}));
 const BASE={BTC:95000,ETH:3400,SOL:190,'xyz:NVDA':180};const pxAt=(c,t)=>{const b=BASE[c]||100;return b*(1+0.012*Math.sin(t/(3*36e5))+0.004*Math.sin(t/(17*6e4)));};
 const pos=(coin,szi,px,lev)=>({type:'oneWay',position:{coin,szi:String(szi),entryPx:String(px),positionValue:String(Math.abs(szi)*px),unrealizedPnl:String(((pxAt(coin,now)-px)*szi).toFixed(2)),returnOnEquity:'0.01',leverage:{type:'cross',value:lev},liquidationPx:null,marginUsed:String((Math.abs(szi)*px/lev).toFixed(2)),maxLeverage:40,cumFunding:{allTime:'-1.2',sinceOpen:'-1.2',sinceChange:'0'}}});
 const ch=(list)=>({assetPositions:list,marginSummary:{accountValue:'10000',totalNtlPos:'0',totalRawUsd:'10000',totalMarginUsed:'0'},crossMarginSummary:{accountValue:'10000',totalNtlPos:'0',totalRawUsd:'10000',totalMarginUsed:'0'},crossMaintenanceMarginUsed:'0',withdrawable:'8000',time:Date.now()});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,8));
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   switch(b.type){case 'clearinghouseState':return J(b.dex?ch([]):ch([pos('BTC',0.1,95000,10),pos('ETH',-2,3420,10)]));
    case 'userAbstraction':return J('"unifiedAccount"');case 'spotClearinghouseState':return J({balances:[{coin:'USDC',token:0,total:'10000',hold:'0',entryNtl:'0'}]});
    case 'spotMetaAndAssetCtxs':return J([{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]]);case 'perpDexs':return J([null]);
    case 'meta':return J({universe:[{name:'BTC',szDecimals:5,maxLeverage:40},{name:'ETH',szDecimals:4,maxLeverage:25},{name:'SOL',szDecimals:2,maxLeverage:20}]});
    case 'metaAndAssetCtxs':return J([{universe:[{name:'BTC',szDecimals:5,maxLeverage:40},{name:'ETH',szDecimals:4,maxLeverage:25},{name:'SOL',szDecimals:2,maxLeverage:20}],collateralToken:0},[{markPx:String(pxAt('BTC',now)),midPx:String(pxAt('BTC',now)),funding:'0.00001'},{markPx:String(pxAt('ETH',now)),midPx:String(pxAt('ETH',now)),funding:'0'},{markPx:'190',midPx:'190',funding:'0'}]]);
    case 'allMids':return J({BTC:String(pxAt('BTC',now)),ETH:String(pxAt('ETH',now)),SOL:'190'});
    case 'frontendOpenOrders':return J([{coin:'ETH',side:'B',limitPx:'3500',sz:'2',oid:11,timestamp:now-3600e3,triggerCondition:'Price above 3500',isTrigger:true,triggerPx:'3500',orderType:'Stop Market',reduceOnly:true,isPositionTpsl:true,origSz:'2'}]);
    case 'candleSnapshot':{const r=b.req||{};const ivm={'1m':6e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'4h':144e5,'1d':864e5}[r.interval]||36e5;const out=[];const s=Math.floor((r.startTime||now-864e5)/ivm)*ivm;for(let t=s;t<=Math.min(r.endTime||now,now)&&out.length<5000;t+=ivm){const o1=pxAt(r.coin,t),c1=pxAt(r.coin,t+ivm-1);out.push({t,T:t+ivm-1,o:String(o1),h:String(Math.max(o1,c1)*1.001),l:String(Math.min(o1,c1)*0.999),c:String(c1),v:'10',n:5,s:r.coin,i:r.interval});}return J(out);}
    default:return J([]);}}
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1450]}]});
  if(u.includes('.supabase.co/')){if(u.includes('/rpc/hl_status'))return J({address:A,max_fill_id:0,max_funding_id:0,fills_count:0,funding_count:0,cron_active:true,last_ok_at:new Date().toISOString()});
   if(u.includes('/rpc/'))return J('null');return J([]);}
  return J({message:'qa offline'},404);};
 class FakeWS{constructor(){this.readyState=0;setTimeout(()=>{this.readyState=1;this.onopen&&this.onopen({});},30);}send(){}close(){this.readyState=3;}addEventListener(){}removeEventListener(){}}FakeWS.OPEN=1;FakeWS.CLOSED=3;window.WebSocket=FakeWS;
 window.__cons=[];const ce=console.error.bind(console);console.error=(...a)=>{window.__cons.push(a.map(String).join(' ').slice(0,200));ce(...a);};
};
const seed=async()=>{const now=Date.now();const H=36e5,Dd=864e5;
 const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:+(sh*px*0.00035).toFixed(4),seq:ts/1000,fillId:fill,sourceKey:'hyperliquid:qa:'+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'};};
 const list=[];const coins=['BTC','ETH','SOL','BTC','ETH'];const base={BTC:95000,ETH:3400,SOL:190};
 for(let i=0;i<26;i++){const c=coins[i%5],t0=now-(i+1)*Dd*0.95-H*3,dir=i%3?'long':'short',p=base[c]*(1+0.01*Math.sin(i)),q=c==='BTC'?0.05:c==='ETH'?1.5:30;
  const stop=dir==='long'?p*0.99:p*1.01;const win=i%4!==1;const exitP=dir==='long'?(win?p*1.018:p*0.99):(win?p*0.982:p*1.01);
  const fills=i%6===2?[ev('f'+i+'a',t0+2*H,q/2,dir==='long'?p*1.01:p*0.99,'fa'+i),ev('f'+i+'b',t0+5*H,q/2,exitP,'fb'+i)]:[ev('f'+i,t0+(i%5===0?0.3:4)*H,q,exitP,'f'+i)];
  list.push(normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'h'+i,at:t0,name:c,direction:dir,date:new Date(t0).toISOString().slice(0,10),stop:+stop.toFixed(c==='SOL'?2:1),stop0:+stop.toFixed(c==='SOL'?2:1),initialRisk:+(Math.abs(p-stop)*q).toFixed(2),riskR:1,setup:i%2?'돌파':'눌림',leverage:10,marginMode:'cross',process:'unreviewed',review:'',
   entryComment:i%3?'4시간 지지선 확인 후 진입. 거래량 늘어나는 구간에서 '+(i%2?'돌파 재시험':'눌림 매수')+' — 긴 문장도 줄바꿈 확인용으로 넣음':'',exitComment:i%4===0?'목표 1차 도달 후 절반 청산':'',oneLine:i%5===0?'':'한줄평가 예시 '+i,lossType:win?undefined:['A','B','E','F'][i%4],
   violations:[],entries:[ev('e'+i,t0,q,+p.toFixed(2),'e'+i)],fills,funding:i%4?[]:[{id:'fd'+i,date:new Date(t0+H).toISOString().slice(0,10),time:new Date(t0+H).toISOString().slice(11,19),amount:-0.42,seq:(t0+H)/1000}],images:[],
   chartNotes:i===0?[{id:'rr0',kind:'rr',side:dir,ts:t0,ts2:t0+8*H,px:+p.toFixed(1),sl:+stop.toFixed(1),tp:+(dir==='long'?p*1.03:p*0.97).toFixed(1),text:'',at:t0}]:[]}));}
 /* 열린 포지션: BTC 롱 0.1 @95000 스탑 없음 / ETH 숏 2 @3420 스탑 3500 */
 const tb=now-5*H,te=now-9*H;
 list.push(normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'oBTC',at:tb,name:'BTC',direction:'long',date:new Date(tb).toISOString().slice(0,10),stop:null,stop0:null,initialRisk:null,setup:'돌파',leverage:10,marginMode:'cross',process:'unreviewed',review:'',violations:[],entries:[ev('eob',tb,0.1,95000,'eob')],fills:[],funding:[],images:[]}));
 list.push(normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'oETH',at:te,name:'ETH',direction:'short',date:new Date(te).toISOString().slice(0,10),stop:3500,stop0:3480,initialRisk:120,setup:'눌림',leverage:10,marginMode:'cross',process:'unreviewed',review:'',entryComment:'저항 확인',violations:[],entries:[ev('eoe',te,1,3410,'eoe'),ev('eoe2',te+H,1,3430,'eoe2')],fills:[],funding:[],images:[],
  chartNotes:[{id:'rr1',kind:'rr',side:'short',ts:te,ts2:te+12*H,px:3420,sl:3480,tp:3300,text:'',at:te}]}));
 Object.assign(state.settings,{account:10000,openMax:6,riskMin:0.5,riskMax:2});state.trades=list;await persist();renderAll();return list.length;};
const mobile=W=>W<500;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});const rep={errors:[]};
const v205Nav=(p,re)=>{let req=null;const h=r=>{if(r.isNavigationRequest()&&r.frame()===p.mainFrame()&&re.test(r.url()))req=r.url();};p.on('request',h);return p.waitForURL(re,{timeout:8000,waitUntil:'domcontentloaded'}).then(async()=>{p.off('request',h);const g=await p.evaluate(()=>window.__v205go||'').catch(()=>'');const u=new URL(req||p.url());return {req:req?u.pathname+u.search:null,go:u.pathname+g};}).catch(()=>null);};
 const base='http://127.0.0.1:'+srv.address().port+'/';
 const open=async(W,q)=>{const M=mobile(W);const ctx=await browser.newContext({viewport:{width:W,height:M?844:900},isMobile:M,hasTouch:M,deviceScaleFactor:M?2:1,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init,[A]);
  const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push(W+q+': '+e.message));await page.goto(base+'?journal=hyperliquid'+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await sleep(700);
  await page.evaluate(seed);await sleep(2200);return {ctx,page};};
 const go=async(page,pg)=>{await page.evaluate(p=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());setPage(p);renderAll();},pg);await sleep(700);};
 /* ---------- PC 1440 ---------- */
 {const {ctx,page}=await open(1440,'');const r={};
  await go(page,'dashboard');
  r.dash=await page.evaluate(()=>{const g=document.querySelector('.grid-dashboard'),side=g.querySelector('.dashboard-side');const cs=[...side.children].filter(c=>c.getClientRects().length);
   const R=cs.map(c=>c.getBoundingClientRect());const gr=g.getBoundingClientRect();
   const tile=[...document.querySelectorAll('#v12Hero .v12-tile')].find(x=>{const sp=x.querySelector(':scope>span');return sp&&sp.firstChild&&sp.firstChild.nodeValue.trim()==='보유 포지션';});const rows=v182Model(false).rows.length;
   const k=[...document.querySelectorAll('#v12Hero .v89-g')].map(x=>{const a=x.querySelector('.v89-k'),b=x.querySelector('.v89-v');return a&&b?Math.round(b.getBoundingClientRect().left-a.getBoundingClientRect().right):null;});
   const lim=[...document.querySelectorAll('#riskLimits .risk-row:not(.v149-row) .risk-label')].map(x=>x.textContent.replace(/\s+/g,' ').trim());
   return {full:g.classList.contains('v195-full'),cards:cs.length,sameTop:R.length>=2&&Math.abs(R[0].top-R[1].top)<2,leftAt:R.length?Math.round(R[0].left-gr.left):null,wide:R.length?R[0].width>300:false,
    tileN:tile?parseInt(tile.querySelector('b').textContent):null,rows,tileSub:tile?tile.querySelector('small').textContent:'',drill:tile?tile.dataset.v15Drill:null,gap:k,lim};});
  await page.screenshot({path:path.join(outDir,'dash-1440.png'),fullPage:true});
  await go(page,'records');await page.evaluate(()=>{recordStatus='open';renderRecords();});await sleep(600);
  r.rec=await page.evaluate(()=>{const L=$('recordList').innerText,s=$('v32Stops');return {coin:/0\.1 BTC 보유/.test(L)&&/2 ETH 보유/.test(L),ju:/\d주 보유/.test(L),stopsUsd:s?/\$/.test(s.innerText):null,stopsUsdc:s?/USDC/.test(s.innerText):null,neg:/\(-\d/.test(L)};});
  await page.screenshot({path:path.join(outDir,'rec-1440.png')});
  await page.evaluate(()=>{recordStatus='all';renderRecords();});await sleep(500);
  r.pill=await page.evaluate(()=>{const p=[...document.querySelectorAll('#recordList .pill')].find(x=>/체결 확인/.test(x.textContent));return p?{t:p.textContent.trim(),title:p.title.slice(0,40)}:null;});
  await page.evaluate(()=>{setPage('records');openTrade('h0');});await sleep(2600);
  r.det=await page.evaluate(()=>{const d=$('tradeDialog');const tl=[...d.querySelectorAll('.detail-section-title')].find(x=>/체결 타임라인/.test(x.textContent));const sm=[...d.querySelectorAll('.timeline .event-head strong small')];
   const k=sm[0]?sm[0].textContent:'',u=sm[0]?sm[0].title:'';let ok=false;try{const [md,hm]=u.replace('UTC ','').split(' ');const y=2026;const ms=Date.parse(y+'-'+md.replace('/','-')+'T'+hm+':00Z')+9*36e5;const x=new Date(ms);const p=n=>String(n).padStart(2,'0');ok=k===p(x.getUTCMonth()+1)+'/'+p(x.getUTCDate())+' '+p(x.getUTCHours())+':'+p(x.getUTCMinutes());}catch{}
   const vis=e=>e.getClientRects().length>0;
   return {sum:$('detailSummary').innerText.replace(/\s+/g,' '),pill:tl?tl.querySelector('.pill').textContent:'',kst:ok,unit:[...d.querySelectorAll('.timeline .event-values')].map(e=>e.textContent.replace(/\s+/g,' ').trim()).slice(0,2),
    fund:[...d.querySelectorAll('.notice')].filter(n=>vis(n)&&/펀딩비 금액·정산 일시/.test(n.textContent)).length,why:/계산 보류\(체결 확인 필요\)/.test(d.innerText),head:(d.querySelector('.v37-chart-head small')||{}).textContent||''};});
  await page.screenshot({path:path.join(outDir,'det-1440.png')});
  await go(page,'calendar');
  r.cal=await page.evaluate(()=>{const pg=$('page-calendar');const T=pg.innerText;const heads=[...pg.querySelectorAll('.calendar-head')].map(e=>e.textContent.trim());
   const data=dailyCalendarData(calendarMonth);let s=0;for(const v of Object.values(data))s+=Number(v.usd.toFixed(2));const b=pg.querySelector('.calendar-stat.primary b').textContent.trim();
   const sel=[...pg.querySelectorAll('.calendar-trade-row .ticker-line')].map(e=>e.innerText.replace(/\n/g,' ')).slice(0,1);
   return {eng:/MONTHLY|WEEKLY|TRADES|BEST DAY|WIN \/ LOSS|\btrades?\b|\d+T\b/.test(T),heads:heads.join(','),month:b,want:signedMoney(Number(s.toFixed(2))),sel};});
  await go(page,'settings');
  r.set=await page.evaluate(()=>{const vis=e=>!!e&&e.getClientRects().length>0;const T=document.body.innerText;
   return {bybit:[...document.querySelectorAll('[data-v161-j="bybit"]')].some(vis),lighter:[...document.querySelectorAll('[data-v161-j="lighter"]')].some(vis),fileBtn:($('v195FileBtn')||{}).textContent||'',fileName:($('v195FileName')||{}).textContent||'',
    each:/각각 저장하세요/.test(T),html:/내려받은 HTML 파일 자체에/.test(T),dup:['cloudPush','cloudPull'].map(i=>vis($(i))),now:(document.querySelector('[data-v110-now]')||{}).textContent||''};});
  await page.setInputFiles('#importFile',{name:'qa-backup.json',mimeType:'application/json',buffer:Buffer.from('{}')}).catch(e=>rep.errors.push('file '+e.message));await sleep(400);
  r.set.picked=await page.evaluate(()=>($('v195FileName')||{}).textContent||'');
  await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());});
  await go(page,'dashboard');await page.evaluate(()=>v13OpenPre());await sleep(600);
  r.pre=await page.evaluate(()=>[...document.querySelectorAll('#v13PreDialog [data-v13-market]')].map(b=>b.textContent.trim()+':'+b.getAttribute('aria-pressed')));
  r.dbg=await page.evaluate(()=>{const d=v195Debug();return {on:d.on,err:d.err};});
  await ctx.close();rep.pc=r;}
 /* ---------- 끄기 ?v195=0 (PC) ---------- */
 {const {ctx,page}=await open(1440,'&v195=0');await go(page,'dashboard');
  rep.off=await page.evaluate(()=>{const g=document.querySelector('.grid-dashboard');return {full:g.classList.contains('v195-full'),on:V195.on};});
  await go(page,'calendar');rep.off.eng=await page.evaluate(()=>/MONTHLY REALIZED/.test($('page-calendar').innerText));
  await ctx.close();}
 /* ---------- 폰 390: 손익비 상자 끌기(터치) ---------- */
 const drag=async(q)=>{const {ctx,page}=await open(390,q);const r={};
  await page.evaluate(()=>{setPage('records');openTrade('oETH');});await sleep(3000);
  const box=async()=>page.evaluate(()=>JSON.stringify((state.trades.find(t=>t.id==='oETH').chartNotes||[]).find(x=>x.kind==='rr')));
  const zr=await page.locator('#v37Chart [data-v43h="move"]').first().boundingBox();
  if(!zr){r.err='no box';await ctx.close();return r;}
  const cdp=await ctx.newCDPSession(page);const tp=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  /* v201 ⑦: 폰은 [편집] 켠 뒤에만 상자 끌기 — 잠긴 채 몸통 끌기 = 그대로 */
  const eb=page.locator('#v37Chart .v200-edit');r.edit=(await eb.count())>0&&await eb.first().isVisible();
  if(r.edit){const bx0=JSON.parse(await box());{const x=zr.x+zr.width*0.5,y=zr.y+zr.height*0.5;await tp('touchStart',x,y);for(let i=1;i<=8;i++){await tp('touchMove',x,y+i*4);await sleep(30);}await tp('touchEnd',x,y+32);await sleep(700);}
   const bx1=JSON.parse(await box());r.locked={moved:bx1.px!==bx0.px||bx1.sl!==bx0.sl};
   await page.evaluate(()=>{window.scrollTo(0,0);for(const e of document.querySelectorAll('dialog[open],dialog[open] *'))if(e.scrollTop)e.scrollTop=0;});await sleep(200);
   await eb.first().tap();await sleep(400);r.editOn=await page.evaluate(()=>!!(window.V200&&V200.edit));}
  {const z=await page.locator('#v37Chart [data-v43h="move"]').first().boundingBox();await page.touchscreen.tap(z.x+z.width/2,z.y+z.height/2);await sleep(500);}
  const hs=await page.evaluate(()=>[...document.querySelectorAll('#v37Chart .v43-hh')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return {k:e.getAttribute('data-v43h'),x:b.x+b.width/2,y:b.y+b.height/2};}));
  const h=hs.find(x=>x.k==='sl');const b0=JSON.parse(await box());
  const sc0=await page.evaluate(()=>{let s=0;for(const e of [document.scrollingElement,...document.querySelectorAll('dialog[open],dialog[open] *')])if(e&&e.scrollTop)s+=e.scrollTop;return s;});
  if(h){await tp('touchStart',h.x,h.y);for(let i=1;i<=8;i++){await tp('touchMove',h.x,h.y-i*5);await sleep(30);}await tp('touchEnd',h.x,h.y-40);await sleep(900);}
  const b1=JSON.parse(await box());r.sl=[b0.sl,b1.sl];r.slMoved=b1.sl!==b0.sl;
  r.scroll=await page.evaluate(sc0=>{let s=0;for(const e of [document.scrollingElement,...document.querySelectorAll('dialog[open],dialog[open] *')])if(e&&e.scrollTop)s+=e.scrollTop;return Math.round(s-sc0);},sc0);
  /* 상자 몸통 끌기(move) */
  const z2=await page.locator('#v37Chart [data-v43h="move"]').first().boundingBox();
  if(z2){const x=z2.x+z2.width*0.5,y=z2.y+z2.height*0.5;await tp('touchStart',x,y);for(let i=1;i<=8;i++){await tp('touchMove',x,y+i*4);await sleep(30);}await tp('touchEnd',x,y+32);await sleep(900);}
  const b2=JSON.parse(await box());r.moved=b2.px!==b1.px;
  /* 상자 밖 세로 끌기 = 화면 스크롤(그대로) */
  const sv=await page.locator('#v37Chart svg.v37-svg').first().boundingBox();
  const s0=await page.evaluate(()=>{let s=0;for(const e of [document.scrollingElement,...document.querySelectorAll('dialog[open],dialog[open] *')])if(e&&e.scrollTop)s+=e.scrollTop;return s;});
  if(sv){const x=sv.x+12,y=sv.y+sv.height*0.85;await tp('touchStart',x,y);for(let i=1;i<=10;i++){await tp('touchMove',x,y-i*14);await sleep(25);}await tp('touchEnd',x,y-140);await sleep(800);}
  const b3=JSON.parse(await box());r.outside={boxSame:b3.px===b2.px&&b3.sl===b2.sl,scrolled:await page.evaluate(s0=>{let s=0;for(const e of [document.scrollingElement,...document.querySelectorAll('dialog[open],dialog[open] *')])if(e&&e.scrollTop)s+=e.scrollTop;return s-s0>20;},s0)};
  r.n=await page.evaluate(()=>window.V195?{cancelSave:V195.n.dragCancelSave,on:V195.on}:null);
  await page.screenshot({path:path.join(outDir,'drag-390'+(q?'-off':'')+'.png')});
  if(!q){/* 새 매매 버튼·알림 */await page.evaluate(()=>{$('tradeDialog').close();setPage('records');renderAll();});await sleep(500);
   r.recM=await page.evaluate(()=>{recordStatus='all';renderRecords();return new Promise(res=>setTimeout(()=>{const L=$('recordList').innerText;res({unit:/단위 보유|\d주 보유/.test(L),coin:/0\.1 BTC 보유/.test(L),chk:/계산 보류 · 체결 확인/.test(L)&&/체결 확인 필요/.test(L)});},500));});
   await page.evaluate(()=>window.scrollTo(0,400));await sleep(150);
   r.fab=await page.evaluate(()=>{const b=[...document.querySelectorAll('.header-right [data-action=new]')].find(x=>x.getClientRects().length);return {cls:document.documentElement.classList.contains('v195-scroll'),w:b?Math.round(b.getBoundingClientRect().width):null};});
   await sleep(1300);r.fab.after=await page.evaluate(()=>{const b=[...document.querySelectorAll('.header-right [data-action=new]')].find(x=>x.getClientRects().length);return {cls:document.documentElement.classList.contains('v195-scroll'),w:b?Math.round(b.getBoundingClientRect().width):null};});
   await page.evaluate(()=>toast('긴 알림 문장 확인용 — 새 매매 버튼을 가리지 않아야 해요'));await sleep(300);
   r.toast=await page.evaluate(()=>{const t=$('toast').getBoundingClientRect(),e=[...document.querySelectorAll('.header-right [data-action=new]')].find(x=>x.getClientRects().length)||document.querySelector(document.documentElement.classList.contains('v204nav')?'.sidebar':'.v200-tab') /* v204 */,b=e.getBoundingClientRect();return t.bottom<=b.top+1;}) /* v201: 새 매매 버튼 없으면 하단 탭 위 */;
   await page.screenshot({path:path.join(outDir,'fab-390.png')});
   await page.evaluate(()=>{setPage('dashboard');renderAll();});await sleep(400);const mb=page.locator('.v153-more').first();if(await mb.count()){await mb.tap();await sleep(500);}
   r.sheetBybit=await page.evaluate(()=>[...document.querySelectorAll('[data-v161-j="bybit"]')].some(e=>e.getClientRects().length>0));}
  await ctx.close();return r;};
 rep.m=await drag('');rep.mOff=await drag('&v195=0');
 /* ---------- 전체 탭(home.html) ---------- */
 const home=async(W,q)=>{const M=mobile(W);const ctx=await browser.newContext({viewport:{width:W,height:M?844:900},isMobile:M,hasTouch:M,deviceScaleFactor:M?2:1,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
   window.fetch=async(u)=>{u=String(u&&u.url||u);if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1450]}]});return J('{"message":"nf"}',404);};
   const now=Date.now(),day=new Date(now).toISOString().slice(0,10),kd=new Date(now+9*36e5).toISOString().slice(0,10);localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1450,at:now,src:'qa'}));
   localStorage.setItem('tj-v174-sum:HL',JSON.stringify({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',tz:'UTC',at:now-60e3,acct:10000,today:day,days:{[day]:1119.24},rd:{},lim:[],open:[{n:'BTC',s:'long',q:0.1,avg:95000,risk:null},{n:'ETH',s:'short',q:2,avg:3420,risk:160}],openN:2,recent:[{n:'BTC',d:day,pnl:82.32,R:null,s:'long'}],
    heat:{v:1,mode:'hl',cur:'USDC',amount:160,excl:1,n:2,at:now-60e3,rows:[{n:'BTC',s:'long',stop:null,loss:null,src:'none',excl:true},{n:'ETH',s:'short',stop:3500,loss:160,src:'hl',excl:false}]}}));
   localStorage.setItem('tj-v174-sum:US',JSON.stringify({v:1,scope:'US',label:'미국 주식',cur:'USD',tz:'UTC',at:now-120e3,acct:8000,today:day,days:{[day]:-111.11},rd:{[day]:-1.07},lim:[],open:[{n:'NVDA',s:'long',q:5,avg:180,risk:50},{n:'MSFT',s:'long',q:2,avg:400,risk:null}],openN:2,recent:[],
    heat:{v:1,mode:'journal',cur:'USD',amount:50,excl:1,n:2,at:now-120e3,rows:[{n:'MSFT',s:'long',stop:null,loss:null,src:'none',excl:true},{n:'NVDA',s:'long',stop:170,loss:50,src:'journal',excl:false}]}}));
   localStorage.setItem('tj-v174-sum:NAMUH',JSON.stringify({v:1,scope:'NAMUH',label:'국내 주식',cur:'KRW',tz:'Asia/Seoul',at:now-300e3,acct:20000000,today:kd,days:{},rd:{},lim:[],open:[{n:'삼현',s:'long',q:100,avg:72700,risk:55000}],openN:1,recent:[],
    heat:{v:1,mode:'journal',cur:'KRW',amount:55000,excl:0,n:1,at:now-300e3,rows:[{n:'삼현',s:'long',stop:72150,loss:55000,src:'journal',excl:false}]}}));});
  const p=await ctx.newPage();p.on('pageerror',e=>rep.errors.push('home'+W+q+': '+e.message));await p.goto(base+'home.html'+(q?q+'&':'?')+'v200unit=0') /* v200 ④ R 표시는 t205 */;await sleep(1500);
  const r=await p.evaluate(()=>{const h=$('heat');const vis=e=>!!e&&!e.hidden&&e.getClientRects().length>0;
   const card=j=>document.querySelector('a.card[data-j="'+j+'"]');const cells=j=>[...card(j).querySelectorAll('.cell')].map(c=>c.querySelector('i').textContent);
   const bh=[...document.querySelectorAll('.cell b')].map(b=>b.getClientRects().length);
   return {heat:vis(h),rows:h?[...h.querySelectorAll('li.hr')].map(li=>li.querySelector('.bd').textContent+':'+li.querySelector('.nm').textContent):[],
    href:h&&h.querySelector('li.hr a')?h.querySelector('li.hr a').getAttribute('href'):'',big:h&&h.querySelector('.hbig')?h.querySelector('.hbig').innerText.replace(/\s+/g,' '):'',
    hl:cells('hyperliquid'),us:cells('us'),oneLine:bh.every(n=>n===1),ver:homeDebug().ver,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  await p.screenshot({path:path.join(outDir,'home-'+W+(q?'-off':'')+'.png'),fullPage:true});
  if(!q){const nav=v205Nav(p,/journal=hyperliquid/);await p.locator('#heat li.hr a').first().click();const x=await nav;r.go=x?x.go:null;r.req=x?x.req:null;}
  await ctx.close();return r;};
 rep.home1440=await home(1440,'');rep.home390=await home(390,'');rep.homeOff=await home(1440,'?v195=0');
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

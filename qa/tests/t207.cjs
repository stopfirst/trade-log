/* v202 QA — v200 시리즈 C: ⑥ 거래 상세 순서(차트 → 숫자 칸)·'포지션 운영' 칸 접기(추매·체결 타임라인·펀딩비) ⑧ PC 부제 숨김·1280px 이상 대시보드 2열 — 모의만, 외부 연결 없음.
   HL 일지: 종료 SOL(부분 청산 2회)·열린 ETH(추매 1건). PC 1440 · 폰 390 · 킬스위치 ?v202=0. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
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
const P=async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const R={};const c=()=>v200Debug().c||{};
 const V=e=>!!e&&e.checkVisibility();const sm=d=>{const s=d.querySelector(':scope>summary');return s?s.textContent.replace(/\s+/g,' ').trim():null;};
 setPage('records');openTrade('h2');await w(1200);let C=c();R.h2={chartFirst:C.chartFirst,folds:C.folds,sum:[...document.querySelectorAll('#tradeDialog details.v202-f')].map(sm),
  tlVis:!!V(document.querySelector('#tradeDialog .timeline'))};
 const tl=document.querySelector('#tradeDialog details.v202-f[data-v202k="tl"]');if(tl){tl.querySelector('summary').click();await w(100);}
 R.h2.open=c().folds;renderDetail();await w(300);R.h2.keep=c().folds;R.h2.tlVis2=!!V(document.querySelector('#tradeDialog .timeline'));
 $('tradeDialog').close();await w(200);
 openTrade('oETH');await w(1200);C=c();R.eth={chartFirst:C.chartFirst,folds:C.folds,sum:[...document.querySelectorAll('#tradeDialog details.v202-f')].map(sm)};
 const fd=document.querySelector('#tradeDialog details.v202-f[data-v202k="fund"]');R.eth.fundBtn0=!!V(document.querySelector('#tradeDialog [data-funding-add]'));
 if(fd){fd.querySelector('summary').click();await w(100);}R.eth.fundBtn1=!!V(document.querySelector('#tradeDialog [data-funding-add]'));
 R.eth.add=!!document.querySelector('#tradeDialog details.v202-f[data-v202k="add"] #v90Card');R.eth.notesStay=!!document.querySelector('#v71Card #v90Notes');
 const fold=[...document.querySelectorAll('#tradeDialog details.v202-f')];R.eth.inMan=fold.every(d=>d.parentElement&&d.parentElement.matches('section.v76-manage'));
 $('tradeDialog').close();await w(200);
 setPage('dashboard');renderAll();await w(600);const pg=$('page-dashboard');const a=$('accountRiskDashboard').getBoundingClientRect(),g=pg.querySelector(':scope>.grid-dashboard').getBoundingClientRect();
 R.dash={d2:pg.classList.contains('v202-d2'),grid:getComputedStyle(pg).display,side:g.left>a.right-1&&Math.abs(g.top-a.top)<2,over:document.documentElement.scrollWidth>innerWidth};
 R.sub=!!$('pageSubtitle').getClientRects().length;R.err=c().err||null;R.ver=[APP_VER,document.querySelector('meta[data-v]').dataset.v];return R;};
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});const OUT={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/?journal=hyperliquid';
 for(const [k,W,qs] of [['pc',1440,''],['ph',390,''],['mid',1200,''],['off',1440,'&v202=0']]){const M=W<500;
  const ctx=await browser.newContext({viewport:{width:W,height:M?844:900},isMobile:M,hasTouch:M,deviceScaleFactor:1,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init,[A]);
  const page=await ctx.newPage();page.on('pageerror',e=>OUT.errors.push(k+': '+e.message));
  try{await page.goto(base+qs);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await page.waitForTimeout(800);await page.evaluate(seed);await page.waitForTimeout(2000);
   OUT[k]=await page.evaluate(P);if(k==='pc'||k==='ph'){await page.evaluate(()=>{setPage('records');openTrade('oETH');});await page.waitForTimeout(1500);await page.screenshot({path:outDir+'/t207-'+k+'-detail.png'});await page.evaluate(()=>{const m=document.querySelector('#tradeDialog section.v76-manage');if(m)m.scrollIntoView();});await page.waitForTimeout(300);await page.screenshot({path:outDir+'/t207-'+k+'-manage.png'});await page.evaluate(()=>$('tradeDialog').close());
    await page.evaluate(()=>{setPage('dashboard');renderAll();});await page.waitForTimeout(800);await page.screenshot({path:outDir+'/t207-'+k+'-dash.png',fullPage:true});}}catch(e){OUT.errors.push(k+' '+e.message);}
  await ctx.close();}
 console.log(JSON.stringify(OUT));await browser.close();srv.close();})().catch(e=>{console.log(JSON.stringify({errors:['fatal '+e.message]}));process.exit(0);});

/* v204 QA — 폰 줄 위치 교체(시장 탭 위 · 페이지 줄 하단) · 하단 '＋' 제거 · 홈 '전체 자산' 카드 — 모의만, 외부 연결 없음. 킬스위치 ?v204=0. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});const html=fs.readFileSync(htmlPath),home=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?home:html);}).listen(0);
const digests=(J)=>{const now=Date.now();localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1450,at:now,src:'qa'}));
 if(J!=='HL')localStorage.setItem('tj-v174-sum:HL',JSON.stringify({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',at:now-60e3,acct:10000,days:{},rd:{},lim:[],open:[{n:'BTC',s:'long',q:0.1,avg:95000,risk:null},{n:'ETH',s:'short',q:2,avg:3420,risk:160}],openN:2,recent:[],
  heat:{v:1,mode:'hl',cur:'USDC',amount:160,excl:1,n:2,at:now-60e3,rows:[{n:'ETH',s:'short',stop:3500,loss:160,src:'hl',excl:false},{n:'BTC',s:'long',stop:null,loss:null,src:'none',excl:true}]}}));
 if(J!=='US')localStorage.setItem('tj-v174-sum:US',JSON.stringify({v:1,scope:'US',label:'미국 주식',cur:'USD',at:now-120e3,acct:8000,days:{},rd:{},lim:[],open:[{n:'NVDA',s:'long',q:5,avg:180,risk:50}],openN:1,recent:[],
  heat:{v:1,mode:'journal',cur:'USD',amount:50,excl:0,n:1,at:now-120e3,rows:[{n:'NVDA',s:'long',stop:170,loss:50,src:'journal',excl:false}]}}));
 if(J!=='NAMUH')localStorage.setItem('tj-v174-sum:NAMUH',JSON.stringify({v:1,scope:'NAMUH',label:'국내 주식',cur:'KRW',at:now-300e3,acct:20000000,days:{},rd:{},lim:[],open:[{n:'삼현',s:'long',q:100,avg:72700,risk:55000}],openN:1,recent:[],
  heat:{v:1,mode:'journal',cur:'KRW',amount:55000,excl:0,n:1,at:now-300e3,rows:[{n:'삼현',s:'long',stop:72150,loss:55000,src:'journal',excl:false}]}}));};
const initUS=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const PRJ='https://qa0000000000000000.supabase.co';
 localStorage.setItem('tj:supabase-config-v1',JSON.stringify({url:PRJ,key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'}));localStorage.setItem('tj:v14-keep-login','1');
 localStorage.setItem('tj:supabase-session-v1',JSON.stringify({project:PRJ,access_token:'tokP',refresh_token:'rP',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:'qa@example.com'}}));
 const B={NVDA:180,AAPL:250,GDXU:100,QNT:95,TSLA:420,MSFT:400,TXG:20};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1450]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/')){const p=decodeURIComponent(u.split('.supabase.co')[1]);
   if(p.startsWith('/rest/v1/kw_bars')){const q=new URLSearchParams(p.split('?')[1]);const sym=(q.get('symbol')||'').replace(/^eq\./,''),res=(q.get('res')||'').replace(/^eq\./,'');const a=+((q.getAll('t').find(x=>x.startsWith('gt.'))||'gt.0').slice(3)),b=+((q.getAll('t').find(x=>x.startsWith('lte.'))||'lte.0').slice(4));
    const iv=res==='1d'?864e5:res==='60m'?36e5:6e4;const out=[];const base=B[sym]||100;for(let t=Math.ceil((a+1)/iv)*iv;t<=b&&out.length<1000;t+=iv){const d=new Date(t);const et=(d.getUTCHours()*60+d.getUTCMinutes()-5*60+1440)%1440;if(res!=='1d'&&(et<9.5*60||et>=16*60))continue;const w=new Date(t-5*36e5).getUTCDay();if(res!=='1d'&&(w===0||w===6))continue;const o1=base*(1+0.02*Math.sin(t/(5*36e5)));const c1=base*(1+0.02*Math.sin((t+iv)/(5*36e5)));out.push({t,o:o1,h:Math.max(o1,c1)*1.002,l:Math.min(o1,c1)*0.998,c:c1,v:1000});}return J(out);}
   if(p.includes('/rpc/'))return J('null');return J('[]');}
  return J('{"message":"nf"}',404);};};
const seedUS=()=>{const A='0123456789abcdef',D='2026-12-29',T=s=>Date.parse(D+'T'+s+'+09:00');
 const snap=(asOf,positions,rows,orders)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:D,asOf,
  realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows,reportedTotal:rows.length?rows.map(r=>r.reportedNet).reduce((a,b)=>(Number(a)+Number(b)).toFixed(2)):'0'},
  positions:positions.map(([symbol,q,px])=>({symbol,currency:'USD',quantity:q,averagePrice:px,currentPrice:px,reportedValue:null,reportedPnl:'0'})),
  summary:{currency:'USD',reportedSecuritiesValue:'10000'},orders});
 const sell={key:'k2',orderId:'1002',orderDate:D,currency:'USD',symbol:'GDXU',side:'매도',reportedQuantity:'10',reportedPrice:'98.889',reportedTime:'23:50:00',status:'체결'};
 state.settings.account=8000;state.settings.openMax=6;state.trades=[];
 let s=KJ.apply(state,[snap(T('23:15:00'),[['GDXU','10','110'],['QNT','5','100'],['NVDA','5','180'],['AAPL','3','250']],[],[])]);s.trades=s.trades.map(normaliseTrade);
 for(const t of s.trades){if(t.name==='GDXU'){t.stop0=100;t.stop=100;t.initialRisk=100;}if(t.name==='AAPL')t.oneLine='메모 AAPL';}
 s=KJ.apply(s,[snap(T('23:55:00'),[['NVDA','5','180']],[{date:D,symbol:'GDXU',currency:'USD',quantity:'10',reportedNet:'-111.11',averageBuyPrice:'110',averageSellPrice:'98.889',commission:'0',tax:'0'}],[sell])]);
 s.trades=s.trades.map(normaliseTrade);const nv=s.trades.find(t=>t.name==='NVDA');nv.stop=170;nv.stop0=170;nv.initialRisk=50;
 state=s;
 /* 수동 종료 거래 몇 개 */
 const ev=(id,ts,sh,px)=>{const d=new Date(ts);return {id,date:d.toISOString().slice(0,10),time:d.toISOString().slice(11,19),timestamp:ts,shares:sh,price:px,fee:1,seq:ts/1000};};
 for(let i=0;i<6;i++){const t0=Date.parse('2026-12-'+String(10+i*3).padStart(2,'0')+'T15:00:00Z');const p=150+i*10;const win=i%3!==1;
  state.trades.push(normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'m'+i,at:t0,name:['TSLA','MSFT','AMD','PLTR','META','SMCI'][i],direction:'long',date:new Date(t0).toISOString().slice(0,10),stop:p*0.97,stop0:p*0.97,initialRisk:+(p*0.03*20).toFixed(2),setup:'돌파',process:'unreviewed',review:'',entryComment:i%2?'갭 상승 후 첫 눌림':'',oneLine:i%2?'계획대로':'',lossType:win?undefined:'C',violations:[],
   entries:[ev('me'+i,t0,20,p)],fills:[ev('mf'+i,t0+3*36e5,20,win?p*1.05:p*0.97)],funding:[],images:[]}));}
 return state.trades.map(t=>t.name+':'+(KJ.isBroker(t)?KJ.kind(t):'manual'));};
const P=async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const R={};const H=innerHeight;
 const vis=e=>!!e&&e.checkVisibility();const tb=$('v200Tab'),sb=document.querySelector('.sidebar');
 const geo=()=>{const t=tb&&vis(tb)?tb.getBoundingClientRect():null,s=sb.getBoundingClientRect();return {tabTop:t?Math.round(t.top):null,tabBot:t?Math.round(t.bottom):null,sbTop:Math.round(s.top),sbBot:Math.round(s.bottom),sbVis:vis(sb)&&s.height>0};};
 setPage('records');renderAll();await w(600);
 R.tabs=tb?[...tb.querySelectorAll('button')].map(b=>b.dataset.v200t):null;R.tabVis=vis(tb);
 const g=geo();R.tabAtTop=g.tabTop===0;R.sbAtBottom=g.sbVis&&Math.abs(g.sbBot-H)<=1;
 R.pages=[...sb.querySelectorAll('.nav>button,.nav>.v153-more')].filter(vis).map(b=>(b.getAttribute('aria-label')||b.textContent).trim());
 const mn=getComputedStyle(document.querySelector('.main'));R.padTopOk=parseFloat(mn.paddingTop)>=(g.tabBot||0);R.padBotOk=parseFloat(mn.paddingBottom)>=H-g.sbTop;
 /* 맨 아래까지 내렸을 때 마지막 카드가 하단 줄에 안 가림 */
 window.scrollTo(0,document.documentElement.scrollHeight);await w(300);const cards=[...document.querySelectorAll('#page-records #recordList .record-card')].filter(vis);const lc=cards[cards.length-1];
 const endEl=document.getElementById('v197End');const last=[lc,endEl&&vis(endEl)?endEl:null].filter(Boolean).map(e=>e.getBoundingClientRect().bottom);R.lastClear=last.length>0&&Math.max(...last)<=geo().sbTop+1;window.scrollTo(0,0);await w(200);
 /* 입력 중: 하단 페이지 줄 숨김, 위 시장 탭 그대로 */
 const s=document.querySelector('#page-records .search input');s.focus();await w(250);const g1=geo();R.kbSb=g1.sbVis;R.kbTab=vis(tb);s.blur();await w(400);R.kbSb2=geo().sbVis;
 /* 더보기 시트 · 토스트 · 새 버전 바: 하단 줄 위 */
 const mb=sb.querySelector('.v153-more');if(mb){mb.click();await w(300);const si=document.querySelector('#v153Sheet:not([hidden]) .v153-sheet-in');R.moreOk=!!si&&vis(si)&&si.getBoundingClientRect().bottom<=geo().sbTop+1;document.querySelector('#v153Sheet')&&(document.querySelector('#v153Sheet').hidden=true);await w(150);}
 toast('QA v204');await w(300);const to=[...document.querySelectorAll('.toast')].find(vis);R.toastOk=!!to&&to.getBoundingClientRect().bottom<=geo().sbTop+1;
 try{v200VerBar();await w(100);const vb=$('v200Ver');R.verOk=vis(vb)&&vb.getBoundingClientRect().bottom<=geo().sbTop+1;vb.hidden=true;}catch(e){R.verOk='err '+e.message;}
 /* 하단 페이지 줄로 이동 · 시장 탭 '복기' */
 const cal=sb.querySelector('.nav>button[data-page="calendar"]');cal.click();await w(400);R.navCal=currentPage;
 const wk=tb&&tb.querySelector('[data-v200t="weekly"]');if(wk){wk.click();await w(400);R.navWeekly=currentPage;R.weeklyOn=wk.getAttribute('aria-current')==='page'||tb.querySelector('[data-v200t="weekly"]').classList.contains('on');}
 /* 새 매매(진입 전 점검) 기능은 그대로 */
 openNew();await w(400);R.newOk=!!document.querySelector('dialog[open]');document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 R.over=document.documentElement.scrollWidth-innerWidth;
 R.ver=[APP_VER,document.querySelector('meta[data-v]').dataset.v];return R;};
const PC=()=>{const vis=e=>!!e&&e.checkVisibility();const sb=document.querySelector('.sidebar').getBoundingClientRect();const nb=document.querySelector('.page-head [data-action="new"]');
 return {tabVis:vis(document.getElementById('v200Tab')),newBtn:vis(nb),sbLeft:sb.left===0&&sb.height>=innerHeight-1&&sb.width<400,over:document.documentElement.scrollWidth-innerWidth};};
const HM=()=>{const vis=e=>!!e&&e.checkVisibility();const t=document.getElementById('tab'),a=document.getElementById('assets'),H=innerHeight;
 const R={links:t&&vis(t)?[...t.querySelectorAll('a')].map(x=>x.textContent.trim()):null};if(R.links){const r=t.getBoundingClientRect();R.tabTop=Math.round(r.top);R.padOk=parseFloat(getComputedStyle(document.querySelector('main')).paddingTop)>=r.bottom;}
 R.assets=vis(a);if(R.assets){R.afterNow=document.getElementById('now').nextElementSibling===a;const ab=a.querySelector('.abig'),ak=ab.querySelector('.ak'),au=ab.querySelector('.au');R.big=(ak||ab).textContent.trim();R.usd=au?au.textContent.replace(/[·\s\u00a0]/g,''):null;R.w2=ab.classList.contains('w2');R.usdLine=au&&ak?(au.getBoundingClientRect().top>ak.getBoundingClientRect().bottom-4?'below':'same'):null;R.usdFs=au?getComputedStyle(au).fontSize:null;if(au&&ak){const bl=e=>{const z=document.createElement('span');z.style.cssText='display:inline-block;width:0;height:0';e.appendChild(z);const y=z.getBoundingClientRect().bottom;z.remove();return y;};R.usdBase=ab.classList.contains('w2')?null:Math.round(bl(au)-bl(ak));R.usdRatio=Math.round(parseFloat(getComputedStyle(au).fontSize)/parseFloat(getComputedStyle(ak).fontSize)*100)/100;const sm=a.querySelector('li.ar span:last-child small');R.usdMuted=!!sm&&getComputedStyle(au).color===getComputedStyle(sm).color;}R.abigOver=ab.scrollWidth>ab.clientWidth+1;R.rows=[...a.querySelectorAll('li.ar')].map(li=>li.innerText.replace(/\s+/g,' ').trim());}
 R.ver=document.querySelector('meta[data-v]').dataset.v;R.over=document.documentElement.scrollWidth-innerWidth;R.dbg=(window.homeDebug&&homeDebug().v204)||null;return R;};
const noFx=()=>{localStorage.removeItem('tj-v175-fx');const f=window.fetch;window.fetch=async(u,o)=>{if(String(u&&u.url||u).startsWith('https://scanner.tradingview.com'))throw Error('qa no fx');return f(u,o);};};
const hFetch=()=>{window.fetch=async(u)=>{u=String(u&&u.url||u);const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1450]}]});return J('{"message":"nf"}',404);};};
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});const OUT={errors:[]};const base='http://127.0.0.1:'+srv.address().port;
 const mk=async(W,k,inits)=>{const M=W<600;const ctx=await browser.newContext({viewport:{width:W,height:M?844:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});for(const [f,a] of inits)await ctx.addInitScript(f,a);const page=await ctx.newPage();
  page.on('pageerror',e=>OUT.errors.push(k+': '+e.message));page.on('console',m=>{if(m.type()==='error')OUT.errors.push(k+' console: '+m.text().slice(0,160));});return {ctx,page};};
 for(const [k,W,qs] of [['ph',390,''],['off',390,'&v204=0'],['pc',1440,'']]){const {ctx,page}=await mk(W,k,[[initUS],[digests,'US']]);
  try{await page.goto(base+'/?journal=us'+qs);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await page.waitForTimeout(800);
   await page.evaluate(seedUS);await page.evaluate(async()=>{await persist();renderAll();});await page.waitForTimeout(1500);
   OUT[k]=k==='pc'?await page.evaluate(PC):await page.evaluate(P);if(k==='ph'){await page.evaluate(()=>{setPage('records');window.scrollTo(0,0);});await page.waitForTimeout(500);await page.screenshot({path:outDir+'/t211-ph-records.png'});}}catch(e){OUT.errors.push(k+' '+e.message);}
  await ctx.close();}
 for(const [k,W,qs,extra] of [['h390',390,'',null],['h1440',1440,'',null],['hNoNh',390,'','nonh'],['hNoFx',390,'','nofx'],['hBig',390,'','big'],['hOff',390,'?v204=0',null]]){
  const inits=[[hFetch],[digests,'X']];if(extra==='nonh')inits.push([()=>localStorage.removeItem('tj-v174-sum:NAMUH')]);if(extra==='nofx')inits.push([noFx]);if(extra==='big')inits.push([()=>{const k='tj-v174-sum:NAMUH',o=JSON.parse(localStorage.getItem(k));o.acct=123456789012345;localStorage.setItem(k,JSON.stringify(o));}]);
  const {ctx,page}=await mk(W,k,inits);try{await page.goto(base+'/home.html'+qs);await page.waitForTimeout(1500);OUT[k]=await page.evaluate(HM);if(k==='h390'||k==='hBig')await page.screenshot({path:outDir+'/t211-home-'+(k==='hBig'?'390-big':'390')+'.png'});}catch(e){OUT.errors.push(k+' '+e.message);}await ctx.close();}
 console.log(JSON.stringify(OUT));await browser.close();srv.close();})().catch(e=>{console.log(JSON.stringify({errors:['fatal '+e.message]}));process.exit(0);});

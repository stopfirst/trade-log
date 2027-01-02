/* v201 QA — v200 시리즈 B: ③ 폰 하단 탭 ⑤ 카드 스와이프·PC 마우스 단추 ⑩ 새 버전 알림 (⑦ 차트 [편집] 잠금은 t200 끌기 검사) — 모의만, 외부 연결 없음.
   미국(키움) 일지: ZETA·APP(보유) + 종료 수동 TSLA(이익)·MSFT(손실). PC 1440 · 폰 390, 전체 탭, 킬스위치 ?v200=0. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html0=fs.readFileSync(htmlPath,'utf8'),home0=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'),'utf8');
const SV={v:1};const LM1=new Date(Date.now()-3*864e5).toUTCString(),LM2=new Date(Date.now()-60e3).toUTCString();
const bump=(s)=>s.replace(/(<meta name="theme-color"[^>]*data-v=")([^"]+)"/,'$1$2-next"');
const srv=http.createServer((q,r)=>{const home=q.url.startsWith('/home.html');let body=home?home0:html0;if(SV.v===2)body=bump(body);
 r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Last-Modified':SV.v===2?LM2:LM1,'ETag':'"'+(home?'h':'i')+SV.v+'"'});r.end(q.method==='HEAD'?undefined:body);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});const f0=window.fetch.bind(window);
 window.fetch=async(u,o={})=>{const s=String(u&&u.url||u);if(s.startsWith(location.origin)||s.startsWith('/')||!/^https?:/.test(s))return f0(u,o);await new Promise(r=>setTimeout(r,10));
  if(s.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(s.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(s.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};
 localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:Date.now(),src:'qa'}));window.__mark=1;};
const seedUS=()=>{const A='0123456789abcdef',D='2026-10-30',T=s=>Date.parse(D+'T'+s+'+09:00');
 const snap=(asOf,positions)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:A,orderDate:D,asOf,realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows:[],reportedTotal:'0'},
  positions:positions.map(([symbol,q,px])=>({symbol,currency:'USD',quantity:q,averagePrice:px,currentPrice:px,reportedValue:null,reportedPnl:'0'})),summary:{currency:'USD',reportedSecuritiesValue:'10000'},orders:[]});
 state.settings.account=37000;state.settings.openMax=6;state.trades=[];
 const s=KJ.apply(state,[snap(T('09:30:00'),[['ZETA','25','40.11'],['APP','2','523.05']])]);s.trades=s.trades.map(normaliseTrade);for(const t of s.trades){if(t.name==='ZETA'){t.stop0=35.81;t.stop=35.81;}if(t.name==='APP'){t.stop0=481.49;t.stop=481.49;}}state=s;
 const ev=(id,ts,sh,px)=>{const d=new Date(ts);return {id,date:d.toISOString().slice(0,10),time:d.toISOString().slice(11,19),timestamp:ts,shares:sh,price:px,fee:1,seq:ts/1000};};
 for(let i=0;i<2;i++){const t0=Date.parse('2026-10-2'+(6+i)+'T15:00:00Z');const p=150+i*10;
  state.trades.push(normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'m'+i,at:t0,name:['TSLA','MSFT'][i],direction:'long',date:new Date(t0).toISOString().slice(0,10),stop:p*0.97,stop0:p*0.97,initialRisk:+(p*0.03*20).toFixed(2),setup:'돌파',process:'unreviewed',review:'',violations:[],
   entries:[ev('me'+i,t0,20,p)],fills:[ev('mf'+i,t0+3*36e5,20,i?p*0.97:p*1.05)],funding:[],images:[]}));}{const t0=Date.parse('2026-10-29T15:00:00Z');state.trades.push(normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'o1',at:t0,name:'NVDA',direction:'long',date:'2026-10-29',stop:170,stop0:170,initialRisk:200,setup:'돌파',process:'unreviewed',review:'',violations:[],entries:[ev('oe1',t0,20,180)],fills:[],funding:[],images:[]}));}
 return state.trades.length;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* 합성 터치 스와이프(카드 위에서 가로/세로) */
const swipe=(page,sel,dx,dy)=>page.evaluate(([sel,dx,dy])=>{const el=document.querySelector(sel);if(!el)return 'no el';el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();const x0=r.left+r.width/2,y0=r.top+r.height/2;
 const mk=(type,x,y)=>{const t=new Touch({identifier:7,target:el,clientX:x,clientY:y});return new TouchEvent(type,{touches:type==='touchend'?[]:[t],changedTouches:[t],targetTouches:type==='touchend'?[]:[t],cancelable:true,bubbles:true});};
 el.dispatchEvent(mk('touchstart',x0,y0));let pre=0;for(let i=1;i<=8;i++){const e=mk('touchmove',x0+dx*i/8,y0+dy*i/8);el.dispatchEvent(e);if(e.defaultPrevented)pre++;}el.dispatchEvent(mk('touchend',x0+dx,y0+dy));el.click();return pre;},[sel,dx,dy]);
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const ctxOf=async W=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:844},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);return ctx;};
 const boot=async(W,q)=>{SV.v=1;const ctx=await ctxOf(W);const page=await ctx.newPage();page.on('pageerror',e=>rep.errors.push('us'+W+q+': '+e.message));
  await page.goto(URL0+'?journal=us'+(q||''));await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await sleep(600);
  await page.evaluate(seedUS);await page.evaluate(async()=>{await persist();setPage('dashboard');renderAll();});await sleep(900);return {ctx,page};};
 const vis=(page,sel)=>page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden';},sel);
 /* ---- 폰 ---- */
 {const {ctx,page}=await boot(390);const P={};
  P.tab=await page.evaluate(()=>{const n=document.getElementById('v200Tab');if(!n)return null;const r=n.getBoundingClientRect();return {labels:[...n.children].map(b=>b.textContent.trim()),bottom:Math.round(r.bottom)===innerHeight,on:[...n.querySelectorAll('.on')].map(b=>b.textContent.trim()),
   jbar:getComputedStyle(document.querySelector('.journal-bar')).display,fab:(()=>{const b=document.querySelector('.page-head [data-action="new"]');return b?getComputedStyle(b).display:null;})(),navTop:document.documentElement.classList.contains('v204nav')?(Math.round(document.querySelector('.sidebar').getBoundingClientRect().bottom)===innerHeight?'bottom':'x'):Math.round(document.querySelector('.sidebar').getBoundingClientRect().top)} /* v204: 페이지 줄 하단 */;});
  await page.evaluate(()=>{setPage('records');recordStatus='all';renderRecords();});await sleep(600);
  P.cover=await page.evaluate(async()=>{window.scrollTo(0,document.body.scrollHeight);await new Promise(r=>setTimeout(r,400));const c=[...document.querySelectorAll('#recordList .record-card[data-open]')].filter(e=>e.getClientRects().length);const last=c[c.length-1];
   const tab=(document.documentElement.classList.contains('v204nav')?document.querySelector('.sidebar'):document.getElementById('v200Tab')).getBoundingClientRect() /* v204: 하단 = 페이지 줄 */;return last?Math.round(last.getBoundingClientRect().bottom)<=Math.round(tab.top):null;});
  await page.screenshot({path:path.join(outDir,'ph-records.png')});
  /* 세로 끌기 = 스와이프 아님 */
  P.vert=await swipe(page,'#recordList .record-card[data-open="m0"]',8,-90);await sleep(300);P.vertSheet=await vis(page,'#v200Rev');P.vertDetail=await page.evaluate(()=>!!document.querySelector('#tradeDialog[open]'));
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  /* 왼쪽 = 복기 시트(이익 거래: 손실 유형 없음) */
  P.left=await swipe(page,'#recordList .record-card[data-open="m0"]',-110,6);await sleep(400);
  P.sheet0=await page.evaluate(()=>{const d=document.getElementById('v200Rev');return d&&d.open?{name:d.querySelector('.v200-sh-h b').textContent,chips:d.querySelectorAll('[data-v200lt]').length,detail:!!document.querySelector('#tradeDialog[open]')}:null;});
  await page.fill('#v200Rev input','빠른 복기 메모');await page.click('#v200Rev [data-v200save]');await sleep(1200);
  P.saved0=await page.evaluate(()=>({one:state.trades.find(t=>t.id==='m0').oneLine,open:!!document.querySelector('#v200Rev[open]'),card:(document.querySelector('#recordList .record-card[data-open="m0"] .v135-cline')||{}).textContent||''}));
  /* 손실 거래: 손실 유형 C */
  await swipe(page,'#recordList .record-card[data-open="m1"]',-110,4);await sleep(400);P.chips1=await page.evaluate(()=>document.querySelectorAll('#v200Rev[open] [data-v200lt]').length);
  if(P.chips1){await page.click('#v200Rev [data-v200lt="C"]');await page.click('#v200Rev [data-v200save]');await sleep(1200);}P.saved1=await page.evaluate(()=>state.trades.find(t=>t.id==='m1').lossType||null);
  /* 오른쪽 = 스탑 변경(보유 중) */
  const zid=await page.evaluate(()=>state.trades.find(t=>t.name==='ZETA').id);
  P.right=await swipe(page,'#recordList .record-card[data-open="o1"]',110,4);await sleep(500);P.stop=await page.evaluate(()=>{const a=document.getElementById('actionDialog');return a&&a.open?{title:document.getElementById('actionTitle').textContent,val:(document.querySelector('#stopForm [name=stop]')||{}).value}:null;});
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  await swipe(page,`#recordList .record-card[data-open="${zid}"]`,110,4);await sleep(1800);P.stopKj=await page.evaluate(()=>{const a=document.getElementById('actionDialog'),d=document.getElementById('tradeDialog');return {action:!!(a&&a.open),detail:!!(d&&d.open),at:v200Debug().b.n.stopAt||null};});
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  await swipe(page,'#recordList .record-card[data-open="m0"]',110,4);await sleep(400);P.stopClosed=await page.evaluate(()=>!!document.querySelector('#actionDialog[open]'));
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  /* 탭: ＋ / 복기 / HL */
  if(!(await page.$('#v200Tab .v200-tnew')))P.plus=null /* v204: 하단 '＋' 없음 */;else{await page.click('#v200Tab .v200-tnew');await sleep(500);P.plus=await page.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id));await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));}
  await page.click('#v200Tab [data-v200t="weekly"]');await sleep(500);P.weekly=await page.evaluate(()=>({page:currentPage,on:[...document.querySelectorAll('#v200Tab .on')].map(b=>b.textContent.trim())}));
  await page.click('#v200Tab [data-v200t="us"]');await sleep(400);P.self=await page.evaluate(()=>currentPage);
  await page.screenshot({path:path.join(outDir,'ph-dash.png')});
  const [u]=await Promise.all([page.waitForURL(/journal=hyperliquid/,{timeout:8000}).then(()=>page.url()).catch(()=>null),page.click('#v200Tab [data-v200t="hyperliquid"]')]);P.hl=u?u.replace(/^.*\?/,''):null;
  P.dbg=await page.evaluate(()=>{const d=window.v200Debug?v200Debug().b:null;return d?{tab:d.tab,swipe:d.swipe,chart:d.chart,locked:d.locked}:null;});
  rep.ph=P;await ctx.close();}
 /* ---- PC ---- */
 {const {ctx,page}=await boot(1440);const P={};
  P.tab=await vis(page,'#v200Tab');P.jbar=await vis(page,'.journal-bar');P.fab=await vis(page,'.page-head [data-action="new"]');P.edit=await page.evaluate(()=>!!document.documentElement.classList.contains('v200-clk'));
  await page.evaluate(()=>{setPage('records');recordStatus='all';renderRecords();});await sleep(600);
  const zid=await page.evaluate(()=>state.trades.find(t=>t.name==='ZETA').id);const row=await page.locator(`#recordList .record-desktop tr[data-open="${zid}"]`).first().boundingBox();
  if(row){await page.mouse.move(row.x+200,row.y+row.height/2);await sleep(300);}
  P.hov=await page.evaluate(()=>{const h=document.getElementById('v200Hov');return h&&!h.hidden?[...h.querySelectorAll('button')].map(b=>b.textContent):null;});
  if(P.hov){await page.click('#v200Hov [data-v200h="rev"]');await sleep(400);P.rev=await page.evaluate(()=>{const d=document.getElementById('v200Rev');return d&&d.open?d.querySelector('.v200-sh-h b').textContent:null;});}
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  /* ⑩ 새 버전: 서버가 다시 배포됨 → 바 → 입력 중엔 안 함 → 닫고 탭 → 새로고침 */
  P.ver0=await page.evaluate(()=>v200VerCheck(true));SV.v=2;P.ver1=await page.evaluate(()=>v200VerCheck(true));P.bar=await page.evaluate(()=>{const b=document.getElementById('v200Ver');return b&&!b.hidden?b.textContent:null;});
  await page.evaluate(()=>openTrade(state.trades[0].id));await sleep(400);if(P.bar){await page.evaluate(()=>document.getElementById('v200Ver').click());await sleep(300);}
  P.busy=await page.evaluate(()=>({txt:(document.getElementById('v200Ver')||{}).textContent,mark:window.__mark===1&&!window.V200.reloading}));
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await page.evaluate(()=>{document.activeElement&&document.activeElement.blur&&document.activeElement.blur();window.__mark=5;});
  await sleep(2700);if(P.bar){await Promise.all([page.waitForNavigation({timeout:15000}).catch(()=>null),page.click('#v200Ver')]);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000}).catch(()=>{});}
  P.after=await page.evaluate(()=>({mark:window.__mark,dv:(document.querySelector('meta[name="theme-color"]')||{dataset:{}}).dataset.v.endsWith('-next')}));
  rep.pc=P;await ctx.close();}
 /* ---- 끄기 ---- */
 {const {ctx,page}=await boot(390,'&v200=0');rep.off={tab:await vis(page,'#v200Tab'),jbar:await vis(page,'.journal-bar'),fab:await vis(page,'.page-head [data-action="new"]')};
  await page.evaluate(()=>{setPage('records');renderRecords();});await sleep(500);await swipe(page,'#recordList .record-card[data-open="m0"]',-110,4);await sleep(400);rep.off.sheet=await vis(page,'#v200Rev');rep.off.ver=await page.evaluate(()=>v200VerCheck(true));await ctx.close();}
 /* ---- 전체 탭 ---- */
 for(const [k,W,q] of [['home390',390,''],['home1440',1440,''],['homeOff',390,'?v200=0']]){SV.v=1;const ctx=await ctxOf(W);const p=await ctx.newPage();p.on('pageerror',e=>rep.errors.push(k+': '+e.message));
  await p.addInitScript(()=>{try{localStorage.setItem('tj-v200-lastj','us');}catch{}});await p.goto(URL0+'home.html'+q);await sleep(1200);
  const o=await p.evaluate(()=>{const n=document.getElementById('tab');const v=!!n&&n.getClientRects().length>0&&getComputedStyle(n).display!=='none';return {tab:v?[...n.querySelectorAll('a')].map(a=>a.textContent+'|'+a.getAttribute('href')):null,sw:getComputedStyle(document.getElementById('sw')).display};});
  if(q===''){o.ver0=await p.evaluate(()=>window.v201Ver?v201Ver(true):'none');SV.v=2;o.ver1=await p.evaluate(()=>window.v201Ver?v201Ver(true):'none');o.bar=await p.evaluate(()=>{const b=document.getElementById('ver');return b&&!b.hidden;});}
  await p.screenshot({path:path.join(outDir,k+'.png')});rep[k]=o;await ctx.close();}
 SV.v=1;console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

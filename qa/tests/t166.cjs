/* v166 QA: 복수매매 의심 거래별 수동 끄기·다시 켜기.
   신고 재현(v165 = ?v166=0): 거래 상세 매매일지 줄 '[복수매매 의심]' 배지·손실 유형 'E 제안' 줄에 끌 곳 없음.
   v166: 배지 바로 옆 [복수매매 아님](36px 이상) → 이 거래만 꺼짐(배지·E 제안·규칙 위반·위반 비용·자동 감지·월간 카드·'복수매매 빼면'·복기 오늘 위험 신호·단타 세션),
         그 자리 '복수매매 아님 · 직접 끔' + [다시 켜기], 손실 유형 자리에서도 [다시 켜기], 저장(t.v109Dismiss 'v99revenge')·새로고침 유지, 다른 거래는 그대로,
         HL·미국 주식 둘 다, 360/390/412/1440 넘침 없음, ?v166=0 이면 버튼 없음(v165 그대로 — 이미 끈 거래는 v109 규칙대로 빠짐).
   모의 데이터만(실계정·Supabase 없음). 하네스 = t109. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u);if(u.startsWith('https://api.hyperliquid.xyz'))return J([]);return J({message:'not found'},404);};};
/* L: 손실 청산 / X: L 청산 5분 뒤 다른 종목 진입(복수매매 의심, 손실) / Y: L 청산 3분 뒤 같은 종목 진입(복수매매 의심 + 복기 오늘 위험 신호, 이익) */
const seed=(hl)=>{const D=Date.parse(new Date(Date.now()-86400000).toISOString().slice(0,10)+'T00:00:00Z');
 const ev=(id,ts,sh,px)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.1,seq:ts/1000};};
 const mk=o=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:o.id,at:o.e[0][0],name:o.name,direction:'long',date:new Date(o.e[0][0]).toISOString().slice(0,10),stop:null,initialRisk:100,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',violations:[],entries:o.e.map((x,i)=>ev(o.id+'e'+i,...x)),fills:(o.f||[]).map((x,i)=>ev(o.id+'f'+i,...x)),funding:[],images:[]});
 const A=hl?'BTC':'AAPL',B=hl?'ETH':'TSLA';
 Object.assign(state.settings,{account:10000});
 state.trades=[mk({id:'L',name:A,e:[[D+3600e3,1,100]],f:[[D+2*3600e3,1,90]]}),mk({id:'X',name:B,e:[[D+2*3600e3+5*60e3,1,100]],f:[[D+3*3600e3,1,95]]}),
  mk({id:'Y',name:A,e:[[D+2*3600e3+3*60e3,1,90]],f:[[D+2.5*3600e3,1,93]]})];
 setPage('records');renderAll();return new Date(D).toISOString().slice(0,10);};
const snap=(day)=>{const T=id=>state.trades.find(x=>x.id===id);const D=document.getElementById('tradeDialog');const q=s=>D&&D.querySelector(s);
 const vis=el=>!!(el&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
 const btn=sel=>{const e=q(sel);if(!vis(e))return null;const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),txt:e.textContent.trim()};};
 const m=v99MonthData(day.slice(0,7)),rv=m.rows.find(r=>r.code==='revenge');let v21=null;try{const x=v21dModel(day);v21={n:x.revenge.n,ids:x.revenge.hits.map(h=>h.id)};}catch(e){v21={err:String(e)};}
 const line=q('.v99-line[data-v99-where="detail"]');
 return {open:D&&D.open,id:selectedId,
  badge:!!(line&&vis(line.querySelector('.v99-b[data-v99-code="revenge"]'))),offBtn:btn('.v99-line [data-v166-tg="off"]'),onBtn:btn('.v99-line [data-v166-tg="on"]'),offChip:!!(line&&vis(line.querySelector('.v166-offc'))),
  sglOff:btn('#v142D .v142-sgl [data-v166-tg="off"]'),sglOn:btn('#v142D .v166-sgl [data-v166-tg="on"]'),sug:!!q('#v142D .v142-o.sug'),sglTxt:(q('#v142D .v142-sgl')||{}).textContent||'',
  X:{proc:processOf(T('X')),tags:v46Tags(T('X')),det:v37Detect(T('X')).map(x=>x.code),ds:T('X').v109Dismiss||null,sug:!!v142Sug(T('X'))},
  Y:{proc:processOf(T('Y')),det:v37Detect(T('Y')).map(x=>x.code),ds:T('Y').v109Dismiss||null},
  month:{flagged:m.flagged,viol:m.violN,rev:rv&&rv.n,without:Math.round(m.without*100)/100,total:Math.round(m.total*100)/100},v21,
  dbg:v166Debug(),
  over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1,dlgOver:!!(D&&D.open&&[...D.querySelectorAll('.v99-line,#v142D,.v166-tg')].some(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left<-1);}))};};
const stored=()=>v83Read().then(s=>{const t=s&&(s.trades||[]).find(x=>x.id==='X'),y=s&&(s.trades||[]).find(x=>x.id==='Y');return {X:t?(t.v109Dismiss===undefined?'none':t.v109Dismiss):null,Y:y?(y.v109Dismiss===undefined?'none':y.v109Dismiss):null};});
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(W,journal,extra,full)=>{
  const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',hasTouch:W<500});await ctx.addInitScript(init);const page=await ctx.newPage();
  page.on('pageerror',e=>rep.errors.push(W+' '+journal+': '+e.message));
  const url=URL0+'?journal='+journal+(extra||'');
  await page.goto(url);await page.waitForTimeout(2000);const day=await page.evaluate(seed,journal==='hyperliquid');await page.evaluate(()=>persist());await page.waitForTimeout(300);
  const open=async id=>{await page.evaluate(id=>{const D=document.getElementById('tradeDialog');if(D.open)D.close();openTrade(id);},id);await page.waitForTimeout(1600);};
  const tap=async sel=>{const b=await page.evaluate(s=>{const e=document.querySelector('#tradeDialog '+s);if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};},sel);
   if(!b)return false;if(W<500)await page.touchscreen.tap(b.x,b.y);else await page.mouse.click(b.x,b.y);await page.waitForTimeout(900);return true;};
  const r={W,journal};
  await open('X');r.a=await page.evaluate(snap,day);
  await page.evaluate(()=>{const e=document.querySelector('#tradeDialog .v99-line');e&&e.scrollIntoView({block:'center'});});await page.screenshot({path:path.join(outDir,`${journal}-${W}${extra?'-off':''}-a.png`)});
  if(!full){r.over=r.a.over;await ctx.close();return r;}
  /* 끄기: 배지 옆 버튼 */
  r.tapOff=await tap('.v99-line [data-v166-tg="off"]');r.b=await page.evaluate(snap,day);r.bStored=await page.evaluate(stored);
  await page.evaluate(()=>{const e=document.querySelector('#tradeDialog .v99-line');e&&e.scrollIntoView({block:'center'});});await page.screenshot({path:path.join(outDir,`${journal}-${W}-b.png`)});
  await page.evaluate(()=>{const e=document.querySelector('#tradeDialog #v142D');e&&e.scrollIntoView({block:'center'});});await page.screenshot({path:path.join(outDir,`${journal}-${W}-b142.png`)});
  /* Y 는 그대로 */
  await open('Y');r.y=await page.evaluate(snap,day);
  /* 새로고침 뒤 유지 */
  await page.goto(url);await page.waitForTimeout(2200);await page.evaluate(()=>setPage('records'));await open('X');r.c=await page.evaluate(snap,day);
  /* 다시 켜기: 손실 유형 자리 */
  r.tapOn=await tap('#v142D .v166-sgl [data-v166-tg="on"]');r.d=await page.evaluate(snap,day);r.dStored=await page.evaluate(stored);
  /* 다시 끄기: 손실 유형 E 제안 줄의 버튼 → 다시 켜기: v99 줄 */
  r.tapOff2=await tap('#v142D .v142-sgl [data-v166-tg="off"]');r.e=await page.evaluate(snap,day);
  r.tapOn2=await tap('.v99-line [data-v166-tg="on"]');r.f=await page.evaluate(snap,day);r.fStored=await page.evaluate(stored);
  await ctx.close();return r;};
 rep.hl390=await run(390,'hyperliquid','',true);
 rep.hl1440=await run(1440,'hyperliquid','',true);
 rep.us390=await run(390,'us','',true);
 for(const W of [360,412]){const x=await run(W,'hyperliquid','',false);rep['w'+W]={over:x.over,dlgOver:x.a.dlgOver,offBtn:x.a.offBtn};}
 /* ?v166=0: 버튼 없음(v165), 이미 끈 거래는 v109 규칙대로 빠짐 */
 {const ctx=await browser.newContext({viewport:{width:390,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',hasTouch:true});await ctx.addInitScript(init);const page=await ctx.newPage();
  page.on('pageerror',e=>rep.errors.push('off: '+e.message));
  await page.goto(URL0+'?journal=hyperliquid&v166=0');await page.waitForTimeout(2000);const day=await page.evaluate(seed,true);await page.waitForTimeout(200);
  rep.off=await page.evaluate(()=>{openTrade('X');return null;});await page.waitForTimeout(1600);
  rep.off={on:await page.evaluate(()=>window.V166on),btns:await page.evaluate(()=>document.querySelectorAll('[data-v166-tg]').length),badge:await page.evaluate(()=>!!document.querySelector('#tradeDialog .v99-line .v99-b[data-v99-code="revenge"]')),
   ver:await page.evaluate(()=>APP_VER)};
  rep.off.prior=await page.evaluate(()=>{const t=state.trades.find(x=>x.id==='X');t.v109Dismiss=['v99revenge'];return {proc:processOf(t),sug:!!v142Sug(t)};});
  await page.screenshot({path:path.join(outDir,'off-390.png')});await ctx.close();}
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

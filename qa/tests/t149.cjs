/* v149 '같은 날 연속 손실 3회' → '그날 신규 거래 실현손실 −1%면 신규 진입 중지' QA — 모의 거래(체결 시각 고정, 계좌 10,000, 수량 10·수수료 0, 진입가 100).
   QA 시계 = 2026-10-31 12:00 KST → HL 오늘 = 2026-10-31(UTC), US 오늘 = 2026-10-31(v188: UTC 날짜, 예전 미국 동부 10/30).
   HL: K 이월(10-30 20:00 UTC 진입 → 10-31 00:00 UTC 청산 −150) · N1 00:30→00:40 −40 · N2 01:00→01:10 −70 · N3 01:30 진입(열림, 미실현 제외) · 진입 간격 20분 이상(쿨다운 15분 표시 없음)
       → 신규 합 −110 = −1.10% (이월 K 제외) → 도달 · N3만 'newloss' (K 를 넣었으면 N2 도 걸림 — 이월 제외 확인)
   US: 같은 꼴을 ET 벽시계로(K 10-29 진입 → 10-30 09:30 청산 −150, N1 10:00→10:10 −40, N2 10:30→10:40 −70, N3 11:00 열림).
   장면(HL·US × 1440·390): 상태·플래그·대시보드 줄/경고·[새 매매] 경고·진입 점검·processOf·설정(연속 손실 칸 숨김·v149Pct 칸)·월간 표 줄,
     기준 2% 저장(한도 저장) → 미도달·새로고침 유지 → 0 = 끔 → 빈칸 = 기본 1, ?v149=0 = v148(줄·경고 없음·연속 손실 칸 보임), 넘침 0, 페이지 오류 0 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);const dir=path.dirname(htmlPath);
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u.endsWith('/')||u.endsWith('index.html')){r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return r.end(html);}const f=path.join(dir,path.basename(u));if(fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200);return r.end(fs.readFileSync(f));}r.writeHead(404);r.end();}).listen(0);
const init=()=>{const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u);if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='spotMetaAndAssetCtxs')return J([{universe:[],tokens:[]},[]]);return J([]);}return J({message:'not found'},404);};};
/* [id, 종목, 진입 'YYYY-MM-DD HH:MM:SS', 청산(없으면 열림), 청산가] — HL 은 UTC, US 는 미국 동부 */
const SPEC={HL:[['K','BTC','2026-10-30 20:00:00','2026-10-31 00:00:00',85],['N1','ETH','2026-10-31 00:30:00','2026-10-31 00:40:00',96],['N2','SOL','2026-10-31 01:00:00','2026-10-31 01:10:00',93],['N3','BTC','2026-10-31 01:30:00',null,0]],
 /* v188: 미국 '오늘' = UTC 날짜(10/31) → 미국 동부 10/30 20:00~21:30(= 10/31 00:00~01:30 UTC, HL 과 같은 순간) */
 US:[['K','AAPL','2026-10-29 10:00:00','2026-10-30 20:00:00',85],['N1','MSFT','2026-10-30 20:30:00','2026-10-30 20:40:00',96],['N2','NVDA','2026-10-30 21:00:00','2026-10-30 21:10:00',93],['N3','AAPL','2026-10-30 21:30:00',null,0]]};
const seed=async(sp)=>{
 const ev=(id,dt,sh,px,fill)=>{const date=dt.slice(0,10),time=dt.slice(11);const ts=HL?Date.parse(date+'T'+time+'Z'):null;
  return {id,date,time,...(ts!=null?{timestamp:ts}:{}),shares:sh,price:px,fee:0,seq:(ts??Date.parse(date+'T'+time+'Z'))/1000,...(fill?{fillId:fill,sourceKey:'hyperliquid:abc:'+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'}:{})};};
 state.trades=sp.map(([id,name,a,b,px])=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:Date.parse(a.replace(' ','T')+'Z'),name,direction:'long',date:a.slice(0,10),stop:90,stop0:90,initialRisk:100,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'compliant',review:'',violations:[],
  entries:[ev(id+'e',a,10,100,HL?'e'+id:null)],fills:b?[ev(id+'f',b,10,px,HL?'f'+id:null)]:[],funding:[],images:[]}));
 Object.assign(state.settings,{account:10000,limD:2});for(const k of ['v99Cool','v99MaxLoss','v124Count','v149Pct'])delete state.settings[k];
 await persist();setPage('dashboard');renderAll();return state.trades.length;};
const over=sel=>{const W=document.documentElement.clientWidth,bad=[];for(const root of document.querySelectorAll(sel)){if(!root.getClientRects().length)continue;for(const x of [root,...root.querySelectorAll('*')]){const r=x.getBoundingClientRect();if(!r.width)continue;if(r.right>W+0.5||r.left<-0.5)bad.push((x.className||x.tagName)+':'+Math.round(r.left)+'-'+Math.round(r.right)+'/'+W);}}return bad;};
const snap=()=>{const s=typeof v149Status==='function'&&window.V149&&V149.url?v149Status():null;const vis=el=>!!(el&&el.getClientRects().length);
 const lim=document.getElementById('riskLimits'),row=document.getElementById('v149Row'),warn=document.getElementById('v149Warn'),rows=lim?[...lim.querySelectorAll('.risk-row')]:[];
 return {s:s?{n:s.n,closed:s.closed,sum:Math.round(s.sum*100)/100,pct:s.pct===null?null:Math.round(s.pct*1000)/1000,th:s.th,account:s.account,hit:s.hit,hold:s.hold}:null,
  flags:Object.fromEntries(v99Debug().filter(x=>x.flags.length).map(x=>[x.id,x.flags])),
  row:vis(row)?row.querySelector('.risk-label').textContent.replace(/\s+/g,' ').trim():null,rowIdx:row?rows.indexOf(row):-1,warn:vis(warn)?warn.textContent:null,
  bar:row&&row.querySelector('.bar i')?row.querySelector('.bar i').style.width:null};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const R={tag,errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 for(const [mk,q] of [['HL','?journal=hyperliquid'],['US','?journal=us']])for(const W of [1440,390]){
  const key=mk+W;
  const ctx=await browser.newContext({viewport:{width:W,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul',bypassCSP:true});await ctx.addInitScript(init);
  const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(key+': '+e.message));
  const U=base+q,ready=()=>page.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});
  await page.goto(U);await ready();await page.waitForTimeout(300);
  const o={};
  o.n=await page.evaluate(seed,SPEC[mk]);await page.waitForTimeout(300);
  o.today=await page.evaluate(()=>v12Today());
  o.d0=await page.evaluate(snap);
  o.dbg=await page.evaluate(()=>{const d=v149Debug();return {ver:d.ver,on:d.on,j:d.journal,trades:d.trades.map(t=>t.id+':'+t.realized),flagged:d.flagged};});
  o.link=await page.evaluate(()=>Object.fromEntries(['N2','N3'].map(id=>{const t=state.trades.find(x=>x.id===id);return [id,{proc:processOf(t),det:v37Detect(t).map(d=>d.code).filter(c=>/^v99(newloss|maxloss)$/.test(c))}];})));
  o.limL={bad:await page.evaluate(over,'#riskLimits')};
  await page.evaluate(()=>document.getElementById('riskLimits')?.scrollIntoView({block:'center'}));await page.waitForTimeout(100);
  await page.screenshot({path:path.join(outDir,key+'-dash.png')}).catch(e=>o.shotErr=e.message);
  /* [새 매매] 창 경고 */
  await page.evaluate(()=>openNew());await page.waitForTimeout(250);
  o.preW=await page.evaluate(()=>{const d=$('v13PreDialog'),w=document.getElementById('v149PreWarn');return {open:!!(d&&d.open),warn:w&&w.getClientRects().length?w.textContent:null,afterTop:!!(w&&w.previousElementSibling&&w.previousElementSibling.classList.contains('dialog-top'))};});
  o.preL={bad:await page.evaluate(over,'#v13PreDialog')};
  await page.screenshot({path:path.join(outDir,key+'-pre.png')}).catch(e=>o.shotErr=e.message);
  await page.evaluate(()=>{$('v13PreDialog')?.close();openNew({direct:true});});await page.waitForTimeout(250);
  o.newW=await page.evaluate(()=>{const w=document.getElementById('v149NewWarn');return {open:$('newDialog').open,warn:w&&w.getClientRects().length?w.textContent:null,first:$('newForm').firstElementChild===w};});
  o.newL={bad:await page.evaluate(over,'#newDialog')};
  await page.screenshot({path:path.join(outDir,key+'-new.png')}).catch(e=>o.shotErr=e.message);
  await page.evaluate(()=>$('newDialog').close());
  o.v46=await page.evaluate(()=>{try{return v46Calc({price:'100',stop:'95',riskR:'1',direction:'long'}).warn.filter(w=>/신규 거래/.test(w));}catch(e){return 'err '+e.message;}});
  /* 복기 월간 표 */
  await page.evaluate(()=>{setPage('weekly');renderAll();});await page.waitForTimeout(400);
  o.month=await page.evaluate(()=>{const c=document.getElementById('v99Card');if(!c)return null;const r=c.querySelector('tr[data-v99-row="newloss"]');
   return {row:r?[r.querySelector('th').textContent.trim(),r.querySelector('td').childNodes[0].textContent.trim()]:null,old:!!c.querySelector('tr[data-v99-row="maxloss"]'),note:/신규 거래 −1% — 설정에서 바꿈/.test(c.querySelector('.section-note')?.textContent||'')};});
  /* 설정 */
  await page.evaluate(()=>{setPage('settings');try{v12SelectTab('account');}catch{}renderAll();});await page.waitForTimeout(250);
  await page.evaluate(()=>$('v149Pct')?.scrollIntoView({block:'center'}));await page.waitForTimeout(100);
  const readSet=()=>{const vis=el=>!!(el&&el.getClientRects().length);return {maxLab:vis($('v99MaxLoss')),tog:vis($('v124Wrap')),pct:vis($('v149Pct'))?$('v149Pct').value:null,help:/신규 거래 손실 −\d/.test($('v99SetHelp')?.textContent||''),h149:($('v149Help')?.textContent||'').slice(0,20),saved:state.settings.v149Pct??null};};
  o.set0=await page.evaluate(readSet);o.setL={bad:await page.evaluate(over,'#limitsForm,#v99Set')};
  await page.screenshot({path:path.join(outDir,key+'-settings.png')}).catch(e=>o.shotErr=e.message);
  const save=async v=>{await page.fill('#v149Pct',v);await page.click('#limitsForm button[type=submit]');await page.waitForTimeout(600);};
  await save('2');o.set2=await page.evaluate(readSet);
  await page.evaluate(()=>{setPage('dashboard');renderAll();});await page.waitForTimeout(250);o.d2=await page.evaluate(snap);
  await page.goto(U);await ready();await page.waitForTimeout(400);
  o.reload2=await page.evaluate(()=>({saved:state.settings.v149Pct??null,th:v149Pct()}));
  await page.evaluate(()=>{setPage('settings');try{v12SelectTab('account');}catch{}renderAll();});await page.waitForTimeout(250);
  await save('0');await page.evaluate(()=>{setPage('dashboard');renderAll();});await page.waitForTimeout(250);o.d0off=await page.evaluate(snap);
  await page.evaluate(()=>{setPage('settings');try{v12SelectTab('account');}catch{}renderAll();});await page.waitForTimeout(250);
  await save('');o.setBlank=await page.evaluate(readSet);
  await page.evaluate(()=>{setPage('dashboard');renderAll();});await page.waitForTimeout(250);o.dBack=await page.evaluate(snap);
  /* ?v149=0 = v148 동작 */
  await page.goto(U+'&v149=0');await ready();await page.waitForTimeout(400);
  await page.evaluate(()=>{setPage('dashboard');renderAll();});await page.waitForTimeout(250);
  o.url0=await page.evaluate(snap);
  await page.evaluate(()=>openNew());await page.waitForTimeout(200);
  o.url0new=await page.evaluate(()=>{const v=id=>{const w=document.getElementById(id);return !!(w&&w.getClientRects().length);};return v('v149NewWarn')||v('v149PreWarn');});
  await page.evaluate(()=>{$('newDialog')?.close();$('v13PreDialog')?.close();});
  await page.evaluate(()=>{setPage('settings');try{v12SelectTab('account');}catch{}renderAll();});await page.waitForTimeout(250);
  o.url0set=await page.evaluate(readSet);
  o.docScroll=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
  R[key]=o;await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

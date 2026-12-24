/* v167 QA: 새 출발 뒤 거래 기록 깜빡임(새 출발 전 거래가 잠깐 전부 보였다가 몇 초 뒤 사라짐).
   재현 모의: 미국 주식(·HL) 일지 새 출발(settings.v126 + 보관함) 뒤, 늦게 오는 수집 반영(키움 KJ.apply 가 kiwoomBroker.days 전체로 다시 만들 듯
   새 출발 전 거래가 state.trades 에 다시 들어옴 — 세대 지키기(v126Enforce)는 v146Tidy 때까지 안 돎)이 온 상태에서 거래 기록 탭을 누름.
   MutationObserver 로 #recordList 의 모든 변경(첫 프레임 포함)을 기록해 새 출발 전 종목(OLD*)이 한 번이라도 그려졌는지 확인.
   + 새로고침 첫 그림(로컬 저장본에 새 출발 전 거래가 남은 상태로 거래 기록부터), 상태에 새 출발 칸이 아직 없을 때 기억한 세대로 거름, 새 출발 취소면 안 거름,
   데이터 그대로(state.trades·보관함 안 바뀜), 세대 지키기 뒤 같은 목록, 390·1440 넘침 없음, ?v167=0 = 깜빡임 재현(v166). 모의 데이터만. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u);if(u.startsWith('https://api.hyperliquid.xyz')){await new Promise(r=>setTimeout(r,1500));return J([]);}await new Promise(r=>setTimeout(r,1500));return J({message:'not found'},404);};
 window.__seen=[];window.__muts=0;
 const watch=()=>{const L=document.getElementById('recordList');if(!L){setTimeout(watch,5);return;}
  const chk=()=>{window.__muts++;const txt=L.textContent||'';const m=txt.match(/OLD[A-Z]/g);if(m){const vis=L.getClientRects().length>0&&!L.closest('[hidden]');window.__seen.push({at:performance.now(),n:new Set(m).size,vis});}};
  new MutationObserver(chk).observe(L,{childList:true,subtree:true,characterData:true});chk();};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();};
const seed=(hl)=>{const NOW=Date.now(),CUT=NOW-3*86400e3;
 const ev=(id,ts,sh,px)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.1,seq:ts/1000};};
 const mk=o=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:o.id,at:o.e[0][0],name:o.name,direction:'long',date:new Date(o.e[0][0]).toISOString().slice(0,10),stop:null,initialRisk:100,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',violations:[],entries:o.e.map((x,i)=>ev(o.id+'e'+i,...x)),fills:(o.f||[]).map((x,i)=>ev(o.id+'f'+i,...x)),funding:[],images:[]});
 const old=[mk({id:'o1',name:'OLDA',e:[[CUT-5*86400e3,1,100]],f:[[CUT-5*86400e3+3600e3,1,101]]}),mk({id:'o2',name:'OLDB',e:[[CUT-4*86400e3,1,100]],f:[[CUT-4*86400e3+3600e3,1,99]]}),mk({id:'o3',name:'OLDC',e:[[CUT-2*86400e3,1,100]],f:[[CUT-2*86400e3+3600e3,1,102]]})];
 const carry=mk({id:'c1',name:'CARRY',e:[[CUT-86400e3,1,100]],f:[[CUT+86400e3,1,104]]});carry.v126Carry='ep167';
 const neu=[mk({id:'n1',name:'NEWA',e:[[CUT+3600e3,1,100]],f:[[CUT+7200e3,1,103]]}),mk({id:'n2',name:'NEWB',e:[[CUT+2*86400e3,1,100]],f:[[CUT+2*86400e3+3600e3,1,98]]})];
 const day=new Date(CUT).toISOString().slice(0,10);
 state.settings.account=10000;state.settings.v126={on:true,cutoff:CUT,epoch:'ep167',day,carry:['c1'],eq:10000,at:CUT};
 state.v126Archive={epoch:'ep167',cutoff:CUT,at:CUT,state:{trades:old.map(t=>JSON.parse(JSON.stringify(t)))},counts:{trades:3},editedAt:CUT,conflicts:[]};
 state.trades=[carry,...neu];setPage('dashboard');renderAll();
 window.__old=old;return {CUT,ids:state.trades.map(t=>t.id)};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});
 const rep={errors:[]};const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const listed=()=>[...document.querySelectorAll('#recordList .record-desktop tbody tr[data-open], #recordList .record-card[data-open]')].filter(e=>e.getClientRects().length).map(e=>e.dataset.open).sort();
 const run=async(W,journal,extra)=>{
  const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',hasTouch:W<500});await ctx.addInitScript(init);const page=await ctx.newPage();
  page.on('pageerror',e=>rep.errors.push(W+' '+journal+(extra||'')+': '+e.message));
  const url=URL0+'?journal='+journal+(extra||'');
  await page.goto(url);await page.waitForTimeout(2200);const s=await page.evaluate(seed,journal==='hyperliquid');await page.evaluate(()=>persist());await page.waitForTimeout(400);
  const r={W,journal,seed:s};
  /* (1) 늦게 온 수집 반영: 새 출발 전 거래가 활성 목록에 다시 들어옴(KJ.apply 다시 만들기 흉내) → 그다음 거래 기록 탭 누름 */
  await page.evaluate(()=>{window.__seen=[];state={...state,trades:[...state.trades,...window.__old.map(t=>normaliseTrade(JSON.parse(JSON.stringify(t))))]};renderAll();});
  await page.waitForTimeout(100);
  const btn=await page.evaluate(()=>{const b=[...document.querySelectorAll('[data-page="records"]')].find(e=>e.getClientRects().length);if(!b)return null;const R=b.getBoundingClientRect();return {x:R.left+R.width/2,y:R.top+R.height/2};});
  if(btn){if(W<500)await page.touchscreen.tap(btn.x,btn.y);else await page.mouse.click(btn.x,btn.y);}else await page.evaluate(()=>setPage('records'));
  await page.waitForTimeout(1500);
  r.a=await page.evaluate(([L])=>({page:currentPage,listed:(new Function('return '+L))()(),seenVis:window.__seen.filter(x=>x.vis).length,seen:window.__seen.length,inState:state.trades.filter(t=>/^o/.test(t.id)).length,arc:((state.v126Archive||{}).state||{trades:[]}).trades.length,dbg:typeof v167Debug==='function'?v167Debug():null,
   over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1}),[listed.toString()]);
  await page.screenshot({path:path.join(outDir,`${journal}-${W}${extra?'-off':''}-a.png`)});
  /* (2) 세대 지키기(v146Tidy) 뒤 — 같은 목록, 보관함으로 옮겨짐(예전 동작 그대로) */
  await page.evaluate(()=>v146Tidy('qa'));await page.waitForTimeout(800);
  r.b=await page.evaluate(([L])=>({listed:(new Function('return '+L))()(),inState:state.trades.filter(t=>/^o/.test(t.id)).length,seenVis:window.__seen.filter(x=>x.vis).length}),[listed.toString()]);
  /* (3) 새로고침 첫 그림: 로컬 저장본에 새 출발 전 거래가 남은 채, 거래 기록 탭부터 */
  await page.evaluate(async()=>{state={...state,trades:[...state.trades,...window.__old.map(t=>normaliseTrade(JSON.parse(JSON.stringify(t))))]};
   const sv=V126.on;V126.on=false;try{await persist();}finally{V126.on=sv;}});
  await page.addInitScript(()=>{const go=()=>{try{if(typeof setPage==='function'&&document.getElementById('recordList')){setPage('records');return;}}catch{}setTimeout(go,10);};setTimeout(go,0);});
  await page.goto(url);await page.waitForTimeout(3000);
  r.c=await page.evaluate(([L])=>({page:currentPage,listed:(new Function('return '+L))()(),seenVis:window.__seen.filter(x=>x.vis).length,muts:window.__muts}),[listed.toString()]);
  /* (4) 상태에 새 출발 칸이 없을 때(받기 전) 기억한 세대로 거름 · 취소(on 아님)면 안 거름 */
  r.d=await page.evaluate(([L])=>{const cfg=state.settings.v126;const out={};
   const OLD=JSON.parse(JSON.stringify(((state.v126Archive||{}).state||{trades:[]}).trades||[])).map(normaliseTrade);state={...state,trades:[...state.trades.filter(t=>!/^o/.test(t.id)),...OLD]};out.injected=OLD.length;
   delete state.settings.v126;renderRecords();out.mem=(new Function('return '+L))()();out.memSrc=typeof v167Debug==='function'?(v167Debug().cfg||{}).src:null;
   state.settings.v126={...cfg,on:false};renderRecords();out.undone=(new Function('return '+L))()();
   state.settings.v126=cfg;renderRecords();out.back=(new Function('return '+L))()();return out;},[listed.toString()]);
  await ctx.close();return r;};
 rep.us390=await run(390,'us','');
 rep.us1440=await run(1440,'us','');
 rep.hl390=await run(390,'hyperliquid','');
 rep.off=await run(390,'us','&v167=0');
 console.log(JSON.stringify(rep));await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});

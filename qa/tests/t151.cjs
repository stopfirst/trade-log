/* v151 QA — Lighter 일지(?journal=lighter): 일지 버튼 Bybit 자리 → Lighter, Lighter 공개 REST(모의) 브라우저 직접 수집 → 거래 묶기(0→0)·수수료·펀딩·계좌 가치·열린 포지션,
   HL 봉 요청 → Lighter candles, 클라우드 scope LIGHTER + 표식 v144j lighter, 저장소 접두 lighter:, 증분 수집(커서), 설정 주소 저장, ?journal=bybit 그대로, ?v151=0 = v150(Bybit 버튼).
   시계 10-31 12:00 KST(qa/lib/pw.cjs). PC 1440 + 폰 390. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const PRJ='https://abcdefghijklmnop.supabase.co',IDX=776739,ADDR='0x1e6e000000000000000000000000000000001e6e';
const T=s=>Date.parse(s+'+09:00');
let TID=43000000000;
/* 우리(776739) 체결: side B=매수(bid), A=매도(ask); before = 우리 포지션(부호); pnl = 청산 손익 */
const tr=(sym,mid,ts,side,size,px,before,maker,pnl)=>{const id=TID++;const ask=side==='A';const usd=(size*px).toFixed(6);
 const o={trade_id:id,trade_id_str:String(id),tx_hash:'0x'+id,type:'trade',market_id:mid,market_symbol:sym,market_kind:'perps',size:String(size),price:String(px),usd_amount:usd,
  ask_id:9000+id%1000,ask_id_str:String(9000+id%1000),bid_id:8000+id%1000,bid_id_str:String(8000+id%1000),ask_account_id:ask?IDX:111,bid_account_id:ask?222:IDX,is_maker_ask:ask?maker:!maker,block_height:1,timestamp:T(ts),
  taker_fee:280,taker_position_size_before:maker?'0':String(before),maker_fee:40,maker_position_size_before:maker?String(before):'0'};
 if(pnl!=null)o[(ask?'ask':'bid')+'_account_pnl']=String(pnl);return o;};
const L0=[
 tr('BTC',1,'2026-10-29T10:00:00','A',0.01,50000,0,false,null),        // 숏 진입(taker 0.028%)
 tr('BTC',1,'2026-10-29T12:00:00','B',0.01,49000,-0.01,true,10),       // 숏 청산(maker 0.004%) +10
 tr('ETH',0,'2026-10-30T09:00:00','B',1,2000,0,false,null),
 tr('ETH',0,'2026-10-30T10:00:00','B',1,2100,1,false,null),
 tr('ETH',0,'2026-10-30T11:00:00','A',2,2000,2,false,-100),            // 롱 청산 −100
 tr('XAG',93,'2026-10-31T09:00:00','B',10,45,0,false,null)];          // 롱 보유 중
const FUND=[{timestamp:T('2026-10-29T11:00:00')/1000,market_id:1,funding_id:501,change:'0.5',rate:'0.0001',position_size:'0.01',position_side:'short',discount:'0'},
 {timestamp:T('2026-10-31T10:00:00')/1000,market_id:93,funding_id:502,change:'-0.2',rate:'0.0001',position_size:'10',position_side:'long',discount:'0'}];
const M={trades:[...L0],fund:[...FUND],req:[],cas:[]};
function lighter(u){const url=new URL(u),p=url.pathname.replace('/api/v1/',''),q=url.searchParams;M.req.push(p+'?'+q.toString());
 if(p==='accountsByL1Address')return {code:200,l1_address:q.get('l1_address'),sub_accounts:[{index:IDX,account_type:0,collateral:'500'}]};
 if(p==='account')return {code:200,total:1,accounts:[{index:IDX,account_index:IDX,collateral:'500.000000',total_asset_value:'560.600000',available_balance:'400',
  positions:[{market_id:93,symbol:'XAG',initial_margin_fraction:'4.00',sign:1,position:'10.00',avg_entry_price:'45.0',position_value:'455',unrealized_pnl:'5.0',liquidation_price:'30',margin_mode:1},{market_id:1,symbol:'BTC',initial_margin_fraction:'2.00',sign:1,position:'0',avg_entry_price:'0',position_value:'0',unrealized_pnl:'0',liquidation_price:'0',margin_mode:0}]}]};
 if(p==='orderBooks')return {code:200,order_books:[{symbol:'BTC',market_id:1,market_type:'perp'},{symbol:'ETH',market_id:0,market_type:'perp'},{symbol:'XAG',market_id:93,market_type:'perp'},{symbol:'SKY/USDC',market_id:2053,market_type:'spot'}]};
 const page=(arr,key)=>{const all=[...arr].sort((a,b)=>(b.timestamp-a.timestamp)||((b.trade_id||b.funding_id)-(a.trade_id||a.funding_id)));const off=Number(q.get('cursor')||0),lim=Math.min(Number(q.get('limit')||100),4);
  const sl=all.slice(off,off+lim);return {code:200,[key]:sl,...(off+lim<all.length?{next_cursor:String(off+lim)}:{})};};
 if(p==='trades')return page(M.trades,'trades');
 if(p==='positionFunding')return page(M.fund,'position_fundings');
 if(p==='candles'){const iv={'1m':6e4,'5m':3e5,'15m':9e5,'1h':36e5,'4h':144e5,'1d':864e5}[q.get('resolution')]||6e4;const en=Number(q.get('end_timestamp'))*1000,st=Number(q.get('start_timestamp'))*1000;const c=[];
  for(let t=Math.floor(en/iv)*iv;t>=st&&c.length<500;t-=iv)c.unshift({t,o:45,h:45.5,l:44.5,c:45.2,v:3});return {code:200,r:q.get('resolution'),c};}
 return {code:404,message:'nope'};}
function cloud(req){const u=new URL(req.url),p=u.pathname;
 if(p==='/rest/v1/rpc/journal_cas'){const b=req.body||{};M.cas.push({scope:b.p_scope,mark:b.p_payload&&b.p_payload.v144j,n:b.p_payload&&(b.p_payload.trades||[]).length});return 1;}
 if(p==='/rest/v1/journal_cloud')return [];
 return [];}
const init=()=>{try{localStorage.setItem('lighter:tj-v151-idx:0x1e6e000000000000000000000000000000001e6e','776739');}catch{} /* 보안 L1: 기본 주소 없음 → 이 기기 조회 기록(lighter: 저장소)의 주소 */const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://mainnet.zklighter.elliot.ai/'))return J(await window.__lighter(u));
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   if(b.type==='candleSnapshot')return J([{t:b.req.startTime,T:b.req.startTime+59999,s:b.req.coin,i:b.req.interval,o:'1',c:'1',h:'1',l:'1',v:'1',n:1}]);
   if(b.type==='meta'||b.type==='metaAndAssetCtxs')return J(b.type==='meta'?{universe:[]}:[{universe:[]},[]]);return J([]);}
  if(u.includes('.supabase.co/')){let body;try{body=o.body?JSON.parse(o.body):undefined;}catch{}return J(await window.__cloud({url:u,method:o.method||'GET',body}));}
  return J({message:'not found'},404);};};
const over=()=>{const d=document.documentElement;return d.scrollWidth>d.clientWidth+1;};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const mk=async W=>{const c=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});
  await c.exposeBinding('__lighter',(s,u)=>lighter(u));await c.exposeBinding('__cloud',(s,r)=>cloud(r));await c.addInitScript(init);return c;};
 const open=async(c,q,name)=>{const p=await c.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q);
  await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(500);return p;};
 const btns=p=>p.evaluate(()=>[...document.querySelectorAll('.journal-switch button')].filter(b=>!b.hidden).map(b=>b.dataset.journal+':'+b.textContent.trim()+(b.getAttribute('aria-pressed')==='true'?'*':'')));
 const cP=await mk(1440);const P=await open(cP,'?journal=lighter&v181=0','PC');
 R.btn=await btns(P);R.scope=await P.evaluate(()=>cloudScope());
 R.s1=await P.evaluate(async()=>{for(let i=0;i<60&&V151.busy;i++)await new Promise(r=>setTimeout(r,100));state.settings.v92From='2026-10-01';await v151Sync(true);
  const tr=state.trades.map(t=>{const c=calcTrade(t);return {n:t.name,d:t.direction,done:!!c.done,pnl:Math.round(c.pnl*1e4)/1e4,fee:Math.round((c.fees||0)*1e6)/1e6,fund:Math.round((c.funding||0)*1e6)/1e6};}).sort((a,b)=>a.n<b.n?-1:1);
  return {say:V151.say,tr,basis:acctBasis(),pos:V151.st.pos,idx:V151.idx,collector:state.sync.hyperliquid.collector,q:(state.sync.hyperliquid.quarantine||[]).length,gaps:v92Rows().length,title:document.title};});
 R.pages1=M.req.filter(x=>x.startsWith('trades')).length;
 /* 증분: 새 체결 1건 → 첫 페이지만 */
 M.trades.push(tr('XAG',93,'2026-10-31T11:00:00','A',10,46,10,false,10));const n0=M.req.filter(x=>x.startsWith('trades')).length;
 R.s2=await P.evaluate(async()=>{for(let i=0;i<80&&V151.busy;i++)await new Promise(r=>setTimeout(r,100));V151.last=0;await v151Sync(true);const t=state.trades.find(x=>x.name==='XAG');return {say:V151.say,n:state.trades.length,xagDone:!!calcTrade(t).done};});
 R.pages2=M.req.filter(x=>x.startsWith('trades')).length-n0;
 /* HL 봉 요청 → Lighter candles */
 R.candle=await P.evaluate(async()=>{const r=await fetch('https://api.hyperliquid.xyz/info',{method:'POST',body:JSON.stringify({type:'candleSnapshot',req:{coin:'XAG',interval:'15m',startTime:Date.now()-6*36e5,endTime:Date.now()}})});const j=await r.json();
  const r2=await fetch('https://api.hyperliquid.xyz/info',{method:'POST',body:JSON.stringify({type:'candleSnapshot',req:{coin:'XAG',interval:'3m',startTime:Date.now()-36e5,endTime:Date.now()}})});const j2=await r2.json();
  return {n:j.length,i:j[0]&&j[0].i,s:j[0]&&j[0].s,step:j.length>1?j[1].t-j[0].t:null,n3:j2.length,step3:j2.length>1?j2[1].t-j2[0].t:null,o:j[0]&&j[0].o};});
 R.candleReq=M.req.filter(x=>x.startsWith('candles')).map(x=>new URLSearchParams(x.split('?')[1]).get('resolution'));
 /* HL 계정 요청 차단 */
 R.hlUser=await P.evaluate(async()=>{try{await fetch('https://api.hyperliquid.xyz/info',{method:'POST',body:JSON.stringify({type:'clearinghouseState',user:'0x'+'1'.repeat(40)})});return 'sent';}catch(e){return 'blocked';}});
 /* 클라우드 저장: scope LIGHTER + 표식 */
 R.cloud=await P.evaluate(async P=>{cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};V110.auto=false;
  const r=await v110Sync('test',{force:true});return r;},PRJ);R.cas=M.cas;
 R.idb=await P.evaluate(async()=>{const L=await indexedDB.databases();return L.map(d=>d.name).filter(n=>/lt-collector/.test(n));});
 /* 설정: 주소 저장 */
 await P.evaluate(()=>setPage('settings'));await P.waitForTimeout(300);
 R.panel=await P.evaluate(()=>{const p=document.getElementById('v151Panel');return p?{vis:p.getBoundingClientRect().height>0,addr:document.getElementById('v151Addr').value,info:document.getElementById('v151Info').textContent}:null;});
 R.save=await P.evaluate(async()=>{const i=document.getElementById('v151Addr');i.value='776739';document.getElementById('v151Save').click();await new Promise(r=>setTimeout(r,800));return {set:state.settings.v151Addr,idx:V151.idx};});
 R.bad=await P.evaluate(async()=>{const i=document.getElementById('v151Addr');i.value='hello';document.getElementById('v151Save').click();await new Promise(r=>setTimeout(r,200));return state.settings.v151Addr;});
 await P.evaluate(()=>{setPage('dashboard');renderAll();});await P.waitForTimeout(300);await P.screenshot({path:path.join(outDir,'t151-pc-dash.png')}).catch(e=>R.shotErr=e.message);
 R.pcOver=await P.evaluate(over);
 /* 폰 390 */
 const cM=await mk(390);const Mo=await open(cM,'?journal=lighter&v181=0','M');await Mo.evaluate(async()=>{state.settings.v92From='2026-10-01';for(let i=0;i<80&&V151.busy;i++)await new Promise(r=>setTimeout(r,100));V151.last=0;await v151Sync(true);setPage('dashboard');renderAll();});await Mo.waitForTimeout(300);
 R.mob={btn:await btns(Mo),over:await Mo.evaluate(over),n:await Mo.evaluate(()=>state.trades.length)};await Mo.screenshot({path:path.join(outDir,'t151-mob-dash.png')}).catch(e=>R.shotErr=e.message);
 await Mo.evaluate(()=>setPage('settings'));await Mo.waitForTimeout(300);R.mobSetOver=await Mo.evaluate(over);
 await Mo.evaluate(()=>document.getElementById('v151Panel')&&document.getElementById('v151Panel').scrollIntoView());await Mo.screenshot({path:path.join(outDir,'t151-mob-settings.png')}).catch(e=>R.shotErr=e.message);
 /* 다른 일지: HL·Bybit·?v151=0 */
 const cH=await mk(1440);const H=await open(cH,'?journal=hyperliquid&v181=0','H');R.hl={btn:await btns(H),scope:await H.evaluate(()=>cloudScope()),panel:await H.evaluate(()=>!!document.getElementById('v151Panel')),lt:await H.evaluate(()=>V151.lt)};
 const B=await open(cH,'?journal=bybit','B');R.bybit={btn:await btns(B),scope:await B.evaluate(()=>cloudScope()),lt:await B.evaluate(()=>V151.lt),n:await B.evaluate(()=>state.trades.length)};
 const O=await open(cH,'?journal=hyperliquid&v151=0','O');R.off={btn:await btns(O),on:await O.evaluate(()=>V151.on)};
 /* 다른 일지(HL)에서 Lighter 버튼 누르면 ?journal=lighter */
 /* v161: 위쪽 버튼은 HL·미국 주식만 → 설정 '다른 일지' 줄의 Lighter(꺼짐이면 예전 위쪽 버튼) */
 const goSel=await H.evaluate(()=>{if(window.V161on){setPage('settings');return '#v161Other [data-v161-j="lighter"]';}return '.journal-switch button[data-journal="lighter"]';});await H.waitForTimeout(200);
 await Promise.all([H.waitForNavigation({timeout:15000}),H.click(goSel)]).catch(e=>R.goErr=e.message);R.go=new URL(H.url()).search;
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

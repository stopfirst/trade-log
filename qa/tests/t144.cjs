/* v144 QA — Bybit 일지(?journal=bybit). 모의 Supabase(bb_status·bybit_fills·bybit_funding·bybit_days·journal_cas)·모의 HL(봉만), 외부 연결 없음.
   같은 브라우저(같은 저장소)에서: HL 일지에 거래 HLONLY 저장 → Bybit 일지 열기 → HL 거래 안 보임·저장소 키 'bybit:' 접두·HL 계정 요청 0
   Bybit 수집 반영: BTC 롱(분할 진입·한 번 청산) · ETH 숏(펀딩 2건 포함, 분할 청산) · SOL 롱 열림(거래 로그 없는 체결 1건) · XRP(첫 수집 전 포지션 청산 = 보류)
   → 거래 3건·순손익(수수료·펀딩 포함)·계좌 기준액 = USDT equity·하루 한도 분모 = bybit_days 전일 마감·기본 원칙(2/2.5/6/10)·클라우드 저장 표식(v144j·BYBIT)·HL 범위 쓰기 거부
   화면(1440·390): 일지 버튼 3개(Bybit 눌림)·제목·범위 글자·Bybit 수집 패널·HL 수집 패널 숨김·보이는 글에 USDC/Hyperliquid 없음·넘침 없음
   회귀: 다시 HL 일지 → HLONLY 만(Bybit 거래 안 섞임) · US 일지 정상 · ?v144=0 → Bybit 버튼 숨김·journal=bybit = HL 일지(범위 HL) */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const LOG=window.__qa={hlUser:0,hlOther:0,rest:[],cas:[],acct:0,days:0};
 const H=36e5,D=864e5,now=Date.now(),t0=Math.floor((now-3*D)/H)*H;
 const ex=(id,sym,side,px,qty,fee,t,type='Trade')=>({execId:id,orderId:'o-'+id,symbol:sym,side,execPrice:String(px),execQty:String(qty),execFee:String(fee),execType:type,execTime:String(t),feeRate:'0.00055',isMaker:false});
 const lg=(size,cash,fee)=>({size:String(size),cashFlow:String(cash),fee:String(fee)});
 const FILLS=[
  {exec_id:'x-1',raw:ex('x-1','XRPUSDT','Sell',0.5,100,0.03,t0-2*H),log:lg(0,5,0.03)},
  {exec_id:'b-1',raw:ex('b-1','BTCUSDT','Buy',90000,0.01,0.495,t0),log:lg('0.01',0,0.495)},
  {exec_id:'b-2',raw:ex('b-2','BTCUSDT','Buy',91000,0.01,0.5005,t0+H),log:lg('0.02',0,0.5005)},
  {exec_id:'b-3',raw:ex('b-3','BTCUSDT','Sell',92000,0.02,1.012,t0+5*H),log:lg(0,30,1.012)},
  {exec_id:'e-1',raw:ex('e-1','ETHUSDT','Sell',3000,1,1.65,t0+6*H),log:lg(-1,0,1.65)},
  {exec_id:'e-2',raw:ex('e-2','ETHUSDT','Buy',2900,0.5,0.7975,t0+30*H),log:lg('-0.5',50,0.7975)},
  {exec_id:'e-3',raw:ex('e-3','ETHUSDT','Buy',2950,0.5,0.81125,t0+40*H),log:lg(0,25,0.81125)},
  {exec_id:'s-1',raw:ex('s-1','SOLUSDT','Buy',150,10,0.825,t0+50*H),log:lg(10,0,0.825)},
  {exec_id:'s-2',raw:ex('s-2','SOLUSDT','Buy',151,5,0.41525,t0+51*H),log:null}].map((r,i)=>({seq:i+1,...r}));
 const FUND=[{seq:20,fkey:'ETHUSDT:'+(t0+8*H),raw:{symbol:'ETHUSDT',transactionTime:String(t0+8*H),funding:'-1.2',size:'-1',side:'Sell',feeRate:'0.0001'}},
  {seq:21,fkey:'ETHUSDT:'+(t0+32*H),raw:{symbol:'ETHUSDT',transactionTime:String(t0+32*H),funding:'0.3',size:'0.5',side:'Sell',feeRate:'-0.0001'}}];
 const y=new Date(now-D).toISOString().slice(0,10);
 const STATUS={version:1,registered:true,collector:true,uid_hash:'abcdef0123456789',exec_cursor:now,log_cursor:now,backfill_from:now-90*D,equity:'10000.5',wallet:'9990.5',upl:'10',total_equity:'10012',equity_at:now-30000,
  positions:[{symbol:'SOLUSDT',side:'Buy',size:'15'}],last_push_at:new Date(now-60000).toISOString(),last_seen_at:new Date(now-30000).toISOString(),last_info:{ver:'1.0.0',backfill:false,windowsLeft:0,ipLocked:true},
  last_reject:null,fills_count:FILLS.length,funding_count:FUND.length,max_fill_seq:FILLS.length,max_funding_seq:21,days_count:1};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.user)LOG.hlUser++;else LOG.hlOther++;let out;
   if(b.type==='candleSnapshot'){const r=b.req,M={'1m':6e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'4h':144e5,'1d':864e5,'1w':6048e5},iv=M[r.interval]||9e5;out=[];let p=100;
    for(let t=Math.ceil(r.startTime/iv)*iv;t<=r.endTime&&out.length<3000;t+=iv){const o2=p,c=p+Math.sin(t/iv/7)*0.8;out.push({t,T:t+iv-1,o:String(o2),c:String(c),h:String(Math.max(o2,c)+0.4),l:String(Math.min(o2,c)-0.4),v:'10',n:5,i:r.interval,s:r.coin});p=c;}}
   else if(b.type==='perpDexs')out=[null];else if(b.type==='meta')out={universe:[{name:'BTC',szDecimals:5,maxLeverage:40}]};
   else if(b.type==='metaAndAssetCtxs')out=[{universe:[{name:'BTC',szDecimals:5,maxLeverage:40}]},[{markPx:'102'}]];
   else if(b.type==='allMids')out={BTC:'92000',ETH:'2950',SOL:'152'};else if(/user|Fills|Funding|OpenOrders|clearinghouse|portfolio|subAccounts/.test(b.type||''))out=[];else out={};
   await new Promise(r=>setTimeout(r,20));return J(out);}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];LOG.rest.push((o.method||'GET')+' '+p.split('?')[0]);
   if(p.startsWith('/rest/v1/rpc/bb_status'))return J(STATUS);
   if(p.startsWith('/rest/v1/bybit_fills')){const g=+(p.match(/seq=gt\.(\d+)/)||[0,0])[1];return J(FILLS.filter(r=>r.seq>g));}
   if(p.startsWith('/rest/v1/bybit_funding')){const g=+(p.match(/seq=gt\.(\d+)/)||[0,0])[1];return J(FUND.filter(r=>r.seq>g));}
   if(p.startsWith('/rest/v1/bybit_days')){LOG.days++;return J([{day:y,value:'10000',source:'close',captured_at:new Date().toISOString(),detail:{}}]);}
   if(p.startsWith('/rest/v1/acct_snapshots')){LOG.acct++;return J([]);}
   if(p.startsWith('/rest/v1/rpc/journal_cas')){let b=o.body;if(b instanceof Uint8Array)b=new TextDecoder().decode(b);LOG.cas.push(String(b).slice(0,120));return J(String(LOG.cas.length));}
   return J('[]');}
  return J('{"message":"nf"}',404);};
};
const vis=sel=>{const el=typeof sel==='string'?document.querySelector(sel):sel;return !!(el&&el.getClientRects().length&&getComputedStyle(el).display!=='none'&&(el.offsetWidth||el.offsetHeight));};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'qa-user',email:''}};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={tag,errors:[]};
 const base='http://127.0.0.1:'+srv.address().port+'/';
 const one=async([W,mode])=>{
  const key=(mode==='on'?'w':'off')+W,o={};const M=W<500;
  const ctx=await browser.newContext({viewport:{width:W,height:M?844:900},isMobile:M,hasTouch:M,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(init);
  const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(key+': '+e.message));
  const E=(f,a)=>page.evaluate(f,a);
  const boot=async()=>{await page.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await page.evaluate(`window.__vis=${vis.toString()}`);};
  const off=mode==='off'?'&v144=0':'';
  /* 1) HL 일지에 거래 하나 */
  await page.goto(base+'?journal=hyperliquid'+off);await boot();
  await E(async()=>{const a=Date.now()-5*864e5,d=new Date(a).toISOString();state.trades=[normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'HLONLY',at:a,name:'HYPE',direction:'long',date:d.slice(0,10),stop:9,stop0:9,initialRisk:1,riskR:1,setup:'눌림',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',violations:[],
   entries:[{id:'he',date:d.slice(0,10),time:d.slice(11,19),timestamp:a,shares:1,price:10,fee:0,seq:1}],fills:[],funding:[],images:[]})];Object.assign(state.settings,{account:5000,limD:1.5});await persist();});
  o.hlSwitch=await E(()=>((()=>{const t=document.querySelector('.v200-tab');if(t&&window.__vis(t))return [...t.querySelectorAll('button[data-v200t]')].filter(b=>!/^(\+|weekly)$/.test(b.dataset.v200t)).map(b=>b.dataset.v200t+':'+String(b.classList.contains('on')));/* v201 ③: 폰은 하단 탭 */return [...document.querySelectorAll('.journal-switch button')].filter(b=>window.__vis(b)).map(b=>b.dataset.journal+':'+b.getAttribute('aria-pressed'));})()));
  /* 2) Bybit 일지 */
  await page.goto(base+'?journal=bybit'+off);await boot();await E(login);
  o.dbg0=await E(()=>typeof v144Debug==='function'?(({on,off,journal,scope})=>({on,off,journal,scope}))(v144Debug()):null);
  o.scope=await E(()=>cloudScope());
  if(mode==='on'){
   o.iso=await E(()=>({trades:state.trades.map(t=>t.id),limD:state.settings.limD,rawKeys:(()=>{const n=Storage.prototype.__lookupGetter__?null:null;return null;})(),
    seesHL:localStorage.getItem('tl:journal:hyperliquid-v1')===null?'none':'own'}));
   await E(async()=>{V144.last=0;await v144Sync(true);await new Promise(r=>setTimeout(r,600));});
   await page.waitForTimeout(800);
   o.sync=await E(()=>{const T=state.trades.map(t=>{const c=calcTrade(t);return {n:t.name,d:t.direction,done:!!c.done,pnl:Math.round(c.pnl*1e4)/1e4,fund:Math.round((c.funding||0)*1e4)/1e4,e:t.entries.length,f:t.fills.length};}).sort((a,b)=>a.n.localeCompare(b.n));
    const m=state.sync.hyperliquid;return {T,acct:m.account,col:m.collector,q:(m.quarantine||[]).map(x=>x.reason+':'+x.symbol),basis:acctBasis(),say:V144.say.replace(/ · \d.*$/,'').slice(0,40)};});
   o.init=await E(async()=>{await v144Init();await new Promise(r=>setTimeout(r,300));const s=state.settings;return {limD:s.limD,limW:s.limW,limM:s.limM,riskMax:s.riskMax,init:!!s.v144Init};});
   o.denom=await E(async()=>{try{await v17Load(calendarMonth,true);}catch{}try{const wk=typeof v18WeekOf==='function'?null:null;}catch{}const d=v28Denom();return {mode:d.mode,value:d.value};});
   o.cas=await E(async()=>{const r={};try{r.ok=await cloudFetch('/rest/v1/rpc/journal_cas',{method:'POST',token:'qa',body:{p_scope:cloudScope(),p_expected_revision:0,p_payload:{format:FORMAT,currency:'USDC',trades:[],settings:{}}}});}catch(e){r.err=e.message;}
    try{await cloudFetch('/rest/v1/rpc/journal_cas',{method:'POST',token:'qa',body:{p_scope:'HL',p_expected_revision:0,p_payload:{format:FORMAT,currency:'USDC',trades:[],settings:{}}}});r.hl='sent';}catch(e){r.hl=/v144/.test(e.message)?'blocked':e.message;}
    const u=V144B.inj(new TextEncoder().encode('{"p_scope":"BYBIT","p_expected_revision":3,"p_payload":{"format":"x"}}'));r.bytes=new TextDecoder().decode(u);
    const bl=await new Blob(["'use strict';\nself.q=1;"],{type:'text/javascript'}).text();r.blob={strict:bl.startsWith("'use strict'"),inj:bl.includes('__v144inj')&&bl.includes('"bybit:"')};
    r.log=__qa.cas.slice();return r;});
   o.guard=await E(()=>({hlUser:__qa.hlUser,acct:__qa.acct,days:__qa.days>0,hlRest:__qa.rest.filter(x=>/hl_|risk_state|risk_events|flip_alerts|quick_reviews/.test(x)),n:{...V144B.n},
    keys:(()=>{const out=[];for(let i=0;i<localStorage.length;i++)out.push(localStorage.key(i));return {n:out.length,hasJournal:out.includes('tl:journal:hyperliquid-v1')};})()}));
   /* 화면 */
   await E(()=>{setPage('dashboard');renderAll();});await page.waitForTimeout(500);
   o.ui=await E(()=>{const sw=((()=>{const t=document.querySelector('.v200-tab');if(t&&window.__vis(t))return [...t.querySelectorAll('button[data-v200t]')].filter(b=>!/^(\+|weekly)$/.test(b.dataset.v200t)).map(b=>b.dataset.v200t+':'+String(b.classList.contains('on')));/* v201 ③: 폰은 하단 탭 */return [...document.querySelectorAll('.journal-switch button')].filter(b=>window.__vis(b)).map(b=>b.dataset.journal+':'+b.getAttribute('aria-pressed'));})());
    const txt=[...document.querySelectorAll('main *')].filter(e=>!e.closest('.journal-switch')&&window.__vis(e)&&e.children.length===0).map(e=>e.textContent).join(' ');
    return {sw,title:document.title,scope:$('journalScope').textContent,usdc:/USDC/.test(txt),hyper:/Hyperliquid|하이퍼리퀴드/.test(txt),hlText:/\bHL\b/.test(txt)};});
   await page.screenshot({path:path.join(outDir,key+'-dash.png')}).catch(e=>{o.shotErr=String(e.message||e);});
   await E(()=>{setPage('records');renderAll();});await page.waitForTimeout(500);
   await page.screenshot({path:path.join(outDir,key+'-records.png')}).catch(()=>{});
   o.rec=await E(()=>({n:document.querySelectorAll(innerWidth<760?'.record-card':'.record-desktop tbody tr').length}));
   await E(()=>{setPage('settings');renderAll();});await page.waitForTimeout(500);
   o.panel=await E(()=>{const p=$('v144Panel');if(p)p.scrollIntoView({block:'center'});return {vis:!!(p&&window.__vis(p)),info:p?$('v144Info').textContent.split('\n').length:0,hasEq:p?/계좌 가치/.test(p.textContent):false,hlc:!!($('hlcPanel')&&window.__vis($('hlcPanel'))),
    over:!!(p&&p.scrollWidth>p.clientWidth+1)};});
   await page.waitForTimeout(200);await page.screenshot({path:path.join(outDir,key+'-panel.png')}).catch(()=>{});
   /* 3) 다시 HL 일지: 섞이지 않음 */
   await page.goto(base+'?journal=hyperliquid');await boot();
   o.back=await E(()=>({trades:state.trades.map(t=>t.id),limD:state.settings.limD,scope:cloudScope(),acct:acctBasis()}));
   /* 4) 미국 주식 일지 */
   await page.goto(base+'?journal=us');await boot();
   o.us=await E(()=>({ok:window.journalReady===true,scope:cloudScope(),sw:((()=>{const t=document.querySelector('.v200-tab');if(t&&window.__vis(t))return [...t.querySelectorAll('button[data-v200t]')].filter(b=>!/^(\+|weekly)$/.test(b.dataset.v200t)).map(b=>b.dataset.v200t+':'+String(b.classList.contains('on')));/* v201 ③: 폰은 하단 탭 */return [...document.querySelectorAll('.journal-switch button')].filter(b=>window.__vis(b)).map(b=>b.dataset.journal+':'+b.getAttribute('aria-pressed'));})())}));
  }else{
   o.offState=await E(()=>({trades:state.trades.map(t=>t.id),bybitBtn:!!(document.querySelector('[data-journal="bybit"]')&&window.__vis(document.querySelector('[data-journal="bybit"]'))),v144b:!!window.V144B,title:document.title}));
  }
  o.docScroll=await E(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
  R[key]=o;await ctx.close();};
 await Promise.all([one([1440,'on']),one([390,'on']),one([1440,'off'])]);
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

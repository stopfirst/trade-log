/* v173 QA — 국내 주식(나무증권) 일지 ?journal=namuh. 모의 Supabase(nh_status·nh_snapshots·nh_days·nh_register_token·journal_cas), 외부 연결 없음. 가짜 계좌 해시·가짜 체결.
   같은 브라우저(같은 저장소): HL 일지 거래 HLONLY 저장 → 국내 주식 열기 → HL 거래 안 보임 · 저장소 'namuh:' 접두 · 범위 NAMUH
   수집 반영(kwcSync): 2026-10-30 삼성전자 10주 매수 70,000 → 매도 71,000(실현 +8,439, 수수료 141, 세금 1,420) · 카카오 5주 보유
   → 일별 청산 1건(손익 8439)·보유 1건 · 계좌 기준액 = 순자산 1,213,369 · ₩ 표시 · 오늘 = KST · 종목명 표시 · 키움/USD/$ 글자 없음
   클라우드: journal_cas NAMUH 본문에 v144j namuh · US 범위 쓰기 거부 · 토큰 3줄 = NH_COLLECTOR_TOKEN · 나무 표로 요청(kw_* 0)
   화면 1440·390 넘침 없음, 일지 버튼 순서 · 회귀: 미국 주식 일지 그대로($·범위 US·거래 0) · ?v173=0 → 국내 주식 버튼 숨김·journal=namuh = HL */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const LOG=window.__qa={rest:[],cas:[],kw:0,nh:0,reg:0};
 const now=Date.now(),D='2026-10-30',A='0123456789abcdef';
 const snap={version:1,journalVersion:1,source:'namuh',executionImport:false,account:A,orderDate:D,asOf:now-3600e3,collector:'1.0.0',
  orders:[{key:D+':005930:0000000101',orderDate:D,orderId:'0000000101',symbol:'005930',name:'삼성전자',side:'매수',currency:'KRW',orderQuantity:'10',reportedQuantity:'10',reportedPrice:'70000',remaining:'0',status:'체결',reportedTime:null,granularity:'order_snapshot',fee:null,executionId:null,executionDate:null,timeZone:null,venue:'KRX',market:'거래소'},
   {key:D+':005930:0000000102',orderDate:D,orderId:'0000000102',symbol:'005930',name:'삼성전자',side:'매도',currency:'KRW',orderQuantity:'10',reportedQuantity:'10',reportedPrice:'71000',remaining:'0',status:'체결',reportedTime:null,granularity:'order_snapshot',fee:null,executionId:null,executionDate:null,timeZone:null,venue:'NXT',market:'거래소'},
   {key:D+':035720:0000000103',orderDate:D,orderId:'0000000103',symbol:'035720',name:'카카오',side:'매수',currency:'KRW',orderQuantity:'5',reportedQuantity:'5',reportedPrice:'40000',remaining:'0',status:'체결',reportedTime:null,granularity:'order_snapshot',fee:null,executionId:null,executionDate:null,timeZone:null,venue:'SOR',market:'코스닥'}],
  realized:{rows:[{date:D,symbol:'005930',name:'삼성전자',currency:'KRW',quantity:'10',averageBuyPrice:'70000',averageSellPrice:'71000',reportedNet:'8439',commission:'141',tax:'1420',market:'KOSPI',taxEstimated:false,feeEstimated:false,netComputed:false}],reportedTotal:'8439',currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date'},
  positions:[{symbol:'035720',name:'카카오',currency:'KRW',quantity:'5',averagePrice:'40000',currentPrice:'41000',reportedValue:'205000',reportedPnl:'5000'}],
  summary:{currency:'KRW',reportedSecuritiesValue:'205000',netAsset:'1213369',totalAsset:'1213369',cash:{apiId:'balance',currency:'KRW',d0:'1000000',d1:'1000000',d2:'1008369',withdrawable:'900000',loan:'0',unpaid:'0'}},warnings:['모의']};
 const STATUS={registered:true,created_at:new Date(now-864e5).toISOString(),last_push_at:new Date(now-6e4).toISOString(),last_seen_at:new Date(now-3e4).toISOString(),last_info:{version:'1.0.0',phase:'weekend',intervalSec:1800},account:A,push_count:3,snapshot_count:1,latest_date:D,latest_as_of:snap.asOf,max_seq:3};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,15));
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[{"name":"HYPE","szDecimals":2,"maxLeverage":5}]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[{"name":"HYPE","szDecimals":2,"maxLeverage":5}]},[{"markPx":"10"}]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[{"name":"USDC","index":0,"szDecimals":8}]},[]]');return J('[]');}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];LOG.rest.push((o.method||'GET')+' '+p.split('?')[0]);
   if(/\/kw_/.test(p))LOG.kw++;if(/\/nh_/.test(p))LOG.nh++;
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J(STATUS);
   if(p.startsWith('/rest/v1/rpc/nh_register_token')){LOG.reg++;return J(STATUS);}
   if(p.startsWith('/rest/v1/nh_snapshots')){if(/select=[^&]*snapshot/.test(p))return J([{order_date:D,as_of:snap.asOf,snapshot:snap}]);return J([{order_date:D,as_of:snap.asOf}]);}
   if(p.startsWith('/rest/v1/nh_days'))return J([{day:D,value:'1200000',source:'close',captured_at:new Date().toISOString(),detail:{}}]);
   if(p.startsWith('/rest/v1/rpc/journal_cas')){let b=o.body;if(b instanceof Uint8Array)b=new TextDecoder().decode(b);LOG.cas.push(String(b).slice(0,140));return J(String(LOG.cas.length));}
   return J('[]');}
  return J('{"message":"nf"}',404);};
};
const vis=sel=>{const el=typeof sel==='string'?document.querySelector(sel):sel;return !!(el&&el.getClientRects().length&&getComputedStyle(el).display!=='none'&&(el.offsetWidth||el.offsetHeight));};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};
 const base='http://127.0.0.1:'+srv.address().port+'/';
 const one=async([W,mode])=>{
  const key=(mode==='on'?'w':'off')+W,o={};const M=W<500;
  const ctx=await browser.newContext({viewport:{width:W,height:M?844:900},isMobile:M,hasTouch:M,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(init);const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(key+': '+e.message));
  const E=(f,a)=>page.evaluate(f,a);
  const boot=async()=>{await page.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await page.evaluate(`window.__vis=${vis.toString()}`);await page.waitForTimeout(300);};
  const sw=()=>E(()=>[...document.querySelectorAll('.journal-switch button')].filter(b=>window.__vis(b)).map(b=>b.dataset.journal+':'+b.getAttribute('aria-pressed')));
  const off=mode==='off'?'&v173=0':'';
  await page.goto(base+'?journal=hyperliquid'+off);await boot();
  await E(async()=>{const a=Date.now()-2*864e5,d=new Date(a).toISOString();state.trades=[normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'HLONLY',at:a,name:'HYPE',direction:'long',date:d.slice(0,10),stop:9,stop0:9,initialRisk:1,riskR:1,setup:'눌림',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',violations:[],
   entries:[{id:'he',date:d.slice(0,10),time:d.slice(11,19),timestamp:a,shares:1,price:10,fee:0,seq:1}],fills:[],funding:[],images:[]})];Object.assign(state.settings,{account:5000,limD:1.5});await persist();});
  o.hlSw=await sw();
  await page.goto(base+'?journal=namuh'+off);await boot();await E(login);
  o.scope=await E(()=>cloudScope());o.hl=await E(()=>HL);
  if(mode==='on'){
   o.iso=await E(()=>({trades:state.trades.map(t=>t.id),limD:state.settings.limD??null,keys:(()=>{const out=[];for(let i=0;i<localStorage.length;i++)out.push(localStorage.key(i));return out.filter(k=>/journal/.test(k));})()}));
   await E(async()=>{kwcLastRun=0;await kwcSync(true);});await page.waitForTimeout(800);
   o.sync=await E(()=>{const T=state.trades.filter(t=>t.sync&&t.sync.source==='kiwoom').map(t=>{const c=calcTrade(t);return {n:t.name,k:t.sync.journalKind,d:t.date,pnl:c.pnl,qty:c.qty,fees:c.fees};}).sort((a,b)=>a.n.localeCompare(b.n));
    return {T,basis:acctBasis(),state:($('kwcState')||{}).textContent||'',dbg:v173Debug()};});
   await E(()=>{setPage('dashboard');renderAll();});await page.waitForTimeout(900);
   o.ui=await E(()=>{const txt=[...document.querySelectorAll('main *, aside *')].filter(e=>!e.closest('.journal-switch')&&!e.closest('#v161Other')&&window.__vis(e)&&e.children.length===0).map(e=>e.textContent).join(' ');
    return {title:document.title,scope:$('journalScope').textContent,kiwoom:/키움/.test(txt),usd:/\bUSD\b/.test(txt),dollar:/\$\d/.test(txt),won:/₩/.test(txt),usText:/미국 주식/.test(txt),clock:($('clock')||{}).textContent.slice(-3)};});
   o.sw=await sw();
   await page.screenshot({path:path.join(outDir,key+'-dash.png')}).catch(e=>{o.shotErr=String(e.message||e);});
   await E(()=>{setPage('records');renderAll();});await page.waitForTimeout(900);
   o.rec=await E(()=>{const t=document.querySelector('#page-records')||document.body;const s=t.innerText;return {samsung:/삼성전자/.test(s),kakao:/카카오/.test(s),code:/\b005930\b/.test(s)};});
   await page.screenshot({path:path.join(outDir,key+'-records.png')}).catch(()=>{});
   await E(()=>{setPage('settings');renderAll();});await page.waitForTimeout(700);
   o.panel=await E(async()=>{const p=$('kwcPanel');if(p)p.scrollIntoView({block:'center'});const h=p&&p.querySelector('h3');
    try{if(typeof v12Tab!=='undefined'){}}catch{}const r={vis:!!(p&&window.__vis(p)),h3:h?h.textContent:'',namuhSql:p?/namuh1\.sql/.test(p.textContent):false,over:!!(p&&p.scrollWidth>p.clientWidth+1)};
    kwcStatus=null;await kwcGenerate();r.env=($('kwcEnv')||{}).value||'';r.env=r.env.replace(/kwc_[A-Za-z0-9_-]+/,'kwc_X');return r;});
   await page.screenshot({path:path.join(outDir,key+'-settings.png')}).catch(()=>{});
   o.cas=await E(async()=>{const r={};try{r.ok=await cloudFetch('/rest/v1/rpc/journal_cas',{method:'POST',token:'qa',body:{p_scope:cloudScope(),p_expected_revision:0,p_payload:{format:FORMAT,currency:CURRENCY,trades:[],settings:{}}}});}catch(e){r.err=e.message;}
    try{await cloudFetch('/rest/v1/rpc/journal_cas',{method:'POST',token:'qa',body:{p_scope:'US',p_expected_revision:0,p_payload:{format:FORMAT,currency:CURRENCY,trades:[],settings:{}}}});r.us='sent';}catch(e){r.us=/v173/.test(e.message)?'blocked':e.message;}
    r.log=__qa.cas.slice();r.kw=__qa.kw;r.nh=__qa.nh>0;r.reg=__qa.reg;return r;});
   o.docScroll=await E(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
   await page.goto(base+'?journal=us');await boot();
   o.us=await E(()=>({scope:cloudScope(),trades:state.trades.length,money:money(-1234.5),today:marketNow().date,title:document.title,clock:($('clock')||{}).textContent.slice(-3)}));
   o.usSw=await sw();
   await page.goto(base+'?journal=hyperliquid');await boot();o.back=await E(()=>({trades:state.trades.map(t=>t.id),scope:cloudScope()}));
  }else{
   o.offState=await E(()=>({trades:state.trades.map(t=>t.id),namuhBtn:window.__vis(document.querySelector('[data-journal="namuh"]')),v173n:!!window.V173N}));
  }
  R[key]=o;await ctx.close();};
 await Promise.all([one([1440,'on']),one([390,'on']),one([1440,'off'])]);
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

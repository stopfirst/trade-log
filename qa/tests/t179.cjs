/* v179 QA — 일지 요약(v174 digest)에 r1 = {on, lighter, fx} (서버 trade-alert 2.22.0 이 alert25.sql r1_status 로 읽는 '1R 합산 기준' 설정).
   모의 데이터만(외부 연결 없음 · 환율·Supabase 모의), CSP 그대로(bypassCSP 없음 → 인라인 스크립트 해시도 검사).
   (A) HL 1440: 설정 켬·환율 1450.25 → 요약 r1 = {on:true, lighter:false, fx:{rate:1450.25}} · 클라우드 journal_digest_put 본문에도 r1 · 다른 칸 이름은 ?v179=0 과 같음
   (B) 설정 → '1R 합산 기준' 상자 체크 바꿈(change 이벤트 = 사용자가 누를 때와 같은 처리기 · 끔·켬·Lighter) → 바로 요약 다시 씀(이 기기 'tj-v174-sum:HL'·클라우드 put 의 r1 이 따라감)
   (C) 국내 주식 390: r1 붙음(scope NAMUH) · 환율 없음 → fx null
   (D) ?v179=0: r1 없음 · 상자 클릭해도 v179 저장 없음 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const LOG=window.__qa={fx:0,dig:0};const now=Date.now(),D='2026-10-30',A='0123456789abcdef';
 const snap={version:1,journalVersion:1,source:'namuh',executionImport:false,account:A,orderDate:D,asOf:now-3600e3,
  orders:[{key:D+':005930:0000000101',orderDate:D,orderId:'0000000101',symbol:'005930',name:'삼성전자',side:'매수',currency:'KRW',orderQuantity:'10',reportedQuantity:'10',reportedPrice:'70000',remaining:'0',status:'체결',reportedTime:null},
   {key:D+':005930:0000000102',orderDate:D,orderId:'0000000102',symbol:'005930',name:'삼성전자',side:'매도',currency:'KRW',orderQuantity:'10',reportedQuantity:'10',reportedPrice:'71000',remaining:'0',status:'체결',reportedTime:null}],
  realized:{rows:[{date:D,symbol:'005930',name:'삼성전자',currency:'KRW',quantity:'10',averageBuyPrice:'70000',averageSellPrice:'71000',reportedNet:'8439',commission:'141',tax:'1420'}],reportedTotal:'8439',currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date'},
  positions:[],summary:{currency:'KRW',reportedSecuritiesValue:'0',netAsset:'1213369',cash:{apiId:'balance',currency:'KRW',d0:'1213369',d2:'1213369'}},warnings:[]};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com')){LOG.fx++;if(window.__noFx)return J('{"data":[]}',500);return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});}
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[{"name":"ETH","szDecimals":4,"maxLeverage":25}]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[{"name":"ETH","szDecimals":4,"maxLeverage":25}]},[{"markPx":"2300"}]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[{"name":"USDC","index":0,"szDecimals":8}]},[]]');return J('[]');}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J({registered:true,snapshot_count:1,latest_date:D});
   if(p.startsWith('/rest/v1/nh_snapshots')){if(/select=[^&]*snapshot/.test(p))return J([{order_date:D,as_of:snap.asOf,snapshot:snap}]);return J([{order_date:D,as_of:snap.asOf}]);}
   if(p.startsWith('/rest/v1/rpc/journal_digest_put')){try{(LOG.puts=LOG.puts||[]).push(JSON.parse(o.body));}catch{}return J('"2026-12-29T00:00:00Z"');}
   if(p.startsWith('/rest/v1/journal_digest')){LOG.dig++;return J([]);}
   return J('[]');}
  return J('{"message":"nf"}',404);};
};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
const seed=([acct,pnl,open])=>{const md=marketNow().date,ts=Date.parse(md+'T'+(HL?'01:00:00Z':'14:00:00Z'));const ev=(id,t,sh,px)=>{const d=new Date(t).toISOString();return {id,date:md,time:d.slice(11,19),timestamp:t,shares:sh,price:px,fee:0,seq:t/1000};};
 const mk=(id,nm,sh,p0,p1,closed)=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:ts,name:nm,direction:'long',date:md,stop:p0-5,stop0:p0-5,initialRisk:sh*5,riskR:1,setup:'미분류',leverage:HL?5:null,marginMode:HL?'isolated':'unknown',process:'unreviewed',review:'',violations:[],
  entries:[ev(id+'e',ts,sh,p0)],fills:closed?[ev(id+'f',ts+36e5,sh,p1)]:[],funding:[],images:[]});
 state.trades=[mk('c1','AAA',10,100,100+pnl/10,true)].concat(open?[mk('o1','BBB',2,50,0,false)]:[]);Object.assign(state.settings,{account:acct,limD:2,limW:5});};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const go=async(q,W)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);
  const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(q+': '+e.message));await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await page.waitForTimeout(400);return {ctx,page,E:(f,a)=>page.evaluate(f,a)};};
 const setup=async(E,acct,fx)=>{await E(([fx])=>{localStorage.setItem('tj-v175-pool',JSON.stringify({on:true,lighter:false}));if(fx)localStorage.setItem('tj-v175-fx',JSON.stringify({rate:fx,at:Date.now()-60e3}));else localStorage.removeItem('tj-v175-fx');},[fx]);
  await E(seed,[acct,-50,true]);await E(async()=>{await persist();renderAll();});await E(login);};
 const lastPut=()=>{const p=(window.__qa.puts||[]).slice(-1)[0];return p?{scope:p.p_scope,r1:p.p_digest&&p.p_digest.r1||null,acct:p.p_digest&&p.p_digest.acct}:null;};
 const local=sc=>{const d=JSON.parse(localStorage.getItem('tj-v174-sum:'+sc)||'null');return d?{r1:d.r1||null}:null;};
 /* (A)(B) HL */
 {const {ctx,page,E}=await go('?journal=hyperliquid&v181=0',1440);await setup(E,10000,1450.25);
  R.hl=await E(()=>{const d=v174Test.save(true);return {scope:d.scope,acct:d.acct,r1:d.r1||null,keys:Object.keys(d).filter(k=>k!=='r1').sort()};});await page.waitForTimeout(500);
  R.hlPut=await E(lastPut);R.ver=await E(()=>[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v]);
  await E(()=>{setPage('settings');renderAll();});await page.waitForTimeout(500);R.box=await E(()=>!!document.querySelector('#v175Box input[data-v175="on"]'));
  const click=async sel=>{await E(sel=>{const i=document.querySelector(sel);i.checked=!i.checked;i.dispatchEvent(new Event('change',{bubbles:true}));},sel);await page.waitForTimeout(700);return E(()=>({local:(()=>{const d=JSON.parse(localStorage.getItem('tj-v174-sum:HL')||'null');return d&&d.r1||null;})(),put:(()=>{const p=(window.__qa.puts||[]).slice(-1)[0];return p&&p.p_digest&&p.p_digest.r1||null;})(),save:V179.st.save}));};
  R.clickOff=await click('#v175Box input[data-v175="on"]');R.clickOn=await click('#v175Box input[data-v175="on"]');R.clickLighter=await click('#v175Box input[data-v175="lighter"]');
  R.dbg=await E(()=>{const d=v179Debug();return {on:d.on,err:d.st.err,add:d.st.add>0};});
  await page.screenshot({path:path.join(outDir,'settings-hl.png')}).catch(()=>{});
  R.hlOver=await E(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);await ctx.close();}
 /* (C) 국내 주식 390, 환율 없음 */
 {const {ctx,page,E}=await go('?journal=namuh',390);await setup(E,5000000,null);
  R.namuh=await E(()=>{const d=v174Test.save(true);return {scope:d.scope,r1:d.r1||null};});await page.waitForTimeout(500);R.namuhPut=await E(lastPut);await ctx.close();}
 /* (D) ?v179=0 */
 {const {ctx,page,E}=await go('?journal=hyperliquid&v179=0',1440);await setup(E,10000,1450.25);
  R.off=await E(()=>{const d=v174Test.save(true);return {r1:d.r1===undefined?'none':d.r1,keys:Object.keys(d).sort()};});
  await E(()=>{setPage('settings');renderAll();});await page.waitForTimeout(400);await E(()=>{const i=document.querySelector('#v175Box input[data-v175="on"]');i.checked=!i.checked;i.dispatchEvent(new Event('change',{bubbles:true}));});await page.waitForTimeout(600);
  R.offDbg=await E(()=>({on:v179Debug().on,save:V179.st.save,local:(()=>{const d=JSON.parse(localStorage.getItem('tj-v174-sum:HL')||'null');return d?('r1' in d):null;})()}));await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

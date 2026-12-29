/* v180 QA — 국내 주식 일지 계좌 총액 자동(나무 수집기). 모의 Supabase(nh_status·nh_snapshots·nh_days)만, 외부 연결 없음, CSP 그대로.
   (A) 스냅샷 요약에 순자산 1,213,369 → 계좌 총액 = 그 값(예전과 같음) · 수동값 777 보다 우선
   (B) 스냅샷 요약 빈칸(보유 0종목 · 나무 요약 안 옴) + nh_days 마감 500,000 → 계좌 총액 500,000 · 대시보드 '나무 장 마감' · 요약(digest) acct 500,000
   (C) (B)인데 nh_days 없음 → 수동값(0이면 '미설정') — 수집 값이 없을 때만 수동(미국 주식과 같음)
   (D) ?v180=0 + (B) → 마감 잔액 안 씀(예전: '미설정')
   (E) 미국 주식 일지: V180 꺼짐 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const LOG=window.__qa={days:0,urls:[]};const now=Date.now(),D='2026-10-30',A='0123456789abcdef';
 const mode=()=>window.__mode||sessionStorage.getItem('qa-mode')||'full';
 const sum=()=>mode()==='full'?{currency:'KRW',reportedSecuritiesValue:'0',netAsset:'1213369',cash:{apiId:'balance',currency:'KRW',d0:'1213369',d2:'1213369'}}:{currency:'KRW',reportedSecuritiesValue:null,netAsset:null,totalAsset:null,cash:{apiId:'balance',currency:'KRW',d0:null,d1:null,d2:null}};
 const snap=()=>({version:1,journalVersion:1,source:'namuh',executionImport:false,account:A,orderDate:D,asOf:now-3600e3,orders:[],realized:{rows:[],reportedTotal:'0',currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date'},positions:[],summary:sum(),warnings:[]});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz'))return J('[]');
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];LOG.urls.push(p.slice(0,60));
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J({registered:true,snapshot_count:1,latest_date:D});
   if(p.startsWith('/rest/v1/nh_snapshots')){if(/select=[^&]*snapshot/.test(p))return J([{order_date:D,as_of:now-3600e3,snapshot:snap()}]);return J([{order_date:D,as_of:now-3600e3}]);}
   if(p.startsWith('/rest/v1/nh_days')){LOG.days++;if(mode()==='nodays')return J([]);return J([{day:D,value:500000,source:'close',captured_at:new Date(now-15*3600e3).toISOString(),detail:{securities:0,netAsset:500000}}]);}
   if(p.startsWith('/rest/v1/rpc/journal_digest_put'))return J('"ok"');
   return J('[]');}
  return J('{"message":"nf"}',404);};
};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(key,q,mode,manual,W=1440)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-mode',${JSON.stringify(mode)})`);await ctx.addInitScript(init);
  const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(key+': '+e.message));await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});
  const E=(f,a)=>page.evaluate(f,a);
  await E(async m=>{state.settings.account=m;await persist();},manual);await E(login);
  await E(async()=>{kwcLastRun=0;try{await kwcSync(true);}catch{}if(window.V180&&V180.on)await v180Load(true);setPage('dashboard');renderAll();});await page.waitForTimeout(900);
  const o=await E(()=>{const t=document.querySelector('#v12Hero .v12-tile');return {acct:acctBasis(),tile:t?t.innerText.replace(/\s+/g,' ').trim():'',on:!!(window.V180&&V180.on),
   dbg:window.v180Debug?v180Debug():null,digest:(()=>{try{return v174Test.digest().acct;}catch{return 'err';}})(),days:__qa.days,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,ver:[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v]};});
  await page.screenshot({path:path.join(outDir,key+'.png')}).catch(()=>{});await ctx.close();return o;};
 R.full=await run('full','?journal=namuh','full',777);
 R.close=await run('close','?journal=namuh','empty',777);
 R.close390=await run('close390','?journal=namuh','empty',0,390);
 R.nodays=await run('nodays','?journal=namuh','nodays',0);
 R.nodaysManual=await run('nodaysManual','?journal=namuh','nodays',4000000);
 R.off=await run('off','?journal=namuh&v180=0','empty',0);
 R.us=await run('us','?journal=us','empty',5000);
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

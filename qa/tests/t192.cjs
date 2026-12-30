/* t192 v188 QA — (A) 국내(나무) 일지: 수집기 1.1.3 의 미체결 스톱지정가 매도(주문 행 stopPrice, stopPriceSource orr_pr, 체결 0) → 당일 매수 보유(holding) 거래 최초 손절 채움.
   모의 Supabase(nh_*·journal_cas·journal_digest_put)만, 외부 연결 없음, CSP 그대로. 가짜 계좌 해시·가짜 종목코드 123450.
   (1) 오늘 매수 100주 @77,700(주문 0000001001) + 그 뒤 스톱지정가 매도 100주 @77,200(주문 0000001002, 미체결) + 잔고 100주 평균 77,700 → 가져오기 → 최초 손절 77,200 · 현재 스탑 77,200 · 1R ₩50,000
       요약(v174 digest) heat 행 stop 77200·loss 50000 · '스탑 없음' 아님
   (2) 진입보다 먼저 낸 스톱(주문번호 더 작음)은 안 채움 · (3) 이미 손으로 넣은 최초 손절은 유지
   (B) 국내 일지 '총 보유 포지션 · 계좌 위험' 합산 카드: HL·미국 행 통화 표기(₩ 로 바뀌지 않음) — 스탑 가격 원래 통화, '스탑 시' 라벨, 원화 환산 표시 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const LOG=window.__qa={cas:0,snap:0};const now=Date.now(),A='aaaaaaaaaaaaaaaa',D='2026-12-30',SYM='123450';
 const ord=(no,side,q,px,extra)=>({key:D+':'+SYM+':'+no,orderDate:D,orderId:no,symbol:SYM,name:'삼현',side,currency:'KRW',orderQuantity:'100',reportedQuantity:q,reportedPrice:q==='0'?null:px,remaining:q==='0'?'100':'0',
  status:q==='0'?'미체결':'체결',reportedTime:null,granularity:'order_snapshot',fee:null,executionId:null,executionDate:null,timeZone:null,venue:null,market:null,credit:null,originalOrderId:null,...(extra||{})});
 const stop=no=>ord(no,'매도','0',null,{orderType:'스톱지정가',stopKind:'stop_limit',stopPrice:'77200',stopPriceSource:'orr_pr',limitPrice:'77200'});
 const mode=()=>sessionStorage.getItem('qa-mode')||'after';
 const orders=()=>mode()==='before'?[stop('0000001000'),ord('0000001001','매수','100','77700')]:[ord('0000001001','매수','100','77700'),stop('0000001002')];
 const snap=()=>({version:1,journalVersion:1,source:'namuh',executionImport:false,account:A,orderDate:D,asOf:now-60e3,collector:'1.1.3',orders:orders(),
  realized:{rows:[],reportedTotal:'0',currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date'},
  positions:[{symbol:SYM,name:'삼현',currency:'KRW',quantity:'100',averagePrice:'77700',currentPrice:'77900',reportedValue:'7790000',reportedPnl:'20000'}],
  summary:{currency:'KRW',reportedSecuritiesValue:'7790000',netAsset:'20000000',totalAsset:'20000000',cash:{apiId:'balance',currency:'KRW',d0:'12210000',d1:'12210000',d2:'12210000'}},warnings:[]});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz'))return J('[]');
  if(u.includes('.supabase.co/')){const p=decodeURIComponent(u.split('.supabase.co')[1]);const S=[snap()];
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J({registered:true,created_at:new Date(now-864e5).toISOString(),last_push_at:new Date(now-6e4).toISOString(),last_seen_at:new Date(now-3e4).toISOString(),snapshot_count:1,latest_date:D});
   if(p.startsWith('/rest/v1/nh_snapshots')){LOG.snap++;if(/select=[^&]*snapshot/.test(p))return J(S.map(s=>({order_date:s.orderDate,as_of:s.asOf,snapshot:s})));return J(S.map(s=>({order_date:s.orderDate,as_of:s.asOf})));}
   if(p.startsWith('/rest/v1/nh_days'))return J([]);
   if(p.startsWith('/rest/v1/rpc/journal_cas')){LOG.cas++;return J(String(LOG.cas));}
   if(p.startsWith('/rest/v1/rpc/journal_digest_put'))return J('"ok"');
   return J('[]');}
  return J('{"message":"nf"}',404);};
};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const open=async(key,q,mode,W=1440,pre)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-mode',${JSON.stringify(mode)})`);if(pre)await ctx.addInitScript(pre);await ctx.addInitScript(init);const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(key+': '+e.message));
  await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await page.evaluate(login);return {ctx,page,E:(f,a)=>page.evaluate(f,a)};};
 const pull=E=>E(async()=>{kwcLastRun=0;await kwcSync(true);return ($('kwcState')||{}).textContent||'';});
 const look=E=>E(async()=>{for(let i=0;i<40;i++){const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');if(t&&n(t.stop0)>0)break;try{V169.key='';await v169Scan('qa');}catch{}await new Promise(r=>setTimeout(r,100));}
  const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');let h=null;try{h=v182HeatDigest();}catch{}
  return {kind:t?KJ.kind(t):null,stop0:t?n(t.stop0):null,stop:t?n(t.stop):null,ir:t?n(t.initialRisk):null,src:t?t.stop0Src||null:null,v169:t&&t.v169Stop?{px:t.v169Stop.px,orderId:t.v169Stop.orderId}:null,
   heat:h&&h.rows?h.rows.map(r=>({n:r.n,stop:r.stop,loss:r.loss,excl:r.excl})):null,digestHeat:(()=>{try{const d=JSON.parse(localStorage.getItem('tj-v174-sum:NAMUH')||'null');return d&&d.heat?{amount:d.heat.amount,stop:(d.heat.rows[0]||{}).stop}:null;}catch{return null;}})()};});
 /* (1) 정상: 진입 뒤 스톱 */
 for(const W of [1440,390]){const k='nh'+W;const {ctx,page,E}=await open(k,'?journal=namuh','after',W);
  R[k]={ver:await E(()=>[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v])};R[k].s1=await pull(E);Object.assign(R[k],await look(E));R[k].digest0=R[k].digestHeat;
  await E(()=>{try{v174Save(true);}catch{}});R[k].digestHeat=(await look(E)).digestHeat;
  await page.screenshot({path:path.join(outDir,k+'.png')}).catch(()=>{});await ctx.close();}
 /* (2) 진입보다 먼저 낸 스톱 → 안 채움 */
 {const k='before';const {ctx,E}=await open(k,'?journal=namuh&v190=0','before');R[k]={s1:await pull(E)};await E(()=>new Promise(r=>setTimeout(r,2500)));const L=await E(()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');return {stop0:t?n(t.stop0):null,find:t?v169Find(t):'no-trade'};});Object.assign(R[k],L);await ctx.close();}
 /* (3) 손으로 넣은 최초 손절 유지 */
 {const k='manual';const {ctx,E}=await open(k,'?journal=namuh','after');R[k]={s1:await pull(E)};
  R[k].r=await E(async()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');if(!t)return null;t.stop0=76000;t.stop0Src='manual';delete t.v169Stop;touch(t);await persist();V169.key='';await v169Scan('qa');return {stop0:n(t.stop0),src:t.stop0Src};});await ctx.close();}
 /* (B) 국내 일지 합산 카드 통화 표기: HL·미국 요약을 넣고 그림 */
 {const k='card';const pre=()=>{const now=Date.now();localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:now,src:'qa'}));
   localStorage.setItem('tj-v174-sum:HL',JSON.stringify({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',tz:'UTC',j:'hyperliquid',today:'2026-12-30',at:now,acct:10279.5,days:{},rd:{},lim:[],open:[],openN:1,recent:[],
    heat:{v:1,mode:'hl',cur:'USDC',amount:0,excl:0,n:1,at:now,rows:[{n:'xyz:SNDK',s:'short',stop:88.25,loss:0,src:'hl',excl:false}]}}));
   localStorage.setItem('tj-v174-sum:US',JSON.stringify({v:1,scope:'US',label:'미국 주식',cur:'USD',tz:'UTC',j:'us',today:'2026-12-30',at:now,acct:5000,days:{},rd:{},lim:[],open:[],openN:1,recent:[],
    heat:{v:1,mode:'journal',cur:'USD',amount:114,excl:0,n:1,at:now,rows:[{n:'AKAM',s:'long',stop:116.2,loss:114,src:'journal',excl:false}]}}));};
  const {ctx,page,E}=await open(k,'?journal=namuh','after',1440,pre);await pull(E);await look(E);
  R[k]=await E(async()=>{setPage('dashboard');renderAll();try{v182Paint();}catch{}await new Promise(r=>setTimeout(r,600));const P=$('accountRiskDashboard');const it=nm=>{const li=P&&P.querySelector('li[data-v182-name="'+nm+'"]');return li?li.innerText.replace(/\s+/g,' '):'';};
   let mm=null;try{const x=v182Model(true);mm={use:x.use,reason:x.reason||'',n:x.n};}catch(e){mm=String(e);}let pool=null;try{const p=v175Pool();pool={use:p.use,reason:p.reason,missing:p.missing};}catch(e){pool=String(e);}
   return {mm,pool,on:!!(P&&P.classList.contains('v182-on')),akam:it('AKAM'),sndk:it('xyz:SNDK'),own:it('삼현'),hl:($('v182Hl')||{}).innerText||'',accts:(($('v182Accts')||{}).innerText||'').replace(/\s+/g,' '),amt:(($('v182Amt')||{}).innerText||'').replace(/\s+/g,' '),basis:(($('v182Basis')||{}).innerText||''),
    over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  await page.screenshot({path:path.join(outDir,k+'.png'),fullPage:false}).catch(()=>{});await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

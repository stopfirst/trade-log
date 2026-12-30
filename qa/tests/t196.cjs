/* t196 v192 QA — 국내(나무) 스톱 보존: 낮 회차 스냅샷엔 스톱지정가(77,200 미체결)가 있고 장후 회차 스냅샷엔 없음(수집기 1.1.4 실제 동작: 그날 주문을 통째로 다시 만들고
   전체(0) 조회의 취소·만료 스톱은 안 더함) → 예전엔 앱 날짜 데이터가 통째로 바뀌며 stopPrice 가 사라짐(12/30 22:40 사용자 v190Debug: stopOrders []).
   스냅샷은 수집기 실제 코드(namuh.mjs normalizeOrder·normalizeRealized·normalizeBalance, collector.mjs Collector.prototype.keepStops)로 만듦.
   (A) 낮 → 장후(1.1.4 모양, 스톱 없음): 스톱 행 남음(만료 · stopGone · carry sync · 병합에서도) · 최초 손절 77,200 유지 · 현재 스탑 비움(src v192-exp) · 합산 위험 '스탑 없음(만료) · 합계 제외' ·
       요약 heat exp · open[].sx → 전체 탭(home.html) '스탑 없음(만료)'
   (B) 장후만 보는 새 기기(1.1.5 모양, keepStops 가 남긴 만료 행): 최초 손절 77,200 채움 · 현재 스탑은 안 채움(만료 표식)
   (C) 스톱 주문번호 < 매수(번호 순서가 시간 순 아님) + 만료 행 → v192 가 이 보유분 최초 손절로(v190 은 살아 있을 때만)
   (D) ?v192=0 → 예전(v191): 장후 회차에 스톱 행 사라짐 · 현재 스탑 그대로
   (E) 이 기기 자동 스냅샷(v110 snaps)에 낮 스톱이 남아 있으면 v192Recover 가 되살림 → 최초 손절 다시 채움
   (F) 20:05 KST(NXT 마감 뒤) → 살아 있던 스톱도 만료 취급(자동 스탑 비움) · 손으로 넣은 현재 스탑은 안 건드림 · 다음 날 새 스톱(77,500) → 현재 스탑 77,500 · 최초 손절 그대로
   가짜 계좌 해시·가짜 종목코드, 모의 Supabase 만, 외부 연결 없음, CSP 그대로. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath),home=fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(q.url.startsWith('/home.html')?home:html);}).listen(0);
const KT=(d,h)=>Date.parse(d+'T'+h+':00+09:00');
async function snaps(){const src=path.join(__dirname,'..','..','cloud','namuh-collector','src');const N=await import(path.join(src,'namuh.mjs'));const C=await import(path.join(src,'collector.mjs'));
 const O=(no,o)=>({itg_orr_no:String(no),orr_mkt_cd_nm:'거래소',org_itg_orr_no:'0',iem_cd:'A123450',iem_nm:'삼현',sby_dit_cd_nm:'현금매수',lon_dt:'',cfd_lon_cd:'00',nmn_pr_tp_cd_nm:'지정가',orr_cnd_dit_cd_nm:'없음',orr_qty:'100',orr_pr:'0',tot_cns_qty:'0',cns_avg_uit_pr:'0',cns_amt:'0',cns_cnt:'0',ny_cns_qty:'0',can_qty:'0',orr_mdi:'MTS',orr_rjt_rsn_cd_nm:'',rmt_mkt_cd:'KRX',sor_mkt_sli_yn:'N',...o});
 const bal=(names)=>N.normalizeBalance({tot_eal_amt:'7820000',nas_amt:'20000000',tot_aet_amt:'20000000',dca:'12180000',nxt_dd_dca:'12180000',nxt2_dd_dca:'12180000'},
  [{iem_nm:'다른종목',iem_cd:'654320',tp_cd_nm:'현금',itg_bnc_qty:0,ny_stl_qty:200,rsdl_qty:0,phs_pr:30750,now_pr:30050,eal_amt:0,eal_pls_amt:0},
   {iem_nm:'삼현',iem_cd:'A123450',tp_cd_nm:'현금',itg_bnc_qty:0,ny_stl_qty:100,rsdl_qty:100,phs_pr:77700,now_pr:78200,eal_amt:7820000,eal_pls_amt:50000}],names);
 /* stopMode: 'live'(낮 · 미체결 스톱) · 'gone'(장후 1.1.4: 전체 조회에 취소로 와서 안 더함) · 'kept'(장후 1.1.5: keepStops 가 남긴 만료 행) */
 const mk=async(nos,stopMode,asOf,coll)=>{const live=O(nos.stop,{nmn_pr_tp_cd_nm:'스톱지정가',sby_dit_cd_nm:'현금매도',orr_qty:'100',orr_pr:'77200',ny_cns_qty:'100'});
  const rows=[stopMode==='live'?live:O(nos.stop,{nmn_pr_tp_cd_nm:'스톱지정가',sby_dit_cd_nm:'현금매도',orr_qty:'100',orr_pr:'77200',can_qty:'100'}),
   O(nos.b1,{iem_cd:'A654320',iem_nm:'다른종목',orr_mkt_cd_nm:'코스닥',orr_qty:'150',orr_pr:'30750',tot_cns_qty:'150',cns_avg_uit_pr:'30750',cns_amt:'4612500',cns_cnt:'1',rmt_mkt_cd:'SOR',sor_mkt_sli_yn:'Y'}),
   O(nos.b2,{iem_cd:'A654320',iem_nm:'다른종목',orr_mkt_cd_nm:'코스닥',orr_qty:'50',orr_pr:'30750',tot_cns_qty:'50',cns_avg_uit_pr:'30750',cns_amt:'1537500',cns_cnt:'1',rmt_mkt_cd:'SOR',sor_mkt_sli_yn:'Y'}),
   O(nos.s1,{iem_cd:'A654320',iem_nm:'다른종목',orr_mkt_cd_nm:'코스닥',sby_dit_cd_nm:'현금매도',orr_qty:'200',orr_pr:'30350',tot_cns_qty:'200',cns_avg_uit_pr:'30350',cns_amt:'6070000',cns_cnt:'2',rmt_mkt_cd:'SOR',sor_mkt_sli_yn:'Y'}),
   O(nos.buy,{orr_qty:'100',orr_pr:'77700',tot_cns_qty:'100',cns_avg_uit_pr:'77700',cns_amt:'7770000',cns_cnt:'1',rmt_mkt_cd:'SOR',sor_mkt_sli_yn:'Y'})];
  const date='2026-12-30',names=new Map(),orders=new Map(),cancelled=new Set();
  for(const raw of rows.filter(r=>Number(r.tot_cns_qty)>0)){const row=N.normalizeOrder(raw,date,names);if(row)orders.set(row.key,row);}            // 체결(1)
  for(const raw of rows){if(!N.isStopRow(raw))continue;const row=N.normalizeOrder(raw,date,names);if(row&&/^취소/.test(row.status))cancelled.add(row.key);if(!row||!row.stopPrice||orders.has(row.key))continue;orders.set(row.key,row);} // 전체(0) 스톱
  if(stopMode!=='gone'||coll)await C.Collector.prototype.keepStops.call(coll||{stopMem:async()=>new Map(),stopSave:async()=>{}},date,orders,cancelled);
  const realized=N.normalizeRealized([{iem_cd:'654320',iem_nm:'다른종목',sby_dit_cd_nm:'매도',dcp_cns_qty:'200',fc_sby_cns_amt:'6070000',fc_phs_amt:'6150000',rzt_pls_amt:'-92500',fc_sby_fee:'607',fc_phs_fee:'615',fc_sby_trd_tax:'12140'}],date,names,new Map(),N.taxRates({}),{});delete realized.warnings;
  const b=bal(names);return {version:1,journalVersion:1,source:'namuh',executionImport:false,account:'aaaaaaaaaaaaaaaa',orderDate:date,asOf,orders:[...orders.values()],realized,positions:b.positions,summary:b.summary,warnings:[],collector:coll?'1.1.5':'1.1.4'};};
 /* 1.1.5 수집기 하루: 낮 회차(live) 를 본 같은 기억(mem)으로 장후 회차(gone) → keepStops 가 남긴 만료 행 */
 const mem=new Map(),coll={stopMem:async()=>mem,stopSave:async()=>{}};
 const A={b1:2,b2:3,s1:4,buy:5,stop:10},B={stop:3,b1:5,b2:6,s1:7,buy:9};
 const day=await mk(A,'live',KT('2026-12-30','14:03'),coll);const kept=await mk(A,'gone',KT('2026-12-30','16:05'),coll);
 const mem2=new Map(),coll2={stopMem:async()=>mem2,stopSave:async()=>{}};await mk(B,'live',KT('2026-12-30','14:03'),coll2);const keptB=await mk(B,'gone',KT('2026-12-30','16:05'),coll2);
 /* 12/31: 매수 없음 · 새 스톱지정가 77,500 미체결 */
 const n31=new Map(),o31=N.normalizeOrder(O(21,{nmn_pr_tp_cd_nm:'스톱지정가',sby_dit_cd_nm:'현금매도',orr_qty:'100',orr_pr:'77500',ny_cns_qty:'100'}),'2026-12-31',n31);
 const b31=bal(n31);const d31={version:1,journalVersion:1,source:'namuh',executionImport:false,account:'aaaaaaaaaaaaaaaa',orderDate:'2026-12-31',asOf:KT('2026-12-31','09:30'),orders:[o31],
  realized:{rows:[],reportedTotal:'0',currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date'},positions:b31.positions,summary:b31.summary,warnings:[],collector:'1.1.5'};
 return {day,gone:await mk(A,'gone',KT('2026-12-30','16:05')),kept,keptB,d31};}
const init=(S)=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const PRJ='https://qa0000000000000000.supabase.co',now=Date.now();
 localStorage.setItem('tj:supabase-config-v1',JSON.stringify({url:PRJ,key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'}));localStorage.setItem('tj:v14-keep-login','1');
 localStorage.setItem('tj:supabase-session-v1',JSON.stringify({project:PRJ,access_token:'tokP',refresh_token:'rP',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:'qa@example.com'}}));
 const LOG=window.__qa={snap:0,cas:0};window.__qaS=S;window.__qaSnap=S[sessionStorage.getItem('qa-mode')||'day'];
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.includes('.supabase.co/')){const p=decodeURIComponent(u.split('.supabase.co')[1]);const L=[].concat(window.__qaSnap);
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J({registered:true,created_at:new Date(now-864e5).toISOString(),last_push_at:new Date(now-6e4).toISOString(),last_seen_at:new Date(now-3e4).toISOString(),snapshot_count:L.length,latest_date:L[L.length-1].orderDate});
   if(p.startsWith('/rest/v1/nh_snapshots')){LOG.snap++;if(/select=[^&]*snapshot/.test(p))return J(L.map(s=>({order_date:s.orderDate,as_of:s.asOf,snapshot:s})));return J(L.map(s=>({order_date:s.orderDate,as_of:s.asOf})));}
   if(p.startsWith('/rest/v1/rpc/journal_cas')){LOG.cas++;return J(String(LOG.cas));}
   if(p.startsWith('/rest/v1/rpc/journal_digest_put'))return J('"ok"');
   return J('[]');}
  if(u.startsWith('https://api.hyperliquid.xyz'))return J('[]');
  return J('{"message":"nf"}',404);};};
const initHome=(DG)=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async()=>J('{"message":"nf"}',404);try{localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:Date.now(),src:'qa'}));localStorage.setItem('tj-v174-sum:NAMUH',JSON.stringify({...DG,at:Date.now()-60000}));}catch(e){window.__err=String(e);}};
(async()=>{const S=await snaps();
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[],csp:[],fix:{day:S.day.orders.filter(o=>o.stopPrice).map(o=>[o.orderId,o.status,o.remaining,o.stopLive??null]),gone:S.gone.orders.filter(o=>o.stopPrice).length,
  kept:S.kept.orders.filter(o=>o.stopPrice).map(o=>[o.orderId,o.status,o.remaining,o.stopLive,!!o.stopGone])}};const base='http://127.0.0.1:'+srv.address().port+'/';
 const open=async(key,q,mode,W=1440)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-mode',${JSON.stringify(mode)})`);await ctx.addInitScript(init,S);const page=await ctx.newPage();
  page.on('pageerror',e=>R.errors.push(key+': '+e.message));page.on('console',m=>{if(/Content Security Policy/i.test(m.text()))R.csp.push(key+': '+m.text().slice(0,160));});
  await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});return {ctx,page,E:(f,a)=>page.evaluate(f,a)};};
 const wait=(E,cond,ms=15000)=>E(async([c,ms])=>{const f=new Function('t','return ('+c+')');const T=()=>state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');for(let i=0;i<ms/100;i++){const t=T();if(t&&f(t))return true;await new Promise(r=>setTimeout(r,100));}return false;},[cond,ms]);
 const look=E=>E(()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');const D=window.v192Debug?v192Debug():null;
  const own=v182Own(),row=own.rows.find(r=>t&&r.id===t.id)||null;const hd=v182HeatDigest(),dg=v174Digest();const o0=(dg.open||[]).find(o=>o.n==='삼현')||null;
  return {ver:[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v],kwc:($('kwcState')||{}).textContent||'',stop0:t?(n(t.stop0)||null):null,src:t?t.stop0Src||null:null,ir:t?(n(t.initialRisk)||null):null,stop:t?(n(t.stop)||null):null,
   lastStop:t&&t.stopHistory&&t.stopHistory.length?t.stopHistory.at(-1).src||'manual':null,exp:t&&t.v192Exp?{px:t.v192Exp.px,orderId:t.v192Exp.orderId}:null,v169:t&&t.v169Stop?t.v169Stop.orderId:null,
   stops:D?D.stops.map(s=>[s.orderId,s.status,s.remaining,s.live,s.gone,s.carry]):null,n:D?D.n:null,rec:D&&D.rec?{found:D.rec.found.length,err:D.rec.err}:null,
   row:row?{stop:row.stop,src:row.src,excl:row.excl,exp:!!row.exp,chip:v182Src(row).replace(/<[^>]+>/g,'')}:null,heat:(hd.rows||[]).map(r=>({n:r.n,stop:r.stop,excl:r.excl,exp:!!r.exp})),
   open:o0?{st:'st' in o0?o0.st:'none',sx:o0.sx||0}:null,digest:dg};});
 const sync=(E,mode)=>E(async(m)=>{window.__qaSnap=window.__qaS[m]||m.split('+').map(k=>window.__qaS[k]);kwcLastRun=0;await kwcSync(false);},mode);
 const strip=o=>{if(o)delete o.digest;return o;};
 /* (A) 낮 → 장후 */
 {const k='A';const {ctx,page,E}=await open(k,'?journal=namuh','day');R[k]={filled:await wait(E,'n(t.stop0)>0&&n(t.stop)>0')};R[k].d=strip(await look(E));
  await sync(E,'gone');R[k].cleared=await wait(E,'!(n(t.stop)>0)&&!!t.v192Exp');const L=await look(E);R[k].e=strip({...L});
  /* 병합: 다른 기기 저장본(더 새 asOf)에 스톱 행이 없어도 남음 */
  R[k].merge=await E(()=>{const a=clone(state),b=clone(state);for(const r of Object.values(b.sync.kiwoomBroker.days)){r.orders=r.orders.filter(o=>!(Number(o.stopPrice)>0));r.asOf+=1;}
   const out=KJ.merge(a,b,clone(b));return Object.values(out.sync.kiwoomBroker.days).flatMap(r=>r.orders).filter(o=>Number(o.stopPrice)>0).map(o=>[o.orderId,o.status]);});
  await page.screenshot({path:path.join(outDir,'A.png')}).catch(()=>{});await ctx.close();
  for(const W of [1440,390]){const hk='home'+W;const ctx2=await browser.newContext({viewport:{width:W,height:900},isMobile:W<500,hasTouch:W<500,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx2.addInitScript(initHome,L.digest);
   const p=await ctx2.newPage();p.on('pageerror',e=>R.errors.push(hk+': '+e.message));p.on('console',m=>{if(/Content Security Policy/i.test(m.text()))R.csp.push(hk+': '+m.text().slice(0,160));});
   await p.goto(base+'home.html');await p.waitForTimeout(900);
   R[hk]=await p.evaluate(()=>{const c=document.querySelector('.card[data-j="namuh"]');const ul=c&&[...c.querySelectorAll('.sec')].find(s=>s.textContent==='열린 포지션');const Lst=ul?ul.nextElementSibling:null;
    return {ver:homeDebug().ver,rows:Lst?[...Lst.children].map(li=>li.innerText.replace(/\s+/g,' ').trim()):null,no:c?[...c.querySelectorAll('.st.no')].map(e=>e.textContent):null,over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
   await p.screenshot({path:path.join(outDir,hk+'.png'),fullPage:true}).catch(()=>{});await ctx2.close();}}
 /* (B) 장후만 보는 새 기기(1.1.5 만료 행) */
 {const k='B';const {ctx,E}=await open(k,'?journal=namuh','kept',390);R[k]={filled:await wait(E,'n(t.stop0)>0&&!!t.v192Exp')};R[k].e=strip(await look(E));await ctx.close();}
 /* (C) 스톱 번호 < 매수 + 만료 행 */
 {const k='C';const {ctx,E}=await open(k,'?journal=namuh','keptB');R[k]={filled:await wait(E,'n(t.stop0)>0')};R[k].e=strip(await look(E));await ctx.close();}
 /* (D) ?v192=0 */
 {const k='D';const {ctx,E}=await open(k,'?journal=namuh&v192=0','day');R[k]={filled:await wait(E,'n(t.stop0)>0')};await sync(E,'gone');await E(()=>new Promise(r=>setTimeout(r,3000)));
  R[k].e=await E(()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');return {on:V192.on,stop0:n(t.stop0)||null,stop:n(t.stop)||null,stops:v190Debug().krStop.stopOrders.length};});await ctx.close();}
 /* (E) 자동 스냅샷에서 되살리기 */
 {const k='E';const {ctx,E}=await open(k,'?journal=namuh','day');R[k]={filled:await wait(E,'n(t.stop0)>0')};
  R[k].snap=await E(async()=>{await v110Snap('qa 낮');return (await v110Snaps()).length;});
  await E(async()=>{const m=state.sync.kiwoomBroker;for(const r of Object.values(m.days))r.orders=(r.orders||[]).filter(o=>!(Number(o.stopPrice)>0));
   const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');t.stop0=null;delete t.stop0Src;delete t.v169Stop;t.stop=null;t.stopHistory=[];t.basisHistory=[];touch(t);await persist();V169.key='';});
  R[k].lost=await E(()=>v192Debug().stops.length);R[k].got=await E(()=>v192Recover(true));R[k].filled2=await wait(E,'n(t.stop0)>0&&!!t.v192Exp');R[k].e=strip(await look(E));await ctx.close();}
 /* (F) 20:05 KST · 손으로 넣은 스탑 · 다음 날 새 스톱 */
 {const k='F';const {ctx,page,E}=await open(k,'?journal=namuh','day');R[k]={filled:await wait(E,'n(t.stop)>0')};
  await page.clock.setSystemTime(Date.parse('2026-12-30T20:05:00+09:00'));await E(()=>v192Sync('qa'));R[k].late=await wait(E,'!(n(t.stop)>0)');R[k].lateE=strip(await look(E));
  await E(async()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');t.stopHistory.push({at:Date.now(),from:t.stop??null,to:76500});t.stop=76500;touch(t);await persist();});
  await E(()=>v192Sync('qa'));await E(()=>new Promise(r=>setTimeout(r,2500)));R[k].manual=strip(await look(E));
  await E(async()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');t.stopHistory.push({at:Date.now(),from:t.stop,to:null,src:'v192-exp'});t.stop=null;touch(t);await persist();});
  await page.clock.setSystemTime(Date.parse('2026-12-31T09:30:00+09:00'));await sync(E,'gone+d31');R[k].next=await wait(E,'n(t.stop)===77500');R[k].nextE=strip(await look(E));await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

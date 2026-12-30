/* t194 v190 QA — 국내(나무) 일지 최초 손절: 수집기 실제 코드(namuh-collector/src/namuh.mjs normalizeOrder·normalizeRealized·normalizeBalance)로 만든 스냅샷
   (12/30 --diag 모양: 스톱지정가 현금매도 100@77,200 미체결 · 다른 종목 매수 150·50 매도 200 · 삼현 매수 100@77,700 · 잔고 itg_bnc_qty 0 · rsdl_qty 100) → 앱이 스스로(손으로 훑기 안 부름) 채우는지.
   (A) 정상: 스톱 주문번호 > 매수 → 77,200 · 1R ₩50,000 · 다른 종목 일별 청산은 '스톱 후보 없음'
   (B) 스톱 주문번호 < 매수(나무 번호 순서가 시간 순이 아닐 때) → v188(?v190=0) 안 채움 / v190 채움(relax)
   (C) 병합 등으로 stop0 만 비고 v169Stop 남음 → v190 다시 채움 · 사용자가 손절 바꾼 기록이 있으면 안 채움 · 손으로 넣은 값 안 덮음
   (D) 첫 스냅샷엔 스톱 없음 → 다음 수집(1분 주기와 같은 kwcSync(false))에 스톱 생김 → 채움
   가짜 계좌 해시·가짜 종목코드, 모의 Supabase 만, 외부 연결 없음, CSP 그대로. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
async function snaps(){const N=await import(path.join(__dirname,'..','..','cloud','namuh-collector','src','namuh.mjs'));
 const O=(no,o)=>({itg_orr_no:String(no),orr_mkt_cd_nm:'거래소',org_itg_orr_no:'0',iem_cd:'A123450',iem_nm:'삼현',sby_dit_cd_nm:'현금매수',lon_dt:'',cfd_lon_cd:'00',nmn_pr_tp_cd_nm:'지정가',orr_cnd_dit_cd_nm:'없음',orr_qty:'100',orr_pr:'0',tot_cns_qty:'0',cns_avg_uit_pr:'0',cns_amt:'0',cns_cnt:'0',ny_cns_qty:'0',can_qty:'0',orr_mdi:'MTS',orr_rjt_rsn_cd_nm:'',rmt_mkt_cd:'KRX',sor_mkt_sli_yn:'N',...o});
 const mk=(nos,withStop,asOf)=>{const rows=[
   O(nos.stop,{nmn_pr_tp_cd_nm:'스톱지정가',sby_dit_cd_nm:'현금매도',orr_qty:'100',orr_pr:'77200',ny_cns_qty:'100'}),
   O(nos.b1,{iem_cd:'A654320',iem_nm:'다른종목',orr_mkt_cd_nm:'코스닥',orr_qty:'150',orr_pr:'30750',tot_cns_qty:'150',cns_avg_uit_pr:'30750',cns_amt:'4612500',cns_cnt:'1',rmt_mkt_cd:'SOR',sor_mkt_sli_yn:'Y'}),
   O(nos.b2,{iem_cd:'A654320',iem_nm:'다른종목',orr_mkt_cd_nm:'코스닥',orr_qty:'50',orr_pr:'30750',tot_cns_qty:'50',cns_avg_uit_pr:'30750',cns_amt:'1537500',cns_cnt:'1',rmt_mkt_cd:'SOR',sor_mkt_sli_yn:'Y'}),
   O(nos.s1,{iem_cd:'A654320',iem_nm:'다른종목',orr_mkt_cd_nm:'코스닥',sby_dit_cd_nm:'현금매도',orr_qty:'200',orr_pr:'30350',tot_cns_qty:'200',cns_avg_uit_pr:'30350',cns_amt:'6070000',cns_cnt:'2',rmt_mkt_cd:'SOR',sor_mkt_sli_yn:'Y'}),
   O(nos.buy,{orr_qty:'100',orr_pr:'77700',tot_cns_qty:'100',cns_avg_uit_pr:'77700',cns_amt:'7770000',cns_cnt:'1',rmt_mkt_cd:'SOR',sor_mkt_sli_yn:'Y'})];
  const date='2026-12-30',names=new Map(),orders=new Map();
  for(const raw of rows.filter(r=>Number(r.tot_cns_qty)>0)){const row=N.normalizeOrder(raw,date,names);if(row)orders.set(row.key,row);}   // 체결(1) 조회
  if(withStop)for(const raw of rows){if(!N.isStopRow(raw))continue;const row=N.normalizeOrder(raw,date,names);if(!row||!row.stopPrice||orders.has(row.key))continue;orders.set(row.key,row);} // 1.1.3 전체(0) 조회 스톱만
  const realized=N.normalizeRealized([{iem_cd:'654320',iem_nm:'다른종목',sby_dit_cd_nm:'매도',dcp_cns_qty:'200',fc_sby_cns_amt:'6070000',fc_phs_amt:'6150000',rzt_pls_amt:'-92500',fc_sby_fee:'607',fc_phs_fee:'615',fc_sby_trd_tax:'12140'}],date,names,new Map(),N.taxRates({}),{});delete realized.warnings;
  const bal=N.normalizeBalance({tot_eal_amt:'7820000',nas_amt:'20000000',tot_aet_amt:'20000000',dca:'12180000',nxt_dd_dca:'12180000',nxt2_dd_dca:'12180000'},
   [{iem_nm:'다른종목',iem_cd:'654320',tp_cd_nm:'현금',itg_bnc_qty:0,ny_stl_qty:200,rsdl_qty:0,phs_pr:30750,now_pr:30050,eal_amt:0,eal_pls_amt:0},{iem_nm:'',iem_cd:'',itg_bnc_qty:0,ny_stl_qty:-200,rsdl_qty:0},
    {iem_nm:'삼현',iem_cd:'A123450',tp_cd_nm:'현금',itg_bnc_qty:0,ny_stl_qty:100,rsdl_qty:100,phs_pr:77700,now_pr:78200,eal_amt:7820000,eal_pls_amt:50000}],names);
  return {version:1,journalVersion:1,source:'namuh',executionImport:false,account:'aaaaaaaaaaaaaaaa',orderDate:date,asOf:asOf,orders:[...orders.values()],realized,positions:bal.positions,summary:bal.summary,warnings:[],collector:'1.1.4'};};
 const T0=Date.parse('2026-12-30T14:03:00+09:00');
 return {after:mk({b1:2,b2:3,s1:4,buy:5,stop:10},true,T0),before:mk({stop:3,b1:5,b2:6,s1:7,buy:9},true,T0),nostop:mk({b1:2,b2:3,s1:4,buy:5,stop:10},false,T0-600e3)};}
const init=(S)=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const PRJ='https://qa0000000000000000.supabase.co',now=Date.now();
 localStorage.setItem('tj:supabase-config-v1',JSON.stringify({url:PRJ,key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'}));localStorage.setItem('tj:v14-keep-login','1');
 localStorage.setItem('tj:supabase-session-v1',JSON.stringify({project:PRJ,access_token:'tokP',refresh_token:'rP',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:'qa@example.com'}}));
 const LOG=window.__qa={snap:0,cas:0};window.__qaSnap=S[sessionStorage.getItem('qa-mode')||'after'];
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.includes('.supabase.co/')){const p=decodeURIComponent(u.split('.supabase.co')[1]);const L=[window.__qaSnap];
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J({registered:true,created_at:new Date(now-864e5).toISOString(),last_push_at:new Date(now-6e4).toISOString(),last_seen_at:new Date(now-3e4).toISOString(),snapshot_count:1,latest_date:'2026-12-30'});
   if(p.startsWith('/rest/v1/nh_snapshots')){LOG.snap++;if(/select=[^&]*snapshot/.test(p))return J(L.map(s=>({order_date:s.orderDate,as_of:s.asOf,snapshot:s})));return J(L.map(s=>({order_date:s.orderDate,as_of:s.asOf})));}
   if(p.startsWith('/rest/v1/rpc/journal_cas')){LOG.cas++;return J(String(LOG.cas));}
   if(p.startsWith('/rest/v1/rpc/journal_digest_put'))return J('"ok"');
   return J('[]');}
  if(u.startsWith('https://api.hyperliquid.xyz'))return J('[]');
  return J('{"message":"nf"}',404);};};
(async()=>{const S=await snaps();
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[],csp:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const open=async(key,q,mode,W=1440)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-mode',${JSON.stringify(mode)})`);await ctx.addInitScript(init,S);const page=await ctx.newPage();
  page.on('pageerror',e=>R.errors.push(key+': '+e.message));page.on('console',m=>{if(/Content Security Policy/i.test(m.text()))R.csp.push(key+': '+m.text().slice(0,160));});
  await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});return {ctx,page,E:(f,a)=>page.evaluate(f,a)};};
 /* 앱이 스스로 채울 때까지 기다림(손으로 v169Scan 안 부름) */
 const wait=(E,cond,ms=15000)=>E(async([c,ms])=>{const f=new Function('t','return ('+c+')');const T=()=>state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');for(let i=0;i<ms/100;i++){const t=T();if(t&&f(t))return true;await new Promise(r=>setTimeout(r,100));}return false;},[cond,ms]);
 const look=E=>E(()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');const D=window.v190Debug?v190Debug():null;const k=D&&D.krStop;
  const tr=k&&k.trades.find(x=>x.kind==='holding'),dy=k&&k.trades.find(x=>x.kind==='day');
  return {ver:[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v],kwc:($('kwcState')||{}).textContent||'',stop0:t?n(t.stop0):null,src:t?t.stop0Src||null:null,ir:t?n(t.initialRisk):null,v169:t&&t.v169Stop?{px:t.v169Stop.px,orderId:t.v169Stop.orderId,healed:!!t.v169Stop.healed}:null,
   dbg:k?{stops:k.stopOrders.map(o=>[o.symbol,o.side,o.orderId,o.stopPrice,o.status,o.remaining]),hold:tr?{state:tr.state,cands:tr.cands.map(c=>[c.orderId,c.ok,c.why.split(' ')[0]])}:null,day:dy?{state:dy.state}:null,heal:k.heal.n}:null};});
 /* (A) 정상 */
 {const k='A';const {ctx,page,E}=await open(k,'?journal=namuh','after');R[k]={filled:await wait(E,'n(t.stop0)>0')};Object.assign(R[k],await look(E));
  /* (C1) 병합으로 stop0 만 빔 → 다시 채움 */
  await E(async()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');t.stop0=null;delete t.stop0Src;touch(t);await persist();renderAll();});
  R[k].heal=await wait(E,'n(t.stop0)>0');R[k].after=await look(E);
  /* (C2) 사용자가 손절 계획을 바꾼 기록 뒤 비움 → 안 채움 */
  await E(async()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');t.stop0=null;t.basisHistory=t.basisHistory||[];t.basisHistory.push({at:Date.now()+5,initialRisk:null,stop0:null,reason:'손절 계획 저장'});touch(t);await persist();renderAll();});
  await E(()=>new Promise(r=>setTimeout(r,3500)));R[k].user=await look(E);
  /* (C3) 손으로 넣은 값 */
  await E(async()=>{const t=state.trades.find(x=>x.sync&&x.sync.source==='kiwoom'&&KJ.kind(x)==='holding');t.stop0=76000;t.stop0Src='manual';delete t.v169Stop;touch(t);await persist();renderAll();});
  await E(()=>new Promise(r=>setTimeout(r,3500)));R[k].manual=await look(E);
  await page.screenshot({path:path.join(outDir,'A.png')}).catch(()=>{});await ctx.close();}
 /* (B) 스톱 주문번호가 매수보다 작음 */
 for(const [k,q] of [['B188','?journal=namuh&v190=0'],['B190','?journal=namuh']]){const {ctx,E}=await open(k,q,'before');R[k]={filled:await wait(E,'n(t.stop0)>0',k==='B188'?6000:15000)};Object.assign(R[k],await look(E));await ctx.close();}
 /* (D) 첫 스냅샷 스톱 없음 → 다음 수집에 생김 */
 {const k='D';const {ctx,E}=await open(k,'?journal=namuh','nostop',390);R[k]={first:await wait(E,'!!t',15000)};await E(()=>new Promise(r=>setTimeout(r,2500)));R[k].s1=await look(E);
  await E(async([s])=>{window.__qaSnap=s;kwcLastRun=0;await kwcSync(false);},[S.after]);R[k].filled=await wait(E,'n(t.stop0)>0');Object.assign(R[k],await look(E));await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

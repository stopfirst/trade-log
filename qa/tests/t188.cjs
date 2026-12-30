/* v185 QA — 국내 주식(나무) 일지 '수집 계좌 바꾸기'. 모의 Supabase(nh_status·nh_snapshots·nh_days·journal_cas)만, 외부 연결 없음, CSP 그대로. 가짜 계좌 해시.
   (1) 예전 계좌 A 2일(10/29 삼성전자 +1,000 · 10/30 삼성전자 +2,000) 반영 → 10/30 거래에 메모
   (2) 서버가 새 계좌 B(10/30 SK하이닉스 +5,000 · 카카오 5주 보유)를 보냄 → '지금 가져오기' 실패(다른 계좌) → 수집 카드에 [수집 계좌 바꾸기]
   (3) 버튼(확인) → A 거래 보관(rebound, 메모 그대로) · 묶음 B · 손익 원장 = B 5,000 만 · 오류 없음 · 다시 가져오기 '반영 완료'
   (4) 다른 기기(옛 A state)와 병합: mergeStates 양방향 · v110MergeState 양방향 → 오류 없음, 계좌 B, 활성 A 거래 0, 메모 유지 → 이어서 KJ.apply(B) 통과
   (5) ?nhrebind=0 → 예전처럼 막힘·버튼 없음  (6) 미국 주식 일지: V185 꺼짐, KJ.apply/merge 계좌 검사 그대로  (7) 390px 넘침 없음 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const LOG=window.__qa={cas:0,snap:0};const now=Date.now(),A='aaaaaaaaaaaaaaaa',B='bbbbbbbbbbbbbbbb';
 const sum=sec=>({currency:'KRW',reportedSecuritiesValue:String(sec),netAsset:'1000000',totalAsset:'1000000',cash:{apiId:'balance',currency:'KRW',d0:'900000',d1:'900000',d2:'900000'}});
 const mk=(acct,D,sym,name,net,asOf,pos)=>({version:1,journalVersion:1,source:'namuh',executionImport:false,account:acct,orderDate:D,asOf,collector:'1.0.3',orders:[],
  realized:{rows:[{date:D,symbol:sym,name,currency:'KRW',quantity:'10',averageBuyPrice:'70000',averageSellPrice:'71000',reportedNet:String(net),commission:'100',tax:'500'}],reportedTotal:String(net),currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date'},
  positions:pos||[],summary:sum(pos&&pos.length?205000:0),warnings:[]});
 const SETS={
  old:[mk(A,'2026-10-29','005930','삼성전자',1000,now-864e5),mk(A,'2026-10-30','005930','삼성전자',2000,now-7200e3)],
  new:[mk(B,'2026-10-30','000660','SK하이닉스',5000,now-600e3,[{symbol:'035720',name:'카카오',currency:'KRW',quantity:'5',averagePrice:'40000',currentPrice:'41000',reportedValue:'205000',reportedPnl:'5000'}])]};
 window.__qaSets=SETS;
 const mode=()=>window.__mode||'old';
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz'))return J('[]');
  if(u.includes('.supabase.co/')){const p=decodeURIComponent(u.split('.supabase.co')[1]);const S=SETS[mode()];
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J({registered:true,created_at:new Date(now-864e5).toISOString(),last_push_at:new Date(now-6e4).toISOString(),last_seen_at:new Date(now-3e4).toISOString(),snapshot_count:S.length,latest_date:S.at(-1).orderDate});
   if(p.startsWith('/rest/v1/nh_snapshots')){LOG.snap++;const m=p.match(/order_date=in\.\(([^)]*)\)/);const want=m?m[1].split(','):null;const rows=S.filter(s=>!want||want.includes(s.orderDate));
    if(/select=[^&]*snapshot/.test(p))return J(rows.map(s=>({order_date:s.orderDate,as_of:s.asOf,snapshot:s})));return J(rows.map(s=>({order_date:s.orderDate,as_of:s.asOf})).reverse());}
   if(p.startsWith('/rest/v1/nh_days'))return J([]);
   if(p.startsWith('/rest/v1/rpc/journal_cas')){LOG.cas++;return J(String(LOG.cas));}
   if(p.startsWith('/rest/v1/rpc/journal_digest_put'))return J('"ok"');
   return J('[]');}
  return J('{"message":"nf"}',404);};
};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const open=async(key,q,W=1440)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(init);const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(key+': '+e.message));page.on('dialog',d=>{R.dialogs=(R.dialogs||0)+1;d.accept();});
  await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await page.evaluate(login);return {ctx,page,E:(f,a)=>page.evaluate(f,a)};};
 const pull=E=>E(async()=>{kwcLastRun=0;await kwcSync(true);return ($('kwcState')||{}).textContent||'';});
 const snapState=E=>E(()=>{const br=state.trades.filter(t=>t.sync&&t.sync.source==='kiwoom');const led=ledgerOf(state);const sy=state.sync||{};
  return {acct:(sy.kiwoomBroker||{}).account||null,kw:(sy.kiwoom||{}).account||null,gen:sy.brokerAccountGen||null,
   active:br.filter(t=>KJ.kind(t)!=='retired').map(t=>t.sync.account.slice(0,1)+':'+t.name+':'+KJ.kind(t)).sort(),
   retiredA:br.filter(t=>KJ.kind(t)==='retired'&&t.sync.account.startsWith('a')).length,rebound:br.filter(t=>t.sync.rebound).length,
   memo:(br.find(t=>t.review==='메모A')||{}).sync?.journalKind||null,memoReb:!!(br.find(t=>t.review==='메모A')||{}).sync?.rebound,
   pnl:led.reduce((s,e)=>s+Number(e.usd||0),0),pnlCalc:br.reduce((s,t)=>s+(calcTrade(t).pnl||0),0),days:Object.keys((sy.kiwoomBroker||{}).days||{}).sort()};});
 const box=E=>E(()=>{setPage('settings');try{v12SelectTab('sync');}catch{}renderAll();try{v185Paint();}catch{}const b=$('v185Box'),g=$('v185Go'),p=$('kwcPanel');if(p)p.scrollIntoView({block:'center'});
  return {box:!!(b&&!b.hidden&&b.offsetHeight),btn:!!(g&&g.offsetHeight),inPanel:!!(b&&p&&p.contains(b)),text:b?b.innerText.replace(/\s+/g,' ').slice(0,200):'',over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
 /* ---- 메인 시나리오 ---- */
 for(const W of [1440,390]){const k='w'+W;const o=R[k]={};const {ctx,page,E}=await open(k,'?journal=namuh',W);
  o.ver=await E(()=>[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v]);o.on=await E(()=>!!(window.V185&&V185.on));
  o.s1=await pull(E);
  await E(async()=>{const t=state.trades.find(t=>t.sync&&t.sync.source==='kiwoom'&&t.date==='2026-10-30');t.review='메모A';t.updatedAt=Date.now();await persist();});
  o.old=await snapState(E);
  await E(()=>{window.__oldState=clone(state);});
  await E(()=>{window.__mode='new';});
  o.s2=await pull(E);o.need=await E(()=>!!V185.need);o.box1=await box(E);
  await page.screenshot({path:path.join(outDir,k+'-need.png')}).catch(()=>{});
  await page.click('#v185Go');
  await page.waitForFunction(()=>!V185.busy&&V185.last&&V185.last.result,null,{timeout:20000}).catch(()=>{});
  o.after=await snapState(E);o.last=await E(()=>V185.last&&{moved:V185.last.moved,result:V185.last.result});o.box2=await box(E);
  o.s3=await E(()=>($('kwcState')||{}).textContent||'');
  await page.screenshot({path:path.join(outDir,k+'-after.png')}).catch(()=>{});
  if(W===1440){
   /* 다른 기기(옛 A state)와 병합 */
   o.merge=await E(()=>{const out={};const sum=s=>{const br=s.trades.filter(t=>t.sync&&t.sync.source==='kiwoom');return {acct:(s.sync.kiwoomBroker||{}).account||null,kw:(s.sync.kiwoom||{}).account||null,
     activeA:br.filter(t=>KJ.kind(t)!=='retired'&&t.sync.account.startsWith('a')).length,activeB:br.filter(t=>KJ.kind(t)!=='retired'&&t.sync.account.startsWith('b')).length,
     memo:!!br.find(t=>t.review==='메모A'&&KJ.kind(t)==='retired'),gen:(s.sync.brokerAccountGen||{}).gen||0,gacct:(s.sync.brokerAccountGen||{}).account||null};};
    const cur=clone(state),old=clone(window.__oldState);
    for(const [n,f] of [['ms_new_old',()=>mergeStates(clone(cur),clone(old))],['ms_old_new',()=>mergeStates(clone(old),clone(cur))],
      ['v110_m_old',()=>v110MergeState(null,clone(old),clone(cur),{src:'cloud'}).state],['v110_m_new',()=>v110MergeState(null,clone(cur),clone(old),{src:'cloud'}).state],
      ['v110_base',()=>v110MergeState(clone(old),clone(old),clone(cur),{src:'cloud'}).state]]){
     try{const s=f();out[n]=sum(s);try{const s2=KJ.apply(s,window.__qaSets.new.map(x=>V173N.conv(x)));out[n].apply=sum(s2);}catch(e){out[n].applyErr=e.message;}}catch(e){out[n]={err:e.message};}}
    /* 세대 없는 두 계좌(예전 동작) 병합은 그대로 오류 */
    try{const x=clone(old);const y=clone(cur);delete y.sync.brokerAccountGen;for(const t of y.trades)if(t.sync)delete t.sync.rebound;mergeStates(x,y);out.noGen='merged';}catch(e){out.noGen=/병합할 수 없/.test(e.message)?'blocked':e.message;}
    return out;});
   /* 한 번 더 가져오기: 그대로(최신 상태) */
   o.s4=await pull(E);o.again=await snapState(E);
   o.dbg=await E(()=>v185Debug());
  }
  await ctx.close();}
 /* ---- 킬스위치 ---- */
 {const k='off';const o=R[k]={};const {ctx,E}=await open(k,'?journal=namuh&nhrebind=0');o.on=await E(()=>!!(window.V185&&V185.on));
  o.s1=await pull(E);await E(()=>{window.__mode='new';});o.s2=await pull(E);o.box=await box(E);o.st=await snapState(E);await ctx.close();}
 /* ---- 미국 주식 ---- */
 {const k='us';const o=R[k]={};const {ctx,E}=await open(k,'?journal=us');o.on=await E(()=>!!(window.V185&&V185.on));
  o.kj=await E(()=>{const r={};const snap=(acct,D)=>({journalVersion:1,source:'kiwoom',executionImport:false,account:acct,orderDate:D,asOf:Date.now()-1e5,realized:{currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date',rows:[{date:D,currency:'USD',symbol:'AAPL',quantity:'1',reportedNet:'1.5',averageBuyPrice:null,averageSellPrice:null,commission:null,tax:null}],reportedTotal:'1.5'},positions:[],orders:[],summary:{currency:'USD',reportedSecuritiesValue:null}});
    const s0={...clone(state),trades:[],sync:{}};const s1=KJ.apply(s0,[snap('cccccccccccccccc','2026-10-29')]);r.acct=s1.sync.kiwoomBroker.account;
    try{KJ.apply(s1,[snap('dddddddddddddddd','2026-10-30')]);r.apply='ok';}catch(e){r.apply=e.message;}
    const s2=KJ.apply(s0,[snap('dddddddddddddddd','2026-10-30')]);try{mergeStates(s1,s2);r.merge='ok';}catch(e){r.merge=e.message;}
    r.box=!!document.getElementById('v185Box');return r;});
  await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

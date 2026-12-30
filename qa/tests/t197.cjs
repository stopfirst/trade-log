/* t197 v193 QA — 국내(나무) 체결 시각 · 손익비 상자 시작 · 호가 단위 스냅. 모의만(Supabase nh_*, chart-viewer Worker), 외부 연결 없음, CSP 그대로.
   시계 QA_NOW = 2026-12-30(수) 16:00 KST(장 마감 뒤). 모의 가격 P(분) = 70,000 + 10 × |09:00 부터 분 − 87.5| (V 모양) → 매수가 70,135 는 10:14 봉과 10:41 봉에 둘 다 닿음(12/30 삼현처럼 v189 추정이 10:14 로 틀림).
   스냅샷은 수집기 실제 코드(namuh.mjs normalizeOrder·normalizeBalance, collector.mjs Collector.prototype.fillSeen — 매분 회차 10:40:37 → 10:41:37)로 만듦.
   (A) 1.1.6 스냅샷(fillTimeAfter 10:40:37 ~ fillTimeApprox 10:41:38): 진입 ▲ = 10:41 봉 · '1분 이내 관측' · 차트 아래 줄
   (B) 1.1.5 스냅샷(관측 칸 없음): 예전처럼 10:14 '추정' + 고치기 안내 → 시각 단추 눌러 10:41 입력(Enter) → '직접 입력' · 거래 칸 v193Time(주문키) · 새로고침 뒤에도 · [자동] = 지우기
   (C) 손익비 상자: 진입가 상자를 09:46(예전 추정 자리)에 저장 → 그림은 진입 마크 시각에서 시작(사각형 x = 마크 x) · 손 시각 10:41 이면 10:41 · 진입가 먼 상자·진입선을 끈 상자(v193Free)는 그대로
   (D) 상자 손절 손잡이 끌기(마우스) → 끄는 중 라벨 = 반영값 · 저장 손절 = 100원 단위 정수(70,000원대 호가) · 목표·진입·전체 이동도 정수 · 표 값(KRX 2023 개편)·ETF
   (E) 미국 일지: 저장 때 $0.01 · HL 일지: 그대로(스냅 없음)   (F) ?v193=0 = v192 그대로(10:14 추정·스냅 없음)   390px 넘침 없음 · CSP 위반 0 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const KT=(d,h)=>Date.parse(d+'T'+h+'+09:00');
async function snaps(){const src=path.join(__dirname,'..','..','cloud','namuh-collector','src');const N=await import(path.join(src,'namuh.mjs'));const C=await import(path.join(src,'collector.mjs'));
 const O=(no,o)=>({itg_orr_no:String(no),orr_mkt_cd_nm:'거래소',org_itg_orr_no:'0',iem_cd:'A123450',iem_nm:'삼현',sby_dit_cd_nm:'현금매수',lon_dt:'',cfd_lon_cd:'00',nmn_pr_tp_cd_nm:'지정가',orr_cnd_dit_cd_nm:'없음',orr_qty:'100',orr_pr:'72700',tot_cns_qty:'0',cns_avg_uit_pr:'0',cns_amt:'0',cns_cnt:'0',ny_cns_qty:'100',can_qty:'0',orr_mdi:'MTS',orr_rjt_rsn_cd_nm:'',rmt_mkt_cd:'KRX',sor_mkt_sli_yn:'N',...o});
 const date='2026-12-30',names=new Map();
 const bal=N.normalizeBalance({tot_eal_amt:'7300000',nas_amt:'20000000',tot_aet_amt:'20000000',dca:'12980000',nxt_dd_dca:'12980000',nxt2_dd_dca:'12980000'},
  [{iem_nm:'삼현',iem_cd:'A123450',tp_cd_nm:'현금',itg_bnc_qty:0,ny_stl_qty:100,rsdl_qty:100,phs_pr:72700,now_pr:73000,eal_amt:7300000,eal_pls_amt:30000}],names);
 const filled=N.normalizeOrder(O(5,{tot_cns_qty:'100',cns_avg_uit_pr:'72700',cns_amt:'7270000',cns_cnt:'1',ny_cns_qty:'0'}),date,names);
 /* 수집기 1.1.6 fillSeen: 10:40:37 회차(아직 체결 없음) → 10:41:37 회차(체결 100) */
 const mem=new Map(),coll={fillMem:async()=>mem,fillSave:async()=>{},fillGapMax:()=>150000};
 await C.Collector.prototype.fillSeen.call(coll,date,new Map(),KT(date,'10:40:37'),KT(date,'10:40:38'));
 const o16=new Map([[filled.key,{...filled}]]);await C.Collector.prototype.fillSeen.call(coll,date,o16,KT(date,'10:41:37'),KT(date,'10:41:38'));
 const mk=(orders,coll)=>({version:1,journalVersion:1,source:'namuh',executionImport:false,account:'aaaaaaaaaaaaaaaa',orderDate:date,asOf:KT(date,'15:40'),orders,
  realized:{rows:[],reportedTotal:'0',currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date'},positions:bal.positions,summary:bal.summary,warnings:[],collector:coll});
 return {v116:mk([...o16.values()],'1.1.6'),v115:mk([{...filled}],'1.1.5'),fix:[...o16.values()].map(o=>[o.fillTimeAfter,o.fillTimeApprox,o.fillSeenAt,o.fillTimeSource])};}
const init=(S)=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const PRJ='https://qa0000000000000000.supabase.co',now=Date.now(),KST=9*36e5,DAY=864e5;
 localStorage.setItem('tj:supabase-config-v1',JSON.stringify({url:PRJ,key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'}));localStorage.setItem('tj:v14-keep-login','1');
 localStorage.setItem('tj:supabase-session-v1',JSON.stringify({project:PRJ,access_token:'tokP',refresh_token:'rP',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:'qa@example.com'}}));
 const LOG=window.__qa={snap:0,cas:0,w:[]};window.__qaSnap=S[sessionStorage.getItem('qa-mode')||'v116'];
 const mos=t=>((t+KST)%DAY)/6e4-540,P=t=>70000+200*Math.min(30,Math.abs(Math.floor(mos(t))-87.5));window.__P=P;
 const open=ds=>{const w=new Date(ds+'T12:00:00Z').getUTCDay();return w>=1&&w<=5&&ds!=='2026-12-25';};
 const bars=(hi,n)=>{const out=[];let D=Math.floor((hi+KST)/DAY);for(let i=0;i<40&&out.length<n;i++,D--){const ds=new Date(D*DAY).toISOString().slice(0,10);if(!open(ds))continue;const d0=D*DAY-KST;
   for(let t=d0+15.5*36e5-6e4;t>=d0+9*36e5&&out.length<n;t-=6e4){if(t>=hi)continue;out.push({timestamp:t,open:P(t),high:P(t)+5,low:P(t)-5,close:P(t),volume:100});}}return out.reverse();};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://chart-viewer.stopfirst-cv.workers.dev/')){const q=new URL(u);LOG.w.push(u.slice(u.indexOf('/api')));const cts=q.searchParams.get('cts'),B=bars(cts?Number(cts):Date.now(),1500);
   return J({code:q.searchParams.get('code'),tf:q.searchParams.get('tf'),bars:B,label:'start',cts:B.length?String(B[0].timestamp):null,more:B.length>=1500,name:'x'});}
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.includes('.supabase.co/')){const p=decodeURIComponent(u.split('.supabase.co')[1]);const L=[].concat(window.__qaSnap||[]);
   if(p.startsWith('/rest/v1/rpc/nh_status'))return J({registered:true,created_at:new Date(now-864e5).toISOString(),last_push_at:new Date(now-6e4).toISOString(),last_seen_at:new Date(now-3e4).toISOString(),snapshot_count:L.length,latest_date:L.length?L[L.length-1].orderDate:null});
   if(p.startsWith('/rest/v1/nh_snapshots')){LOG.snap++;if(/select=[^&]*snapshot/.test(p))return J(L.map(s=>({order_date:s.orderDate,as_of:s.asOf,snapshot:s})));return J(L.map(s=>({order_date:s.orderDate,as_of:s.asOf})));}
   if(p.startsWith('/rest/v1/rpc/journal_cas')){LOG.cas++;if(String(o.body||'').includes('v193Time'))LOG.casV193=(LOG.casV193||0)+1;return J(String(LOG.cas));}
   if(p.startsWith('/rest/v1/rpc/journal_digest_put'))return J('"ok"');
   return J('[]');}
  if(u.startsWith('https://api.hyperliquid.xyz'))return J('[]');
  return J('{"message":"nf"}',404);};};
(async()=>{const S=await snaps();
 const browser=await chromium.launch({args:['--no-sandbox']});const R=global.__R={errors:[],csp:[],fix:S.fix};setTimeout(()=>{R.errors.push('watchdog 165s');console.log(JSON.stringify(R));process.exit(1);},165000).unref();const base='http://127.0.0.1:'+srv.address().port+'/';
 const open=async(key,q,mode,W=1440,ctx0)=>{const M=W<500;const ctx=ctx0||await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  if(!ctx0){await ctx.addInitScript(`sessionStorage.setItem('qa-mode',${JSON.stringify(mode)})`);await ctx.addInitScript(init,S);}const page=await ctx.newPage();
  page.on('pageerror',e=>R.errors.push(key+': '+e.message));page.on('console',m=>{if(/Content Security Policy/i.test(m.text()))R.csp.push(key+': '+m.text().slice(0,160));});
  await page.goto(base+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});return {ctx,page,E:(f,a)=>page.evaluate(f,a)};};
 const T='state.trades.find(x=>x.sync&&x.sync.source==="kiwoom"&&KJ.kind(x)==="holding")';
 /* 보유 거래 id: 자동 받기·재구성이 끝나 2초 동안 같은 id 일 때(CI 에선 받기가 늦어 처음 잡은 id 가 바뀔 수 있음) */
 const hold=async(E)=>{let last=null,same=0;for(let i=0;i<450;i++){const id=await E(new Function('const t='+T+';return t?t.id:null;'));if(id&&id===last){if(++same>=20)return id;}else{same=0;last=id;}await new Promise(r=>setTimeout(r,100));}
  R.errors.push('hold: 보유 거래 없음 '+JSON.stringify(await E(()=>({n:state.trades.length,kinds:state.trades.map(t=>t.sync&&t.sync.journalKind),kwc:(($('kwcState')||{}).textContent||'').slice(0,80)}))));return last;};
 const detail=async(p,E,id)=>{await E(id=>{const d=document.getElementById('tradeDialog');if(d&&d.open)d.close();openTrade(id);},id);
  await p.waitForFunction(id=>{const b=document.querySelector('#v37Chart');if(!b||b.hidden||b.dataset.trade!==id||!b.querySelector('svg.v37-svg .v37-body'))return false;const t=state.trades.find(x=>x.id===id);
   try{return !!t&&v164Marks(t).length>0&&(!(window.V193&&V193.on)||!!b.querySelector('.v193-tm'));}catch{return false;}},id,{timeout:30000}).catch(e=>R.errors.push('detail wait: '+String(e.message).slice(0,80)));await p.waitForTimeout(1500);};
 const cap=E=>E(()=>{const el=document.querySelector('#v37Chart .v193-tm'),s=document.querySelector('#v37Chart .v189-src');return {tm:el?el.innerText.replace(/\s+/g,' ').trim():null,src:s?s.innerText.replace(/\s+/g,' ').trim():null};});
 const dbg=E=>E(()=>{const d=v193Debug();return {marks:d.marks.map?d.marks.map(m=>[m.k,m.kst,m.px,m.how,m.label]):d.marks,boxes:d.boxes,manual:d.manual,ver:[APP_VER,document.querySelector('meta[name=theme-color]').dataset.v]};});
 /* 마크 x 와 상자 사각형 x(첫 rr) */
 const geo=E=>E(()=>{const svg=document.querySelector('#v37Chart svg.v37-svg');const g=svg&&v43G(svg);const t=state.trades.find(x=>x.id===document.querySelector('#v37Chart').dataset.trade);if(!g||!t)return null;
  const e=v60Entry(t),boxes=[...svg.querySelectorAll('g.v43-rr')].map(el=>({id:el.getAttribute('data-v40id'),x:+el.querySelector('rect.v43-z').getAttribute('x')}));
  return {markX:Math.round(g.X(e.ts)*10)/10,boxes:boxes.map(b=>({id:b.id,x:Math.round(b.x*10)/10}))};});
 /* (A) 1.1.6 스냅샷 */
 for(const W of [1440,390]){const k='A'+W;const {ctx,page,E}=await open(k,'?journal=namuh','v116',W);const id=await hold(E);R[k]={id:!!id};await detail(page,E,id);
  R[k].d=await dbg(E);R[k].cap=await cap(E);R[k].over=await E(()=>{const d=document.getElementById('tradeDialog');return document.documentElement.scrollWidth>document.documentElement.clientWidth+1||(!!d&&d.scrollWidth>d.clientWidth+1);});
  R[k].inBar=await E(id=>{const t=state.trades.find(x=>x.id===id),m=t&&v164Marks(t)[0];if(!m)return null;const s=Math.floor(m.ts/6e4)*6e4;return [new Date(s+9*36e5).toISOString().slice(11,16),window.__P(s)-5<=72700&&72700<=window.__P(s)+5];},id);
  await page.screenshot({path:path.join(outDir,'t197-'+k+'.png')}).catch(()=>{});await ctx.close();}
 /* (B)(C)(D) 1.1.5 스냅샷 · 직접 고치기 · 상자 · 끌기 */
 {const k='B';const {ctx,page,E}=await open(k,'?journal=namuh','v115');const id=await hold(E);await detail(page,E,id);
  R[k]={d0:await dbg(E),cap0:await cap(E)};
  /* (C-1) 진입가 상자를 09:46(실제 시각)에 · 먼 상자 · 끈 상자 */
  await E(async id=>{const t=state.trades.find(x=>x.id===id),ts=Date.parse('2026-12-30T09:46:00+09:00'),te=Date.parse('2026-12-30T11:30:00+09:00');
   t.chartNotes=[{id:'rrA',kind:'rr',side:'long',ts,ts2:te,px:72700,sl:72300,tp:73500,text:'',at:Date.now()},{id:'rrFar',kind:'rr',side:'long',ts,ts2:te,px:75500,sl:75000,tp:76500,text:'',at:Date.now()},
    {id:'rrFree',kind:'rr',side:'long',ts,ts2:ts+4*6e4,px:72700,sl:72300,tp:73500,v193Free:1,text:'',at:Date.now()}];touch(t);await persist();v37ChartMount(t);},id);await page.waitForTimeout(800);
  R[k].box0=await E(()=>v193Debug().boxes.map(b=>[b.id,b.start.slice(11),b.shown.slice(11),b.anchored]));R[k].geo0=await geo(E);
  /* (B) 시각 단추 → 10:41 Enter */
  await page.click('#v37Chart .v193-t');await page.waitForSelector('#v37Chart .v193-ed input');await page.fill('#v37Chart .v193-ed input','10:41');await page.press('#v37Chart .v193-ed input','Enter');
  await page.waitForFunction(()=>/직접 입력/.test((document.querySelector('#v37Chart .v193-tm')||{}).innerText||''),null,{timeout:8000}).catch(()=>{});await page.waitForTimeout(800);
  R[k].d1=await dbg(E);R[k].cap1=await cap(E);R[k].box1=await E(()=>v193Debug().boxes.map(b=>[b.id,b.shown.slice(11),b.anchored]));R[k].geo1=await geo(E);
  R[k].saved=await E(id=>{const t=state.trades.find(x=>x.id===id);const v=t.v193Time||{};return Object.entries(v).map(([k,x])=>[k,new Date(x.ts+9*36e5).toISOString().slice(11,16)]);},id);
  await page.screenshot({path:path.join(outDir,'t197-B-manual.png')}).catch(()=>{});
  /* (D) 손절 손잡이 끌기: 상자 rrA 의 sl 동그라미 → 아래로 */
  await E(()=>{const d=document.getElementById('tradeDialog');d&&d.scrollTo&&d.scrollTo(0,0);document.querySelector('#v37Chart').scrollIntoView({block:'center'});});await page.waitForTimeout(300);
  const hb=await E(()=>{const c=document.querySelector('#v37Chart g.v43-rr[data-v40id="rrA"] circle.v43-hh[data-v43h="sl"]');if(!c)return null;const r=c.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  R[k].handle=!!hb;R[k].hit=hb?await E(h=>{const e=document.elementFromPoint(h.x,h.y);return e?e.outerHTML.slice(0,120):null;},hb):null;
  if(hb){await page.mouse.move(hb.x,hb.y);await page.mouse.down();await page.mouse.move(hb.x,hb.y+9,{steps:3});await page.mouse.move(hb.x,hb.y+23.7,{steps:4});await page.waitForTimeout(250);
   R[k].mid=await E(()=>{const d=V43.drag;const lb=[...document.querySelectorAll('#v37Chart g.v43-rr[data-v40id="rrA"] text.v43-lt')].map(e=>e.textContent).find(s=>/^손절/.test(s))||'';return {sl:d&&d.x?d.x.sl:null,label:lb};});
   await page.mouse.up();await page.waitForTimeout(900);}
  R[k].after=await E(id=>{const t=state.trades.find(x=>x.id===id),x=(t.chartNotes||[]).find(y=>y.id==='rrA');const lb=[...document.querySelectorAll('#v37Chart g.v43-rr[data-v40id="rrA"] text.v43-lt')].map(e=>e.textContent).find(s=>/^손절/.test(s))||'';
   return {sl:x&&x.sl,px:x&&x.px,tp:x&&x.tp,label:lb,int:!!x&&[x.sl,x.px,x.tp].every(v=>Number.isInteger(v)&&v%100===0||false),stop0:n(t.stop0)||null};},id);
  /* 목표·진입·전체 이동: 손잡이별 스냅 함수 + 저장 경로(v40Save) */
  R[k].snap=await E(id=>{const t=state.trades.find(x=>x.id===id),o=[];
   for(const [h,x] of [['tp',{side:'long',px:70100,sl:69800,tp:70777.7}],['en',{side:'long',px:70133.3,sl:69800,tp:70800}],['move',{side:'long',px:70161.9,sl:69861.9,tp:70861.9}],['sl',{side:'short',px:70100,sl:70100.4,tp:69500}]]){v193SnapBox(t,x,h);o.push([h,x.px,x.sl,x.tp]);}
   const tbl=[[1999.4,0],[2003,0],[4997,0],[19996,0],[49980,0],[77278.9,0],[199960,0],[234567,0],[777777,0],[12345,1],[1234.4,1]].map(([p,etf])=>[p,v193KrTick(p,!!etf),v193Snap({name:etf?'KODEX 200':'삼현'},p)]);
   return {o,tbl};},id);
  R[k].save=await E(async id=>{const t=state.trades.find(x=>x.id===id);await v40Save(t,l=>[...l.filter(y=>y.id!=='rrS'),{id:'rrS',kind:'rr',side:'long',ts:l[0].ts,ts2:l[0].ts2,px:70133.7,sl:69871.2,tp:70777.7,text:'',at:Date.now()}],'');
   const x=state.trades.find(y=>y.id===id).chartNotes.find(y=>y.id==='rrS');return [x.px,x.sl,x.tp];},id);
  await page.screenshot({path:path.join(outDir,'t197-B-drag.png')}).catch(()=>{});
  /* 클라우드에 올리는 저장본(v110Strip)에 v193Time 이 남음 · 새 출발 보관 대상(사용자 칸) → [자동] 으로 지우기 → Esc = 취소 */
  R[k].cloud=await E(()=>({strip:JSON.stringify(v110Strip(state)).includes('v193Time'),user:V126_USER.includes('v193Time'),label:V110_LABEL.v193Time||null}));
  await page.click('#v37Chart .v193-t');await page.waitForSelector('#v37Chart .v193-auto');await page.click('#v37Chart .v193-auto');
  await page.waitForFunction(()=>!/직접 입력/.test((document.querySelector('#v37Chart .v193-tm')||{}).innerText||'x'),null,{timeout:8000}).catch(()=>{});await page.waitForTimeout(600);
  R[k].auto=await dbg(E);R[k].capAuto=await cap(E);
  await page.click('#v37Chart .v193-t');await page.fill('#v37Chart .v193-ed input','11:11');await page.press('#v37Chart .v193-ed input','Escape');await page.waitForTimeout(500);
  R[k].esc=await dbg(E);R[k].escInput=await E(()=>!!document.querySelector('#v37Chart .v193-ed'));await ctx.close();}
 /* (E) 미국 · HL 일지: 저장 경로 */
 for(const [k,q] of [['US','?journal=us'],['HL','']]){const {ctx,E}=await open(k,q,'none');
  R[k]=await E(async()=>{const t={id:'qa-'+Math.random(),name:'AAPL',market:HL?'HL':'US',direction:'long',date:'2026-12-29',time:'10:00',entries:[],fills:[],funding:[],chartNotes:[],updatedAt:Date.now()};state.trades.push(t);
   await v40Save(t,l=>[...l,{id:'r1',kind:'rr',side:'long',ts:Date.now()-36e5,ts2:Date.now(),px:123.4567,sl:120.0049,tp:130.333333,text:'',at:Date.now()}],'');const x=t.chartNotes.find(y=>y.id==='r1');
   return {tick:v193Tick(t,123.45),tickSub:v193Tick(t,0.5),v:[x.px,x.sl,x.tp]};});await ctx.close();}
 /* (F) ?v193=0 */
 {const k='F';const {ctx,page,E}=await open(k,'?journal=namuh&v193=0','v116');const id=await hold(E);await detail(page,E,id);
  R[k]=await E(()=>{const t=state.trades.find(x=>x.id===document.querySelector('#v37Chart').dataset.trade),m=v164Marks(t)[0];return {ver:APP_VER,on:V193.on,how:m.e.v189,kst:new Date(m.ts+9*36e5).toISOString().slice(11,16),tm:!!document.querySelector('#v37Chart .v193-tm'),src:(document.querySelector('#v37Chart .v189-src')||{}).innerText||''};});
  R[k].save=await E(async id=>{const t=state.trades.find(x=>x.id===id);await v40Save(t,l=>[...l,{id:'rrS',kind:'rr',side:'long',ts:Date.now()-36e5,ts2:Date.now(),px:70133.7,sl:69871.2,tp:70777.7,text:'',at:Date.now()}],'');
   const x=state.trades.find(y=>y.id===id).chartNotes.find(y=>y.id==='rrS');return [x.px,x.sl,x.tp];},id);await ctx.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);if(process.env.QA_DEBUG)console.log(JSON.stringify(global.__R||{}));process.exit(1);});

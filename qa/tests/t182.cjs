/* t182 회귀 QA (2026-12-29 사용자 보고: HL 새 출발 뒤 텔레그램 '거래 중단 중 신규 진입 · 월간 실현 −10% (마감 판정)').
   앱은 v127 로 이미 '새 출발 이전 세대 중단'과 그 위반을 숨김 — 서버(trade-alert 2.23.0)가 늦게 알아 남긴 위반이 일지에 '규칙 위반'으로 안 보이는지 고정.
   모의 Supabase(risk_state·risk_events)만, CSP 그대로.
   (A) 서버가 아직 새 출발을 모름(riskStart 세대 ep1): 새 출발 뒤 진입(ep1 월간 중단에 걸린 위반) → 규칙 위반 아님 · 배너 '거래 중단 중' 없음
   (B) ?v127=0 → 예전처럼 규칙 위반 · 배너 표시
   (C) 새 출발 없음 → 위반 그대로 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const now=Date.now(),C=now-2*3600e3,M=sessionStorage.getItem('qa-srv')||'old';window.__C=C;
 const stopOld={id:'HL:monthr:2026-10@2026-10-20.ep1aaa',rule:'month',label:'월간 실현 −10%',from:now-5*3600e3,until:now+30*3600e3,untilText:'11/01(일) 09:00 KST',fromText:'',active:true,reason:'월간 실현 −10.4% (마감 판정)'};
 const stopNew={...stopOld,id:'HL:dayr:2026-10-31@2026-10-31.ep2bbb',rule:'day',label:'하루 실현 −3%',reason:'하루 실현 −3.2%'};
 const st=M==='old'?{stops:[stopOld],stopped:true,riskStart:{fresh:true,ep:'ep1aaa',date:'2026-10-20',day:'2026-10-20',at:now-11*864e5}}:{stops:[stopNew],stopped:true,riskStart:{fresh:true,ep:'ep2bbb',date:'2026-10-31',day:'2026-10-31',at:C}};
 const v=(tid,t,stopId,rule)=>({market:'hl',ref:'HL:viol:hl:'+tid,kind:'violation',rule,at:new Date(t).toISOString(),detail:{symbol:'xyz:SOXL',key:'hl:'+tid,tid,t,stopId,until:now+30*3600e3,label:'x'}});
 const ev=[v(777,C+60e3,stopOld.id,'month'),v(555,C-3600e3,stopOld.id,'month')];if(M==='new')ev.push(v(888,C+3600e3,stopNew.id,'day'));
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,5));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];
   if(p.startsWith('/rest/v1/risk_state'))return J([{market:'hl',status:st,updated_at:new Date(now-60e3).toISOString()}]);
   if(p.startsWith('/rest/v1/risk_events'))return J(ev);return J('[]');}
  return J('{"message":"nf"}',404);};
};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
const seed=async fresh=>{const C=window.__C;const mk=(id,tid,t)=>{const d=new Date(t).toISOString();return normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:t,name:'xyz:SOXL',direction:'short',date:d.slice(0,10),stop:41,stop0:41,initialRisk:50,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',violations:[],
  entries:[{id:id+'e',date:d.slice(0,10),time:d.slice(11,19),timestamp:t,shares:10,price:39.84,fee:0,seq:1,fillId:tid}],fills:[],funding:[],images:[]});};
 state.trades=[mk('A',777,C+60e3),mk('B',555,C-3600e3),mk('N',888,C+3600e3)];
 if(fresh)state.settings.v126={on:true,v:1,epoch:'ep2bbb',cutoff:C,day:new Date(C).toISOString().slice(0,10),at:C,carry:[],eq:8600,eqAt:C,market:MARKET,prevEp:'ep1aaa'};else delete state.settings.v126;await persist();};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(key,q,srvMode,fresh)=>{const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-srv',${JSON.stringify(srvMode)})`);await ctx.addInitScript(init);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(key+': '+e.message));
  await p.goto(base+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await p.evaluate(seed,fresh);await p.evaluate(login);
  await p.evaluate(async()=>{await v21Load(true);setPage('dashboard');renderAll();});await p.waitForTimeout(600);
  const o=await p.evaluate(()=>({proc:Object.fromEntries(state.trades.map(t=>[t.id,processOf(t)])),banner:(document.getElementById('v21Banner')||{}).innerText||'',dbg:window.v127Debug?{viol:V127.st.viol}:null}));
  o.stopBanner=/거래 중단 중/.test(o.banner);delete o.banner;await p.screenshot({path:path.join(outDir,key+'.png')}).catch(()=>{});await ctx.close();return o;};
 R.old=await run('old','?journal=hyperliquid','old',true);
 R.off=await run('off','?journal=hyperliquid&v127=0','old',true);
 R.nofresh=await run('nofresh','?journal=hyperliquid','old',false);
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

/* t184 회귀 QA (2026-12-30 01:09 KST 사용자 보고, 안드로이드 v181 HL 대시보드): 12/29 새 출발 뒤에도 빨간 배너
   '거래 중단 중 ~ 01/01(금) 09:00 KST까지 · 월간 실현 −10% (마감 판정) — 마감 12/18 UTC · 기준 11/30 마감 · v1.6(서버) · 이 중단 중 위반 진입 N건'.
   모의 Supabase(risk_state·risk_events)만, CSP 그대로. 시계 고정(QA) 기준 상대 시각: 서버 월간 중단 시작 = 11일 전, 새 출발 = 1일 전.
   (A) app: 이 기기 일지에 새 출발(ep2, 1일 전) → 배너 없음 · 위반 집계 0 (v127 — v181 에서도 동작)
   (N) none: 이 기기·클라우드·서버 모두 새 출발(ep2) 모름(서버는 옛 ep1 만) → 배너 그대로 + v183 안내(서버 기준 · '이 기기 일지엔 새 출발 기록 없음')
   (E) bare: 서버도 새 출발을 전혀 모름 → 배너 + '이 기기 일지엔 새 출발 기록이 없어요'
   (B) cloud: 이 기기엔 없고 클라우드 일지(V146.remote)에 ep2 → 배너 없음 (v183) · ?v183=0 → 배너 그대로
   (C) server: 이 기기엔 없고 서버 상태 riskStart 가 ep2 를 앎(그런데 옛 중단을 아직 보냄) → 배너 없음 (v183)
   (D) old: 이 기기 새 출발이 중단보다 먼저(ep1, 30일 전 · 서버도 같은 세대) → 정상 판정이라 배너 그대로 + 안내 '새 출발 …(이 기기)' */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{
 const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const now=Date.now(),D=864e5,M=sessionStorage.getItem('qa-srv')||'old';window.__T={now,from:now-11*D,cut2:now-D,cut1:now-30*D};
 const stop={id:'HL:monthr:2026-10@2026-10-01.ep1aaa',rule:'month',label:'월간 실현 −10% (마감 판정)',from:now-11*D,until:now+40*3600e3,untilText:'01/01(금) 09:00 KST',fromText:'',active:true,reason:'월간 실현 −10.35% (마감 12/18 UTC · 기준 11/30 마감 40,349.11 USDC)'};
 const rs=M==='srv0'?null:M==='srv2'?{fresh:true,ep:'ep2bbb',date:'x',day:'x',at:now-D}:{fresh:true,ep:'ep1aaa',date:new Date(now-30*D).toISOString().slice(0,10),day:new Date(now-30*D).toISOString().slice(0,10),at:now-30*D};
 const st={stops:[stop],stopped:true,...(rs?{riskStart:rs}:{}),config:{rulesVersion:'v1.6'}};
 const v=(tid,t)=>({market:'hl',ref:'HL:viol:hl:'+tid,kind:'violation',rule:'month',at:new Date(t).toISOString(),detail:{symbol:'BTC',key:'hl:'+tid,tid,t,stopId:stop.id,until:stop.until,label:'x'}});
 const ev=[v(701,now-5*D),v(702,now-12*3600e3)];
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,5));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[]},[]]');return J('[]');}
  if(u.includes('.supabase.co/')){const p=u.split('.supabase.co')[1];
   if(p.startsWith('/rest/v1/risk_state'))return J([{market:'hl',status:st,updated_at:new Date(now-60e3).toISOString()}]);
   if(p.startsWith('/rest/v1/risk_events'))return J(ev);return J('[]');}
  return J('{"message":"nf"}',404);};
};
const login=()=>{cloudConfig={url:'https://qa0000000000000000.supabase.co',key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'};cloudSession={project:cloudConfig.url,access_token:'qa',refresh_token:'qa',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:''}};};
const seed=async mode=>{const T=window.__T;const mk=(id,tid,t)=>{const d=new Date(t).toISOString();return normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:t,name:'BTC',direction:'long',date:d.slice(0,10),stop:90,stop0:90,initialRisk:50,riskR:1,setup:'미분류',leverage:5,marginMode:'isolated',process:'unreviewed',review:'',violations:[],
  entries:[{id:id+'e',date:d.slice(0,10),time:d.slice(11,19),timestamp:t,shares:1,price:100,fee:0,seq:1,fillId:tid}],fills:[],funding:[],images:[]});};
 state.trades=[mk('A',701,T.now-5*864e5),mk('B',702,T.now-12*3600e3)];
 const cfg=(ep,cut,prev)=>({on:true,v:1,epoch:ep,cutoff:cut,day:new Date(cut).toISOString().slice(0,10),at:cut,carry:[],eq:18459,eqAt:cut,market:MARKET,...(prev?{prevEp:prev}:{})});
 if(mode==='app')state.settings.v126=cfg('ep2bbb',T.cut2,'ep1aaa');else if(mode==='old')state.settings.v126=cfg('ep1aaa',T.cut1);else delete state.settings.v126;
 if(mode==='cloud'&&typeof V146!=='undefined')V146.remote={cfg:{on:true,epoch:'ep2bbb',cutoff:T.cut2,gen:T.cut2},at:Date.now()};
 await persist();};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(key,q,srvMode,mode,W=1440)=>{const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:W<500,hasTouch:W<500,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-srv',${JSON.stringify(srvMode)})`);await ctx.addInitScript(init);const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(key+': '+e.message));
  await p.goto(base+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await p.evaluate(seed,mode);await p.evaluate(login);
  await p.evaluate(async()=>{await v21Load(true);setPage('dashboard');renderAll();try{v21Paint();}catch{}});await p.waitForTimeout(700);
  const o=await p.evaluate(()=>{const b=document.getElementById('v21Banner');const row=b&&b.querySelector('.v21-row.stop');const t=row?row.innerText:'';
   return {stop:!!row,month:/월간 실현 −10%/.test(t),viol:(/위반 진입 (\d+)건/.exec(t)||[])[1]||null,hint:(row&&row.querySelector('#v183Fresh')||{}).textContent||null,
    proc:Object.fromEntries(state.trades.map(x=>[x.id,processOf(x)])),src:window.v183Debug?(v183Debug().fresh||{}).src||null:null,
    over:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  await p.screenshot({path:path.join(outDir,key+'.png')}).catch(()=>{});await ctx.close();return o;};
 R.app=await run('app','?journal=hyperliquid','old','app');
 R.none=await run('none','?journal=hyperliquid','old','none');R.none390=await run('none390','?journal=hyperliquid','old','none',390);
 R.cloud=await run('cloud','?journal=hyperliquid','old','cloud');R.cloudOff=await run('cloudOff','?journal=hyperliquid&v183=0','old','cloud');
 R.bare=await run('bare','?journal=hyperliquid','srv0','none');R.server=await run('server','?journal=hyperliquid','srv2','none');
 R.old=await run('old','?journal=hyperliquid','old','old');
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

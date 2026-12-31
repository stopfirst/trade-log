/* v161 QA — HL·미국 주식 우선 메뉴 · 안 보이는 화면 지연 그리기 · 간소화(화면만). 모의 데이터·모의 HL/Lighter(외부 연결 없음).
   (A) 일지 전환 버튼 = Hyperliquid·미국 주식 두 개(≥36px), 설정 맨 위 '다른 일지'(Lighter·Bybit), 폰 더보기 시트 같은 줄, Lighter 누르면 ?journal=lighter
       (Lighter 지금 표시·HL·미국 주식), Bybit 주소 그대로. Lighter 수집 타이머·요청은 Lighter 일지에서만(HL·미국 주식 0).
   (B) 대시보드에서 renderAll → 거래 기록·캘린더·분석·설정 '다시 그릴 것', 그 화면 가면 그림. 대시보드에서 바꾼 한줄평가가 거래 기록에 보임.
       켜짐/꺼짐(?v161=0) 거래 기록·캘린더·분석·복기·설정 화면 글 동일. marketNow·dateOK 같은 결과. 상세: 차트 바로, 숨은 자동 감지 상자 나중에 생김.
   (C) Performance 각주·일지 막대 설명·단축키 줄·대시보드 설명 글 숨김(꺼짐이면 보임). 390·1440 가로 넘침 없음. 스크린샷. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const path=require('path');const [,,htmlPath,outDir,tag]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=(LAG)=>{try{localStorage.setItem('tj.v38.chartIv','1m');}catch{}
 const J=(t,s=200)=>new Response(t,{status:s,headers:{'Content-Type':'application/json'}});
 const IV={'1m':6e4,'3m':18e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'2h':72e5,'4h':144e5,'8h':288e5,'1d':864e5,'3d':2592e5,'1w':6048e5};
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   let out;
   if(b.type==='candleSnapshot'){const iv=IV[b.req.interval]||6e4;out=[];
    for(let t=Math.ceil(b.req.startTime/iv)*iv,i=0;t<=Math.min(b.req.endTime,Date.now()-LAG*6e4)&&i<5000;t+=iv,i++){const k=t/iv,o2=35+Math.sin(k/9)*0.3,c=35+Math.sin((k+1)/9)*0.3;out.push({t,T:t+iv-1,s:b.req.coin,i:b.req.interval,o:o2.toFixed(3),c:c.toFixed(3),h:(Math.max(o2,c)+0.03+((k*13)%5)*0.01).toFixed(3),l:(Math.min(o2,c)-0.03-((k*7)%5)*0.01).toFixed(3),v:'100',n:10});}}
   else if(b.type==='perpDexs')out=[null];
   else if(b.type==='meta')out={universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]};
   else if(b.type==='metaAndAssetCtxs')out=[{universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]},[{markPx:'2300'}]];
   else if(b.type==='spotMetaAndAssetCtxs')out=[{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]];
   else if(/user|Fills|Funding|OpenOrders|clearinghouse|Abstraction|Role/.test(b.type||''))out=[];
   else out={};
   await new Promise(r=>setTimeout(r,30));return J(JSON.stringify(out));}
  if(u.startsWith('https://mainnet.zklighter')){window.__zk=(window.__zk||0)+1;return J('{"code":200}');}
  if(u.includes('.supabase.co/'))return J('[]');
  return J('{"message":"nf"}',404);};
};
const seed=async()=>{
 const now=Date.now(),M=6e4,H=36e5;
 const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.11,seq:ts/1000,...(fill?{fillId:fill,sourceKey:'hyperliquid:abc:'+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'}:{})};};
 const mk=(id,a,nm,dir,ents,fills,ex)=>normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id,at:a,name:nm,direction:dir,date:new Date(a).toISOString().slice(0,10),stop:null,initialRisk:null,riskR:1,setup:'미분류',leverage:20,marginMode:'isolated',process:'unreviewed',review:'',violations:[],entries:ents,fills,funding:[],images:[],...(ex||{})});
 const a=Math.floor((now-3*H)/M)*M;
 state.trades=[
  mk('soxl',a+2*H,'SOXL','short',[ev('s0',a+2*H,11.228,35.03)],[]),
  mk('part',a,'ETH','long',[ev('p0',a,2,35.0)],[ev('p1',a+H,1,35.2,'px1')],{stop:34.8,initialRisk:0.4,setup:'눌림'}),
  mk('win',a-30*H,'BTC','long',[ev('w0',a-30*H,1,35.0)],[ev('w1',a-28*H,1,35.4,'wx1')],{stop:34.8,initialRisk:0.2}),
  mk('loss',a-50*H,'SOL','short',[ev('l0',a-50*H,3,35.0)],[ev('l1',a-49*H,3,35.3,'lx1')],{stop:35.2,initialRisk:0.6,setup:'베이스 돌파'}),
  mk('sc',a-20*H,'ETH','long',[ev('c0',a-20*H,1,35.0)],[ev('c1',a-20*H+10*M,1,34.9,'cx1')],{stop:34.8,initialRisk:0.2}),
  mk('rev',a-49*H+30e3,'SOL','short',[ev('r0',a-49*H+30e3,6,35.3)],[ev('r1',a-48*H,6,35.5,'rx1')],{stop:35.5,initialRisk:0.6,process:'규칙 위반',violations:['계획 외 진입']}),
 ];
 Object.assign(state.settings,{account:1000});{const s0=state.trades.find(x=>x.id==='soxl');s0.sync={exchangePnl:0};s0.leverage=null;s0.marginMode='unknown';}for(let i=0;i<40;i++){const t0=a-(60+i*7)*H,px=35+((i*7)%5-2)*0.1;state.trades.push(mk('g'+i,t0,['ETH','BTC','SOL'][i%3],i%2?'long':'short',[ev('g'+i+'e',t0,1,35.0)],[ev('g'+i+'x',t0+2*H,1,px,'gx'+i)],{stop:34.8,initialRisk:0.2,oneLine:i%4?'':'한줄 '+i}));}
 await persist();setPage('dashboard');renderAll();
};



const over=()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
const vis=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;
const SW=()=>{const t=document.querySelector('.v200-tab');if(t&&t.getClientRects().length)return [...t.querySelectorAll('button[data-v200t]')].filter(b=>!/^(\+|weekly)$/.test(b.dataset.v200t)).map(b=>({j:b.dataset.v200t,h:Math.round(b.getBoundingClientRect().height),p:String(b.classList.contains('on'))}));/* v201 ③ 폰 하단 탭 */return [...document.querySelectorAll('.journal-switch button')].filter(b=>b.getClientRects().length&&b.getBoundingClientRect().height>0).map(b=>({j:b.dataset.journal,h:Math.round(b.getBoundingClientRect().height),p:b.getAttribute('aria-pressed')}));}
const TXT={records:'#recordList',calendar:'#page-calendar',analysis:'#page-analysis',weekly:'#page-weekly',settings:'#page-settings'};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const mk=async(W)=>{const c=await browser.newContext({viewport:{width:W,height:W<500?860:900},deviceScaleFactor:W<500?2:1,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init,0);return c;};
 const ready=async p=>{await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(500);};
 const open=async(c,q,name,doSeed=true)=>{const p=await c.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+q);await ready(p);if(doSeed){await p.evaluate(seed);await p.waitForTimeout(900);}return p;};
 const shot=(p,n)=>p.screenshot({path:path.join(outDir,n+'.png'),fullPage:false}).catch(e=>R.shotErr=e.message);
 const pageTxt=async(p,pg)=>{await p.evaluate(pg=>setPage(pg),pg);await p.waitForTimeout(1500);return p.evaluate(([pg,sel])=>{const el=document.querySelector(sel);if(!el)return null;let t=el.innerText||'';const o=document.getElementById('v161Other');if(o&&el.contains(o))t=t.replace(o.innerText||'','');return t.replace(/\d{1,2}:\d{2}(:\d{2})?/g,'T').replace(/\s+/g,' ').trim();},[pg,TXT[pg]]);};
 for(const [W,q,k] of [[1440,'','w1440'],[390,'','w390'],[1440,'&v161=0','off1440'],[390,'&v161=0','off390']]){const c=await mk(W);const p=await open(c,'?journal=hyperliquid'+q+'&v163=0&v181=0',k);/* v163: Performance 블록(각주 포함)·과정·차트 열을 숨기므로 v161 켜짐/꺼짐 비교는 v163 끔으로(v163 은 t163) */const O={};
  O.on=await p.evaluate(()=>!!window.V161on);O.sw=await p.evaluate(SW);
  O.hide=await p.evaluate(()=>{const v=el=>!!el&&el.getClientRects().length>0&&el.getBoundingClientRect().height>0;return {note:v(document.getElementById('performanceDashNote')),scope:v(document.getElementById('journalScope')),hint:v(document.querySelector('.shortcut-hint')),marked:document.querySelectorAll('.v161-h').length,markedVis:[...document.querySelectorAll('.v161-h')].filter(v).length,holdNote:[...document.querySelectorAll('#page-dashboard p.section-note')].filter(v).map(x=>x.textContent.trim().slice(0,12))};});
  if(!q&&W===1440)await shot(p,'t161-dash-1440');if(!q&&W===390)await shot(p,'t161-dash-390');
  O.dirty=await p.evaluate(()=>{renderAll();return window.V161?[...V161.dirty].sort():null;});
  /* 대시보드에 있는 동안 한줄평가 바꿈 → 거래 기록 가면 새 값 */
  await p.evaluate(async()=>{const t=state.trades.find(x=>x.id==='win');t.oneLine='v161 새 한줄';await persist();renderAll();});
  O.txt={};for(const pg of ['records','calendar','analysis','weekly','settings'])O.txt[pg]=await pageTxt(p,pg);
  O.newLine=O.txt.records&&O.txt.records.includes('v161 새 한줄');
  O.flush=await p.evaluate(()=>window.V161?V161.st.flush:null);O.drawn=await p.evaluate(()=>window.V161?Object.values(V161.st.flush).reduce((x,y)=>x+y,0)+(V161.st.byPage||0):null);/* 밀린 화면이 화면 갈 때 그려짐(원래 setPage 직접 그리기 또는 v161Flush) */
  await p.evaluate(()=>setPage('dashboard'));
  O.mk=await p.evaluate(()=>{const f=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:HL?'UTC':'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;};return {same:marketNow().date===f(),d:[dateOK('2026-02-28'),dateOK('2026-02-30'),dateOK('2026-02-28'),dateOK(''),dateOK(null),dateOK('2026-13-01')]};});
  /* 거래 상세: 차트 바로, 숨은 자동 감지 상자는 나중(있음) */
  await p.evaluate(()=>openTrade('loss'));await p.waitForTimeout(1500);
  O.det=await p.evaluate(()=>({open:!!document.getElementById('tradeDialog').open,chart:!!document.querySelector('#tradeDialog svg'),auto:!!document.querySelector('#reviewForm #v37Auto:not(.v161-ph)'),ph:document.querySelectorAll('#reviewForm .v161-ph').length,d37:window.V161?V161.st.d37:null}));
  await p.evaluate(()=>{const d=document.getElementById('tradeDialog');d&&d.close&&d.close();});await p.waitForTimeout(300);
  if(!q){/* 설정 '다른 일지' */await p.evaluate(()=>setPage('settings'));await p.waitForTimeout(300);
   O.other=await p.evaluate(()=>{const o=document.getElementById('v161Other');if(!o)return null;const r=o.getBoundingClientRect();const ch=[];for(let x=o;x&&x!==document.body;x=x.parentElement)ch.push((x.id||x.className||x.tagName)+':'+getComputedStyle(x).display+(x.hidden?':H':''));return {vis:r.height>0,chain:ch.join(' < '),btn:[...o.querySelectorAll('button')].map(b=>({j:b.dataset.v161J,h:Math.round(b.getBoundingClientRect().height),dis:b.disabled}))};});
   if(W===390){await p.evaluate(()=>{const m=document.querySelector('.nav > .v153-more');m&&m.click();});await p.waitForTimeout(400);
    O.sheet=await p.evaluate(()=>{const s=document.getElementById('v161Sheet');return s?[...s.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>({j:b.dataset.v161J,h:Math.round(b.getBoundingClientRect().height)})):null;});await shot(p,'t161-sheet-390');
    await p.evaluate(()=>{const s=document.querySelector('.v153-sheet');if(s&&!s.hidden)s.click();});await p.waitForTimeout(200);}
   O.dbg=await p.evaluate(()=>v161Debug().bg);O.zk=await p.evaluate(()=>window.__zk||0);}
  O.over=await p.evaluate(over);
  if(!q&&W===1440){/* Lighter 열기 → 버튼 셋(Lighter 지금), 수집 타이머는 Lighter 에서만 */
   await Promise.all([p.waitForURL(/journal=lighter/,{timeout:20000}),p.evaluate(()=>document.querySelector('#v161Other [data-v161-j="lighter"]').click())]);await ready(p);await p.waitForTimeout(800);
   O.lt={sw:await p.evaluate(SW),bg:await p.evaluate(()=>v161Debug().bg),journal:await p.evaluate(()=>v161Debug().journal),other:await p.evaluate(()=>{setPage('settings');const o=document.getElementById('v161Other');return o?[...o.querySelectorAll('button')].map(b=>b.dataset.v161J+(b.disabled?':cur':'')):null;})};
   await Promise.all([p.waitForURL(/journal=us/,{timeout:20000}),p.evaluate(()=>document.querySelector('.journal-switch button[data-journal="us"]').click())]);await ready(p);await p.waitForTimeout(1500);
   O.us={sw:await p.evaluate(SW),bg:await p.evaluate(()=>v161Debug().bg),zk:await p.evaluate(()=>window.__zk||0),journal:await p.evaluate(()=>v161Debug().journal)};
   const p2=await c.newPage();p2.on('pageerror',e=>R.errors.push('bybit '+e.message));await p2.goto(base+'?journal=bybit');await ready(p2);O.bb={sw:await p2.evaluate(SW),journal:await p2.evaluate(()=>v161Debug().journal)};await p2.close();}
  R[k]=O;await c.close();}
 /* 켜짐·꺼짐 화면 글 같음(숫자·목록 결과 동일) */
 for(const W of ['1440','390']){const a=R['w'+W].txt,b=R['off'+W].txt;R['same'+W]=Object.fromEntries(Object.keys(a).map(k=>[k,a[k]===b[k]]));R['diff'+W]=Object.fromEntries(Object.keys(a).filter(k=>a[k]!==b[k]).map(k=>{const x=a[k]||'',y=b[k]||'';let i=0;while(i<x.length&&x[i]===y[i])i++;return [k,[x.slice(Math.max(0,i-40),i+60),y.slice(Math.max(0,i-40),i+60)]];}));delete R['w'+W].txt;delete R['off'+W].txt;}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

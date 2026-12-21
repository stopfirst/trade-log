/* v162 QA — 미국 주식 새 출발 '보유 없는데 이월' 재현·수정. 모의 데이터만(가짜 키움 계좌 QA, 외부 연결 없음).
   시드(미국 주식 일지): 키움 메타(잔고 TSLA 5주만) + 새 출발 시각 전 거래 7건 —
     키움 '보관(retired)' AAPL · 키움 '현재 잔고(holding)' NVDA(잔고엔 없음) · 키움 '현재 잔고' TSLA(잔고 있음) · 키움 '일별 청산' MSFT ·
     손 기록 AMD 남은 수량 5주(키움 잔고 없음) · 손 기록 META 남은 수량 5e-7주(오차) · 손 기록 TSLA 남은 2주(키움 잔고 있음) · 새 출발 뒤 거래 1건.
   (A) ?v162=0 이월 판정 = 6건(retired·holding NVDA·holding TSLA·AMD·META·손 TSLA) = 사용자 증상 재현, 켜면 = TSLA 2건만.
   (B) ?v162=0 으로 새 출발 → 이월 6건 따라옴 → v162 켜고 다시 열면 잘못된 이월 4건이 보관함으로(삭제 없음: 활성∪보관함에 7건 모두, 보관함 사본 메모 그대로, 보관함 v162Moved 기록),
       무덤 v162 표시 4건, 새 출발 carry 목록 2건, 토스트. 다시 열어도 그대로(두 번 옮기지 않음).
   (C) 다음 새 출발(켜짐) 이월 = TSLA 2건만. HL 일지는 v126OpenAt 그대로(v162 안 감쌈). */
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
const seed=async()=>{const now=Date.now(),H=36e5,D=864e5;
 const ev=(id,ts,sh,px)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0,seq:ts/1000};};
 const day=ts=>new Date(ts).toISOString().slice(0,10);
 const bk=(id,kind,sym,q,ts)=>({schema:5,market:'US',currency:'USD',direction:'long',setup:'키움 자동기록',trigger:'미분류',review:'',entryNote:'',images:[],plans:{},id,name:sym,date:day(ts),time:'',entries:[],fills:[],funding:[],initialRisk:null,issues:[],oneLine:'메모 '+sym,
   sync:{source:'kiwoom',account:'QA',tradeKey:id,journalKind:kind,feeComplete:true,broker:{symbol:sym,quantity:String(q),averagePrice:'100',averageBuyPrice:'100',reportedNet:'1.5',commission:'0.1',tax:'0',reportedPnl:'0'},asOf:now}});
 const man=(id,sym,qin,qout,ts)=>({schema:5,market:'US',currency:'USD',id,at:ts,name:sym,direction:'long',date:day(ts),stop:90,initialRisk:10,riskR:1,setup:'미분류',process:'unreviewed',review:'',violations:[],
   entries:[ev(id+'e',ts,qin,100)],fills:qout?[ev(id+'x',ts+H,qout,101)]:[],funding:[],images:[],oneLine:'손 '+sym});
 const t0=now-10*D;
 state.trades=[bk('kj:QA:holding::AAPL#r','retired','AAPL',3,t0),bk('kj:QA:holding::NVDA','holding','NVDA',4,t0),bk('kj:QA:holding::TSLA','holding','TSLA',5,t0),bk('kj:QA:day:'+day(t0)+':MSFT','day','MSFT',2,t0),
  man('amd','AMD',10,5,t0+H),man('meta','META',10,9.9999995,t0+2*H),man('tsla','TSLA',4,2,t0+3*H),man('post','INTC',1,0,now-H)].map(normaliseTrade);
 state.sync={...(state.sync||{}),kiwoomBroker:{account:'QA',holdings:{asOf:now,positions:[{symbol:'TSLA',quantity:'5',averagePrice:'200',reportedPnl:'0'}],summary:{}},days:{},lastSync:now}};
 Object.assign(state.settings,{account:10000});await persist();renderAll();return state.trades.length;};
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const c=await browser.newContext({viewport:{width:1440,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',acceptDownloads:true});await c.addInitScript(init,0);
 const ready=async p=>{await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(400);};
 const open=async(q,name)=>{const p=await c.newPage();p.on('pageerror',e=>R.errors.push(name+' '+e.message));p.on('dialog',d=>d.accept());p.on('download',d=>d.cancel().catch(()=>{}));await p.goto(base+q);await ready(p);return p;};
 const plan=p=>p.evaluate(()=>{const P=v126Plan(Date.now()-5*864e5);return P.carry.map(t=>t.id).sort();});
 const ids=['amd','kj:QA:holding::AAPL#r','kj:QA:holding::NVDA','kj:QA:holding::TSLA','kj:QA:day:X:MSFT','meta','tsla'];
 /* (A) 판정 */
 let p=await open('?journal=us&v162=0','off');R.n=await p.evaluate(seed);R.offOn=await p.evaluate(()=>!!window.V162on);R.offCarry=await plan(p);await p.close();
 p=await open('?journal=us','on');R.on=await p.evaluate(()=>!!window.V162on);R.onCarry=await plan(p);
 R.why=await p.evaluate(()=>Object.fromEntries(state.trades.map(t=>[t.id,v162Open(t,state).why])));await p.close();
 /* (B) 꺼진 상태로 새 출발 → 6건 이월 재현 */
 p=await open('?journal=us&v162=0','off2');R.startOff=await p.evaluate(async()=>{const ok=await v126Start(Date.now()-5*864e5);return {ok,carry:state.trades.filter(t=>t.v126Carry).map(t=>t.id).sort(),active:state.trades.length,arc:v126ArcN(state.v126Archive)};});await p.close();
 p=await open('?journal=us','fix');await p.waitForTimeout(4500);
 const snap=()=>p.evaluate(()=>{const A=state.v126Archive,c=v126Cfg(state);const act=state.trades.map(t=>String(t.id)),arc=((A&&A.state&&A.state.trades)||[]).map(t=>String(t.id));
  return {active:act.sort(),carry:state.trades.filter(t=>t.v126Carry).map(t=>t.id).sort(),cfgCarry:(c.carry||[]).slice().sort(),arcN:arc.length,moved:((A&&A.state&&A.state.trades)||[]).filter(t=>t.v162Moved).map(t=>t.id).sort(),
   graves:(state.graveyard||[]).filter(g=>g.v162).map(g=>g.id).sort(),all7:['amd','kj:QA:holding::AAPL#r','kj:QA:holding::NVDA','kj:QA:holding::TSLA','meta','tsla'].every(id=>act.includes(id)||arc.includes(id)),
   memo:((A&&A.state&&A.state.trades)||[]).filter(t=>(A.v162Moved||[]).some(m=>m.id===String(t.id))).map(t=>t.oneLine).sort() /* 옮긴 거래 보관함 사본에 메모 그대로 */,st:V162.st.moved,toast:(document.getElementById('toast')||{}).textContent||'',v162Log:(A.v162Moved||[]).length};});
 R.fix=await snap();await p.close();
 p=await open('?journal=us','again');await p.waitForTimeout(4000);R.again=await snap();
 /* (C) 다음 새 출발(켜짐) */
 R.next=await p.evaluate(async()=>{const ok=await v126Start(Date.now()-60e3);return {ok,carry:state.trades.filter(t=>t.v126Carry).map(t=>t.id).sort()};});await p.close();
 p=await open('?journal=hyperliquid','hl');R.hl=await p.evaluate(()=>({on:!!window.V162on,wrapped:/v162/.test(String(v126OpenAt))}));await p.close();
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

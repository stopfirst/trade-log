/* v148 QA — 청산한 HL 거래 [롱/숏 손익비] = HL 주문 이력(historicalOrders)의 최초 손절로 'HL 최초 SL 고정' 상자. 모의 데이터만(가짜 주소 0x1111…/0x2222…, 가짜 봉·체결·주문).
   장면(각각 새 브라우저 창, 1440 + 390 hist):
    hist = 메인 주소, 손절 0.0440(첫 진입 직후) → 0.0446(옮김) → 청산. 최초 0.0440 고정 상자·토스트 '1번 옮김, 마지막 0.0446'·현재 스탑/최초 손절/1R 안 바뀜·같은 거래 다시 누르면 네트워크 0(캐시)
    be = 본절 손절만 → 고정 없는 상자(v145) · none = 그 코인 손절 없음 → v60 상자 + 이유 토스트 · out = 이력 2000건이 첫 진입 뒤부터 → 이유 '2000건'
    err = HL 500 → '조회 실패' · sub = 탄창 하위계정 거래 → 하위계정 주소로 조회 · scalp = Scalping 하위계정 → 조회 안 함
    xyz = HIP-3 xyz:XYZ100 숏(손절 B, 진입 위) → 고정 상자 · off = ?v148=0 → 이력 조회 없음(v147 동작) */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});window.__ho=[];
 window.fetch=async(u,o={})=>{u=String(u);if(u.startsWith('https://api.hyperliquid.xyz')){const b=JSON.parse(o.body||'{}');
  if(b.type==='candleSnapshot'){const iv={'1m':6e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'4h':144e5,'1d':864e5,'1w':6048e5}[b.req.interval]||9e5;const out=[];const base=window.__base||0.0450;let p=base;
   for(let t=Math.floor(b.req.startTime/iv)*iv,i=0;t<=b.req.endTime&&i<5000;t+=iv,i++){const c=base*(1+Math.sin(i/3.1)*0.012);out.push({t,o:String(p),c:String(c),h:String(Math.max(p,c)*1.002),l:String(Math.min(p,c)*0.998)});p=c;}return J(out);}
  if(b.type==='historicalOrders'){window.__ho.push(b.user);await new Promise(r=>setTimeout(r,200));if(window.__hoErr)return J({error:'x'},500);return J((window.__hist||{})[b.user]||[]);}
  if(b.type==='frontendOpenOrders')return J([]);
  return J([]);}
  return J({message:'not found'},404);};};
const seed=(o)=>{
 const T0=Date.now()-6*3600e3;window.__T0=T0;
 const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.1,seq:ts/1000,fillId:fill,sourceKey:'hyperliquid:abc:'+(o.tag?o.tag+':':'')+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'};};
 const px=o.px;
 const t=normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'tr',at:T0,name:o.coin,direction:o.short?'short':'long',date:new Date(T0).toISOString().slice(0,10),stop:o.stop??null,stop0:o.stop0??null,initialRisk:o.ir??null,riskR:1,setup:'미분류',leverage:3,marginMode:'isolated',process:'unreviewed',review:'',violations:[],
  entries:[ev('e0',T0,20000,px,'1'),ev('e1',T0+60e3,10000,px,'2')],fills:[ev('f0',T0+2*3600e3,30000,o.short?px*0.98:px*1.02,'3')],funding:[],images:[]});
 if(o.sub)t.sync={...(t.sync||{}),v123Sub:o.sub};
 Object.assign(state.settings,{account:5000});state.trades=[t];
 hlcStatus={...(hlcStatus||{}),address:'0x'+'1'.repeat(40)};v23Pos={at:Date.now(),addr:hlcStatus.address,positions:[]};v32St=null;v32Last=0;
 setPage('dashboard');renderAll();
};
/* 주문 이력 만들기(최신이 먼저) */
const mkHist=(sc)=>{const T0=window.__T0,R=[];const row=(o,status,st)=>R.push({order:{coin:o.coin,side:o.side,limitPx:'0',sz:'0.0',oid:o.oid,timestamp:o.ts,triggerCondition:'x',isTrigger:o.trig!==false,triggerPx:String(o.trig===false?0:o.px),children:o.children||[],isPositionTpsl:true,reduceOnly:true,orderType:o.type||'Stop Market',origSz:'0.0',tif:null,cloid:null},status,statusTimestamp:st});
 const C='kLUNC';
 if(sc==='hist'||sc==='sub'){
  row({coin:C,side:'A',oid:11,ts:T0+20e3,px:0.0440},'open',T0+20e3);row({coin:C,side:'A',oid:11,ts:T0+20e3,px:0.0440},'canceled',T0+3600e3);
  row({coin:C,side:'A',oid:12,ts:T0+3600e3,px:0.0446},'open',T0+3600e3);row({coin:C,side:'A',oid:12,ts:T0+3600e3,px:0.0446},'triggered',T0+2*3600e3);
  row({coin:C,side:'A',oid:12,ts:T0+2*3600e3,trig:false},'filled',T0+2*3600e3);
  row({coin:C,side:'A',oid:13,ts:T0+30e3,px:0.0470,type:'Take Profit Market'},'open',T0+30e3);
  row({coin:'BTC',side:'A',oid:14,ts:T0+30e3,px:90000},'open',T0+30e3);
  row({coin:C,side:'A',oid:9,ts:T0-86400e3,px:0.0400},'open',T0-86400e3);row({coin:C,side:'A',oid:9,ts:T0-86400e3,px:0.0400},'reduceOnlyCanceled',T0-86000e3);}
 if(sc==='be'){row({coin:C,side:'A',oid:21,ts:T0+20e3,px:0.04479},'open',T0+20e3);row({coin:C,side:'A',oid:21,ts:T0+20e3,px:0.04479},'canceled',T0+2*3600e3);}
 if(sc==='none'){row({coin:'ETH',side:'A',oid:31,ts:T0+20e3,px:3000},'open',T0+20e3);}
 if(sc==='out'){for(let i=0;i<2000;i++)row({coin:'ETH',side:'B',oid:1000+i,ts:T0+3*3600e3+i*1000,px:3000},'open',T0+3*3600e3+i*1000);}
 if(sc==='xyz'){row({coin:'xyz:XYZ100',side:'B',oid:41,ts:T0+5e3,px:25600},'open',T0+5e3);row({coin:'xyz:XYZ100',side:'B',oid:41,ts:T0+5e3,px:25600},'triggered',T0+2*3600e3);}
 return R.sort((a,b)=>b.statusTimestamp-a.statusTimestamp);};
async function scene(browser,URL0,sc,W){
 const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);const page=await ctx.newPage();
 const r={errors:[]};page.on('pageerror',e=>r.errors.push(e.message));
 await page.goto(URL0+'?journal=hyperliquid'+(sc==='off'?'&v148=0':''));await page.waitForTimeout(1800);
 const SUB='0x'+'2'.repeat(40),SCALP='0x5ca1000000000000000000000000000000005ca1';
 const o=sc==='xyz'?{coin:'xyz:XYZ100',px:25000,short:true}:{coin:'kLUNC',px:0.04479,stop:0.0446,stop0:sc==='hist'?0.0442:null,ir:sc==='hist'?33:null};
 if(sc==='sub')Object.assign(o,{sub:SUB,tag:'sub22222222'});if(sc==='scalp')Object.assign(o,{sub:SCALP});
 await page.evaluate(b=>{window.__base=b;},sc==='xyz'?25000:0.0450);
 await page.evaluate(seed,o);await page.waitForTimeout(150);await page.evaluate('window.mkHist='+mkHist.toString());
 if(sc==='scalp')await page.evaluate(a=>{V123_SCALP_FP.push(v123Sha(a));},SCALP); /* 보안 L1: 가짜 주소를 Scalping 지문으로(실제 주소는 저장소에 없음) */
 await page.evaluate(([sc,SUB])=>{const h=mkHist(sc==='off'||sc==='err'||sc==='scalp'?'hist':sc==='sub'?'sub':sc);window.__hist=sc==='sub'?{[SUB]:h,['0x'+'1'.repeat(40)]:[]}:{['0x'+'1'.repeat(40)]:h};window.__hoErr=sc==='err';},[sc,SUB].map(x=>x)).catch(async e=>{r.errors.push('hist '+e.message);});
 await page.evaluate(()=>openTrade('tr','manage'));await page.waitForTimeout(1300);
 await page.evaluate(()=>{const b=[...document.querySelectorAll('#v37Chart button')].find(x=>x.textContent.trim()==='15분');if(b)b.click();});await page.waitForTimeout(1000);
 await page.evaluate(()=>document.querySelector('#v37Chart').scrollIntoView());
 await page.evaluate(()=>{window.__toasts=[];const o=window.toast;window.toast=function(m){const r=o.apply(this,arguments);try{const el=document.getElementById('toast');window.__tv=(window.__tv||[]);window.__tv.push(el.parentElement.id||el.parentElement.tagName);}catch(e){}window.__toasts.push(String(m));return r;};});
 const btn=o.short?'[data-v40mode="rrs"]':'[data-v40mode="rrl"]';
 const press=async()=>{if(W>600){const q=await (await page.$(btn)).boundingBox();await page.mouse.click(q.x+q.width/2,q.y+q.height/2);}else await page.evaluate(s=>document.querySelector(s).click(),btn);await page.waitForTimeout(1800);};
 r.pre=await page.evaluate(()=>{const t=state.trades[0];return {done:calcTrade(t).done,open:calcTrade(t).openQty??null,stop:t.stop,stop0:t.stop0??null,ir:t.initialRisk??null,rp:JSON.stringify(t.riskPlan||null)};});
 await press();
 r.post=await page.evaluate(()=>{const t=state.trades[0];return {stop:t.stop,stop0:t.stop0??null,ir:t.initialRisk??null,rp:JSON.stringify(t.riskPlan||null),bh:(t.basisHistory||[]).map(x=>x.reason+':'+x.stop0),sh:(t.stopHistory||[]).map(x=>x.src+':'+x.to),src0:t.stop0Src||null};});
 const snap=()=>page.evaluate(()=>{const t=state.trades[0];const rr=(t.chartNotes||[]).filter(x=>x.kind==='rr');return {mode:V40.mode,n:rr.length,lock:rr.map(x=>!!x.slLock),hist:rr.map(x=>!!x.v148),sl:rr.map(x=>x.sl),px:rr.map(x=>x.px),tp:rr.map(x=>x.tp),
   lab:[...document.querySelectorAll('#v37Chart .v69-lk')].map(e=>e.textContent),dom:document.querySelectorAll('#v37Chart .v43-rr').length,
   stop:t.stop,stop0:t.stop0??null,ir:t.initialRisk??null,toasts:window.__toasts.slice(),tv:(window.__tv||[]).slice(),ho:window.__ho.slice(),
   dbg:typeof v148Debug==='function'?v148Debug():null,docScroll:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
 Object.assign(r,await snap());
 if(sc==='sub')r.tagAddr=await page.evaluate(()=>{const keep=V123.list;V123.list=[{addr:'0x'+'3'.repeat(40),name:'탄창'}];try{const a=v148Addr({entries:[{sourceKey:'hyperliquid:abc:sub33333333:9'}],fills:[]}),b=v148Addr({entries:[{sourceKey:'hyperliquid:abc:sub44444444:9'}],fills:[]});return [a.addr,a.src,b.addr,b.src];}finally{V123.list=keep;}});
 await page.locator('#v37Chart').screenshot({path:outDir+'/'+sc+'-'+W+'.png'}).catch(e=>{r.shotErr=String(e.message||e);});
 if(sc==='hist'&&W>600){ /* 상자 지우고 다시 누르기 → 캐시(네트워크 0) */
  await page.evaluate(async()=>{const t=state.trades[0];await v40Save(t,l=>l.filter(x=>x.kind!=='rr'),'');window.__toasts=[];});await page.waitForTimeout(600);
  await press();r.again=await snap();}
 await ctx.close();return r;}
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const rep={};for(const sc of ['hist','be','none','out','err','sub','scalp','xyz','off'])rep[sc]=await scene(browser,URL0,sc,1440);rep.hist390=await scene(browser,URL0,'hist',390);
 console.log(JSON.stringify(rep));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

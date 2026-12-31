/* v145 QA — 거래 상세 차트 [롱 손익비] 무반응(사용자 보고 2026-11-29, kLUNC 롱·HL 본절 SL) 수정 확인. 모의 데이터만(가짜 주소 0x1111…, 가짜 봉·체결).
   장면(각각 새 브라우저 창): be = HL 스탑이 평균 진입가와 같음(본절) + 확대 상태 → 고정 없는 상자·현재 스탑 HL 값 유지·토스트가 상세 창 위에 보임
   lock = HL 스탑이 진입 아래 → 예전처럼 HL SL 고정 상자 · none = 스탑 없음(주소 없음) + 확대 → v60 자동 상자
   app = 주소 없음, 앱 현재 스탑 = 진입가(본절) → 상자(스탑 안 덮어씀) · silent = 생성 함수가 아무것도 안 함 → 이유 토스트
   off = ?v145=0 → v144 동작(본절이면 상자 없음, 토스트 body). 1440 전부 + 390 be. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u);if(u.startsWith('https://api.hyperliquid.xyz')){const b=JSON.parse(o.body||'{}');
  if(b.type==='candleSnapshot'){const iv={'1m':6e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'4h':144e5,'1d':864e5,'1w':6048e5}[b.req.interval]||9e5;const out=[];let p=0.0450;
   for(let t=Math.floor(b.req.startTime/iv)*iv,i=0;t<=b.req.endTime&&i<5000;t+=iv,i++){const c=p*(1+Math.sin(i/3.1)*0.004);out.push({t,o:String(p),c:String(c),h:String(Math.max(p,c)*1.002),l:String(Math.min(p,c)*0.998)});p=c;}return J(out);}
  if(b.type==='frontendOpenOrders'){await new Promise(r=>setTimeout(r,300));return J(window.__oo||[]);}
  return J([]);}
  return J({message:'not found'},404);};};
const seed=(stop)=>{
 const T0=Date.now()-6*3600e3;
 const ev=(id,ts,sh,px,fill)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:sh,price:px,fee:0.1,seq:ts/1000,fillId:fill,sourceKey:'hyperliquid:abc:'+fill,planKey:'other',planned:'',actual:'',compliance:'unreviewed'};};
 const t=normaliseTrade({schema:5,currency:CURRENCY,market:MARKET,id:'kl',at:T0,name:'kLUNC',direction:'long',date:new Date(T0).toISOString().slice(0,10),stop:stop??null,stop0:null,initialRisk:null,riskR:1,setup:'미분류',leverage:3,marginMode:'isolated',process:'unreviewed',review:'',violations:[],
  entries:[ev('e0',T0,20000,0.04479,'1'),ev('e1',T0+60e3,20000,0.04479,'2'),ev('e2',T0+120e3,23134,0.04479,'3')],fills:[],funding:[],images:[]});
 Object.assign(state.settings,{account:5000});state.trades=[t];setPage('dashboard');renderAll();
};
async function scene(browser,URL0,sc,W){
 const ctx=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init);const page=await ctx.newPage();
 const r={errors:[]};page.on('pageerror',e=>r.errors.push(e.message));
 await page.goto(URL0+'?journal=hyperliquid'+(sc==='off'?'&v145=0':''));await page.waitForTimeout(1800);
 await page.evaluate(seed,sc==='app'?0.04479:null);await page.waitForTimeout(150);
 await page.evaluate(()=>openTrade('kl','manage'));await page.waitForTimeout(1300);
 await page.evaluate(()=>{const b=[...document.querySelectorAll('#v37Chart button')].find(x=>x.textContent.trim()==='15분');if(b)b.click();});await page.waitForTimeout(1000);
 await page.evaluate(()=>document.querySelector('#v37Chart').scrollIntoView());
 if(['be','lock','off'].includes(sc))await page.evaluate(sc=>{hlcStatus={...(hlcStatus||{}),address:'0x'+'1'.repeat(40)};v23Pos={at:Date.now(),addr:hlcStatus.address,positions:[{coin:'kLUNC',side:'long',size:63134,entry:0.044785,mark:0.04604}]};v32St=null;v32Last=0;
  window.__oo=[{coin:'kLUNC',side:'A',isTrigger:true,triggerPx:sc==='lock'?'0.0440':'0.044785',sz:'0.0',origSz:'0.0',orderType:'Stop Market',reduceOnly:true,isPositionTpsl:true,oid:9,timestamp:Date.now()}];},sc);
 if(['be','none','off'].includes(sc)&&W>600){const svg=await page.$('#v37Chart svg.v37-svg');const b=await svg.boundingBox();await page.mouse.move(b.x+b.width*0.6,b.y+b.height/2);for(let i=0;i<5;i++){await page.mouse.wheel(0,-200);await page.waitForTimeout(120);}await page.waitForTimeout(700);
  r.zoomed=await page.evaluate(()=>[...document.querySelectorAll('#v37Chart button')].some(b=>b.textContent.includes('원래대로')));}
 if(sc==='silent')await page.evaluate(()=>{v69Auto=async()=>null;v60Auto=async()=>true;});
 await page.evaluate(()=>{window.__toasts=[];const o=window.toast;window.toast=function(m){const r=o.apply(this,arguments);try{const el=document.getElementById('toast');const q=el.getBoundingClientRect();const pe=el.style.pointerEvents;el.style.pointerEvents='auto'/* v201: 토스트 pointer-events:none — 맨 위 보임만 확인 */;const h=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);el.style.pointerEvents=pe;window.__tv=(window.__tv||[]);window.__tv.push((el.parentElement.id||el.parentElement.tagName)+':'+(!!(h&&(h===el||el.contains(h))))+':'+(q.bottom<=innerHeight&&q.top>=0));}catch(e){window.__tv.push('x:'+e.message);}window.__toasts.push(String(m));return r;};});
 if(W>600){const q=await (await page.$('[data-v40mode="rrl"]')).boundingBox();await page.mouse.click(q.x+q.width/2,q.y+q.height/2);}else await page.evaluate(()=>document.querySelector('[data-v40mode="rrl"]').click());
 await page.waitForTimeout(1600);
 Object.assign(r,await page.evaluate(()=>{const t=state.trades[0];const rr=(t.chartNotes||[]).filter(x=>x.kind==='rr');return {mode:V40.mode,n:rr.length,lock:rr.map(x=>!!x.slLock),below:rr.map(x=>x.sl<x.px&&x.tp>x.px),gap:rr.map(x=>x.px-x.sl>0.00005),px:rr.map(x=>x.px),dom:document.querySelectorAll('#v37Chart .v43-rr').length,
   stop:t.stop,toasts:window.__toasts,tv:window.__tv||[],
   dbg:typeof v145Debug==='function'?v145Debug():null,docScroll:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};}));
 await page.locator('#v37Chart').screenshot({path:outDir+'/'+sc+'-'+W+'.png'}).catch(e=>{r.shotErr=String(e.message||e);});
 await ctx.close();return r;}
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--font-render-hinting=none']});const URL0='http://127.0.0.1:'+srv.address().port+'/';
 const rep={};for(const sc of ['be','lock','none','app','silent','off'])rep[sc]=await scene(browser,URL0,sc,1440);rep.be390=await scene(browser,URL0,'be',390);
 console.log(JSON.stringify(rep));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

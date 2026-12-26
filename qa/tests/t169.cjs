/* v169 QA — 미국 주식 키움 STOP 주문(수집기 1.4.0 stopPrice) → 최초 손절이 비었을 때만 채움. 모의 데이터만(키움·Supabase 호출 없음), 시계 10-31 12:00 KST.
   NVDA 하루 거래: 매수 #101(평균 bp) 뒤 매도 STOP #105(bp−2, 접수) → 정정 #106(bp−1) → 첫 STOP bp−2 만 최초 손절, '키움 스탑' 표시, stop0Src kiwoom, 현재 스탑도 비었으면 같은 값.
   매수 #101 앞 STOP #099 는 무시, 손실 쪽 아닌(평균 위) STOP 무시, 거부 상태 무시.
   AAPL 보유: 다음 날 STOP → 채움. TSLA 직접 쓴 거래: 사용자가 넣은 최초 손절 유지(덮지 않음). AMD: STOP 없음 → 비어 있음.
   채운 뒤 사용자가 지우면 다시 안 채움. 새로고침 뒤 유지. v119 자동 칸. 360/390/412/1440 넘침 없음. ?v169=0 = 채우기 없음. HL 일지 영향 없음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const path=require('path');const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}let out;
   if(b.type==='perpDexs')out=[null];else if(b.type==='meta')out={universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]};
   else if(b.type==='metaAndAssetCtxs')out=[{universe:[{name:'ETH',szDecimals:4,maxLeverage:25}]},[{markPx:'2300'}]];
   else if(b.type==='spotMetaAndAssetCtxs')out=[{universe:[],tokens:[{name:'USDC',index:0,szDecimals:8}]},[]];
   else if(b.type==='candleSnapshot')out=[];else out=[];return J(out);}
  if(u.includes('.supabase.co/'))return J('[]');
  return J('{"message":"nf"}',404);};};
const seed=async()=>{
 const H=36e5,acct='0123456789abcdef',now=Date.now();const bp=100,sp=103,ap=50;
 const order=(sym,no,side,q,px,tm,day,ex={})=>({key:day+':'+sym+':'+no,orderDate:day,orderId:String(no).padStart(9,'0'),symbol:sym,side,currency:'USD',orderQuantity:String(q||5),reportedQuantity:String(q),reportedPrice:q?String(px):null,remaining:q?'0':'5',status:q?'체결':'접수',reportedTime:tm,granularity:'order_snapshot',fee:null,executionId:null,executionDate:null,timeZone:null,...ex});
 const row=(sym,q,buy,sell,net)=>({date:'2026-10-29',symbol:sym,currency:'USD',quantity:String(q),averageBuyPrice:String(buy),averageSellPrice:String(sell),reportedNet:String(net),commission:'0.1',tax:'0'});
 const r1=row('NVDA',2,bp,sp,'5.9'),r2=row('AMD',1,101,102,'0.9');
 const days={'2026-10-29':{asOf:now-30*H,orders:[
   order('NVDA',99,'매도',0,null,null,'2026-10-29',{stopPrice:'90',orderTime:'23:30:00'}),
   order('NVDA',101,'매수',2,bp,'23:41:00','2026-10-29'),
   order('NVDA',103,'매도',0,null,null,'2026-10-29',{stopPrice:'99.5',status:'거부',orderTime:'23:42:00'}),
   order('NVDA',104,'매도',0,null,null,'2026-10-29',{stopPrice:'101',orderTime:'23:42:30'}),
   order('NVDA',105,'매도',0,null,null,'2026-10-29',{stopPrice:'98',status:'정정',orderTime:'23:43:00'}),
   order('NVDA',106,'매도',0,null,null,'2026-10-29',{stopPrice:'99',status:'취소',orderTime:'23:55:00'}),
   order('NVDA',102,'매도',2,sp,'00:12:30','2026-10-29'),
   order('AMD',107,'매수',1,101,'23:50:00','2026-10-29'),order('AMD',108,'매도',1,102,'00:40:00','2026-10-29'),
   order('TSLA',109,'매도',0,null,null,'2026-10-29',{stopPrice:'95',orderTime:'23:10:00'})],
   realized:{rows:[r1,r2],reportedTotal:'6.8',currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date'}},
  '2026-10-30':{asOf:now-6*H,orders:[order('AAPL',201,'매수',3,ap,'22:35:00','2026-10-30')],realized:{rows:[],reportedTotal:'0',currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date'}},
  '2026-10-31':{asOf:now-H,orders:[order('AAPL',301,'매도',0,null,null,'2026-10-31',{stopPrice:'47.25',orderTime:'00:05:00'})],realized:{rows:[],reportedTotal:'0',currency:'USD',apiId:'ust21640',dateBasis:'broker_query_date'}}};
 state.sync={...(state.sync||{}),kiwoomBroker:{account:acct,version:1,days,holdings:{asOf:now-H,positions:[{symbol:'AAPL',currency:'USD',quantity:'3',averagePrice:String(ap),currentPrice:String(ap),reportedValue:'150',reportedPnl:'0'}],summary:{currency:'USD',reportedSecuritiesValue:'150'}},lastSync:now-H}};
 const bk=(id,kind,sym,date,broker)=>({schema:5,market:'US',currency:'USD',direction:'long',setup:'키움 자동기록',trigger:'미분류',review:'',entryNote:'',images:[],plans:{},id,name:sym,date,time:'',entries:[],fills:[],funding:[],initialRisk:null,issues:[],
   sync:{source:'kiwoom',account:acct,tradeKey:id,journalKind:kind,feeComplete:true,broker,asOf:now-H}});
 const man={schema:5,market:'US',currency:'USD',id:'man',at:Date.UTC(2026,9,29,14,5),name:'TSLA',direction:'long',date:'2026-10-29',stop:97,stop0:97,initialRisk:3,riskR:1,setup:'미분류',process:'unreviewed',review:'',violations:[],
   entries:[{id:'me',date:'2026-10-29',time:'10:05:00',shares:1,price:100,fee:0,seq:1}],fills:[{id:'mx',date:'2026-10-29',time:'11:20:00',shares:1,price:101,fee:0,seq:2}],funding:[],images:[]};
 state.trades=[bk('NV','day','NVDA','2026-10-29',r1),bk('AM','day','AMD','2026-10-29',r2),
  bk('AP','holding','AAPL','2026-10-31',{symbol:'AAPL',currency:'USD',quantity:'3',averagePrice:String(ap),currentPrice:String(ap),reportedValue:'150',reportedPnl:'0'}),man].map(normaliseTrade);
 Object.assign(state.settings,{account:10000});await persist();setPage('records');renderAll();return state.trades.length;};
const SNAP=()=>{const g=id=>{const t=state.trades.find(x=>x.id===id);return t?{stop0:t.stop0??null,stop:t.stop??null,src:t.stop0Src||null,kw:t.v169Stop?[t.v169Stop.px,t.v169Stop.orderId,t.v169Stop.orderDate]:null}:null;};return {NV:g('NV'),AP:g('AP'),man:g('man'),AM:g('AM')};};
const over=()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});const base='http://127.0.0.1:'+srv.address().port+'/';const R={errors:[]};
 const run=async(W,q)=>{const r={};const c=await browser.newContext({viewport:{width:W,height:900},bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul',...(W<500?{isMobile:true,hasTouch:true}:{})});await c.addInitScript(init);
  const p=await c.newPage();p.on('pageerror',e=>R.errors.push(W+q+' '+e.message));p.on('dialog',d=>{R.errors.push('dialog');d.dismiss();});
  await p.goto(base+'?journal=us'+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(600);
  await p.evaluate(seed);await p.waitForTimeout(3500);
  r.a=await p.evaluate(SNAP);
  r.auto=await p.evaluate(()=>{const t=state.trades.find(x=>x.id==='NV');return typeof v119AutoStop0==='function'&&t&&t.stop0Src==='kiwoom'?v119AutoStop0(t,t.stop0):null;});
  r.det=await p.evaluate(async()=>{openTrade('NV');await new Promise(r=>setTimeout(r,500));const el=document.querySelector('#detailSubtitle .v169-kw');const o={chip:el?el.textContent:null};
   o.dlgOver=(()=>{const d=$('tradeDialog');return d.scrollWidth>d.clientWidth+1;})();$('tradeDialog').close();
   openTrade('man');await new Promise(r=>setTimeout(r,300));o.manChip=!!document.querySelector('#detailSubtitle .v169-kw');$('tradeDialog').close();return o;});
  r.over=await p.evaluate(over);
  if(!q){await p.evaluate(()=>{const t=state.trades.find(x=>x.id==='NV');openTrade('NV');});await p.waitForTimeout(400);await p.screenshot({path:path.join(outDir,'detail-'+W+'.png')}).catch(e=>{r.shotErr=String(e);});await p.evaluate(()=>$('tradeDialog').close());
   /* 사용자가 최초 손절을 지움 → 다시 안 채움 */
   r.clear=await p.evaluate(async()=>{const t=state.trades.find(x=>x.id==='NV');t.stop0=null;delete t.stop0Src;touch(t);await persist();V169.key='';await v169Scan('qa');openTrade('NV');await new Promise(r=>setTimeout(r,400));const o={stop0:state.trades.find(x=>x.id==='NV').stop0??null,chip:!!document.querySelector('#detailSubtitle .v169-kw')};$('tradeDialog').close();return o;});
   await p.reload();await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await p.waitForTimeout(2500);r.reload=await p.evaluate(SNAP);r.dbg=await p.evaluate(()=>v169Debug('AP'));}
  await c.close();return r;};
 R.w1440=await run(1440,'');R.w390=await run(390,'');R.w360=await run(360,'');R.w412=await run(412,'');R.off=await run(390,'&v169=0');
 {const c=await browser.newContext({viewport:{width:390,height:900},bypassCSP:true});await c.addInitScript(init);const p=await c.newPage();p.on('pageerror',e=>R.errors.push('hl '+e.message));
  await p.goto(base+'?journal=hyperliquid');await p.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});R.hl=await p.evaluate(()=>({on:V169.on,find:v169Find({name:'NVDA',entries:[]}),scan:V169.n.scan}));await c.close();}
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

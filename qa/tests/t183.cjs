/* v182 QA — '총 보유 포지션 · 계좌 위험' = 합산(1R 합산 기준과 같은 분모). 모의 데이터만(가짜 포지션·요약·환율), 외부 연결 없음.
   HL 일지: 계좌 10,000 · BTC 롱 0.1 @100,000 HL 스탑 98,000(−$200) · ETH 숏 스탑 없음(제외)
   다른 일지 요약(이 기기 'tj-v174-sum:*'): 미국 계좌 $5,000 · heat AAPL −$100 / 국내 계좌 ₩1,400,000 · heat 칸 없는 예전 요약 open 삼성전자 risk ₩70,000
   환율 1,400 → 분모 = 10,000 + 5,000 + 1,000 = $16,000, 분자 = 200 + 100 + 50 = $350 → 2.19% / 6% · HL만 2.00%
   (A) 카드 값·배지·목록 순서·주의선 5%·HL만 줄·바닥 설명 · 1440/390 넘침 없음
   (B) 진입 전 점검·위젯 v35OpenNow = 합산 · 내 요약 heat 칸(HL v34 모델 결과)
   (D) 미국 주식 일지(포지션 0, 계좌 $5,000): HL 요약 heat(−$200, ETH 제외) + 국내 −$50 → 같은 분모 $16,000 · 250/16,000 = 1.56%(미국은 이 일지 실제 값 0) · 카드가 숨지 않음
   (C) ?v182=0 · 1R 합산 끔 · 다른 일지 요약 없음 → 예전 HL 카드(#v34Pct, HL 계좌 기준) */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),path=require('path'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=()=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1400]}]});
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}if(b.type==='perpDexs')return J('[null]');if(b.type==='meta')return J('{"universe":[]}');if(b.type==='metaAndAssetCtxs')return J('[{"universe":[]},[]]');
   if(b.type==='spotMetaAndAssetCtxs')return J('[{"universe":[],"tokens":[{"name":"USDC","index":0,"szDecimals":8}]},[]]');return J('[]');}
  if(u.includes('.supabase.co/'))return J('[]');return J('{"message":"nf"}',404);};
 const mode=sessionStorage.getItem('qa-mode')||'on',now=Date.now();
 localStorage.setItem('tj-v175-fx',JSON.stringify({rate:1400,at:now,src:'qa'}));
 if(mode==='pooloff')localStorage.setItem('tj-v175-pool',JSON.stringify({on:false,lighter:false}));
 if(mode!=='nodigest'){
  localStorage.setItem('tj-v174-sum:US',JSON.stringify({v:1,scope:'US',label:'미국 주식',cur:'USD',at:now-120e3,acct:5000,days:{},rd:{},lim:[],open:[{n:'AAPL',s:'long',q:10,avg:190,risk:100}],openN:1,recent:[],
   heat:{v:1,mode:'journal',cur:'USD',amount:100,excl:0,n:1,at:now-120e3,rows:[{n:'AAPL',s:'long',stop:180,loss:100,src:'journal',excl:false}]}}));
  if(mode==='us')localStorage.setItem('tj-v174-sum:HL',JSON.stringify({v:1,scope:'HL',label:'Hyperliquid',cur:'USDC',at:now-60e3,acct:10000,days:{},rd:{},lim:[],open:[],openN:2,recent:[],
   heat:{v:1,mode:'hl',cur:'USDC',amount:200,excl:1,n:2,at:now-60e3,rows:[{n:'BTC',s:'long',stop:98000,loss:200,src:'hl',excl:false},{n:'ETH',s:'short',stop:null,loss:null,src:'none',excl:true}]}}));
  localStorage.setItem('tj-v174-sum:NAMUH',JSON.stringify({v:1,scope:'NAMUH',label:'국내 주식',cur:'KRW',at:now-300e3,acct:1400000,days:{},rd:{},lim:[],open:[{n:'삼성전자',s:'long',q:10,avg:70000,risk:70000}],openN:1,recent:[]}));}
};
const stub=(us)=>{const now=Date.now();if(us){state.settings.account=5000;state.settings.openMax=6;state.trades=[];setPage('dashboard');renderAll();return;}state.settings.account=10000;state.settings.openMax=6;state.settings.riskMin=0.5;state.settings.riskMax=2;
 v32Positions=()=>[{coin:'BTC',side:'long',size:0.1,entry:100000,mark:101000},{coin:'ETH',side:'short',size:1,entry:3000,mark:2990}];
 v32Model=()=>({state:'ok',count:2,at:now,rows:[{coin:'BTC',status:'ok',legs:[{px:98000,qty:0.1}],uncovered:0},{coin:'ETH',status:'none',legs:[],uncovered:1}]});
 v32Kick=async()=>{};setPage('dashboard');renderAll();};
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});const R={errors:[]};const base='http://127.0.0.1:'+srv.address().port+'/';
 const run=async(W,q,mode)=>{const M=W<500;const ctx=await browser.newContext({viewport:{width:W,height:900},isMobile:M,hasTouch:M,bypassCSP:true,locale:'ko-KR',timezoneId:'Asia/Seoul'});
  await ctx.addInitScript(`sessionStorage.setItem('qa-mode',${JSON.stringify(mode)})`);await ctx.addInitScript(init);
  const page=await ctx.newPage();page.on('pageerror',e=>R.errors.push(W+q+mode+': '+e.message));await page.goto(base+(mode==='us'?'?journal=us':'?journal=hyperliquid')+q);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:30000});await page.waitForTimeout(500);
  await page.evaluate(stub,mode==='us');await page.waitForTimeout(800);await page.evaluate(()=>{renderDashboard();});await page.waitForTimeout(300);
  const o=await page.evaluate(()=>{const p=$('accountRiskDashboard');const v=e=>!!(e&&e.getClientRects().length&&getComputedStyle(e).display!=='none');if(p)p.scrollIntoView({block:'start'});
   const on=typeof window.v182Debug==='function'?v182Debug():null;
   return {ver:[APP_VER,document.querySelector('meta[data-v]').dataset.v],acct:Number(acctBasis()),d:on,
    old:!!(p&&p.querySelector('#v34Pct')),oldBasis:p&&p.querySelector('#v34Basis')?/HL 계좌 기준액/.test(p.querySelector('#v34Basis').textContent):false,
    basis:p&&p.querySelector('#v182Basis')?p.querySelector('#v182Basis').textContent:'',vis:!!(p&&v(p)),
    open:(()=>{const x=v35OpenNow();return x?{used:Math.round(x.used*1000)/1000,combined:!!x.combined,excl:x.excl}:null;})(),
    heat:(()=>{try{const h=v174Test.digest().heat;return h?{mode:h.mode,amount:h.amount,excl:h.excl,n:h.n,rows:h.rows.map(r=>r.n+':'+r.loss+':'+r.src)}:null;}catch(e){return 'err '+e.message;}})(),
    over:p?p.scrollWidth>p.clientWidth+1:null,doc:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};});
  await page.screenshot({path:path.join(outDir,'card-'+W+'-'+mode+(q?'-off':'')+'.png')}).catch(e=>{o.shotErr=String(e);});
  await ctx.close();return o;};
 R.w1440=await run(1440,'','on');R.w390=await run(390,'','on');R.off=await run(1440,'&v182=0','on');R.pooloff=await run(1440,'','pooloff');R.nodigest=await run(1440,'','nodigest');R.us=await run(1440,'','us');R.us390=await run(390,'','us');
 console.log(JSON.stringify(R));await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});

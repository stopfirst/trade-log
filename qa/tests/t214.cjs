/* v208-abort QA — '멈춘 작업 해제' 범위: 현물·잔고·HL 해제는 진행 중인 동기화(올리기)를 끊지 않음. 모의 클라우드(이 스크립트 node 메모리)·모의 HL만, 외부 연결 없음.
   올리기(journal_cas) 5초 지연 중에:
   (a) 진단 창 [잔고·현물 다시 받기] → 올리기 계속·성공(pushed) · 배너 없음 · 클라우드에 편집 반영 · v186 kill 0
   (b) 워치독 v114Watch(): 현물 1분+·잔고 1분+·HL 요청 45초+ 멈춤 → 그 작업만 해제 · 올리기 계속·성공 · 배너 없음
   (c) 동기화 범위 해제 v114Release('수동','sync') → 예전대로 끊음 · '클라우드 저장 실패 · 멈춘 동기화를 끊었어요(수동)'
   (d) 전체 해제 [멈춘 작업 풀기](범위 없음) → 예전대로 끊음
   (e) ?v208=0 → [잔고·현물 다시 받기]가 예전처럼 올리기를 끊음 */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const PRJ='https://abcdefghijklmnop.supabase.co';const C={rev:0,payload:null,delay:0,cas:0};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function cloud(req){const u=new URL(req.url),p=u.pathname,q=u.search;
 if(p==='/rest/v1/journal_cloud'){if(q.includes('payload'))return C.rev?[{revision:C.rev,payload:C.payload}]:[];return C.rev?[{revision:C.rev}]:[];}
 if(p==='/rest/v1/rpc/journal_cas'){if(C.delay)await sleep(C.delay);const b=req.body||{};if(b.p_expected_revision!==C.rev)return null;C.rev++;C.cas++;C.payload=b.p_payload;return C.rev;}return [];}
const init=()=>{const J=v=>new Response(JSON.stringify(v),{status:200,headers:{'Content-Type':'application/json'}});
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);if(u.includes('.supabase.co/')){let body;try{body=o.body?JSON.parse(o.body):undefined;}catch{}return J(await window.__cloud({url:u,body}));}
  if(u.startsWith('https://api.hyperliquid.xyz')){let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   switch(b.type){case 'perpDexs':return J([null]);case 'meta':return J({universe:[{name:'BTC',szDecimals:4,maxLeverage:25}]});case 'metaAndAssetCtxs':return J([{universe:[{name:'BTC',szDecimals:4,maxLeverage:25}]},[{markPx:'100'}]]);
    case 'spotMetaAndAssetCtxs':return J([{universe:[],tokens:[]},[]]);case 'clearinghouseState':return J({assetPositions:[],marginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},crossMarginSummary:{accountValue:'1000',totalNtlPos:'0',totalRawUsd:'1000',totalMarginUsed:'0'},withdrawable:'1000'});
    case 'spotClearinghouseState':return J({balances:[]});default:return J([]);}}
  return J([]);};};
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});const R=globalThis.__R={errors:[]};
 const run=async(k,mode,q='')=>{C.rev=0;C.payload=null;C.delay=0;C.cas=0;
  const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.exposeBinding('__cloud',(s,r)=>cloud(r));await ctx.addInitScript(init);
  const p=await ctx.newPage();p.on('pageerror',e=>R.errors.push(k+': '+e.message));p.on('dialog',d=>d.accept());
  await p.goto('http://127.0.0.1:'+srv.address().port+'/?journal=hyperliquid'+q);await p.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});
  await p.evaluate(async P=>{const D=Date.now()-864e5;const ev=(id,ts)=>{const d=new Date(ts).toISOString();return {id,date:d.slice(0,10),time:d.slice(11,19),timestamp:ts,shares:1,price:100,fee:0.1,seq:ts/1000};};
   state.trades=[normaliseTrade({schema:5,currency:CURRENCY,market:'HL',id:'gA',at:D,name:'BTC',direction:'long',date:new Date(D).toISOString().slice(0,10),stop:98,stop0:98,riskR:1,setup:'눌림',leverage:5,marginMode:'cross',process:'unreviewed',review:'',violations:[],entries:[ev('e',D)],fills:[ev('f',D+36e5)],funding:[],images:[]})];await persist();
   cloudConfig={url:P,key:'sb_publishable_'+'x'.repeat(20)};cloudSession={project:P,user:{id:'11111111-2222-3333-4444-555555555555',email:'qa@example.com'},access_token:'tok',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+36000};v110Paint();},PRJ);
  await p.evaluate(async()=>{for(let i=0;i<100&&V110.busy;i++)await new Promise(r=>setTimeout(r,100));clearTimeout(V110.kickT);});
  C.delay=5000;const cas0=C.cas;const k0=await p.evaluate(()=>V186.n.kill);
  await p.evaluate(async()=>{const t=state.trades[0];t.review='편집 '+Date.now();window.__rv=t.review;touch(t);await persist();window.__r=v110Sync('test',{force:true});});await p.waitForTimeout(1500);
  await p.evaluate(()=>{window.__seen=[];const f=()=>{try{const t=typeof v150FailWhy==='function'?v150FailWhy().replace(/<[^>]+>/g,''):'';if(t&&!window.__seen.includes(t))window.__seen.push(t);}catch{}};f();window.__seenT=setInterval(f,25);});
  const before=await p.evaluate(()=>({busy:V110.busy,stage:V186.run&&V186.run.stage}));
  if(mode==='button'){await p.evaluate(()=>{V57.busy=true;});await p.evaluate(()=>v114Open());await p.click('[data-v114-act="hl"]');}
  else if(mode==='watch')await p.evaluate(()=>{V57.busy=true;V114.since.spot=Date.now()-61000;hlbBusy=true;V114.since.bal=Date.now()-61000;
    window.__ac=new AbortController();V114.hl.set('qa-old',{at:Date.now()-46000,ac:window.__ac});v114Watch();});
  else if(mode==='sync')await p.evaluate(()=>v114Release('수동','sync'));
  else if(mode==='all'){await p.evaluate(()=>v114Open());await p.click('[data-v114-act="release"]');}
  await p.waitForTimeout(600);const mid=await p.evaluate(()=>({busy:V110.busy,spot:V57.busy,bal:!!hlbBusy,hlAbort:window.__ac?window.__ac.signal.aborted:null}));
  C.delay=0;const a=await p.evaluate(async()=>{const r=await window.__r;clearInterval(window.__seenT);return {r,seen:window.__seen.join(' / '),st:V110.st,err:V110.err,fail:(typeof v150FailWhy==='function'?v150FailWhy().replace(/<[^>]+>/g,''):''),
   kill:V186.n.kill,d:typeof v208Debug==='function'?v208Debug():null,fix:(V114.fixes||[]).slice(-6).map(x=>x&&(x.what||x.msg||JSON.stringify(x))),ver:[APP_VER,(document.querySelector('meta[name="theme-color"]')||{}).dataset.v],rv:window.__rv};});
  R[k]={before,mid,r:a.r,st:a.st,msg:a.err,fail:a.fail,seen:a.seen,kills:a.kill-k0,cas:C.cas-cas0,cloudReview:(()=>{const t=C.payload&&(C.payload.trades||[]).find(x=>x&&x.id==='gA');return t?t.review===a.rv:'none:'+(C.payload?Object.keys(C.payload).join(','):'');})(),ids:C.payload&&(C.payload.trades||[]).map(x=>x&&x.id),d:a.d,ver:a.ver};
  await ctx.close();};
 await run('a','button');await run('b','watch');await run('c','sync');await run('d','all');await run('e','button','&v208=0');
 console.log(JSON.stringify(R));await browser.close();srv.close();
})().catch(e=>{const R=globalThis.__R||{errors:[]};R.errors.push('fatal '+String(e&&e.message||e).slice(0,300));console.log(JSON.stringify(R));process.exit(0);});

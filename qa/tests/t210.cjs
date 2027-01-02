/* 보안 M2 QA(2027-01-02) — 용도별 수집 토큰 UI(kwt, token-scope1.sql): 미국(키움) 일지 키움 패널 아래 '용도별 토큰'.
   모의 Supabase(window.fetch 대체)만, 외부 연결 없음. 만들기 = sha256만 등록·토큰 한 번 표시(변수 이름 용도별), 예전 토큰 폐기, SQL 없음(404) 안내, ?kwt=0·국내 일지엔 없음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),crypto=require('crypto');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});const html=fs.readFileSync(htmlPath);
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html);}).listen(0);
const init=(mode)=>{const J=(t,s=200)=>new Response(typeof t==='string'?t:JSON.stringify(t),{status:s,headers:{'Content-Type':'application/json'}});
 const PRJ='https://qa0000000000000000.supabase.co';
 localStorage.setItem('tj:supabase-config-v1',JSON.stringify({url:PRJ,key:'sb_publishable_QAQAQAQAQAQAQAQAQAQA'}));localStorage.setItem('tj:v14-keep-login','1');
 localStorage.setItem('tj:supabase-session-v1',JSON.stringify({project:PRJ,access_token:'tokP',refresh_token:'rP',expires_at:Math.floor(Date.now()/1000)+86400,user:{id:'11111111-1111-1111-1111-111111111111',email:'qa@example.com'}}));
 const S={legacy:true,auth_ok:true,tokens:[]};const LOG=window.__kwtLog=[];
 window.fetch=async(u,o={})=>{u=String(u&&u.url||u);await new Promise(r=>setTimeout(r,10));
  if(u.startsWith('https://scanner.tradingview.com'))return J({totalCount:1,data:[{s:'FX_IDC:USDKRW',d:[1450]}]});
  if(u.startsWith('https://api.hyperliquid.xyz'))return J('[]');
  if(u.includes('.supabase.co/')){const p=decodeURIComponent(u.split('.supabase.co')[1]);let b={};try{b=JSON.parse(o.body||'{}');}catch{}
   const m=p.match(/^\/rest\/v1\/rpc\/(kw_token_[a-z_]+)/);
   if(m){LOG.push({fn:m[1],body:b});if(mode==='nosql')return J({code:'PGRST202',message:'Could not find the function public.'+m[1]},404);
    if(m[1]==='kw_token_register'){S.tokens=S.tokens.filter(t=>t.purpose!==b.p_purpose);S.tokens.push({purpose:b.p_purpose,scopes:[b.p_purpose],created_at:'2027-01-02T01:00:00Z',last_used_at:null});}
    if(m[1]==='kw_token_retire_legacy')S.legacy=false;return J(S);}
   if(p.startsWith('/rest/v1/rpc/kw_status'))return J({registered:true,created_at:'2026-12-01T00:00:00Z',snapshot_count:0});
   if(p.includes('/rpc/'))return J('null');return J('[]');}
  return J('{"message":"nf"}',404);};};
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});const OUT={errors:[],csp:[]};const port=srv.address().port;
 for(const [k,qs,mode] of [['us','?journal=us','ok'],['nosql','?journal=us','nosql'],['off','?journal=us&kwt=0','ok'],['kr','?journal=namuh','ok']]){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul'});await ctx.addInitScript(init,mode);const page=await ctx.newPage();
  page.on('pageerror',e=>OUT.errors.push(k+': '+e.message));page.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))OUT.csp.push(k+': '+m.text().slice(0,160));});
  page.on('dialog',d=>d.accept());
  try{await page.goto('http://127.0.0.1:'+port+'/'+qs);await page.waitForFunction(()=>window.journalReady===true,null,{timeout:45000});await page.waitForTimeout(2500);
   const R={ui:await page.evaluate(()=>!!document.getElementById('kwtPanel')),dbg:await page.evaluate(()=>typeof kwtDebug==='function'?kwtDebug().on:null)};
   if(R.ui){
    await page.evaluate(()=>{const d=document.getElementById('kwtPanel');d.open=true;});await page.waitForTimeout(600);
    R.info0=await page.evaluate(()=>document.getElementById('kwtInfo').textContent);R.retireShown=await page.evaluate(()=>!document.getElementById('kwtRetire').hidden);
    R.btns=await page.evaluate(()=>[...document.querySelectorAll('#kwtPanel button[data-kwt]')].map(b=>b.dataset.kwt));
    R.gen={};for(const p of ['alert','backup']){await page.evaluate(p=>document.querySelector('#kwtPanel button[data-kwt="'+p+'"]').click(),p);await page.waitForTimeout(700);
     const env=await page.evaluate(()=>document.getElementById('kwcEnv').value);const line=env.split('\n')[2]||'';const tok=line.split('=')[1]||'';
     const reg=await page.evaluate(p=>window.__kwtLog.filter(x=>x.fn==='kw_token_register'&&x.body.p_purpose===p).pop(),p);
     R.gen[p]={lines:env.split('\n').length,name:line.split('=')[0],tokOk:/^kwc_[A-Za-z0-9_-]{43}$/.test(tok),hashOk:!!reg&&reg.body.p_hash===crypto.createHash('sha256').update(tok).digest('hex'),rawSent:!!tok&&await page.evaluate(t=>JSON.stringify(window.__kwtLog).includes(t),tok),shown:await page.evaluate(()=>!document.getElementById('kwcSecret').hidden),say:await page.evaluate(()=>document.getElementById('kwcState').textContent)};}
    if(mode==='ok'){await page.evaluate(()=>document.getElementById('kwtRetire').click());await page.waitForTimeout(600);}
    R.dbg2=await page.evaluate(()=>kwtDebug());R.info1=await page.evaluate(()=>document.getElementById('kwtInfo').textContent);
    if(k==='us'){await page.evaluate(()=>{try{setPage('settings');}catch{}document.getElementById('kwtPanel').scrollIntoView({block:'center'});});await page.waitForTimeout(500);R.vis=await page.evaluate(()=>document.querySelector('#kwtPanel button[data-kwt]').checkVisibility());await page.screenshot({path:outDir+'/t210-us.png',fullPage:false});}}
   OUT[k]=R;}catch(e){OUT.errors.push(k+' '+e.message);}
  await ctx.close();}
 console.log(JSON.stringify(OUT));await browser.close();srv.close();})().catch(e=>{console.log(JSON.stringify({errors:['fatal '+e.message]}));process.exit(0);});

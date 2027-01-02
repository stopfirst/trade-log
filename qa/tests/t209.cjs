/* 보안 L2·L3 QA(2027-01-02) — 클릭재킹: 다른 출처 iframe 안에서는 일지(index.html)·전체(home.html)를 표시 안 함, 맨 위 창에서는 그대로.
   운영 CSP: localhost 없음, Supabase 는 프로젝트 하나(파일 바이트 기준). 모의만, 외부 연결 없음. */
const {chromium}=require('../lib/pw.cjs');const fs=require('fs'),http=require('http'),path=require('path');
const [,,htmlPath,outDir]=process.argv;fs.mkdirSync(outDir,{recursive:true});
const files={'/index.html':fs.readFileSync(htmlPath),'/home.html':fs.readFileSync(path.join(path.dirname(htmlPath),'home.html'))};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];
 if(u==='/frame')return r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}),r.end('<!doctype html><title>x</title><iframe id="f" width="800" height="600" src="'+decodeURIComponent(q.url.split('src=')[1]||'')+'"></iframe>');
 const b=files[u];if(!b){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(b);}).listen(0);
const csp=s=>{const m=String(s).match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);return m?m[1]:'';};
(async()=>{const browser=await chromium.launch({args:['--no-sandbox']});const OUT={errors:[],file:{}};const port=srv.address().port;
 for(const f of ['index','home']){const c=csp(files['/'+f+'.html']);
  OUT.file[f]={local:/localhost|127\.0\.0\.1/.test(c),wild:c.includes('*.supabase.co'),proj:(c.match(/https:\/\/[a-z0-9]+\.supabase\.co/g)||[]),ancestors:c.includes('frame-ancestors')};}
 for(const f of ['index','home']){const ctx=await browser.newContext({viewport:{width:1280,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul'});
  const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/'+f+'.html');await page.waitForTimeout(f==='index'?6000:1500);
   OUT[f+'Top']=await page.evaluate(()=>({disp:getComputedStyle(document.documentElement).display,h:document.body.getBoundingClientRect().height>200,ready:window.journalReady===true||!!document.querySelector('nav')}));
   OUT[f+'TopErr']=errs.filter(e=>/framed/.test(e)).length;
   await page.goto('http://localhost:'+port+'/frame?src='+encodeURIComponent('http://127.0.0.1:'+port+'/'+f+'.html'));await page.waitForTimeout(2500);
   const fr=page.frames().find(x=>x!==page.mainFrame());
   OUT[f+'Framed']=fr?await fr.evaluate(()=>({disp:getComputedStyle(document.documentElement).display,ready:window.journalReady===true})):null;
   OUT[f+'FramedErr']=errs.filter(e=>/framed/.test(e)).length;
   if(f==='index')await page.screenshot({path:outDir+'/t209-framed.png'});
  }catch(e){OUT.errors.push(f+' '+e.message);}
  await ctx.close();}
 console.log(JSON.stringify(OUT));await browser.close();srv.close();})().catch(e=>{console.log(JSON.stringify({errors:['fatal '+e.message]}));process.exit(0);});

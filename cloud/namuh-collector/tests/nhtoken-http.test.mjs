// 1.1.0: workerHttp(실제 소켓) — 로컬 https 목 서버(자체 서명, openssl 없으면 건너뜀). 외부 연결 없음.
// Worker 는 쿠키·Origin·Sec-Fetch-* 가 오면 403 → fetch(undici)가 붙이는 sec-fetch-mode 없이 CF 헤더만 가는지, 3xx 는 따라가지 않는지, 20초(여기선 짧게) 타임아웃.
import test from 'node:test';import assert from 'node:assert/strict';
import https from 'node:https';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';
import {workerHttp} from '../src/nhtoken.mjs';
let cert=null;try{const d=fs.mkdtempSync(path.join(os.tmpdir(),'nhc-tls-'));
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',path.join(d,'k.pem'),'-out',path.join(d,'c.pem'),'-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
 cert={key:fs.readFileSync(path.join(d,'k.pem')),cert:fs.readFileSync(path.join(d,'c.pem'))};}catch{}
test('workerHttp: 헤더 = CF 둘(+POST Content-Type·Length)·Host·Connection 만 · 3xx 안 따라감 · 타임아웃 · 연결 실패',{skip:!cert&&'openssl 없음'},async()=>{
 const seen=[];const srv=https.createServer(cert,(q,r)=>{seen.push({url:q.url,method:q.method,headers:q.headers});let b='';q.on('data',c=>b+=c);q.on('end',()=>{
  if(q.url==='/redir/api/kr/nhtoken'){r.writeHead(302,{location:'https://example.com/cdn-cgi/access/login'});return r.end();}
  if(q.url==='/slow/api/kr/nhtoken')return; // 응답 안 함
  r.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});r.end(JSON.stringify({ok:true,body:b}));});});
 await new Promise(res=>srv.listen(0,'127.0.0.1',res));const base=`https://127.0.0.1:${srv.address().port}`;const tls={ca:cert.cert};
 const H={'CF-Access-Client-Id':'id.access','CF-Access-Client-Secret':'sec'};
 const g=await workerHttp(base+'/api/kr/nhtoken',{method:'GET',headers:H,tls});assert.equal(g.status,200);
 assert.deepEqual(Object.keys(seen[0].headers).sort(),['cf-access-client-id','cf-access-client-secret','connection','host']);
 const p=await workerHttp(base+'/api/kr/nhtoken/invalid',{method:'POST',headers:{...H,'Content-Type':'application/json'},body:'{"token_hash":"x"}',tls});assert.equal(JSON.parse(p.text).body,'{"token_hash":"x"}');
 assert.deepEqual(Object.keys(seen[1].headers).sort(),['cf-access-client-id','cf-access-client-secret','connection','content-length','content-type','host']);
 assert.ok(seen.every(s=>!Object.keys(s.headers).some(k=>/^(cookie|origin|sec-fetch-|referer)/.test(k))));
 await assert.rejects(workerHttp(base+'/redir/api/kr/nhtoken',{headers:H,tls}),e=>e.kind==='redirect'&&e.status===302);assert.equal(seen.filter(s=>s.url.includes('login')).length,0,'리다이렉트 안 따라감');
 await assert.rejects(workerHttp(base+'/slow/api/kr/nhtoken',{headers:H,tls,timeoutMs:300}),e=>e.kind==='timeout');
 await assert.rejects(workerHttp(base+'/api/kr/nhtoken',{headers:H,timeoutMs:2000}),e=>e.kind==='net'); // 자체 서명 인증서 거부(기본 CA)
 srv.closeAllConnections?.();await new Promise(res=>srv.close(res));
 await assert.rejects(workerHttp(base+'/api/kr/nhtoken',{headers:H,tls,timeoutMs:2000}),e=>e.kind==='net');
});

test('1.1.1 workerHttp: 쿠키 저장·전송 없음(Set-Cookie 무시 · GET·GET·POST invalid 모두 Cookie 헤더 없음) · cf-ray 만 돌려줌',{skip:!cert&&'openssl 없음'},async()=>{
 const seen=[];const srv=https.createServer(cert,(q,r)=>{seen.push(q.headers);q.resume();q.on('end',()=>{
  r.writeHead(q.url.endsWith('/invalid')?403:200,{'content-type':'application/json','set-cookie':['CF_Authorization=abc.def.ghi; Path=/; Secure; HttpOnly','__cf_bm=zzz; Path=/'],'cf-ray':'8f2c1a0b3d4e5f60-ICN','x-other':'nope'});r.end('{"error":"forbidden"}');});});
 await new Promise(res=>srv.listen(0,'127.0.0.1',res));const base=`https://127.0.0.1:${srv.address().port}`;const tls={ca:cert.cert};
 const H={'CF-Access-Client-Id':'id.access','CF-Access-Client-Secret':'sec'};
 const a=await workerHttp(base+'/api/kr/nhtoken',{headers:H,tls});const b=await workerHttp(base+'/api/kr/nhtoken',{headers:H,tls});
 const p=await workerHttp(base+'/api/kr/nhtoken/invalid',{method:'POST',headers:{...H,'Content-Type':'application/json'},body:'{"token_hash":"x"}',tls});
 assert.equal(seen.length,3);for(const h of seen){assert.ok(!('cookie' in h),JSON.stringify(h));assert.ok(!Object.keys(h).some(k=>/^(origin|sec-fetch-|referer)/.test(k)),JSON.stringify(h));}
 for(const x of [a,b,p]){assert.deepEqual(Object.keys(x).sort(),['ray','status','text']);assert.equal(x.ray,'8f2c1a0b3d4e5f60-ICN');}assert.equal(p.status,403);
 srv.closeAllConnections?.();await new Promise(res=>srv.close(res));});

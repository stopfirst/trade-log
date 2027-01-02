#!/usr/bin/env node
/* 배포 빌드(v205, 2027-01-02): cloud/index.html 의 큰 인라인 스크립트를 app.<해시>.js 로 분리 — 브라우저가 JS 코드 캐시를 써서
   탭 전환·새로고침 때 파싱·컴파일을 다시 하지 않게. 저장소 원본(cloud/index.html 단일 파일)은 그대로, 배포 사본만 바꿈.
   node cloud/tools/split-build.mjs <사이트 폴더>   (사이트 폴더/cloud/index.html 을 제자리에서 바꾸고 app.<해시>.js 를 씀)
   - 파일명 = 내용 sha256 앞 12자리 → 내용이 바뀌면 이름이 바뀌어 캐시 무효화(HTML 은 그대로 max-age 600 · ETag).
   - 클릭재킹 방어: 맨 앞 작은 인라인 스크립트가 먼저 화면을 숨김(다른 사이트 iframe), app.js 첫 줄의 원래 검사(throw)도 그대로.
   - CSP script-src: 'self' + 작은 인라인 스크립트 sha256. <script src> 에 integrity(sha384)도 붙임.
   - 바뀐 건 스크립트 위치뿐(내용 바이트 동일, 실행 순서 동일: 본문 끝 동기 스크립트). */
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const site=process.argv[2];if(!site){console.error('사용: node cloud/tools/split-build.mjs <사이트 폴더>');process.exit(2);}
const dir=path.join(site,'cloud'),f=path.join(dir,'index.html');let s=fs.readFileSync(f,'utf8');
const re=/<script>([\s\S]*?)<\/script>/g;const ms=[...s.matchAll(re)];
if(ms.length!==1)throw Error('인라인 스크립트가 1개가 아님: '+ms.length);if(/<script\s+src=/i.test(s))throw Error('이미 분리됨');
const js=ms[0][1];const FR="if(window.top!==window.self){document.documentElement.style.display='none';throw Error('framed');}";
if(!js.startsWith(FR))throw Error('스크립트 첫 줄이 클릭재킹 검사가 아님');
const h12=crypto.createHash('sha256').update(js,'utf8').digest('hex').slice(0,12),name='app.'+h12+'.js';
for(const old of fs.readdirSync(dir))if(/^app\.[0-9a-f]{12}\.js$/.test(old)&&old!==name)fs.unlinkSync(path.join(dir,old));
fs.writeFileSync(path.join(dir,name),js,'utf8');
const sri='sha384-'+crypto.createHash('sha384').update(js,'utf8').digest('base64');
const tiny="if(window.top!==window.self)document.documentElement.style.display='none';";
const th=crypto.createHash('sha256').update(tiny,'utf8').digest('base64');
s=s.slice(0,ms[0].index)+'<script>'+tiny+'</script><script src="'+name+'" integrity="'+sri+'"></script>'+s.slice(ms[0].index+ms[0][0].length);
const n0=s.length;s=s.replace(/script-src 'sha256-[A-Za-z0-9+/=]+'/,"script-src 'self' 'sha256-"+th+"'");if(s.length===n0&&!s.includes("script-src 'self' 'sha256-"+th+"'"))throw Error('CSP script-src 못 찾음');
fs.writeFileSync(f,s,'utf8');
console.log(JSON.stringify({html:Buffer.byteLength(s),js:Buffer.byteLength(js),file:'cloud/'+name}));

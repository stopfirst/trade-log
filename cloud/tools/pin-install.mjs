#!/usr/bin/env node
// 설치 스크립트의 고정 커밋(PIN_REF)·기대 해시(PIN_SUMS) 블록을 다시 씀 — 2027-01-02 보안 점검 M1.
//   node cloud/tools/pin-install.mjs <커밋 SHA(40자)>          → namuh-collector·trade-alert 둘 다
//   node cloud/tools/pin-install.mjs <SHA> namuh-collector      → 하나만
// 해시는 작업 폴더가 아니라 **그 커밋의 파일**(git show SHA:경로)로 계산. 그 커밋이 main 에 있어야 raw 주소로 영원히 받을 수 있음
// (보통: 서버 파일을 바꾼 PR 을 squash 머지한 뒤, 그 머지 커밋 SHA 로 이 도구를 돌리는 후속 PR).
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
export const TARGETS={'namuh-collector':{dir:'cloud/namuh-collector',script:'install.sh'},'trade-alert':{dir:'cloud/alert',script:'install-alert.sh'}};
const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..','..');
export function filesOf(text){const m=text.match(/^FILES="([^"]+)"/m);if(!m)throw Error('FILES= 줄 없음');return m[1].trim().split(/\s+/);}
export function readPin(text){const r=text.match(/^PIN_REF=([0-9a-f]{40})$/m),s=text.match(/^PIN_SUMS='\n([\s\S]*?)'$/m);if(!r||!s)throw Error('PIN 블록 없음');
 return {ref:r[1],sums:s[1].trim().split('\n').map(l=>{const [h,f]=l.trim().split(/\s+/);return {h,f};})};}
export function block(ref,rows){return `# >>> PIN (cloud/tools/pin-install.mjs 가 씀 — 손으로 고치지 말 것)\nPIN_REF=${ref}\nPIN_SUMS='\n${rows.map(r=>r.h+'  '+r.f).join('\n')}\n'\n# <<< PIN`;}
export function gitSha256(ref,path,cwd=ROOT){return createHash('sha256').update(execFileSync('git',['show',`${ref}:${path}`],{cwd,maxBuffer:64<<20})).digest('hex');}
function pin(name,ref){const t=TARGETS[name],p=join(ROOT,t.dir,t.script),text=readFileSync(p,'utf8');
 const rows=filesOf(text).map(f=>({h:gitSha256(ref,`${t.dir}/${f}`),f}));
 const out=text.replace(/# >>> PIN[\s\S]*?# <<< PIN/,block(ref,rows));if(out===text&&!text.includes('# >>> PIN'))throw Error(p+': PIN 블록 없음');
 writeFileSync(p,out);console.log(`${t.dir}/${t.script}: PIN_REF=${ref.slice(0,12)} 파일 ${rows.length}개`);}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [ref,only]=process.argv.slice(2);if(!/^[0-9a-f]{40}$/.test(ref||'')){console.error('사용법: node cloud/tools/pin-install.mjs <커밋 SHA 40자> [namuh-collector|trade-alert]');process.exit(2);}
 execFileSync('git',['cat-file','-e',ref+'^{commit}'],{cwd:ROOT});
 for(const n of only?[only]:Object.keys(TARGETS))pin(n,ref);}

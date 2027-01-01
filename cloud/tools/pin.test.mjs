// 설치 스크립트 고정(PIN) 검사 — 2027-01-02 보안 점검 M1. node --test cloud/tools/pin.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {TARGETS,filesOf,readPin,gitSha256} from './pin-install.mjs';
const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..','..');
const hasCommit=ref=>{try{execFileSync('git',['cat-file','-e',ref+'^{commit}'],{cwd:ROOT,stdio:'ignore'});return true;}catch{return false;}};
for(const [name,t] of Object.entries(TARGETS)){
 const text=readFileSync(join(ROOT,t.dir,t.script),'utf8');
 test(name+': PIN_REF 40자 커밋 · PIN_SUMS 목록 = FILES · 기본 REF 가 PIN_REF',()=>{
  const p=readPin(text);assert.match(p.ref,/^[0-9a-f]{40}$/);
  assert.deepEqual(p.sums.map(r=>r.f).sort(),filesOf(text).slice().sort());
  for(const r of p.sums)assert.match(r.h,/^[0-9a-f]{64}$/,r.f);
  assert.match(text,/^REF="\$\{(NHC|TA)_REF:-\$PIN_REF\}"$/m);
  assert.ok(!/curl -fsSL "\$BASE\/SHA256SUMS"[^\n]*\n[^\n]*\n*for f in/.test(text),'기본 경로에서 SHA256SUMS 를 먼저 받으면 안 됨');
 });
 test(name+': PIN_SUMS = PIN_REF 커밋의 실제 파일 해시(git 이력 있을 때만)',{skip:!hasCommit(readPin(text).ref)&&'얕은 클론 — PIN 커밋 없음'},()=>{
  const p=readPin(text);for(const r of p.sums)assert.equal(gitSha256(p.ref,`${t.dir}/${r.f}`),r.h,r.f+' — node cloud/tools/pin-install.mjs 다시 실행');
 });
}

// 설치 스크립트(install-alert.sh)가 확인하는 SHA256SUMS가 실제 파일과 맞는지 — 2.22.0 배포 때 alert.mjs 해시가 어긋나 설치 실패한 일 재발 방지.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
test('SHA256SUMS가 모든 파일과 일치',()=>{
  const rows=readFileSync(join(root,'SHA256SUMS'),'utf8').trim().split('\n');
  assert.ok(rows.length>5);
  for(const r of rows){const [h,f]=r.split(/\s+/);
    const n=createHash('sha256').update(readFileSync(join(root,f))).digest('hex');
    assert.equal(n,h,f+' 해시 불일치 — SHA256SUMS 다시 만들기');}
});

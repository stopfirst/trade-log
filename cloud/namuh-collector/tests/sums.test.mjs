// 설치 스크립트(install.sh)가 확인하는 SHA256SUMS가 실제 파일과 맞는지 + install.sh FILES 와 같은 목록인지(alert 2.22.0 해시 어긋남 재발 방지).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
test('SHA256SUMS = 실제 파일 해시 · install.sh FILES 와 같은 목록',()=>{
 const rows=readFileSync(join(root,'SHA256SUMS'),'utf8').trim().split('\n').map(r=>r.split(/\s+/));
 const files=readFileSync(join(root,'install.sh'),'utf8').match(/^FILES="([^"]+)"/m)[1].split(/\s+/);
 assert.deepEqual(rows.map(r=>r[1]).sort(),files.slice().sort());
 for(const [h,f] of rows)assert.equal(createHash('sha256').update(readFileSync(join(root,f))).digest('hex'),h,f+' 해시 불일치 — SHA256SUMS 다시 만들기');
});

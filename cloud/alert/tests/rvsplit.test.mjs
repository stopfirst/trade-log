// 2.22.1: 복수매매 기록 묶음 중 한 항목이 거부(bad_kinds — alert15.sql 이 서버보다 오래됨)돼도 나머지는 저장되고, 거부 항목은 한 시간 뒤 다시.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Revenge} from '../src/revenge.mjs';
const HOUR=3600000,DAY=86400000;
function mk({allow}){
 const w={now:1767000000000,calls:[],logs:[],state:{}};
 const rpc={call:async(name,body)=>{w.calls.push(body.p_payload);const its=body.p_payload.items||[],ans=body.p_payload.answers||[];
  for(const x of its){if(x._rej||x.answerOnly)throw Error('LEAK');if(!(x.kinds||[]).every(k=>allow().includes(k)))throw Error('SUPABASE_REJECTED_bad_kinds');}
  for(const x of ans)if(x.answerOnly||x._rej)throw Error('LEAK');
  return {ok:true};}};
 const r=new Revenge({cfg:{},tg:{send:async()=>{}},rpc,token:'t',chat:'1',log:(l,m)=>w.logs.push(l+' '+m),now:()=>w.now,state:()=>w.state,save:async()=>{},cal:{}});
 r.sql='ok';return {w,r};}
const it=(ref,kinds)=>({ref:'rv:'+ref,market:'hl',kinds,sent_at:1});
test('한 항목 bad_kinds → 나머지 저장 · 거부 항목 보관 · 한 시간 안엔 다시 안 보냄 · SQL 고친 뒤 저장',async()=>{
 let allow=['cooldown','stop_day'];const {w,r}=mk({allow:()=>allow});
 w.state.rv={since:1,sent:{},items:{},outbox:[],stopRisk:{},pending:[it('hl:1',['cooldown']),it('stop:hl:2026-12-29',['stop_newloss']),it('hl:3',['newloss']),it('hl:4',['stop_day']),{ref:'rv:us:9',market:'us',why:'plan',answerOnly:true}]};
 await r.flushPending();
 assert.deepEqual(w.state.rv.pending.map(x=>x.ref),['rv:stop:hl:2026-12-29','rv:hl:3']);
 assert.ok(w.state.rv.pending.every(x=>x._rej?.code==='bad_kinds'));
 assert.ok(w.logs.some(l=>/2건을 Supabase가 거부\(bad_kinds · kinds stop_newloss,newloss\).*alert15\.sql/.test(l)),w.logs.join('\n'));
 assert.ok(w.calls.length<=1+6);
 const n=w.calls.length;w.now+=10*60000;await r.flushPending();assert.equal(w.calls.length,n,'한 시간 안엔 다시 안 보냄');
 // 새 정상 항목은 거부 항목에 막히지 않음
 w.state.rv.pending.push(it('hl:5',['cooldown']));await r.flushPending();assert.equal(w.calls.length,n+1);assert.deepEqual(w.state.rv.pending.map(x=>x.ref),['rv:stop:hl:2026-12-29','rv:hl:3']);
 allow=['cooldown','stop_day','newloss','stop_newloss'];w.now+=HOUR;await r.flushPending();
 assert.equal(w.state.rv.pending.length,0);assert.equal(w.calls.at(-1).items.length,2);
});
test('네트워크 오류는 예전처럼 전부 보관 · 항목별로 쪼개지 않음',async()=>{
 const {w,r}=mk({allow:()=>[]});r.rpc={call:async()=>{w.calls.push(1);throw Error('SUPABASE_NETWORK_ERROR');}};
 w.state.rv={since:1,sent:{},items:{},outbox:[],stopRisk:{},pending:[it('hl:1',['cooldown']),it('hl:2',['cooldown'])]};
 await r.flushPending();assert.equal(w.calls.length,1);assert.equal(w.state.rv.pending.length,2);assert.ok(w.state.rv.pending.every(x=>!x._rej));
});
test('쪼갤 때 호출 6회까지 · 14일 넘게 거부된 항목은 버림',async()=>{
 const {w,r}=mk({allow:()=>['cooldown']});
 w.state.rv={since:1,sent:{},items:{},outbox:[],stopRisk:{},pending:Array.from({length:10},(_,i)=>it('hl:'+i,['newloss']))};
 await r.flushPending();assert.equal(w.calls.length,7);assert.equal(w.state.rv.pending.filter(x=>x._rej).length,6);
 await r.flushPending();assert.equal(w.calls.length,7+1+4);assert.equal(w.state.rv.pending.filter(x=>x._rej).length,10);
 w.now+=15*DAY;await r.flushPending();assert.equal(w.state.rv.pending.length,0);assert.ok(w.logs.some(l=>/14일 넘게 거부되어 버림/.test(l)));
});

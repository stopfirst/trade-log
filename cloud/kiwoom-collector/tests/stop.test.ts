// 1.4.0 (app v169): ust21150 stop_pric → order row stopPrice. Mock responses only (no Kiwoom server call).
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeOrder,stopOf,KiwoomJournal} from '../src/adapters/kiwoom-journal.ts';
import {materialHash,VERSION} from '../src/collector.ts';
const base={ord_no:'000000301',crnc_code:'USD',stk_cd:'NVDA',slby_tp_nm:'매도',ord_qty:'000000000010',cntr_qty:'000000000000',cntr_uv:'',ord_remnq:'000000000010',ord_stat_nm:'접수',cntr_time:'',ord_time:'23:41:07'};
test('version 1.4.0',()=>{assert.equal(VERSION,'1.4.0');});
test('stop_pric > 0 → stopPrice + orderTime, other fields unchanged',()=>{
 const r=normalizeOrder({...base,stop_pric:'00000182.5000'},'2026-12-22');
 assert.equal(r.stopPrice,'182.5');assert.equal(r.orderTime,'23:41:07');
 assert.equal(r.orderId,'000000301');assert.equal(r.symbol,'NVDA');assert.equal(r.side,'매도');assert.equal(r.orderQuantity,'10');assert.equal(r.remaining,'10');assert.equal(r.status,'접수');assert.equal(r.orderDate,'2026-12-22');
});
test('no / zero / blank / bad stop_pric → row identical to 1.3.0 (no stop keys)',()=>{
 const plain=normalizeOrder(base,'2026-12-22');assert.equal('stopPrice' in plain,false);assert.equal('orderTime' in plain,false);
 for(const v of ['','0','0000.0000',null,'abc','-3.2','1.2.3']){const r=normalizeOrder({...base,stop_pric:v},'2026-12-22');assert.deepEqual(r,plain,String(v));}
 assert.equal(stopOf({stop_pric:'12.3456',ord_time:'25:00:00'})?.orderTime,null,'bad clock dropped, price kept');
 assert.equal(stopOf({stop_pric:'12.3456'})?.stopPrice,'12.3456');
});
test('opts.stop=false (KW_STOP_DISABLED) → no stop keys',()=>{
 const r=normalizeOrder({...base,stop_pric:'182.5'},'2026-12-22',{stop:false});assert.equal('stopPrice' in r,false);
});
test('material hash unchanged for snapshots without stops',()=>{
 const snap=(o:any)=>({account:'a',orderDate:'2026-12-22',orders:[o],realized:{},positions:[]});
 assert.equal(materialHash(snap(normalizeOrder(base,'2026-12-22'))),materialHash(snap(normalizeOrder({...base,stop_pric:'0'},'2026-12-22'))));
 assert.notEqual(materialHash(snap(normalizeOrder(base,'2026-12-22'))),materialHash(snap(normalizeOrder({...base,stop_pric:'180'},'2026-12-22'))));
});
function journal(env:any){
 const orders=[{...base,ord_no:'000000300',slby_tp_nm:'매수',cntr_qty:'000000000010',cntr_uv:'00000190.0000',ord_remnq:'0',ord_stat_nm:'체결',cntr_time:'23:40:01'},{...base,stop_pric:'00000182.5000'},{...base,ord_no:'000000305',stop_pric:'00000185.0000',ord_stat_nm:'정정'}];
 const r=(d:any)=>new Response(JSON.stringify({return_code:0,...d}));
 const calls:string[]=[];
 const f=(async(url:any,o:any)=>{const api=o.headers['api-id']||'auth';calls.push(api);
  if(String(url).startsWith('https://api.kiwoom.com')===false)throw Error('unexpected');
  if(api==='auth')return r({token:'oauth-token-xyz'});
  if(api==='ust21150')return r({result_list:orders});
  if(api==='ust21070')return r({crnc_code:'USD',tot_evlt_amt:'0',result_list:[]});
  if(api==='ust21640')return r({tot_pl_amt:'0',result_list:[]});
  throw Error('api '+api);}) as typeof fetch;
 return {j:new KiwoomJournal({KIWOOM_APP_KEY:'k1234',KIWOOM_SECRET:'s1234',KIWOOM_ACCOUNT:'5512345678',DATA_PATH:':memory:',...env},f,()=>Date.parse('2026-12-23T00:00:00Z')),calls};
}
test('KiwoomJournal.query (mock fetch): stop rows carry stopPrice; KW_STOP_DISABLED=1 drops them',async()=>{
 const {j}=journal({});const s=await j.query('2026-12-22');
 const st=s.orders.filter((o:any)=>o.stopPrice);assert.deepEqual(st.map((o:any)=>[o.orderId,o.stopPrice,o.status,o.orderTime]),[['000000301','182.5','접수','23:41:07'],['000000305','185','정정','23:41:07']]);
 assert.equal('stopPrice' in s.orders.find((o:any)=>o.orderId==='000000300'),false);
 const off=journal({KW_STOP_DISABLED:'1'});const s2=await off.j.query('2026-12-22');assert.equal(s2.orders.some((o:any)=>'stopPrice' in o),false);
});

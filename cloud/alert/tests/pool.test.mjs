// trade-alert 2.22.0 — 즉시 복기 1R 기준 = 앱 v175 '1R 합산 기준'. 앱 index.html 의 v175Pool 을 그대로 떼어 와 같은 모의 데이터로 비교(외부 연결 없음).
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';import {fileURLToPath} from 'node:url';
import * as r1 from '../src/pool.mjs';import {QuickReview,view} from '../src/quick.mjs';
const HERE=path.dirname(fileURLToPath(import.meta.url));const APP=fs.readFileSync(path.join(HERE,'../../index.html'),'utf8');
const NOW=Date.parse('2026-12-29T07:00:00Z'),H=3600e3;
/* 앱 v175Pool 을 vm 에서: localStorage(설정·환율·이 기기 요약)·acctBasis·cloudScope 만 흉내 */
function appPool({own='HL',ownAcct,cfg,fx,digests}){
 const a=APP.indexOf('var V175=window.V175='),b=APP.indexOf('function v175RiskBasis(');assert.ok(a>0&&b>a,'앱 v175 블록 찾음');
 const store={};if(cfg)store['tj-v175-pool']=JSON.stringify(cfg);if(fx)store['tj-v175-fx']=JSON.stringify(fx);for(const [sc,d] of Object.entries(digests||{}))store['tj-v174-sum:'+sc]=JSON.stringify(d);
 const RealDate=Date;class FDate extends RealDate{constructor(...x){super(...(x.length?x:[NOW]));}static now(){return NOW;}}
 const ctx={window:{},location:{search:''},localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);}},Date:FDate,JSON,Number,Math,console,
  cloudScope:()=>own,acctBasis:()=>ownAcct,HL:own==='HL',fetch:()=>{throw Error('no network');},AbortSignal};
 vm.createContext(ctx);vm.runInContext(APP.slice(a,b)+";globalThis.__p=JSON.stringify(v175Pool());",ctx);return JSON.parse(ctx.__p);}
/* 서버: r1_status 응답(alert25.sql 모양) → parseR1 → poolBasis */
const srvPool=({hl,cfg,fx,digests,env={}})=>{const d={};for(const [sc,g] of Object.entries(digests||{}))d[sc]={acct:g.acct,at:g.at,r1:g.r1};
 return r1.poolBasis({hl,st:r1.parseR1({ok:true,version:1,digests:d}),cfg:r1.r1Config(env),now:NOW});};
const dg=(scope,acct,at,r1x)=>({v:1,scope,acct,at,...(r1x?{r1:r1x}:{})});
const FX={rate:1450.25,at:NOW-10*60e3};
const base={hl:12345.67,cfg:{on:true,lighter:false},fx:FX,digests:{US:dg('US',8000,NOW-2*H,{on:true,lighter:false,fx:FX}),NAMUH:dg('NAMUH',15000000,NOW-H),LIGHTER:dg('LIGHTER',3000,NOW-H)}};
const both=s=>{const A=appPool({ownAcct:s.hl,cfg:s.cfg,fx:s.fx,digests:s.digests}),S=srvPool(s);return {A,S};};

test('켬: 서버 합산 = 앱 v175Pool (HL + 미국 + 국내, Lighter 빠짐)',()=>{
 const {A,S}=both(base);assert.equal(A.use,true);assert.equal(S.mode,'pool');assert.equal(S.value,A.value);assert.equal(S.krw,A.krw);
 assert.deepEqual(S.parts.map(p=>[p.scope,p.acct]),A.parts.map(p=>[p.scope,p.acct]));assert.deepEqual(S.missing,A.missing);assert.equal(S.stale,A.stale);
 const want=Math.round((12345.67*1450.25+8000*1450.25+15000000)/1450.25*100)/100;assert.equal(S.value,want);
 assert.ok(!S.parts.some(p=>p.scope==='LIGHTER'),'Lighter 기본 제외');});
test('Lighter 포함 켬 = 앱과 같음',()=>{const s={...base,cfg:{on:true,lighter:true},digests:{...base.digests,US:dg('US',8000,NOW-2*H,{on:true,lighter:true,fx:FX})}};
 const {A,S}=both(s);assert.equal(S.value,A.value);assert.ok(S.parts.some(p=>p.scope==='LIGHTER'));assert.ok(A.parts.some(p=>p.scope==='LIGHTER'));});
test('앱에서 끔 → 서버 HL 잔고만(app-off), 앱도 use=false',()=>{const s={...base,cfg:{on:false,lighter:false},digests:{...base.digests,US:dg('US',8000,NOW-2*H,{on:false,lighter:false,fx:FX})}};
 const {A,S}=both(s);assert.equal(A.use,false);assert.equal(S.mode,'app-off');assert.equal(S.use,false);assert.equal(S.value,12345.67);});
test('대체: 다른 일지 값 없음 · 환율 없음 · 계좌 없음 = 앱과 같은 판단, 서버는 이유를 남김',()=>{
 {const s={...base,digests:{US:dg('US',8000,NOW-H,{on:true,lighter:false,fx:FX})}};s.digests.US.acct=0;const {A,S}=both(s);assert.equal(A.use,false);assert.equal(S.mode,'fallback');assert.match(S.reason,/다른 일지 계좌 값 없음/);assert.equal(S.value,12345.67);}
 {const s={...base,fx:null,digests:{US:dg('US',8000,NOW-H,{on:true,lighter:false,fx:null}),NAMUH:base.digests.NAMUH}};const {A,S}=both(s);assert.equal(A.use,false);assert.equal(S.mode,'fallback');assert.match(S.reason,/환율 없음/);}
 {const {A,S}=both({...base,hl:0});assert.equal(A.use,false);assert.equal(S.mode,'fallback');assert.match(S.reason,/계좌 기준액 없음/);}});
test('오래된 값(24시간 넘음): 앱처럼 쓰되 오래됨 표시 · 오래된 환율도',()=>{
 const s={...base,digests:{...base.digests,NAMUH:dg('NAMUH',15000000,NOW-30*H)}};const {A,S}=both(s);assert.equal(A.use,true);assert.equal(A.stale,true);assert.equal(S.mode,'pool');assert.equal(S.stale,true);assert.equal(S.value,A.value);
 const fx2={rate:1400,at:NOW-30*H},s2={...base,fx:fx2,digests:{...base.digests,US:dg('US',8000,NOW-H,{on:true,lighter:false,fx:fx2})}};const R=both(s2);assert.equal(R.S.value,R.A.value);assert.equal(R.S.stale,true);assert.equal(R.A.stale,true);});
test('앱 설정은 가장 새 요약의 r1 · 환율은 가장 새 fx',()=>{
 const st=r1.parseR1({ok:true,digests:{HL:{acct:1,at:NOW-H,r1:{on:false,lighter:false,fx:{rate:1300,at:NOW-5*H}}},NAMUH:{acct:5,at:NOW-60e3,r1:{on:true,lighter:true,fx:{rate:1450,at:NOW-2*H}}},US:{acct:2,at:NOW-2*H,r1:{on:false,fx:{rate:1500,at:NOW-60e3}}}}});
 assert.deepEqual([st.app.on,st.app.lighter,st.app.scope],[true,true,'NAMUH']);assert.equal(st.fx.rate,1500);
 const bad=r1.parseR1({ok:true,digests:{US:{acct:'x',at:null,r1:{on:'yes',fx:{rate:50,at:1}}}}});assert.equal(bad.app,null);assert.equal(bad.fx,null);assert.equal(bad.digests.US.acct,null);});
test('설정 모름(alert25.sql 없음·앱 v179 전) → HL만(unknown) · COMBINED_1R=0 → env-off',()=>{
 assert.equal(r1.poolBasis({hl:100,st:null,cfg:r1.r1Config({}),now:NOW}).mode,'unknown');
 assert.equal(r1.poolBasis({hl:100,st:r1.parseR1({ok:true,digests:{US:{acct:5,at:NOW}}}),cfg:r1.r1Config({}),now:NOW}).mode,'unknown');
 const S=srvPool({...base,env:{COMBINED_1R:'0'}});assert.equal(S.mode,'env-off');assert.equal(S.value,12345.67);
 assert.deepEqual([r1.r1Config({}).enabled,r1.r1Config({COMBINED_1R:'auto'}).enabled,r1.r1Config({COMBINED_1R:'off'}).enabled,r1.r1Config({COMBINED_1R:'zz'}).bad],[true,true,false,true]);});

/* QuickReview: 1R 금액·메시지 */
function qrHarness(){const sent=[];const tg={api:async(m,b)=>{sent.push(b);return {message_id:sent.length};}};const S={};
 const q=new QuickReview({tg,rpc:{call:async()=>({ok:true})},token:'kwc_x',chat:'1',log:()=>{},now:()=>NOW,state:()=>S,save:async()=>{},sleep:async()=>{}});q.S.since=NOW-H;return {q,sent};}
const fills=[{coin:'BTC',side:'B',px:'100',sz:'1',time:NOW-30*60e3,startPosition:'0',closedPnl:'0',fee:'0',tid:11},{coin:'BTC',side:'A',px:'90',sz:'1',time:NOW-60e3,startPosition:'1',closedPnl:'-246.91',fee:'0',tid:12}];
test('즉시 복기: 합산 켬 → 1R = 합산 × 위험 %, 꼬리 줄에 합산 내역 · R 값',async()=>{
 const {q,sent}=qrHarness();const P=srvPool(base);await q.afterCheck({rawFills:fills,rawFunding:[],equity:12345.67,defaultRisk:1,pool:async()=>P},NOW);
 const it=q.S.items['12'];assert.ok(it);assert.equal(it.rUnit,P.value/100);assert.equal(it.r,-246.91/(P.value/100));
 const txt=sent[0].text;assert.match(txt,/1R 합산 \$\d/);assert.match(txt,/HL 12,345\.67 USDC \+ 미국 주식 \$8,000\.00 \+ 국내 주식 ₩15,000,000/);assert.match(txt,/환율 1450\.25원/);});
test('즉시 복기: 켰지만 대체 → HL 잔고 1R + 이유 한 줄',async()=>{
 const {q,sent}=qrHarness();const P=srvPool({...base,fx:null,digests:{US:dg('US',8000,NOW-H,{on:true,lighter:false,fx:null})}});
 await q.afterCheck({rawFills:fills,rawFunding:[],equity:12345.67,defaultRisk:1,pool:async()=>P},NOW);const it=q.S.items['12'];assert.equal(it.rUnit,123.4567);
 assert.match(sent[0].text,/HL 잔고 \$12,346 기준\(1R \$123\.46\) — 1R 합산 켜짐이지만 환율 없음 → HL만/);});
test('즉시 복기: 끔·모름·pool 없음 = 2.21.0 과 같은 글자',async()=>{
 for(const pool of [undefined,async()=>srvPool({...base,env:{COMBINED_1R:'0'}}),async()=>r1.poolBasis({hl:12345.67,st:null,cfg:r1.r1Config({}),now:NOW}),async()=>{throw Error('x');}]){
  const {q,sent}=qrHarness();await q.afterCheck({rawFills:fills,rawFunding:[],equity:12345.67,defaultRisk:1,...(pool?{pool}:{})},NOW);
  assert.equal(q.S.items['12'].rUnit,123.4567);assert.ok(sent[0].text.endsWith('※ R = 기본 위험 1% × 잔고 $12,346 기준(1R $123.46) · 앱의 초기 1R과 다를 수 있음'),sent[0].text);}});
test('즉시 복기: 새 청산이 없으면 1R 기준을 읽지 않음',async()=>{const {q}=qrHarness();let n=0;await q.afterCheck({rawFills:[],rawFunding:[],equity:1,defaultRisk:1,pool:async()=>{n++;return null;}},NOW);assert.equal(n,0);});

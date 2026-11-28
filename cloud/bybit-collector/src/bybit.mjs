// Bybit V5 읽기 전용 수집 도우미 (bybit-collector 1.0.0). 순수 함수 + 작은 HTTP 클라이언트.
// 키·비밀키는 서명에만 쓰고 로그·Supabase 로 보내지 않음. 쓰기(주문·이체) 엔드포인트는 이 파일에 없음.
import {createHmac,createHash} from 'node:crypto';

export const VERSION='1.0.0';
export const BASE='https://api.bybit.com';
export const DAY=86400000,MIN=60000;
export const WINDOW_MS=7*DAY-MIN;            // /v5/execution/list · transaction-log: endTime − startTime ≤ 7일
export const OVERLAP_MS=30*MIN;              // 늦게 들어오는 체결·거래 로그를 다시 훑는 겹침
export const EXEC_TYPES=new Set(['Trade','BustTrade','AdlTrade']); // 포지션을 바꾸는 체결(청산·ADL 포함 — 0→0 묶기에 필요)
const DEC=/^-?\d{1,15}(\.\d{1,18})?$/;

export function sign(secret,ts,key,recv,query){return createHmac('sha256',secret).update(String(ts)+key+String(recv)+query).digest('hex');}
export function query(params){return Object.entries(params).filter(([,v])=>v!==undefined&&v!==null&&v!=='').map(([k,v])=>encodeURIComponent(k)+'='+encodeURIComponent(String(v))).join('&');}
export function uidHash(uid){if(!/^[0-9]{1,20}$/.test(String(uid)))throw Error('BYBIT_BAD_UID');return createHash('sha256').update('bybit:'+String(uid)).digest('hex').slice(0,16);}
// 소수 문자열 정리: 지수 표기·빈 값은 null, 끝 0 제거('1.500' → '1.5', '0.00000000' → '0'), 18자리 넘는 소수는 자름(값 변화 없음 수준).
export function dec(v){
 if(v===undefined||v===null)return null;let s=String(v).trim();if(s===''||!/^[-+]?\d+(\.\d+)?$/.test(s))return null;
 if(s[0]==='+')s=s.slice(1);let neg=false;if(s[0]==='-'){neg=true;s=s.slice(1);}
 let [i,f='']=s.split('.');i=i.replace(/^0+(?=\d)/,'');f=f.slice(0,18).replace(/0+$/,'');if(i.length>15)return null;
 const out=(f?i+'.'+f:i);return (neg&&/[1-9]/.test(out)?'-':'')+out;
}
export class BybitError extends Error{constructor(code,detail,extra={}){super(code+(detail?' · '+detail:''));this.code=code;Object.assign(this,extra);}}

// HTTP 클라이언트: 요청 사이 최소 간격(기본 150ms ≈ 6.6회/초 — Bybit 한도 execution 50/s·transaction-log 25/s·wallet 50/s 보다 훨씬 낮게),
// retCode 10006(한도) → X-Bapi-Limit-Reset-Timestamp 까지 기다려 최대 3번, 10002(시각) → 서버 시각 맞추고 1번 더.
export class BybitClient{
 constructor({key,secret,base=BASE,fetcher=globalThis.fetch,now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms)),recvWindow=10000,minGapMs=150}={}){
  if(!key||!secret)throw new BybitError('BYBIT_NOT_CONFIGURED');
  Object.assign(this,{key,secret,base,fetcher,now,sleep,recvWindow,minGapMs});this.offset=0;this.last=0;this.count=0;
 }
 async gap(){const w=this.last+this.minGapMs-this.now();if(w>0)await this.sleep(w);this.last=this.now();}
 async syncTime(){const r=await this.fetcher(this.base+'/v5/market/time',{signal:AbortSignal.timeout(10000)});const j=await r.json().catch(()=>null);const t=Number(j?.time||j?.result?.timeNano/1e6);if(Number.isFinite(t)&&t>0)this.offset=Math.round(t-this.now());}
 async get(path,params={}){
  if(!/^\/v5\/(execution\/list|account\/transaction-log|account\/wallet-balance|position\/list|user\/query-api)$/.test(path))throw new BybitError('BYBIT_PATH_NOT_ALLOWED',path); // 읽기 엔드포인트만
  const q=query(params);
  for(let attempt=0;;attempt++){
   await this.gap();const ts=this.now()+this.offset;this.count++;
   let r;try{r=await this.fetcher(this.base+path+(q?'?'+q:''),{method:'GET',headers:{'X-BAPI-API-KEY':this.key,'X-BAPI-TIMESTAMP':String(ts),'X-BAPI-RECV-WINDOW':String(this.recvWindow),'X-BAPI-SIGN':sign(this.secret,ts,this.key,this.recvWindow,q)},redirect:'error',signal:AbortSignal.timeout(20000)});}
   catch(e){if(attempt<2){await this.sleep(2000*2**attempt);continue;}throw new BybitError('BYBIT_NETWORK_ERROR',String(e?.name||''));}
   if(r.status===403)throw new BybitError('BYBIT_IP_BLOCKED','HTTP 403 (요청 과다 또는 접속 지역 차단)');
   if(r.status===429||r.status>=500){if(attempt<3){await this.sleep(3000*2**attempt);continue;}throw new BybitError('BYBIT_UNAVAILABLE','HTTP '+r.status);}
   const j=await r.json().catch(()=>null);
   if(!j||typeof j!=='object')throw new BybitError('BYBIT_BAD_RESPONSE','HTTP '+r.status);
   const rc=Number(j.retCode);
   if(rc===0)return {result:j.result||{},time:Number(j.time)||this.now()};
   if(rc===10006&&attempt<3){const reset=Number(r.headers?.get?.('X-Bapi-Limit-Reset-Timestamp'));const w=Number.isFinite(reset)&&reset>this.now()?Math.min(reset-this.now()+200,10000):2000*(attempt+1);await this.sleep(w);continue;}
   if(rc===10002&&attempt<1){await this.syncTime().catch(()=>{});continue;}
   if([10003,10004,10005,10007,10009,10010,33004].includes(rc))throw new BybitError('BYBIT_AUTH_ERROR','retCode '+rc+' '+String(j.retMsg||'').slice(0,80),{retCode:rc});
   if(rc===10006)throw new BybitError('BYBIT_RATE_LIMIT','retCode 10006',{retCode:rc});
   throw new BybitError('BYBIT_API_ERROR','retCode '+rc+' '+String(j.retMsg||'').slice(0,80),{retCode:rc});
  }
 }
 async pages(path,params,max=200){const out=[];let cursor='';for(let i=0;i<max;i++){const {result}=await this.get(path,{...params,cursor:cursor||undefined});const list=Array.isArray(result.list)?result.list:[];out.push(...list);cursor=String(result.nextPageCursor||'');if(!cursor||!list.length)return out;}throw new BybitError('BYBIT_TOO_MANY_PAGES',path);}
}

// ---- 응답 → Supabase 행(허용 칸만) ----------------------------------------------------------
const pick=(o,keys)=>{const x={};for(const k of keys)if(o[k]!==undefined&&o[k]!==null&&o[k]!=='')x[k]=o[k];return x;};
export function pickExec(e){
 if(!e||typeof e!=='object'||!EXEC_TYPES.has(e.execType))return null;
 const sym=String(e.symbol||'');if(!/^[A-Z0-9]{1,30}USDT$/.test(sym))return null;
 const id=String(e.execId||'');if(!/^[A-Za-z0-9_-]{1,64}$/.test(id))throw new BybitError('BYBIT_BAD_EXEC',id.slice(0,20));
 const x=pick(e,['orderId','orderLinkId','orderType','stopOrderType','createType','feeCurrency']);
 for(const k of Object.keys(x))x[k]=String(x[k]).slice(0,64);
 const price=dec(e.execPrice),qty=dec(e.execQty),fee=dec(e.execFee)??'0';
 if(!price||!qty||Number(price)<=0||Number(qty)<=0||!/^\d{12,14}$/.test(String(e.execTime))||!['Buy','Sell'].includes(e.side))throw new BybitError('BYBIT_BAD_EXEC',id.slice(0,20));
 Object.assign(x,{execId:id,symbol:sym,side:e.side,execType:e.execType,execTime:String(e.execTime),execPrice:price,execQty:qty,execFee:fee});
 for(const k of ['feeRate','closedSize','markPrice']){const v=dec(e[k]);if(v!==null)x[k]=v;}
 if(typeof e.isMaker==='boolean')x.isMaker=e.isMaker;if(Number.isSafeInteger(e.seq))x.seq=e.seq;
 return x;
}
export function pickLog(l){
 const size=dec(l.size),cash=dec(l.cashFlow);if(size===null||cash===null)return null;
 const x={size,cashFlow:cash};for(const k of ['fee','change','qty','tradePrice']){const v=dec(l[k]);if(v!==null)x[k]=v;}
 if(/^\d{12,14}$/.test(String(l.transactionTime)))x.transactionTime=String(l.transactionTime);if(['Buy','Sell','None'].includes(l.side))x.side=l.side;return x;
}
export function pickFunding(l){
 const sym=String(l.symbol||''),f=dec(l.funding),size=dec(l.size);
 if(!/^[A-Z0-9]{1,30}USDT$/.test(sym)||f===null||size===null||!/^\d{12,14}$/.test(String(l.transactionTime)))return null;
 const x={symbol:sym,transactionTime:String(l.transactionTime),funding:f,size};
 for(const k of ['feeRate','tradePrice','cashBalance']){const v=dec(l[k]);if(v!==null)x[k]=v;}if(['Buy','Sell','None'].includes(l.side))x.side=l.side;return x;
}

// ---- 조회 ------------------------------------------------------------------------------------
export async function fetchExecutions(c,start,end){
 const rows=await c.pages('/v5/execution/list',{category:'linear',settleCoin:'USDT',startTime:start,endTime:end,limit:100});
 const out=new Map();for(const e of rows){const x=pickExec(e);if(x)out.set(x.execId,x);}return [...out.values()].sort((a,b)=>Number(a.execTime)-Number(b.execTime)||(a.execId<b.execId?-1:1));
}
// TRADE 행 = 체결별 포지션 크기(size, 방향 있음)·실현손익(cashFlow) / SETTLEMENT 행 = 펀딩(funding +받음 −냄)
export async function fetchLogs(c,start,end){
 const rows=await c.pages('/v5/account/transaction-log',{accountType:'UNIFIED',category:'linear',currency:'USDT',startTime:start,endTime:end,limit:50},400);
 const trades=new Map(),funding=new Map();
 for(const l of rows){
  if(l?.category&&l.category!=='linear')continue;
  if(l?.type==='TRADE'&&typeof l.tradeId==='string'&&l.tradeId){const x=pickLog(l);if(x)trades.set(l.tradeId,x);}
  else if(l?.type==='SETTLEMENT'){const x=pickFunding(l);if(x)funding.set(x.symbol+':'+x.transactionTime,x);}
 }
 return {trades,funding:[...funding.values()].sort((a,b)=>Number(a.transactionTime)-Number(b.transactionTime))};
}
export async function fetchEquity(c){
 const {result,time}=await c.get('/v5/account/wallet-balance',{accountType:'UNIFIED',coin:'USDT'});
 const acct=(result.list||[]).find(a=>a&&a.accountType==='UNIFIED')||(result.list||[])[0];if(!acct)throw new BybitError('BYBIT_NO_UNIFIED_ACCOUNT');
 const usdt=(acct.coin||[]).find(x=>x&&x.coin==='USDT')||{};
 return {equity:dec(usdt.equity)??'0',wallet:dec(usdt.walletBalance)??'0',upl:dec(usdt.unrealisedPnl)??'0',...(dec(acct.totalEquity)!==null?{total:dec(acct.totalEquity)}:{}),asOf:time};
}
export async function fetchPositions(c){
 const {result}=await c.get('/v5/position/list',{category:'linear',settleCoin:'USDT',limit:200});
 return (result.list||[]).filter(p=>p&&Number(p.size)>0&&/^[A-Z0-9]{1,30}USDT$/.test(String(p.symbol))).slice(0,200).map(p=>{const x={symbol:p.symbol,side:p.side==='Sell'?'Sell':'Buy'};for(const k of ['size','avgPrice','markPrice','unrealisedPnl','leverage','stopLoss','takeProfit','liqPrice','positionValue']){const v=dec(p[k]);if(v!==null)x[k]=v;}if(Number.isInteger(p.positionIdx))x.positionIdx=p.positionIdx;if(p.tradeMode===1)x.mode='isolated';else if(p.tradeMode===0)x.mode='cross';return x;});
}
// 키 정보: uid · 읽기 전용 여부. readOnly !== 1 이면 수집하지 않음.
export async function keyInfo(c){
 const {result}=await c.get('/v5/user/query-api',{});
 const uid=String(result.userID??result.uid??'');if(!/^[0-9]{1,20}$/.test(uid))throw new BybitError('BYBIT_BAD_KEY_INFO');
 return {uid,readOnly:Number(result.readOnly)===1,ips:Array.isArray(result.ips)?result.ips.slice(0,5):[],expiredAt:result.expiredAt||null};
}

// 체결 + 같은 tradeId 거래 로그 짝짓기
export function pair(execs,logs){return execs.map(e=>({exec:e,log:logs.trades.get(e.execId)||null}));}
// [a,b] 를 7일 창으로
export function windows(a,b,size=WINDOW_MS){const out=[];for(let s=a;s<b;s+=size+1)out.push([s,Math.min(b,s+size)]);return out;}

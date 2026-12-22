// v164 / collector 1.3.0: US-stock candles for the trade journal chart (kiwoom-chart1.sql).
// Reads the Kiwoom chart TRs (usa06011 minute, usa06012 daily; POST /api/us/chart, read-only) for symbols the user
// traded or holds, and on the app's request (kw_chart_req), then upserts bars into Supabase kw_bars via kw_chart_push.
// Never places orders; never sends Kiwoom keys/account anywhere but api.kiwoom.com.
//
// Unconfirmed upstream facts (handled defensively, see README):
//  - Time zone of usa06011 cntr_tm (YYYYMMDDHHmmss). The official example (08:08, 1-2 shares, bus_dt = same date) looks
//    like US/Eastern pre-market. detectTz() looks for proof in the data (a bar that would lie in the future as ET => KST;
//    a bar dated before its business date bus_dt => ET overnight session; one dated after => KST early morning).
//    Without proof: KW_CHART_TZ (default America/New_York). Every row stores the raw clock (tm) and the zone used (tz).
//  - Whether cntr_tm is the bar's start or end (start assumed, like HL candles).
//  - strt_dt semantics (start vs reference date). Results are newest -> oldest; we page with cont-yn/next-key until the
//    window is covered or the page cap is hit, and keep only bars inside the window.
import {setTimeout as delay} from 'node:timers/promises';

export const CHART_BASE='https://api.kiwoom.com';
export const CHART_URL='/api/us/chart';
export type Zone='America/New_York'|'Asia/Seoul';
export type Res='1m'|'60m'|'1d';
export type Ex='ND'|'NY'|'NA';
export type Bar={s:string,r:Res,t:number,o:string,h:string,l:string,c:string,v:string,tm:string,tz:Zone,ex:Ex|null};
const MIN=60000,HOUR=3600000,DAY=86400000;
const RATE_CODES=new Set(['1700','1701','1702']);
export const SYMBOL_RE=/^[A-Z0-9][A-Z0-9./-]{0,15}$/;

// ---- small helpers ----------------------------------------------------------------------
export function exchangeCode(v:unknown):Ex|null{
 const s=typeof v==='string'?v.trim().toUpperCase():'';if(!s)return null;
 if(s==='ND'||/NASDAQ|나스닥/.test(s))return 'ND';
 if(s==='NY'||/NYSE|뉴욕/.test(s))return 'NY';
 if(s==='NA'||/AMEX|아멕스|ARCA|AMERICAN/.test(s))return 'NA';
 return null;
}
// Kiwoom quotes can carry a sign ("+201.36" / "-201.36" = up/down marker) and thousands separators.
export function num(v:unknown):number|null{
 if(typeof v==='number')return Number.isFinite(v)?Math.abs(v):null;
 if(typeof v!=='string')return null;const s=v.trim().replace(/,/g,'').replace(/^[+-]/,'');
 if(!/^\d+(\.\d+)?$/.test(s))return null;const n=Number(s);return Number.isFinite(n)?n:null;
}
export function decStr(n:number,dp=8){let s=n.toFixed(dp);if(s.includes('.'))s=s.replace(/0+$/,'').replace(/\.$/,'');return s;}
function offsetMin(ms:number,tz:Zone){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
 return (Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)-ms)/MIN;
}
// Wall clock (YYYYMMDD[HHmmss]) in a zone -> UTC ms. DST gaps resolve to the later offset.
export function wallToUtc(tm:string,tz:Zone):number{
 if(!/^\d{8}(\d{6})?$/.test(tm))return NaN;
 const y=+tm.slice(0,4),mo=+tm.slice(4,6),d=+tm.slice(6,8),h=tm.length>8?+tm.slice(8,10):0,mi=tm.length>8?+tm.slice(10,12):0,se=tm.length>8?+tm.slice(12,14):0;
 if(mo<1||mo>12||d<1||d>31||h>23||mi>59||se>59)return NaN;
 const g=Date.UTC(y,mo-1,d,h,mi,se);if(!Number.isFinite(g))return NaN;
 let t=g-offsetMin(g,tz)*MIN;t=g-offsetMin(t,tz)*MIN;return t;
}
export function ymd(ms:number,tz:Zone|'UTC'){return new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms)).replaceAll('-','');}
const kstMidnight=(d:string)=>wallToUtc(d.replaceAll('-','')+'000000','Asia/Seoul');

// ---- time zone detection -------------------------------------------------------------------
export function detectTz(rows:any[],now:number):{tz:Zone|null,et:number,kst:number}{
 let et=0,kst=0;
 for(const r of rows||[]){const tm=String(r?.cntr_tm??'').trim(),bus=String(r?.bus_dt??'').trim();if(!/^\d{14}$/.test(tm))continue;
  if(wallToUtc(tm,'America/New_York')>now+10*MIN)kst++;        // as ET it would be in the future
  if(/^\d{8}$/.test(bus)){const d=tm.slice(0,8);if(d<bus)et++;else if(d>bus)kst++;}
 }
 return {tz:et&&!kst?'America/New_York':kst&&!et?'Asia/Seoul':null,et,kst};
}

// ---- normalisation ----------------------------------------------------------------------------
export function normalizeMinute(rows:any[],s:string,r:Res,tz:Zone,ex:Ex|null):Bar[]{
 const out=new Map<number,Bar>();
 for(const x of rows||[]){if(!x||typeof x!=='object')continue;const tm=String(x.cntr_tm??'').trim();if(!/^\d{14}$/.test(tm))continue;
  const o=num(x.open_pric)??0,h0=num(x.high_pric)??0,l0=num(x.low_pric)??0,c=num(x.cur_prc)??0,v=num(x.trde_qty)??0;
  if(!(o>0&&h0>0&&l0>0&&c>0))continue;const t=wallToUtc(tm,tz);if(!Number.isFinite(t))continue;
  const h=Math.max(o,h0,c,l0),l=Math.min(o,l0,c,h0);
  out.set(t,{s,r,t,o:decStr(o),h:decStr(h),l:decStr(l),c:decStr(c),v:decStr(v,4),tm,tz,ex});}
 return [...out.values()].sort((a,b)=>a.t-b.t);
}
// Daily bar t = 00:00 America/New_York of its date (the bar covers that US trading date).
export function normalizeDaily(rows:any[],s:string,ex:Ex|null):Bar[]{
 const out=new Map<number,Bar>();
 for(const x of rows||[]){if(!x||typeof x!=='object')continue;const dt=String(x.dt??x.bus_dt??'').trim();if(!/^\d{8}$/.test(dt))continue;
  const o=num(x.open_pric)??0,h0=num(x.high_pric)??0,l0=num(x.low_pric)??0,c=num(x.cur_prc)??0,v=num(x.acc_trde_qty??x.trde_qty)??0;
  if(!(o>0&&h0>0&&l0>0&&c>0))continue;const t=wallToUtc(dt+'000000','America/New_York');if(!Number.isFinite(t))continue;
  out.set(t,{s,r:'1d',t,o:decStr(o),h:decStr(Math.max(o,h0,c,l0)),l:decStr(Math.min(o,l0,c,h0)),c:decStr(c),v:decStr(v,4),tm:dt,tz:'America/New_York',ex});}
 return [...out.values()].sort((a,b)=>a.t-b.t);
}

// ---- what to fetch on our own ---------------------------------------------------------------------
// A Kiwoom order date D (Korean date key) covers the day/overnight/pre/regular/after sessions from about 10:00 KST on D
// to about 10:00 KST on D+1 (before 2026-12-07 the key switched at midnight). The 1-minute window is generous on both
// sides so either reading of the order clock stays inside it.
export type Job={key:string,s:string,r:Res,from:number,to:number,live:boolean,why:string};
export function autoJobs(snaps:any[],now:number):Job[]{
 const days=new Map<string,Set<string>>(),held=new Set<string>();let newest:any=null;
 for(const s of snaps||[]){if(!s||typeof s.orderDate!=='string')continue;
  for(const o of s.orders||[]){if(typeof o?.symbol!=='string'||!SYMBOL_RE.test(o.symbol)||!(Number(o.reportedQuantity)>0))continue;
   if(!days.has(s.orderDate))days.set(s.orderDate,new Set());(days.get(s.orderDate) as Set<string>).add(o.symbol);}
  if(!newest||s.asOf>newest.asOf)newest=s;}
 for(const p of newest?.positions||[])if(typeof p?.symbol==='string'&&SYMBOL_RE.test(p.symbol)&&Number(p.quantity)>0)held.add(p.symbol);
 const jobs:Job[]=[],syms=new Set<string>();
 const add=(s:string,r:Res,from:number,to:number,why:string)=>{const end=Math.min(to,now);if(!(end>from))return;jobs.push({key:s+'|'+r+'|'+from,s,r,from,to:end,live:to>now-30*MIN,why});syms.add(s);};
 for(const [d,set] of [...days.entries()].sort())for(const s of set){const k=kstMidnight(d);if(!Number.isFinite(k))continue;
  add(s,'1m',k+8*HOUR,k+DAY+14*HOUR,'trade '+d);add(s,'60m',k-12*DAY,k+3*DAY,'trade '+d);}
 const today=ymd(now,'Asia/Seoul');const k0=wallToUtc(today+'000000','Asia/Seoul');
 for(const s of held){add(s,'1m',k0-16*HOUR,k0+DAY+14*HOUR,'holding');add(s,'60m',k0-12*DAY,k0+3*DAY,'holding');}
 for(const s of syms)add(s,'1d',now-400*DAY,now+DAY,'daily');
 const seen=new Set<string>();return jobs.filter(j=>!seen.has(j.key)&&!!seen.add(j.key));
}

// ---- worker -----------------------------------------------------------------------------------------------
type Rpc={call:(name:any,body:Record<string,unknown>)=>Promise<any>};
type Log=(level:'INFO'|'WARN'|'ERROR',msg:string)=>void;
export class ChartWorker{
 env:NodeJS.ProcessEnv;journal:any;rpc:Rpc;token:string;fetcher:typeof fetch;now:()=>number;log:Log;sleep:(ms:number)=>Promise<unknown>;
 tz:Zone;tzFixed:boolean;tzSeen:{et:number,kst:number}={et:0,kst:0};tzSaid='';exMap=new Map<string,Ex|null>();
 done=new Map<string,{at:number,complete:boolean,n:number}>();blockedUntil=0;failures=0;lastError:string|null=null;sqlMissing=false;
 lastChartAt=0;stats={calls:0,bars:0,pushed:0,requests:0,rounds:0};maxPages:number;perRound:number;
 constructor(env:NodeJS.ProcessEnv,journal:any,rpc:Rpc,token:string,{fetcher=fetch,now=Date.now,log,sleep=(ms:number)=>delay(ms)}:{fetcher?:typeof fetch,now?:()=>number,log:Log,sleep?:(ms:number)=>Promise<unknown>}){
  this.env=env;this.journal=journal;this.rpc=rpc;this.token=token;this.fetcher=fetcher;this.now=now;this.log=log;this.sleep=sleep;
  const z=String(env.KW_CHART_TZ||'auto');this.tzFixed=z==='America/New_York'||z==='Asia/Seoul';this.tz=this.tzFixed?z as Zone:'America/New_York';
  this.maxPages=Math.max(1,Math.min(60,Number(env.KW_CHART_MAX_PAGES)||25));this.perRound=Math.max(1,Math.min(30,Number(env.KW_CHART_JOBS_PER_ROUND)||6));
 }
 info(){return {chart:'1.3.0',tz:this.tz,tzFixed:this.tzFixed,tzEvidence:this.tzSeen,lastError:this.lastError,failures:this.failures,calls:this.stats.calls,bars:this.stats.bars,requests:this.stats.requests,symbols:this.exMap.size};}
 private fail(code:string){this.failures++;this.lastError=code;const [a,b]=code==='KIWOOM_CHART_RATE_LIMIT'?[2*MIN,15*MIN]:code==='SUPABASE_SQL_NOT_INSTALLED'?[30*MIN,60*MIN]:code==='KIWOOM_CHART_AUTH_ERROR'||code==='SUPABASE_TOKEN_REJECTED'?[10*MIN,30*MIN]:[MIN,10*MIN];
  const w=Math.min(b,a*2**Math.min(this.failures-1,5));this.blockedUntil=this.now()+w;return w;}
 // One Kiwoom chart call. Shares the journal's token and spacing (chart TR limit 5/s, peak 3/s; we stay <= ~2/s).
 async call(apiId:'usa06011'|'usa06012',body:Record<string,string>,next=''){
  for(let i=0;i<150&&this.journal.busy;i++)await this.sleep(200);
  const gap=Math.max(0,450-(Date.now()-Math.max(this.lastChartAt,this.journal.lastRequestAt||0)));if(gap)await this.sleep(gap);
  this.lastChartAt=Date.now();this.journal.lastRequestAt=this.lastChartAt;this.stats.calls++;
  const signal=AbortSignal.timeout(20000);let token:string;
  try{token=await this.journal.authenticate(signal);}catch(e:any){throw Error(/AUTH|NOT_CONFIGURED/.test(String(e?.message))?'KIWOOM_CHART_AUTH_ERROR':'KIWOOM_CHART_NETWORK_ERROR');}
  let r:Response;
  try{r=await this.fetcher(CHART_BASE+CHART_URL,{method:'POST',redirect:'error',signal,headers:{'Content-Type':'application/json;charset=UTF-8',authorization:'Bearer '+token,'api-id':apiId,'cont-yn':next?'Y':'N','next-key':next},body:JSON.stringify(body)});}
  catch{throw Error('KIWOOM_CHART_NETWORK_ERROR');}
  if(r.status===429)throw Error('KIWOOM_CHART_RATE_LIMIT');
  if(r.status===401||r.status===403){this.journal.token='';this.journal.expiry=0;throw Error('KIWOOM_CHART_AUTH_ERROR');}
  if(!r.ok)throw Error('KIWOOM_CHART_HTTP_'+r.status);
  const raw=await r.text();if(raw.length>6_000_000)throw Error('KIWOOM_CHART_TOO_LARGE');
  let data:any;try{data=JSON.parse(raw);}catch{throw Error('KIWOOM_CHART_SCHEMA_CHANGED');}
  const code=String(data?.return_code??'0');
  if(code!=='0'){
   if(RATE_CODES.has(code))throw Error('KIWOOM_CHART_RATE_LIMIT');
   if(/조회.{0,4}내역.{0,4}없|데이터.{0,4}없|없습니다/.test(String(data?.return_msg||'')))return {rows:[],more:false,next:''};
   const e:any=Error('KIWOOM_CHART_API_ERROR');e.detail=code+' '+String(data?.return_msg||'').replace(/[\u0000-\u001f]/g,' ').slice(0,120);throw e;}
  const rows=Array.isArray(data.result_list)?data.result_list:Array.isArray(data.result_lsit)?data.result_lsit:[];
  const more=r.headers.get('cont-yn')==='Y',nk=r.headers.get('next-key')||'';
  return {rows,more:more&&!!nk,next:nk};
 }
 // Bars of one series inside [from,to]. Newest -> oldest pages until the window start is passed.
 async series(s:string,ex:Ex,res:Res,from:number,to:number){
  const api=res==='1d'?'usa06012':'usa06011';
  const body:Record<string,string>={stex_tp:ex,stk_cd:s,strt_dt:ymd(Math.min(to,this.now()),'America/New_York'),upd_stkpc_tp:'0',exrt_appl_tp:'0'};
  if(res!=='1d')body.tic_scope=res==='60m'?'60':'1';
  const all:any[]=[];let next='',pages=0,seen=new Set<string>();
  for(;pages<this.maxPages;){
   const p=await this.call(api,body,next);pages++;all.push(...p.rows);
   if(res!=='1d'&&!this.tzFixed){const d=detectTz(p.rows,this.now());this.tzSeen.et+=d.et;this.tzSeen.kst+=d.kst;}
   const oldest=this.oldest(p.rows,res);
   if(!p.more||!p.rows.length||(Number.isFinite(oldest)&&oldest<from))break;
   if(seen.has(p.next))break;seen.add(p.next);next=p.next;
  }
  this.decideTz();
  const bars=(res==='1d'?normalizeDaily(all,s,ex):normalizeMinute(all,s,res,this.tz,ex)).filter(b=>b.t>from-(res==='1d'?DAY:res==='60m'?HOUR:MIN)&&b.t<=to); // bars that overlap the window
  return {bars,pages,rows:all.length};
 }
 private oldest(rows:any[],res:Res){let m=Infinity;for(const x of rows||[]){const tm=String(res==='1d'?(x?.dt??''):(x?.cntr_tm??''));const t=res==='1d'?wallToUtc(tm+'000000','America/New_York'):wallToUtc(tm,this.tz);if(t<m)m=t;}return m;}
 private decideTz(){if(this.tzFixed)return;const {et,kst}=this.tzSeen;const want:Zone|null=et&&!kst?'America/New_York':kst&&!et?'Asia/Seoul':null;
  const say=want?`봉 시각 시간대 = ${want} (근거 ET ${et} · KST ${kst})`:et&&kst?`봉 시각 시간대 근거가 엇갈림(ET ${et} · KST ${kst}) → ${this.tz} 유지`:'';
  if(want&&want!==this.tz){this.log('WARN',`봉 시각 시간대를 ${this.tz} → ${want} 로 바꿉니다 (근거 ET ${et} · KST ${kst}). 이미 올린 봉은 다음 수집 때 새 시각으로 다시 올라갑니다.`);this.tz=want;}
  if(say&&say!==this.tzSaid){this.log('INFO',say);this.tzSaid=say;}}
 // Exchange code: from the account TRs' stex_nm when known, else probe ND -> NY -> NA with one daily call each.
 async exchange(s:string):Promise<Ex|null>{
  const known=exchangeCode(this.journal.exchanges?.get?.(s));if(known){this.exMap.set(s,known);return known;}
  if(this.exMap.has(s))return this.exMap.get(s)??null;
  for(const ex of ['ND','NY','NA'] as Ex[]){const p=await this.call('usa06012',{stex_tp:ex,stk_cd:s,strt_dt:ymd(this.now(),'America/New_York'),upd_stkpc_tp:'0',exrt_appl_tp:'0'});
   if(normalizeDaily(p.rows,s,ex).length){this.exMap.set(s,ex);this.log('INFO',`${s} 거래소 ${ex} (차트 조회로 확인)`);return ex;}}
  this.exMap.set(s,null);this.log('WARN',`${s} 거래소를 찾지 못했습니다(ND·NY·NA 모두 봉 없음) · 이 종목 차트는 건너뜁니다.`);return null;
 }
 async push(bars:Bar[],done:any[]){
  for(let i=0;i<bars.length||(i===0&&done.length);i+=2500){
   const part=bars.slice(i,i+2500),last=i+2500>=bars.length;
   const out=await this.rpc.call('kw_chart_push',{p_token:this.token,p_payload:{v:1,bars:part,done:last?done:[],info:this.info(),tz:this.tz}});
   this.stats.pushed+=Number(out?.bars)||0;if(last)break;}
 }
 // One round: app requests first (the user is waiting), then our own due jobs. Returns a small summary.
 async round(snaps:any[],{paused=false}:{paused?:boolean}={}){
  const t=this.now();this.stats.rounds++;if(paused||t<this.blockedUntil)return {skipped:true};
  const sum={requests:0,jobs:0,bars:0,errors:0};
  try{
   const pulled=await this.rpc.call('kw_chart_pull',{p_token:this.token,p_limit:5});
   if(this.sqlMissing){this.sqlMissing=false;this.log('INFO','차트 SQL 확인됨 · 봉 수집을 시작합니다.');}
   for(const q of Array.isArray(pulled?.requests)?pulled.requests:[]){
    const id=Number(q.id),s=String(q.symbol||''),r=String(q.res||'') as Res,from=Number(q.from),to=Math.min(Number(q.to),this.now());
    if(!Number.isSafeInteger(id)||!SYMBOL_RE.test(s)||!['1m','60m','1d'].includes(r)||!(to>from)){await this.push([],[{id,status:'error',note:'bad_request'}]);continue;}
    try{const ex=await this.exchange(s);if(!ex){await this.push([],[{id,status:'nodata',note:'exchange_unknown'}]);continue;}
     const got=await this.series(s,ex,r,from,to);sum.requests++;sum.bars+=got.bars.length;this.stats.requests++;this.stats.bars+=got.bars.length;
     await this.push(got.bars,[{id,status:got.bars.length?'done':'nodata',bars:got.bars.length,note:`pages ${got.pages} · rows ${got.rows}`}]);
     this.log('INFO',`차트 요청 #${id} ${s} ${r} · 봉 ${got.bars.length}개 (키움 ${got.pages}쪽)`);}
    catch(e:any){if(/RATE_LIMIT|AUTH|SUPABASE/.test(String(e?.message))){await this.push([],[{id,status:'pending',note:'retry'}]).catch(()=>{});throw e;}
     sum.errors++;await this.push([],[{id,status:'error',note:String(e?.message||'error').slice(0,60)+(e?.detail?' '+e.detail:'')}]);this.log('WARN',`차트 요청 #${id} ${s} 실패 ${e?.message}${e?.detail?' ['+e.detail+']':''}`);}
   }
   const liveEvery=Math.max(1,Number(this.env.KW_CHART_LIVE_MIN)||5)*MIN;let n=0;
   for(const j of autoJobs(snaps,t)){
    const d=this.done.get(j.key);const every=j.r==='1d'?12*HOUR:j.r==='60m'?HOUR:liveEvery;
    if(d&&(d.complete||t-d.at<every))continue;if(n>=this.perRound)break;n++;
    const ex=await this.exchange(j.s);if(!ex){this.done.set(j.key,{at:t,complete:true,n:0});continue;}
    const got=await this.series(j.s,ex,j.r,j.from,j.to);await this.push(got.bars,[]);
    this.done.set(j.key,{at:t,complete:!j.live,n:got.bars.length});sum.jobs++;sum.bars+=got.bars.length;this.stats.bars+=got.bars.length;
    if(!d||!j.live)this.log('INFO',`차트 ${j.s} ${j.r} (${j.why}) · 봉 ${got.bars.length}개`);
   }
   if(this.failures)this.log('INFO','차트 수집 복구됨');this.failures=0;this.lastError=null;
  }catch(e:any){
   const code=/^(KIWOOM_CHART|SUPABASE)_[A-Za-z0-9_]+$/.test(String(e?.message))?e.message:'KIWOOM_CHART_ERROR';sum.errors++;
   if(code==='SUPABASE_SQL_NOT_INSTALLED'){if(!this.sqlMissing)this.log('WARN','차트 SQL(kiwoom-chart1.sql)이 아직 없습니다 · Supabase SQL Editor 에서 실행하면 30분 안에 시작합니다. 주문·손익 수집은 그대로.');this.sqlMissing=true;}
   const w=this.fail(code);if(code!=='SUPABASE_SQL_NOT_INSTALLED')this.log('WARN',`차트 수집 실패 ${code}${e?.detail?' ['+e.detail+']':''} · ${Math.round(w/1000)}초 뒤 다시`);
  }
  return sum;
 }
}

// 나무증권 클라우드 수집기 1.1.6 (매매일지 v173 '국내 주식' 일지). Lightsail 에서 systemd 로 돌며
// 나무 Open API 조회 전용 경로(주문체결 조회·잔고·기간손익 상세·계좌 목록)만 읽어 Supabase nh_push RPC 로 올립니다.
// 주문·정정·취소 API 는 코드에 없음(namuh.mjs READ_PATHS 허용 목록). 앱키·시크릿은 이 서버 .env 에만.
// Supabase 쪽은 publishable(anon) 키 + 수집기 토큰(kwc_… 형식, 앱 '국내 주식' 일지 설정에서 만듦)만. service_role 키는 거부.
// 1.1.6: 나무 주문체결 조회에 체결 시각 칸이 없음(API명세서 261218, 실시간 체결통보 d2 의 conctime 만 있음) → 장중 매분 조회에서 체결수량이 처음 늘어난 회차를 기억(fills-seen.json)해
//        주문 행 fillTimeApprox(이번 조회 응답 시각) · fillTimeAfter(앞 조회 요청 시각) = '이 사이에 체결'. 앞 조회가 없거나 멀면(꺼져 있던 구간) 창 없이 fillSeenAt 만. 나무 호출 수는 그대로.
// 1.1.0: 나무 접근 토큰은 chart-viewer Worker(NH_TOKEN_URL) 한 곳에서 받음(nhtoken.mjs). NH_TOKEN_URL·CF 서비스 토큰이 비면 '설정 필요' — 나무를 전혀 부르지 않음(자체 발급도 안 함).
import {VERSION,CALL_GAP_MS,MIN,DAY,MASTER_URL,NamuhClient,NamuhError,TokenStore,accountHash,checkDate,dec,ymd,kstDate,kstParts,parseMaster,normalizeOrder,normalizeRealized,normalizeBalance,accountTotal,fillSummary,taxRates,code,isStopRow,stopInfo,stopCandidates} from './namuh.mjs';
import {TokenBroker,TOKEN_URL_RE} from './nhtoken.mjs';
import {readFile,writeFile,mkdir,rename,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

const PLACEHOLDER=/여기에_붙여넣기/;
export function loadConfig(env){
 const url=String(env.SUPABASE_URL||'').trim().replace(/\/+$/,''),key=String(env.SUPABASE_KEY||'').trim();
 const token=String(env.NH_COLLECTOR_TOKEN||env.KW_COLLECTOR_TOKEN||'').trim();
 const appkey=String(env.NAMUH_APPKEY||'').trim(),appsecret=String(env.NAMUH_APPSECRET||'').trim();
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))throw Error('CONFIG_SUPABASE_URL');
 if(!key||PLACEHOLDER.test(key))throw Error('CONFIG_SUPABASE_KEY');
 if(key.startsWith('sb_secret_'))throw Error('CONFIG_SECRET_KEY_REFUSED');
 if(key.startsWith('eyJ')){try{const p=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8'));if(p&&p.role==='service_role')throw Error('CONFIG_SECRET_KEY_REFUSED');}catch(e){if(e.message==='CONFIG_SECRET_KEY_REFUSED')throw e;}}
 if(!/^kwc_[A-Za-z0-9_-]{43}$/.test(token))throw Error('CONFIG_COLLECTOR_TOKEN');
 if(!appkey||!appsecret||PLACEHOLDER.test(appkey)||PLACEHOLDER.test(appsecret))throw Error('CONFIG_NAMUH_KEY');
 if(!/^[\x21-\x7e]{8,256}$/.test(appkey)||!/^[\x21-\x7e]{8,512}$/.test(appsecret))throw Error('CONFIG_NAMUH_KEY_FORMAT');
 const base=String(env.NAMUH_BASE||'https://api.nhplug.com:8443').trim().replace(/\/+$/,'');
 if(base!=='https://api.nhplug.com:8443')throw Error('CONFIG_NAMUH_BASE'); // 운영 조회만(모의투자 계좌 acct_type 03 은 이 일지 대상 아님)
 const int=(v,d,lo,hi)=>{const n=Number(v);return Number.isInteger(n)?Math.min(hi,Math.max(lo,n)):d;};
 return {url,key,token,appkey,appsecret,base,account:String(env.NAMUH_ACCOUNT||'').replace(/[^\d*]/g,'').replace(/\*+/g,'*').replace(/^\*$/,''),stateDir:String(env.NAMUH_STATE_DIR||'/var/lib/namuh-collector'),
  sessionSec:int(env.NH_SESSION_INTERVAL_SEC,60,30,600),offSec:int(env.NH_OFFHOURS_INTERVAL_SEC,900,300,3600),weekendSec:int(env.NH_WEEKEND_INTERVAL_SEC,1800,600,7200),
  pricePushMin:int(env.NH_PRICE_PUSH_MIN,10,1,120),callGapMs:int(env.NH_CALL_GAP_MS,CALL_GAP_MS,300,2000),tickOffsetSec:int(env.NH_TICK_OFFSET_SEC,37,0,59),closeOff:env.NH_CLOSE_DISABLED==='1',stopsOff:env.NH_STOPS_DISABLED==='1',fillsOff:env.NH_FILLS_DISABLED==='1',rates:taxRates(env),...tokenConfig(env)};
}
/* 1.1.0: NH 토큰 Worker 설정. 셋 중 하나라도 비었거나 '여기에_붙여넣기'면 tokenReady=false(= 설정 필요, 나무 호출 없음). 모양이 틀리면 시작 오류 */
export function tokenConfig(env){
 const v=k=>{const x=String(env[k]||'').trim();return !x||PLACEHOLDER.test(x)?'':x;};
 const tokenUrl=v('NH_TOKEN_URL').replace(/\/+$/,''),cfId=v('NH_TOKEN_CF_CLIENT_ID'),cfSecret=v('NH_TOKEN_CF_CLIENT_SECRET');
 if(tokenUrl&&!TOKEN_URL_RE.test(tokenUrl))throw Error('CONFIG_NH_TOKEN_URL');
 if(cfId&&!/^[\x21-\x7e]{8,256}$/.test(cfId)||cfSecret&&!/^[\x21-\x7e]{8,512}$/.test(cfSecret))throw Error('CONFIG_NH_TOKEN_CF');
 const miss=[!tokenUrl&&'NH_TOKEN_URL',!cfId&&'NH_TOKEN_CF_CLIENT_ID',!cfSecret&&'NH_TOKEN_CF_CLIENT_SECRET'].filter(Boolean);
 return {tokenUrl:tokenUrl||null,cfId,cfSecret,tokenReady:!miss.length,tokenMissing:miss};
}

export function makeLogger(env,out=l=>console.log(l),extra=()=>[]){
 const secrets=()=>[env.NAMUH_APPKEY,env.NAMUH_APPSECRET,env.NH_COLLECTOR_TOKEN,env.KW_COLLECTOR_TOKEN,env.SUPABASE_KEY,env.NAMUH_ACCOUNT,env.NH_TOKEN_CF_CLIENT_ID,env.NH_TOKEN_CF_CLIENT_SECRET,...extra()].filter(x=>typeof x==='string'&&x.trim().length>=4&&!PLACEHOLDER.test(x)).map(x=>x.trim());
 /* 1.1.0: 토큰 값·해시(64자 hex)·JWT 모양도 가림 */
 return (level,msg)=>{let m=String(msg);for(const s of secrets())m=m.split(s).join('[비공개]');m=m.replace(/kwc_[A-Za-z0-9_-]{10,}/g,'kwc_[비공개]').replace(/Bearer\s+\S+/g,'Bearer [비공개]').replace(/\b[0-9a-fA-F]{40,}\b/g,'[비공개]').replace(/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]*)?/g,'[비공개]').replace(/[\u0000-\u001f]/g,' ').slice(0,600);out(`${new Date().toISOString()} ${level} ${m}`);};
}

export class SupabaseRpc{
 constructor(cfg,fetcher=globalThis.fetch,sleep=ms=>new Promise(r=>setTimeout(r,ms))){this.cfg=cfg;this.fetcher=fetcher;this.sleep=sleep;}
 async call(name,body){
  if(!['nh_push','nh_heartbeat','nh_push_balance'].includes(name))throw Error('SUPABASE_RPC_NOT_ALLOWED');
  const headers={'Content-Type':'application/json',apikey:this.cfg.key};if(this.cfg.key.startsWith('eyJ'))headers.Authorization='Bearer '+this.cfg.key;
  const payload=JSON.stringify(body);if(payload.length>1_400_000)throw Error('SUPABASE_PAYLOAD_TOO_LARGE');
  for(let attempt=0;;attempt++){
   let r;try{r=await this.fetcher(this.cfg.url+'/rest/v1/rpc/'+name,{method:'POST',headers,body:payload,redirect:'error',signal:AbortSignal.timeout(30000)});}
   catch{if(attempt<2){await this.sleep(2000*2**attempt);continue;}throw Error('SUPABASE_NETWORK_ERROR');}
   if(r.status===429||r.status>=500){if(attempt<2){await this.sleep(r.status===429?65000:2000*2**attempt);continue;}throw Error('SUPABASE_UNAVAILABLE_'+r.status);}
   const text=await r.text();let data=null;try{data=JSON.parse(text);}catch{}
   const m=String(data?.message||'');
   if(r.status===401||r.status===403||/invalid collector token/.test(m))throw Error('SUPABASE_TOKEN_REJECTED');
   if(r.status===404||/nh_(push|heartbeat|push_balance)/.test(m)&&/does not exist|schema cache|Could not find/.test(m))throw Error('SUPABASE_SQL_NOT_INSTALLED');
   if(!r.ok)throw Error('SUPABASE_HTTP_'+r.status);
   if(!data||typeof data!=='object')throw Error('SUPABASE_BAD_RESPONSE');
   if(data.ok===false){if(data.error==='rate_limited'&&attempt<2){await this.sleep(65000);continue;}throw Error('SUPABASE_REJECTED_'+String(data.error||'unknown').replace(/[^a-z_]/g,'').slice(0,40));}
   return data;
  }
 }
}

/* 국내 장 시간(KST): NXT 프리 08:00–08:50 · KRX 09:00–15:30 · NXT 애프터 15:30–20:00. 평일 07:50–20:10 = 장중 간격 */
/* 1.1.4: 다음 회차까지 기다릴 ms — 회차 시작을 (epoch 기준) 주기 배수 + offsetSec 초에 맞춤(장중 60초면 매분 :37초).
   매분 정각(:00)에 몰리는 다른 호출(Cron·중계 주기)과 겹치지 않게. 남은 시간이 주기 절반 미만이면 한 주기 뒤(재시작 직후 두 번 연달아 부르지 않게) */
export function nextDelay(now,intervalSec,offsetSec=37){const P=Math.max(1,Number(intervalSec)||60)*1000,off=((Number(offsetSec)||0)%60)*1000;
 let t=Math.floor((now-off)/P)*P+off+P;while(t-now<Math.max(1000,P/2))t+=P;return t-now;}
/* 1.1.6: 'YYYY-MM-DDTHH:MM:SS+09:00'(한국 시각, 초까지) — toISOString 에 기대지 않음 */
export function kstIso(ms){const d=new Date(Math.floor(ms/1000)*1000+9*3600000),p=(v,n=2)=>String(v).padStart(n,'0');
 return `${p(d.getUTCFullYear(),4)}-${p(d.getUTCMonth()+1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}+09:00`;}
export function phase(ms){const p=kstParts(ms);if(p.wd==='Sat'||p.wd==='Sun')return 'weekend';return p.hm>=7*60+50&&p.hm<=20*60+10?'session':'offhours';}

export class Collector{
 constructor(env,{fetcher=globalThis.fetch,now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms)),log=makeLogger(env),store,wfetch}={}){
  this.cfg=loadConfig(env);this.env=env;this.now=now;this.sleep=sleep;this.fetcher=fetcher;
  const base=log;this.log=(lv,m)=>base(lv,this.broker?this.broker.mask(m):m); // 1.1.0: 토큰·해시는 어떤 로그 줄에도 안 나감
  const st=store||new TokenStore(this.cfg.stateDir);
  this.api=new NamuhClient({appkey:this.cfg.appkey,appsecret:this.cfg.appsecret,base:this.cfg.base,fetcher,now,sleep,store:st,log:this.log,gapMs:this.cfg.callGapMs});
  this.broker=new TokenBroker({url:this.cfg.tokenUrl,cfId:this.cfg.cfId,cfSecret:this.cfg.cfSecret,keyHash:this.api.keyHash,issuer:()=>this.api.issue(),store:st,now,log:this.log,...(wfetch?{wfetch}:{})});
  this.api.broker=this.broker;
  this.rpc=new SupabaseRpc(this.cfg,fetcher,sleep);this.acct=null;this.acctHash=null;this.acctAt=0;this.master=null;this.masterAt=0;this.names=new Map();
  this.sent=new Map();this.lastError=null;this.ticks=0;this.closeDone=null;this.lastBalance=null;
 }
 async account(){if(this.acct&&this.now()-this.acctAt<6*3600000)return this.acct;const a=await this.api.account(this.cfg.account);
  if(!this.pickLogged){this.pickLogged=true;this.log(a.note?'WARN':'INFO',`나무 계좌 **${a.picked} 사용 (acct_type ${a.type||'빈 값'} · ${a.how}${a.note?' · '+a.note:''})`);}
  /* 1.0.2: 운영 계좌가 여럿인데 NAMUH_ACCOUNT 가 비었으면 한 번만 경고(끝 2자리만) */
  if(!this.cfg.account&&a.count>1&&!this.multiWarned){this.multiWarned=true;this.log('WARN',`나무 운영 계좌 ${a.count}개(${a.list.filter(x=>!x.dup&&(x.type==='01'||x.type==='02')).map(x=>'**'+x.tail+' '+x.type).join(', ')}) · NAMUH_ACCOUNT 비어 있어 **${a.picked}(${a.type}) 사용 · 다른 계좌면 .env 에 NAMUH_ACCOUNT=끝자리 넣고 재시작`);}
  if(this.acctHash&&this.acctHash!==accountHash(a.acct))throw new NamuhError('NAMUH_ACCOUNT_CHANGED');this.acct=a.acct;this.acctHash=accountHash(a.acct);this.acctAt=this.now();this.acctCount=a.count;return this.acct;}
 /* 종목 마스터: 하루 한 번(파일 캐시). 실패해도 수집은 계속(응답의 종목명 사용) */
 async loadMaster(){
  if(this.master&&this.now()-this.masterAt<20*3600000)return this.master;
  const file=join(this.cfg.stateDir,'m_new_stock.mst');let buf=null;
  try{const r=await this.fetcher(MASTER_URL,{redirect:'follow',signal:AbortSignal.timeout(30000)});if(r.ok){const ab=new Uint8Array(await r.arrayBuffer());parseMaster(ab);buf=ab;
    try{await mkdir(this.cfg.stateDir,{recursive:true});const tmp=file+'.tmp';await writeFile(tmp,ab,{mode:0o600});await rename(tmp,file);}catch{}}}catch{}
  if(!buf){try{buf=new Uint8Array(await readFile(file));}catch{}}
  try{if(buf){this.master=parseMaster(buf);this.masterAt=this.now();for(const [c,m] of this.master)if(m.name)this.names.set(c,m.name);}}catch(e){this.log('WARN','종목 마스터 읽기 실패 · '+(e.code||e.message)+' · 응답의 종목명을 씁니다');}
  if(!this.master){this.master=new Map();this.masterAt=this.now()-19*3600000;} // 1시간 뒤 다시
  return this.master;
 }
 /* 한 주문일 스냅샷(주문 + 실현 + 지금 잔고) */
 async snapshot(date,{balance}={}){
  checkDate(date);const acct=await this.account();const master=await this.loadMaster();const warnings=['주문일(한국 날짜) 기준 조회입니다. 나무 주문체결 조회에는 체결 시각이 없어 시각은 비워 둡니다(1.1.6: 장중 매분 조회에서 체결을 처음 본 구간을 fillTimeAfter~fillTimeApprox 로 붙임).','실현손익·수수료·세금은 나무 기간손익 상세(HTS 8224) 보고값입니다(나무 설명: 수수료율 가정 계산이라 실제와 다를 수 있음).','보유잔고는 조회 시점 값입니다.'];
  const fReq=this.now();const o=await this.api.pages('/krstock/inquiry/v1/dailyOrderExecution',{orr_dt:ymd(date),act_no:acct,orr_mkt_cd:'00',ost_cns_dit:'1'},'Output_0');const fAt=this.now();
  for(const r of o.rows){const c=code(r&&r.iem_cd);if(c&&r.iem_nm&&!this.names.has(c))this.names.set(c,String(r.iem_nm).trim().slice(0,60));}
  const orders=new Map(),hints={},cancelled=new Set();let stopFail=false;
  for(const raw of o.rows){const row=normalizeOrder(raw,date,this.names);if(!row)continue;if(row.market)hints[row.symbol]=row.market;const old=orders.get(row.key);
   if(old&&JSON.stringify(old)!==JSON.stringify(row)){/* 같은 주문번호 행이 둘(분할 체결 표시 등) → 수량 합·가격 가중 */const q=Number(old.reportedQuantity)+Number(row.reportedQuantity);
    if(q>0){old.reportedPrice=String(Math.round(((Number(old.reportedPrice||0)*Number(old.reportedQuantity))+(Number(row.reportedPrice||0)*Number(row.reportedQuantity)))/q*10000)/10000);old.reportedQuantity=String(q);}continue;}
   orders.set(row.key,row);}
  /* 1.1.3: 전체(ost_cns_dit 0) 조회에서 스톱지정가 주문만 더함(위 체결 조회 '1' 에는 미체결 주문이 안 나옴) → 주문 행 stopPrice. 취소·거부(스톱 칸 없음)·이미 있는 주문번호는 안 더함. 실패해도 스냅샷은 계속 */
  if(!this.cfg.stopsOff){try{const u=await this.api.pages('/krstock/inquiry/v1/dailyOrderExecution',{orr_dt:ymd(date),act_no:acct,orr_mkt_cd:'00',ost_cns_dit:'0'},'Output_0');this.stopErr=null;
    for(const raw of u.rows){if(!isStopRow(raw))continue;const c=code(raw&&raw.iem_cd);if(c&&raw.iem_nm&&!this.names.has(c))this.names.set(c,String(raw.iem_nm).trim().slice(0,60));
     const row=normalizeOrder(raw,date,this.names);if(row&&/^취소/.test(row.status))cancelled.add(row.key);if(!row||!row.stopPrice||orders.has(row.key))continue;if(row.market&&!hints[row.symbol])hints[row.symbol]=row.market;orders.set(row.key,row);}}
   catch(e){const c=e.code||String(e.message).split(' ')[0];if(/AUTH|NHTOKEN|NH_TOKEN/.test(c))throw e;stopFail=true;if(this.stopErr!==c){this.stopErr=c;this.log('WARN','주문 전체(스톱지정가) 조회 실패 · '+c+' · 체결 수집은 계속');}}}
  /* 1.1.5: 그날 한 번이라도 본 스톱 주문은 스냅샷에서 안 사라지게(장 마감 뒤 나무가 당일 스톱지정가를 취소·만료로 바꾸거나 조회에서 빼면 회차마다 통째로 다시 만드는 주문 목록에서 stopPrice 가 없어져 앱 최초 손절 근거가 사라졌음) */
  let kept=0;if(!this.cfg.stopsOff){try{kept=await this.keepStops(date,orders,cancelled,stopFail);}catch(e){if(!this.keepErr){this.keepErr=true;this.log('WARN','지난 스톱 기억 실패 · '+(e.code||e.message)+' · 수집은 계속');}}}
  if(kept)warnings.push(`이날 앞서 본 스톱 주문 ${kept}건이 지금 나무 조회에서 사라지거나 취소로 바뀌어 마지막으로 본 값으로 남겨 둡니다(stopLive:false — 최초 손절 근거로만, 현재 스탑 아님).`);
  /* 1.1.6: 체결 첫 관측 구간(오늘 날짜만 새로 관측 · 다른 날짜는 기억한 값만 다시 붙임 — 스냅샷을 통째로 덮어써도 안 사라지게) */
  if(!this.cfg.fillsOff){try{await this.fillSeen(date,orders,fReq,fAt);}catch(e){if(!this.fillErr){this.fillErr=true;this.log('WARN','체결 관측 기억 실패 · '+(e.code||e.message)+' · 수집은 계속');}}}
  if([...orders.values()].some(o=>o.stopPriceSource==='orr_pr'))warnings.push('스톱지정가 가격은 나무 주문가격(지정가)입니다 — 나무 주문체결 조회에 정지조건가 칸이 없습니다.');
  const p=await this.api.pages('/common/inquiry/v1/periodPnlDetail',{act_no:acct,bnc_tp_cd:'0',iqr_dit:'1',orr_dt:ymd(date),fc_sec_trd_nat_cd:'000',cur_cd:'KRW'},'Output_0');
  for(const r of p.rows){const c=code(r&&r.iem_cd);if(c&&r.iem_nm&&!this.names.has(c))this.names.set(c,String(r.iem_nm).trim().slice(0,60));}
  const realized=normalizeRealized(p.rows,date,this.names,master,this.cfg.rates,hints);warnings.push(...realized.warnings);delete realized.warnings;
  let bal=balance;if(!bal)bal=await this.balance();
  return {version:1,journalVersion:1,source:'namuh',executionImport:false,account:this.acctHash,orderDate:date,asOf:this.now(),orders:[...orders.values()],realized,positions:bal.positions,summary:bal.summary,warnings:[...new Set(warnings)].slice(0,50),collector:VERSION};
 }
 /* 1.1.5: 본 스톱 주문 기억(stateDir/stops-seen.json, 0600, 계좌 해시별, 최근 10일). 재시작해도 그날 본 스톱이 남음 */
 async stopMem(){if(this.seenStops&&this.seenAcct===this.acctHash)return this.seenStops;this.seenStops=new Map();this.seenAcct=this.acctHash;
  try{const j=JSON.parse(await readFile(join(this.cfg.stateDir,'stops-seen.json'),'utf8'));
   if(j&&j.v===1&&j.account===this.acctHash&&j.days&&typeof j.days==='object')for(const [d,rows] of Object.entries(j.days))if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Array.isArray(rows))
    this.seenStops.set(d,new Map(rows.filter(r=>r&&typeof r==='object'&&typeof r.key==='string'&&r.key.startsWith(d+':')&&Number(r.stopPrice)>0).map(r=>[r.key,r])));}catch{}
  const min=kstDate(this.now()-10*DAY);if([...this.seenStops.keys()].some(d=>d<min))await this.stopSave().catch(()=>{});
  return this.seenStops;}
 async stopSave(){const m=this.seenStops;if(!m)return;const min=kstDate(this.now()-10*DAY);for(const d of [...m.keys()])if(d<min)m.delete(d);
  const body=JSON.stringify({v:1,account:this.acctHash,days:Object.fromEntries([...m].map(([d,x])=>[d,[...x.values()]]))});
  await mkdir(this.cfg.stateDir,{recursive:true,mode:0o700});const f=join(this.cfg.stateDir,'stops-seen.json'),tmp=f+'.'+process.pid+'.tmp';
  try{await writeFile(tmp,body,{mode:0o600});await rename(tmp,f);}finally{await rm(tmp,{force:true}).catch(()=>{});}}
 /* 지금 스냅샷 orders(Map, 제자리 수정)에 그날 앞서 본 스톱을 되살림. 반환 = 되살린 수.
    - 주문번호가 아예 없어짐 → 마지막으로 본 행 + remaining '0' · status '만료'(전체 조회에 취소로 보였으면 '취소') · stopLive false · stopGone true
    - 주문은 있는데 stopPrice 가 빠짐(취소·만료 표시) → 스톱 칸만 붙임 + stopLive false · stopKept true
    - 살아 있는 스톱(미체결·부분체결 + 잔량>0)은 stopLive true, 그 밖(체결·취소)은 false. 앱은 stopLive false 를 최초 손절 근거로만 씀
    - 이번 회차 전체(0) 조회가 실패(failed)했으면 모르는 것이므로 마지막으로 본 행을 그대로(만료로 바꾸지 않음) */
 async keepStops(date,orders,cancelled=new Set(),failed=false){const mem=await this.stopMem();const seen=mem.get(date)||new Map();let kept=0,changed=false;
  for(const [k,s] of seen){const cur=orders.get(k);
   if(!cur&&failed){orders.set(k,{...s,stopLive:Number(s.remaining)>0&&/^(미체결|부분체결)$/.test(String(s.status))});continue;}
   if(!cur){orders.set(k,{...s,remaining:'0',status:cancelled.has(k)?'취소':'만료',stopLive:false,stopGone:true});kept++;continue;}
   if(!(Number(cur.stopPrice)>0)){Object.assign(cur,{orderType:s.orderType||'스톱지정가',stopKind:s.stopKind||'stop_limit',stopPrice:s.stopPrice,stopPriceSource:s.stopPriceSource||null,limitPrice:s.limitPrice??null,stopLive:false,stopKept:true});kept++;}}
  for(const o of orders.values()){if(!(Number(o.stopPrice)>0)||o.stopGone||o.stopKept||'stopLive' in o)continue;o.stopLive=Number(o.remaining)>0&&/^(미체결|부분체결)$/.test(String(o.status));
   const rec={...o};delete rec.stopLive;const old=seen.get(o.key);if(!old||JSON.stringify(old)!==JSON.stringify(rec)){seen.set(o.key,rec);changed=true;}}
  if(changed){mem.set(date,seen);await this.stopSave();}
  return kept;}
 /* 1.1.6: 체결 관측 기억(stateDir/fills-seen.json, 0600, 계좌 해시별, 최근 10일). {v:1,account,days:{날짜:{last:{req,at},o:{주문키:{q,a,f,s}}}}}
    q = 마지막으로 본 체결수량, a = 처음 본 조회 응답 시각, f = 그 앞 조회 요청 시각(창 시작, 없으면 null), s = 수량이 늘어난 단계 [[q,f,a]…] */
 async fillMem(){if(this.seenFills&&this.fillAcct===this.acctHash)return this.seenFills;this.seenFills=new Map();this.fillAcct=this.acctHash;
  try{const j=JSON.parse(await readFile(join(this.cfg.stateDir,'fills-seen.json'),'utf8'));
   if(j&&j.v===1&&j.account===this.acctHash&&j.days&&typeof j.days==='object')for(const [d,x] of Object.entries(j.days)){if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!x||typeof x!=='object')continue;
    const last=x.last&&Number.isFinite(x.last.req)&&Number.isFinite(x.last.at)?{req:x.last.req,at:x.last.at}:null,o=new Map();
    for(const [k,r] of Object.entries(x.o||{}))if(k.startsWith(d+':')&&r&&Number.isFinite(r.a)&&Number(r.q)>0)o.set(k,{q:String(r.q),a:r.a,f:Number.isFinite(r.f)?r.f:null,s:Array.isArray(r.s)?r.s.slice(-10):[]});
    this.seenFills.set(d,{last,o});}}catch{}
  return this.seenFills;}
 async fillSave(){const m=this.seenFills;if(!m)return;const min=kstDate(this.now()-10*DAY);for(const d of [...m.keys()])if(d<min)m.delete(d);
  const body=JSON.stringify({v:1,account:this.acctHash,days:Object.fromEntries([...m].map(([d,x])=>[d,{last:x.last,o:Object.fromEntries(x.o)}]))});
  await mkdir(this.cfg.stateDir,{recursive:true,mode:0o700});const f=join(this.cfg.stateDir,'fills-seen.json'),tmp=f+'.'+process.pid+'.tmp';
  try{await writeFile(tmp,body,{mode:0o600});await rename(tmp,f);}finally{await rm(tmp,{force:true}).catch(()=>{});}}
 /* 앞 조회(같은 날짜)가 이번 요청 시작보다 gapMax 안이면 창 [앞 조회 요청, 이번 응답] — 그보다 멀면(수집기 꺼짐·회차 실패 2번 넘게) 창 없음 */
 fillGapMax(){return this.cfg.sessionSec*1000*2+30000;}
 async fillSeen(date,orders,req,at){const mem=await this.fillMem();let x=mem.get(date);if(!x){x={last:null,o:new Map()};mem.set(date,x);}
  const live=date===kstDate(at),iso=kstIso;
  const from=live&&x.last&&req-x.last.req<=this.fillGapMax()&&req>x.last.req?x.last.req:null;let changed=false,n=0;
  for(const o of orders.values()){const q=Number(o.reportedQuantity);if(!(q>0)||o.stopGone)continue;let r=x.o.get(o.key);
   if(live){if(!r){r={q:String(o.reportedQuantity),a:at,f:from,s:[[String(o.reportedQuantity),from,at]]};x.o.set(o.key,r);changed=true;n++;}
    else if(q>Number(r.q)){r.s.push([String(o.reportedQuantity),from,at]);r.s=r.s.slice(-10);r.q=String(o.reportedQuantity);changed=true;}
    else if(q<Number(r.q)){r.q=String(o.reportedQuantity);changed=true;}}
   if(!r)continue;
   o.fillSeenAt=iso(r.a);if(r.f!=null){o.fillTimeApprox=iso(r.a);o.fillTimeAfter=iso(r.f);o.fillTimeSource='collector_poll';}
   if(r.s.length>1)o.fillSteps=r.s.map(([sq,sf,sa])=>({quantity:sq,after:sf==null?null:iso(sf),seenAt:iso(sa)}));}
  if(live){x.last={req,at};changed=true;}
  if(changed)await this.fillSave();this.fillNew=(this.fillNew||0)+n;return n;}
 async balance(){const acct=await this.account();
  const b=await this.api.pages('/krstock/inquiry/v1/balance',{act_no:acct,bnc_bse_cd:'1',ltg_aot_dit_cd:'9',aet_bse:'1',qut_dit_cd:'UNT',aly_qut_cd:'2'},'Output_1');
  /* 요약(Output_0 객체)은 잔고를 다 조회한 뒤(마지막 페이지)에 옴 */
  const sum=(b.last&&b.last.data&&b.last.data.Output_0&&typeof b.last.data.Output_0==='object'&&!Array.isArray(b.last.data.Output_0))?b.last.data.Output_0:(b.first&&b.first.data&&b.first.data.Output_0)||{};
  for(const r of b.rows){const c=code(r&&r.iem_cd);if(c&&r.iem_nm&&!this.names.has(c))this.names.set(c,String(r.iem_nm).trim().slice(0,60));}
  const out=normalizeBalance(sum,b.rows,this.names);out.summary.source='balance';
  /* 1.0.1: 요약에서 계좌 기준액을 못 구하면(요약 블록 없음 등) 자산현황조회로 한 번 더(조회 전용). 실패해도 수집은 계속 */
  if(!(accountTotal(out.summary)>0)){try{const a=await this.api.pages('/krstock/inquiry/v1/assetStatus',{act_no:acct,eal_aly_cd:'2',aet_bse:'1',qut_dit_cd:'UNT',aly_qut_cd:'2'},'Output_1');
    const o0=[a.last,a.first].map(x=>x&&x.data&&x.data.Output_0).find(x=>x&&typeof x==='object'&&!Array.isArray(x));out.summary=fillSummary(out.summary,o0);this.assetErr=null;}
   catch(e){const c=e.code||String(e.message).split(' ')[0];if(this.assetErr!==c){this.assetErr=c;this.log('WARN','자산현황 조회 실패(계좌 기준액 대체용) · '+c+' · 주문 수집은 계속');}}}
  /* 1.1.1: 주식 평가액(tot_eal_amt)은 있는데 보유 0 → 잔고 행을 못 읽은 것(필드명·당일 매수 수량 등). 30분에 1줄 */
  const sv=Number(out.summary.reportedSecuritiesValue);
  if(!out.positions.length&&sv>0&&(!this.zeroPosWarnAt||this.now()-this.zeroPosWarnAt>=30*MIN)){this.zeroPosWarnAt=this.now();
   this.log('WARN',`잔고 행 ${b.rows.length}개인데 보유 0 — --diag 로 칸 확인 (주식 평가 ${Math.round(sv).toLocaleString('ko-KR')}원 · 종목코드 못 읽음 ${out.skip.code} · 잔량·통합잔고수량 0/없음 ${out.skip.qty} · 그중 평가액 있음 ${out.skip.valNoQty})`);}
  this.lastBalance={...out,at:this.now()};return out;}
 /* 1.0.1: 로그용 잔고 한 줄(금액만 · 계좌번호 없음) */
 balanceText(b){const s=b&&b.summary||{},v=accountTotal(s);const won=x=>Math.round(Number(x)).toLocaleString('ko-KR')+'원';const parts=[];
  if(s.netAsset!=null)parts.push('순자산 '+won(s.netAsset));if(s.reportedSecuritiesValue!=null)parts.push('주식 '+won(s.reportedSecuritiesValue));const d2=s.cash&&(s.cash.d2??s.cash.d0);if(d2!=null)parts.push('D+2 예수금 '+won(d2));
  return v>0?`계좌 ${won(v)}${parts.length?' ('+parts.join(' · ')+')':''}${s.source==='assetStatus'?' · 자산현황조회':''}`:`계좌 금액 없음(나무 잔고 요약 ${parts.length?'0원: '+parts.join(' · '):'안 옴'})`;}
 sig(s){return createHash('sha256').update(JSON.stringify([s.orders,s.realized,s.positions.map(p=>[p.symbol,p.quantity,p.averagePrice]),accountTotal(s.summary)>0])).digest('hex');} // 1.0.1: 계좌 금액이 생기면(없다가) 바로 전송
 async push(s,force=false){const sig=this.sig(s),old=this.sent.get(s.orderDate);
  if(!force&&old&&old.sig===sig&&this.now()-old.at<this.cfg.pricePushMin*MIN)return {stored:false,skipped:true};
  const r=await this.rpc.call('nh_push',{p_token:this.cfg.token,p_snapshot:s});this.sent.set(s.orderDate,{sig,at:this.now()});return {...r,changed:!old||old.sig!==sig};}
 async heartbeat(info){try{await this.rpc.call('nh_heartbeat',{p_token:this.cfg.token,p_info:info});}catch(e){this.log('WARN','상태 보고 실패 · '+e.message);}}
 /* 장 마감 잔액: 평일 20:10 KST(NXT 애프터 마감) 이후 첫 회차, 하루 한 번 */
 async closeBalance(){
  if(this.cfg.closeOff)return null;const p=kstParts(this.now());if(p.wd==='Sat'||p.wd==='Sun'||p.hm<20*60+10)return null;if(this.closeDone===p.date)return null;
  const b=this.lastBalance&&this.now()-this.lastBalance.at<5*MIN?this.lastBalance:await this.balance();const v=accountTotal(b.summary);if(!(v>0))return null;
  try{const r=await this.rpc.call('nh_push_balance',{p_token:this.cfg.token,p_day:p.date,p_value:Math.round(v),p_detail:{account:this.acctHash,securities:Number(b.summary.reportedSecuritiesValue)||0,netAsset:Number(b.summary.netAsset)||null,cashD2:Number(b.summary.cash&&b.summary.cash.d2)||null,ver:VERSION}});
   this.closeDone=p.date;this.log('INFO',`장 마감 잔액 ${p.date} · ${Math.round(v).toLocaleString('ko-KR')}원${r&&r.stored===false?' (이미 있음)':''}`);return v;}
  catch(e){if(/SQL_NOT_INSTALLED/.test(e.message)){this.closeDone=p.date;this.log('WARN','장 마감 잔액 함수 없음(namuh1.sql 확인) · 주문 수집은 계속');return null;}throw e;}
 }
 /* 한 번 돌기: 오늘(+ 장 시작 전·마감 직후엔 어제) 스냅샷, 마감 잔액, 상태 보고 */
 /* 1.1.0: NH 토큰 Worker 설정이 비면 나무를 부르지 않고 30분마다 경고·상태 보고만 */
 async idle(now,ph){if(!this.idleAt||now-this.idleAt>=30*MIN){this.idleAt=now;
   this.log('WARN',`설정 필요: .env ${this.cfg.tokenMissing.join('·')} 비어 있음 → 나무 조회·토큰 발급 안 함(장중·장 밖 모두). README '1.1.0 NH 토큰 Worker' 대로 넣고 재시작`);
   await this.heartbeat({version:VERSION,phase:ph,intervalSec:this.interval(ph),lastError:'NH_TOKEN_CONFIG_MISSING',tokenSource:null,tokenWorker:null,at:now});}
  return {phase:ph,dates:[],changed:0,idle:true};}
 async tick(){
  this.ticks++;const now=this.now(),today=kstDate(now),ph=phase(now);
  if(!this.cfg.tokenReady)return this.idle(now,ph);
  this.broker.newCycle();this.api.lastFail=null;
  const bal=await this.balance();const out={phase:ph,dates:[],changed:0};
  const s=await this.snapshot(today,{balance:bal});const r=await this.push(s);out.dates.push(today);if(r.changed)out.changed++;out.orders=s.orders.length;out.stops=s.orders.filter(o=>Number(o.stopPrice)>0&&Number(o.remaining)>0).length;out.stopsKept=s.orders.filter(o=>o.stopGone||o.stopKept).length;out.fillWin=s.orders.filter(o=>o.fillTimeApprox).length;out.fillNoWin=s.orders.filter(o=>o.fillSeenAt&&!o.fillTimeApprox).length;out.realized=s.realized.rows.length;out.positions=s.positions.length;out.balance=this.balanceText(bal);out.balanceChanged=out.balance!==this.lastBalanceText;this.lastBalanceText=out.balance;
  /* 어제: 5분마다(정정·늦은 손익 반영) */
  const y=kstDate(now-DAY);if(!this.yAt||now-this.yAt>=5*MIN){this.yAt=now;const sy=await this.snapshot(y,{balance:bal});if(sy.orders.length||sy.realized.rows.length||this.sent.has(y)){const ry=await this.push(sy);out.dates.push(y);if(ry.changed)out.changed++;}}
  await this.closeBalance();
  await this.heartbeat({version:VERSION,phase:ph,intervalSec:this.interval(ph),lastError:this.lastError,accounts:this.acctCount||null,tokens:this.api.issued,requests:this.api.count,...this.broker.info(),at:now}); // tokens = 자체 발급 횟수 · tokenSource worker|self · tokenWorker = Worker 마지막 HTTP 상태(토큰·해시 없음)
  this.lastError=null;return out;
 }
 /* 1.1.0: 토큰을 못 받아 회차가 실패해도 앱에 이유(코드·Worker 상태만)를 보고 */
 async failBeat(code){const now=this.now(),ph=phase(now);await this.heartbeat({version:VERSION,phase:ph,intervalSec:this.interval(ph),lastError:code,accounts:this.acctCount||null,tokens:this.api.issued,requests:this.api.count,...this.broker.info(),at:now});}
 interval(ph){return ph==='session'?this.cfg.sessionSec:ph==='weekend'?this.cfg.weekendSec:this.cfg.offSec;}
 /* 1.0.2: 진단(--diag) — 조회 전용 경로만 한 번씩. 계좌는 끝 2자리·구분만, 요약(Output_0)은 숫자 칸 이름=값만(계좌번호·이름·코드 칸 뺌). Supabase 전송 없음 */
 async diag(){const out=[],TYPE={'01':'운영 일반','02':'운영 주문대리인','03':'모의투자'};
  out.push(`나무 수집기 v${VERSION} 진단 · 조회 전용 · NAMUH_ACCOUNT ${this.cfg.account?(this.cfg.account.includes('*')?'앞자리*끝자리 ':'끝자리 ')+this.cfg.account.slice(-2)+' 지정':'비어 있음'}`);
  /* 1.1.0: 토큰도 Worker 에서(장중 자체 발급 금지 같음). 출처와 Worker HTTP 상태만 표시 */
  if(!this.cfg.tokenReady){out.push(`NH 토큰 설정 필요 · .env ${this.cfg.tokenMissing.join('·')} 비어 있음 → 나무 조회 안 함`);return out;}
  this.broker.newCycle();
  try{await this.broker.get();}catch(e){const i=this.broker.info();out.push(`NH 토큰 실패 · ${e.code||e.message} · Worker HTTP ${i.tokenWorker??'-'}${e.detail?' · '+e.detail:''}`);return out;}
  {const i=this.broker.info();out.push(`NH 토큰 출처 ${i.tokenSource} · Worker HTTP ${i.tokenWorker??'-'}`);}
  let a=null;try{a=await this.api.account(this.cfg.account);}catch(e){out.push('계좌 선택 실패 · '+(e.code||e.message)+(e.detail?' · '+e.detail:''));if(e.list)a={list:e.list,failed:true};else{const l=this.api.lastFail;if(l)out.push(`  ${l.path} HTTP ${l.http}${l.code?' '+l.code:''}${l.msg?' '+l.msg:''}`);return out;}}
  out.push(`acctinfo 계좌 ${a.list.length}개:`);for(const [i,x] of a.list.entries())out.push(`  #${i+1} **${x.tail} · acct_type ${x.type||'?'} (${TYPE[x.type]||'알 수 없음'}) · 모양 ${x.shape||'-'} (${x.len}자리)${x.prod?' · '+x.prod:''}${x.keys&&x.keys.length?' · 다른 칸 '+x.keys.join(','):''}${x.dup?' (같은 번호 중복)':''}${!a.failed&&i===a.index?'  ← 선택':''}`);
  if(a.failed)return out;
  out.push(`선택: **${a.picked} (acct_type ${a.type||'빈 값'} ${TYPE[a.type]||''} · ${a.how})${a.note?' · '+a.note:''}`);this.acct=a.acct;this.acctHash=accountHash(a.acct);this.acctAt=this.now();
  const acct=a.acct,BAD_KEY=/(^|_)(act|acct|cust)(_|$)|^act|_no$|_nm$|name|_cd$|_dt$/i;
  const nums=o=>{const r=[];if(!o||typeof o!=='object'||Array.isArray(o))return r;for(const [k,v] of Object.entries(o)){if(BAD_KEY.test(k))continue;const d=dec(v);if(d==null)continue;if(d.replace(/^-/,'').length>=8&&acct.includes(d.replace(/^-/,'')))continue;r.push(`${k}=${d}`);}return r;};
  /* 1.1.1: 잔고조회 Output_1 각 행 — 칸 이름 목록 + 이름에 qty·amt·pr 가 든 숫자 칸만 이름=값. 종목은 '행#n'·종목코드 모양만(값·이름·계좌·코드 칸 없음), 20행까지 */
  const rowLines=rows=>{const S=s=>String(s??'').trim().toUpperCase().replace(/[0-9]/g,'9').replace(/[A-Z]/g,'X').slice(0,14);
   for(const [i,r] of rows.slice(0,20).entries()){if(!r||typeof r!=='object'){out.push(`  행#${i+1} 객체 아님`);continue;}
    const keys=Object.keys(r).map(k=>k.replace(/[^A-Za-z0-9_]/g,'').slice(0,40));
    out.push(`  행#${i+1} 칸 ${keys.length}개: ${keys.join(',')} · 종목코드 모양 ${'iem_cd' in r?S(r.iem_cd)||'빈 값':'없음'} (${code(r.iem_cd)?'읽음':'못 읽음'})`);
    const v=[];for(const [k,x] of Object.entries(r)){if(!/qty|amt|pr/i.test(k)||/^iem_/i.test(k)||BAD_KEY.test(k))continue;const d=dec(x);if(d==null)continue;if(d.replace(/^-/,'').length>=8&&acct.includes(d.replace(/^-/,'')))continue;v.push(`${k}=${d}`);}
    for(let j=0;j<v.length;j+=6)out.push(`  행#${i+1}  `+v.slice(j,j+6).join('  '));}
   if(rows.length>20)out.push(`  … 행 ${rows.length-20}개 더(생략)`);};
  const show=async(label,path,input,block,rowsToo=false)=>{try{const p=await this.api.pages(path,input,block);
    const o0=[p.last,p.first].map(x=>x&&x.data&&x.data.Output_0).find(x=>x&&typeof x==='object'&&!Array.isArray(x));
    out.push(`${label} (${path}) · rsp_cd ${p.last&&p.last.code||'-'} · ${block} ${p.rows.length}행 · Output_0 ${o0?'있음':'없음'}`);
    const n=nums(o0);for(let i=0;i<n.length;i+=6)out.push('  '+n.slice(i,i+6).join('  '));
    if(rowsToo)rowLines(p.rows);}
   catch(e){const l=this.api.lastFail;out.push(`${label} 실패 · ${e.code||e.message}${l?` · ${l.path} HTTP ${l.http}${l.code?' '+l.code:''}${l.msg?' '+l.msg:''}`:''}`);}};
  await show('잔고조회','/krstock/inquiry/v1/balance',{act_no:acct,bnc_bse_cd:'1',ltg_aot_dit_cd:'9',aet_bse:'1',qut_dit_cd:'UNT',aly_qut_cd:'2'},'Output_1',true);
  await show('자산현황조회','/krstock/inquiry/v1/assetStatus',{act_no:acct,eal_aly_cd:'2',aet_bse:'1',qut_dit_cd:'UNT',aly_qut_cd:'2'},'Output_1');
  /* 1.1.3: 주문체결조회 오늘(한국 날짜) — 전체(0)·체결(1)·미체결(2) 행 수, 전체 행 요약(스톱 먼저, 20행까지). 종목명·계좌·주문번호 없음, 종목코드는 모양만 */
  {const day=kstDate(this.now()),S=s=>String(s??'').trim().toUpperCase().replace(/[0-9]/g,'9').replace(/[A-Z]/g,'X').slice(0,14),T=(v,n=20)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n)||'-';
   const N=v=>{const d=dec(v);if(d==null)return '-';if(d.replace(/^-/,'').length>=8&&acct.includes(d.replace(/^-/,'')))return '[가림]';return d;};
   const SPEC=new Set(['itg_orr_no','orr_mkt_cd_nm','org_itg_orr_no','iem_cd','iem_nm','sby_dit_cd_nm','lon_dt','cfd_lon_cd','nmn_pr_tp_cd_nm','orr_cnd_dit_cd_nm','orr_qty','orr_pr','tot_cns_qty','cns_avg_uit_pr','cns_amt','cns_cnt','ny_cns_qty','can_qty','orr_mdi','orr_rjt_rsn_cd_nm','rmt_mkt_cd','sor_mkt_sli_yn']);
   const cnt={};let all=null;
   for(const k of ['0','1','2']){try{const p=await this.api.pages('/krstock/inquiry/v1/dailyOrderExecution',{orr_dt:ymd(day),act_no:acct,orr_mkt_cd:'00',ost_cns_dit:k},'Output_0');cnt[k]=p.rows.length+'행';if(k==='0')all=p.rows;}
    catch(e){const l=this.api.lastFail;cnt[k]='실패 '+(e.code||e.message)+(l?` HTTP ${l.http}${l.code?' '+l.code:''}`:'');}}
   out.push(`주문체결조회 ${day} (/krstock/inquiry/v1/dailyOrderExecution) · 전체(0) ${cnt['0']} · 체결(1) ${cnt['1']} · 미체결(2) ${cnt['2']}`);
   if(all){const rows=all.filter(r=>r&&typeof r==='object');const ord=[...rows.filter(isStopRow),...rows.filter(r=>!isStopRow(r))];let stops=0;const src=new Set();
    for(const [i,r] of ord.slice(0,20).entries()){
     out.push(`  주문#${i+1} 호가유형 ${T(r.nmn_pr_tp_cd_nm)} · ${T(r.sby_dit_cd_nm)} · 주문 ${N(r.orr_qty)}주 @${N(r.orr_pr)} · 미체결 ${N(r.ny_cns_qty)} · 취소 ${N(r.can_qty)} · 체결 ${N(r.tot_cns_qty)} · 종목코드 ${'iem_cd' in r?S(r.iem_cd)||'빈 값':'없음'} · 주문시장 ${T(r.orr_mkt_cd_nm)}/${T(r.rmt_mkt_cd,3)}${r.orr_rjt_rsn_cd_nm&&String(r.orr_rjt_rsn_cd_nm).trim()?' · 거부 '+T(r.orr_rjt_rsn_cd_nm):''}`);
     const cand=stopCandidates(r);if(cand.length)out.push(`  주문#${i+1}  정지조건가 후보 `+cand.map(([k,d])=>k.replace(/[^A-Za-z0-9_]/g,'').slice(0,40)+'='+N(d)).join('  '));
     const extra=Object.keys(r).filter(k=>!SPEC.has(k)).map(k=>k.replace(/[^A-Za-z0-9_]/g,'').slice(0,40));if(extra.length)out.push(`  주문#${i+1}  명세 밖 칸: ${extra.slice(0,20).join(',')}`);
     if(isStopRow(r)){const st=stopInfo(r);if(st&&Number(dec(r.ny_cns_qty))>0&&/매도/.test(String(r.sby_dit_cd_nm||''))){stops++;src.add(st.stopPriceSource);}}}
    if(ord.length>20)out.push(`  … 주문 ${ord.length-20}개 더(생략)`);
    out.push(stops?`→ 앱으로 보낼 미체결 스톱지정가 매도 ${stops}건 · 스톱 가격 출처 ${[...src].join(',')}${src.has('orr_pr')?'(주문가격 = 지정가)':''}`:`→ 미체결 스톱지정가 매도 없음${rows.some(isStopRow)?'(스톱 주문은 있으나 미체결 아님/매도 아님)':' — 효력 발생 전 스톱 주문이 이 조회에 안 나오는 것일 수 있음'}`);}}
  out.push(`NH 토큰 출처 ${this.broker.info().tokenSource??'-'} · 자체 발급 ${this.broker.selfIssued}번 · 요청 ${this.api.count}건`);return out;}
 /* 과거 채우기: 평일만, 오래된 날짜부터. 주문·실현 둘 다 없으면 안 올림(pushEmpty 면 올림) */
 async backfill(from,to,{pushEmpty=false,delayMs=1500,includeWeekends=false}={}){
  checkDate(from);checkDate(to);if(from>to)throw Error('BACKFILL_RANGE');const minD=kstDate(this.now()-364*DAY);if(from<minD)throw Error('BACKFILL_TOO_OLD '+minD);
  if(!this.cfg.tokenReady)throw new NamuhError('NH_TOKEN_CONFIG_MISSING');this.broker.newCycle();
  const bal=await this.balance();const done=[],failed=[];
  for(let d=from;d<=to;d=new Date(Date.parse(d+'T00:00:00Z')+DAY).toISOString().slice(0,10)){
   const wd=new Date(d+'T00:00:00Z').getUTCDay();if(!includeWeekends&&(wd===0||wd===6))continue;
   try{const s=await this.snapshot(d,{balance:bal});if(!pushEmpty&&!s.orders.length&&!s.realized.rows.length){this.log('INFO',d+' · 거래 없음(건너뜀)');}
    else{await this.push(s,true);done.push(d);this.log('INFO',`${d} · 주문 ${s.orders.length} · 실현 ${s.realized.rows.length}종목 · 합계 ${s.realized.reportedTotal}원`);}}
   catch(e){const c=e.code||String(e.message).split(' ')[0];if(/AUTH|TOKEN_REJECTED|SQL_NOT_INSTALLED|NHTOKEN|NH_TOKEN/.test(c))throw e;failed.push(d+' '+c);this.log('WARN',d+' 실패 · '+c);if(c==='NAMUH_RATE_LIMIT')await this.sleep(60000);}
   await this.sleep(delayMs);}
  return {done,failed};
 }
}

const BACKOFF={NAMUH_AUTH_ERROR:[30*MIN,60*MIN],NAMUH_RATE_LIMIT:[2*MIN,15*MIN],NAMUH_NETWORK_ERROR:[MIN,10*MIN],NAMUH_UNAVAILABLE:[2*MIN,15*MIN],NAMUH_GATEWAY_ERROR:[5*MIN,30*MIN],
 SUPABASE_TOKEN_REJECTED:[10*MIN,30*MIN],NHTOKEN_FORBIDDEN:[5*MIN,5*MIN],NHTOKEN_REDIRECT:[5*MIN,30*MIN],NHTOKEN_BAD_REQUEST:[10*MIN,60*MIN],NHTOKEN_BAD_RESPONSE:[2*MIN,15*MIN],
 NHTOKEN_UNREACHABLE:[MIN,10*MIN],NHTOKEN_BUSY:[MIN,5*MIN],NHTOKEN_COOLDOWN:[MIN,15*MIN],NHTOKEN_STILL_VALID:[MIN,5*MIN],SUPABASE_SQL_NOT_INSTALLED:[10*MIN,30*MIN],NAMUH_ACCOUNT_CHANGED:[60*MIN,60*MIN],NAMUH_NO_ACCOUNT:[60*MIN,60*MIN],NAMUH_ACCOUNT_PICK:[60*MIN,60*MIN]};
/* 1.1.1: NHTOKEN_FORBIDDEN(Worker 401·403)은 고정 5분 — Worker·Access 쪽 고치면 곧 붙도록(자체 발급 금지는 그대로) */
export function backoffFor(code,failures,retryAfterMs){const [a,b]=BACKOFF[code]||[MIN,10*MIN];const w=Math.min(b,a*2**Math.max(0,failures-1));return Number.isFinite(retryAfterMs)&&retryAfterMs>0?Math.min(60*MIN,Math.max(w,retryAfterMs)):w;}
export const HELP={NAMUH_AUTH_ERROR:'나무가 접근 토큰을 거부했습니다. 토큰은 Worker 가 관리합니다(무효 알림은 토큰당 1번·1분에 1번). 계속되면 Worker 쪽 나무 토큰 상태를 확인하세요.',
 NHTOKEN_FORBIDDEN:'Worker 가 수집기 요청을 거부(403)했습니다 — Cloudflare Zero Trust 서비스 토큰 namuh-collector 가 chart-viewer 앱 Service Auth 정책에 있는지, Worker 비밀 ALLOWED_NHTOKEN_CLIENT_ID 가 그 Client ID 인지, .env NH_TOKEN_CF_CLIENT_ID/SECRET 이 맞는지 확인하세요. 자체 발급은 하지 않습니다.',
 NHTOKEN_REDIRECT:'Worker 대신 Cloudflare Access 로그인 페이지로 돌려보냈습니다 — .env NH_TOKEN_CF_CLIENT_ID/SECRET 이 틀렸거나 그 서비스 토큰이 chart-viewer Service Auth 정책에 없습니다. 자체 발급은 하지 않습니다.',
 NHTOKEN_UNREACHABLE:'NH 토큰 Worker 에 닿지 않습니다. 평일 08:20–16:00 KST 에는 기다리고, 그 밖 시간에만 예비 자체 발급(10분에 1번)합니다.',
 NHTOKEN_COOLDOWN:'Worker 가 나무 토큰 재발급 쿨다운 중입니다(재발급마다 보안 알림). 알려 준 시간 뒤에 다시 받습니다. 자체 발급은 하지 않습니다.',NHTOKEN_BUSY:'Worker 가 바쁩니다(rate·probe·token_busy). 1분 뒤 다시 받습니다.',
 NHTOKEN_STILL_VALID:'Worker 확인 결과 토큰은 아직 유효 — 토큰 문제가 아닌 나무 쪽 일시 오류로 보고 다음 회차에 그대로 다시 합니다.',NHTOKEN_BAD_REQUEST:'Worker 가 요청 형식 오류(400)라고 합니다(수집기 버그) — 로그를 매매일지 프로젝트에 알려 주세요.',
 NH_TOKEN_CONFIG_MISSING:'.env 에 NH_TOKEN_URL·NH_TOKEN_CF_CLIENT_ID·NH_TOKEN_CF_CLIENT_SECRET 를 넣고 재시작하세요(README).',
 NAMUH_ACCOUNT_TYPE:'.env NAMUH_ACCOUNT 계좌가 운영(acct_type 01·02) 계좌가 아닙니다(03 = 모의투자). --diag 로 계좌 목록을 확인하세요.',
 SUPABASE_REJECTED_account_mismatch:'이 수집기 토큰은 다른 계좌로 이미 연결돼 있습니다(NAMUH_ACCOUNT 를 바꿨다면 README 의 계좌 바꾸기: 앱에서 토큰 해제 → 새 토큰 → .env NH_COLLECTOR_TOKEN).',
 SUPABASE_REJECTED_account_mismatch_existing_rows:'예전 계좌의 스냅샷이 남아 있습니다(README 의 계좌 바꾸기: nh_clear_snapshots 후 새 토큰).',
 NAMUH_RATE_LIMIT:'나무 호출 한도(초당 5건)에 걸렸습니다. 같은 토큰으로 잠시 뒤 다시 합니다.',NAMUH_NO_ACCOUNT:'계좌 목록에 운영 계좌(acct_type 01·02)가 없습니다.',NAMUH_ACCOUNT_PICK:'.env NAMUH_ACCOUNT(계좌 끝자리)와 맞는 운영(01·02) 계좌가 하나가 아닙니다 — 전체 번호 또는 앞자리*끝자리(예: 12345*39)로 지정하세요(--diag 로 목록 확인).',
 NAMUH_ACCOUNT_CHANGED:'처음 연결한 계좌와 다른 계좌가 잡혔습니다. 계좌를 바꾸려면 README 의 계좌 바꾸기를 보세요.',SUPABASE_SQL_NOT_INSTALLED:'Supabase SQL Editor 에서 namuh1.sql 을 먼저 실행하세요.',
 SUPABASE_TOKEN_REJECTED:'수집기 토큰이 거부되었습니다(앱 국내 주식 일지에서 토큰을 새로 만들었다면 .env NH_COLLECTOR_TOKEN 도 바꾸세요).',NAMUH_API_ERROR:'나무가 조회를 거절했습니다(로그의 사유 확인).'};

async function main(){
 const argv=process.argv.slice(2);let log=makeLogger(process.env);const once=argv.includes('--once');
 let c;try{c=new Collector(process.env,{log});}catch(e){
  const m={CONFIG_SECRET_KEY_REFUSED:'SUPABASE_KEY 에 secret/service_role 키는 쓸 수 없습니다. Publishable key 를 넣으세요.',CONFIG_NAMUH_KEY:'.env 에 NAMUH_APPKEY / NAMUH_APPSECRET 를 넣으세요(sudo nano /opt/namuh-collector/.env).',CONFIG_COLLECTOR_TOKEN:'.env 의 NH_COLLECTOR_TOKEN 이 비었거나 형식이 틀렸습니다(앱 국내 주식 일지 → 설정 → 수집 · 토큰 만들기).',CONFIG_NAMUH_BASE:'NAMUH_BASE 는 운영 주소(https://api.nhplug.com:8443)만 됩니다.',CONFIG_NH_TOKEN_URL:'NH_TOKEN_URL 은 https://chart-viewer.stopfirst-cv.workers.dev/api/kr/nhtoken 모양이어야 합니다.',CONFIG_NH_TOKEN_CF:'NH_TOKEN_CF_CLIENT_ID / NH_TOKEN_CF_CLIENT_SECRET 모양이 이상합니다(공백·따옴표 없이 값만).'}[e.message];
  log('ERROR','설정 오류 '+e.message+(m?' · '+m:''));process.exit(78);}
 log=c.log; // 1.1.0: main 의 로그도 토큰·해시 가림
 if(argv.includes('--diag')){try{for(const l of await c.diag())log('INFO',l);process.exit(0);}catch(e){log('ERROR','진단 실패 '+(e.code||e.message));process.exit(1);}}
 const bi=argv.indexOf('--backfill');
 if(bi>=0){const from=argv[bi+1],to=argv[bi+2]&&!argv[bi+2].startsWith('--')?argv[bi+2]:kstDate(Date.now()-DAY);const di=argv.indexOf('--delay-ms');
  try{const r=await c.backfill(from,to,{pushEmpty:argv.includes('--push-empty'),includeWeekends:argv.includes('--include-weekends'),delayMs:di>=0?Math.max(300,Number(argv[di+1])||1500):1500});
   log('INFO',`백필 끝 · 올린 날짜 ${r.done.length}일${r.failed.length?' · 실패 '+r.failed.join(', '):''}`);process.exit(r.failed.length?1:0);}
  catch(e){const code=e.code||String(e.message).split(' ')[0];log('ERROR','백필 중단 '+code+(HELP[code]?' · '+HELP[code]:''));process.exit(1);}}
 log(c.cfg.tokenReady?'INFO':'WARN',`나무 수집기 v${VERSION} 시작 · 국내 주식 조회 전용 · NH 토큰 ${c.cfg.tokenReady?'Worker('+c.broker.host+')':'설정 필요('+c.cfg.tokenMissing.join('·')+' 비어 있음)'} · 장중(평일 07:50–20:10 KST) ${c.cfg.sessionSec}초(매분 :${String(c.cfg.tickOffsetSec).padStart(2,'0')}초) · 나무 호출 간격 ${c.cfg.callGapMs}ms · 장외 ${Math.round(c.cfg.offSec/60)}분 · 주말 ${Math.round(c.cfg.weekendSec/60)}분`);
 let stopping=false,timer=null,wake=null,failures=0;const stop=()=>{stopping=true;if(timer)clearTimeout(timer);wake?.();};process.on('SIGTERM',stop);process.on('SIGINT',stop);
 while(!stopping){
  let wait=nextDelay(Date.now(),c.interval(phase(Date.now())),c.cfg.tickOffsetSec); /* 1.1.4: 정각 피해 :37초(NH_TICK_OFFSET_SEC) */
  try{const r=await c.tick();failures=0;
   if(r.idle){/* 설정 필요: 경고는 tick 이 30분마다 */}
   else if(r.changed||r.balanceChanged||c.ticks===1||c.ticks%60===0)log('INFO',`${r.dates.join('·')} · 주문 ${r.orders}${r.stops?' · 스톱 '+r.stops:''}${r.stopsKept?' · 지난 스톱 '+r.stopsKept+'(만료·취소 보존)':''}${r.fillWin||r.fillNoWin?' · 체결 시각 관측 '+r.fillWin+(r.fillNoWin?'(창 없음 '+r.fillNoWin+')':''):''} · 실현 ${r.realized}종목 · 보유 ${r.positions}종목 · ${r.balance}${r.changed?' · 전송':' · 변경 없음'}`);}
  catch(e){const code=e.code||String(e.message||'').split(' ')[0];failures++;c.lastError=code;
   const d=c.api.lastFail?` · ${c.api.lastFail.path} HTTP ${c.api.lastFail.http}${c.api.lastFail.code?' '+c.api.lastFail.code:''}${c.api.lastFail.msg?' '+c.api.lastFail.msg:''}`:'';
   wait=backoffFor(code,failures,e.retryAfterMs);log(failures>=3?'ERROR':'WARN',`수집 실패 ${code}${/^NH/.test(code)&&e.detail?' · '+e.detail:''}${HELP[code]?' · '+HELP[code]:''}${/^NH/.test(code)?'':d} · ${Math.round(wait/MIN)}분 뒤 다시`);
   if(/^NH/.test(code))await c.failBeat(code);}
  if(once)break;
  await new Promise(r=>{wake=r;timer=setTimeout(r,wait);});
 }
 log('INFO','멈춤');
}
if(import.meta.url===`file://${process.argv[1]}`)main();

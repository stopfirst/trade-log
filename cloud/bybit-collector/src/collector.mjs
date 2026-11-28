// Bybit 클라우드 수집기 (매매일지 v144 'Bybit 일지'). Lightsail 에서 systemd 로 돌며
// Bybit V5 읽기 전용 API(체결·거래 로그·지갑·포지션)를 읽어 Supabase bb_push RPC 로 올립니다.
// Supabase 쪽은 publishable(anon) 키 + 키움 수집기와 같은 수집기 토큰(kwc_…)만 씁니다. service_role 키는 거부.
// Bybit API 키·비밀키는 이 서버 .env 에만. 읽기 전용(readOnly=1)이 아니면 수집하지 않고 멈춥니다.
import {VERSION,DAY,MIN,OVERLAP_MS,BybitClient,BybitError,uidHash,fetchExecutions,fetchLogs,fetchEquity,fetchPositions,keyInfo,pair,windows} from './bybit.mjs';

const PLACEHOLDER=/여기에_붙여넣기/;
export function loadConfig(env){
 const url=String(env.SUPABASE_URL||'').trim().replace(/\/+$/,''),key=String(env.SUPABASE_KEY||'').trim(),token=String(env.KW_COLLECTOR_TOKEN||'').trim();
 const bkey=String(env.BYBIT_API_KEY||'').trim(),bsecret=String(env.BYBIT_API_SECRET||'').trim();
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))throw Error('CONFIG_SUPABASE_URL');
 if(!key||PLACEHOLDER.test(key))throw Error('CONFIG_SUPABASE_KEY');
 if(key.startsWith('sb_secret_'))throw Error('CONFIG_SECRET_KEY_REFUSED');
 if(key.startsWith('eyJ')){try{const p=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8'));if(p&&p.role==='service_role')throw Error('CONFIG_SECRET_KEY_REFUSED');}catch(e){if(e.message==='CONFIG_SECRET_KEY_REFUSED')throw e;}}
 if(!/^kwc_[A-Za-z0-9_-]{43}$/.test(token))throw Error('CONFIG_COLLECTOR_TOKEN');
 if(!bkey||!bsecret||PLACEHOLDER.test(bkey)||PLACEHOLDER.test(bsecret))throw Error('CONFIG_BYBIT_KEY');
 if(!/^[A-Za-z0-9]{8,64}$/.test(bkey)||!/^[A-Za-z0-9]{8,128}$/.test(bsecret))throw Error('CONFIG_BYBIT_KEY_FORMAT');
 const int=(v,d,lo,hi)=>{const n=Number(v);return Number.isInteger(n)?Math.min(hi,Math.max(lo,n)):d;};
 const base=String(env.BYBIT_BASE||'https://api.bybit.com').trim().replace(/\/+$/,'');
 if(!/^https:\/\/api(-[a-z0-9]+)?\.(bybit|bybick)\.(com|kz|eu|nl|com\.tr|ae|id|com\.hk)$/.test(base))throw Error('CONFIG_BYBIT_BASE');
 return {url,key,token,bkey,bsecret,base,backfillDays:int(env.BYBIT_BACKFILL_DAYS,90,1,730),intervalSec:int(env.BYBIT_INTERVAL_SEC,60,30,600),windowsPerTick:int(env.BYBIT_WINDOWS_PER_TICK,6,1,30)};
}

export function makeLogger(env,out=l=>console.log(l)){
 const secrets=()=>[env.BYBIT_API_KEY,env.BYBIT_API_SECRET,env.KW_COLLECTOR_TOKEN,env.SUPABASE_KEY].filter(x=>typeof x==='string'&&x.trim().length>=4).map(x=>x.trim());
 return (level,msg)=>{let m=String(msg);for(const s of secrets())m=m.split(s).join('[비공개]');m=m.replace(/kwc_[A-Za-z0-9_-]{10,}/g,'kwc_[비공개]').replace(/[\u0000-\u001f]/g,' ').slice(0,600);out(`${new Date().toISOString()} ${level} ${m}`);};
}

export class SupabaseRpc{
 constructor(cfg,fetcher=globalThis.fetch,sleep=ms=>new Promise(r=>setTimeout(r,ms))){this.cfg=cfg;this.fetcher=fetcher;this.sleep=sleep;}
 async call(name,body){
  if(!['bb_cursor','bb_push'].includes(name))throw Error('SUPABASE_RPC_NOT_ALLOWED');
  const headers={'Content-Type':'application/json',apikey:this.cfg.key};if(this.cfg.key.startsWith('eyJ'))headers.Authorization='Bearer '+this.cfg.key;
  const payload=JSON.stringify(body);if(payload.length>1_900_000)throw Error('SUPABASE_PAYLOAD_TOO_LARGE');
  for(let attempt=0;;attempt++){
   let r;try{r=await this.fetcher(this.cfg.url+'/rest/v1/rpc/'+name,{method:'POST',headers,body:payload,redirect:'error',signal:AbortSignal.timeout(30000)});}
   catch{if(attempt<2){await this.sleep(2000*2**attempt);continue;}throw Error('SUPABASE_NETWORK_ERROR');}
   if(r.status===429||r.status>=500){if(attempt<2){await this.sleep(2000*2**attempt);continue;}throw Error('SUPABASE_UNAVAILABLE_'+r.status);}
   const text=await r.text();let data=null;try{data=JSON.parse(text);}catch{}
   if(r.status===401||r.status===403||/invalid collector token/.test(String(data?.message||'')))throw Error('SUPABASE_TOKEN_REJECTED');
   if(r.status===404||/bb_cursor|bb_push/.test(String(data?.message||''))&&/does not exist|schema cache|Could not find/.test(String(data?.message||'')))throw Error('SUPABASE_SQL_NOT_INSTALLED');
   if(!r.ok)throw Error('SUPABASE_HTTP_'+r.status);
   if(!data||typeof data!=='object')throw Error('SUPABASE_BAD_RESPONSE');
   if(data.ok===false)throw Error('SUPABASE_REJECTED_'+String(data.error||'unknown').replace(/[^a-z_]/g,'').slice(0,40));
   return data;
  }
 }
}

const CHUNK=400;
export class Collector{
 constructor(env,{fetcher=globalThis.fetch,now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms)),log=makeLogger(env)}={}){
  this.cfg=loadConfig(env);this.now=now;this.sleep=sleep;this.log=log;
  this.bybit=new BybitClient({key:this.cfg.bkey,secret:this.cfg.bsecret,base:this.cfg.base,fetcher,now,sleep});
  this.rpc=new SupabaseRpc(this.cfg,fetcher,sleep);this.uid=null;this.keyCheckedAt=0;this.totals={fills:0,logs:0,funding:0};this.lastError=null;this.ticks=0;
 }
 async checkKey(force=false){
  if(!force&&this.uid&&this.now()-this.keyCheckedAt<6*3600000)return this.uid;
  const k=await keyInfo(this.bybit);
  if(!k.readOnly)throw new BybitError('BYBIT_KEY_NOT_READ_ONLY','이 API 키는 읽기 전용이 아닙니다. Bybit 에서 Read-Only 키를 새로 만들어 넣으세요.');
  this.uid=uidHash(k.uid);this.keyCheckedAt=this.now();this.ipLocked=k.ips.length>0&&!k.ips.includes('*');return this.uid;
 }
 async push(body){const r=await this.rpc.call('bb_push',{p_token:this.cfg.token,p_payload:{v:1,uid_hash:this.uid,...body}});this.totals.fills+=r.fills||0;this.totals.logs+=r.logs||0;this.totals.funding+=r.funding||0;return r;}
 // 한 번 돌기: (백필이면 7일 창 여러 개) 체결·거래 로그 → 짝지어 올림 → 지갑·포지션.  반환 {more:백필 남음, fills, funding}
 async tick(){
  this.ticks++;await this.checkKey();
  const cur=await this.rpc.call('bb_cursor',{p_token:this.cfg.token});
  if(cur.uid_hash&&cur.uid_hash!==this.uid)throw Error('BYBIT_ACCOUNT_MISMATCH');
  const now=this.now(),first=!(Number(cur.exec_cursor)>0);
  const backfillFrom=Number(cur.backfill_from)>0?Number(cur.backfill_from):now-this.cfg.backfillDays*DAY;
  const start=first?backfillFrom:Math.max(backfillFrom,Number(cur.exec_cursor)-OVERLAP_MS);
  const all=windows(start,now),todo=all.slice(0,this.cfg.windowsPerTick);let nf=0,ng=0,missing=0;
  for(const [a,b] of todo){
   const execs=await fetchExecutions(this.bybit,a,b),logs=await fetchLogs(this.bybit,a,Math.min(now,b+5*MIN,a+7*DAY));
   const fills=pair(execs,logs);missing+=fills.filter(f=>!f.log).length;const fund=logs.funding;
   const n=Math.max(1,Math.ceil(fills.length/CHUNK),Math.ceil(fund.length/CHUNK));
   for(let i=0;i<n;i++){const last=i===n-1;
    const r=await this.push({fills:fills.slice(i*CHUNK,(i+1)*CHUNK),funding:fund.slice(i*CHUNK,(i+1)*CHUNK),...(last?{exec_cursor:b,log_cursor:b}:{}),...(first?{backfill_from:backfillFrom}:{})});
    nf+=(r.fills||0)+(r.logs||0);ng+=r.funding||0;}
  }
  const more=all.length>todo.length;
  let eq=null,pos=null,warn=null;
  try{eq=await fetchEquity(this.bybit);}catch(e){warn='equity '+(e.code||e.message);}
  try{pos=await fetchPositions(this.bybit);}catch(e){warn=(warn?warn+' · ':'')+'positions '+(e.code||e.message);}
  await this.push({fills:[],funding:[],...(eq?{equity:eq}:{}),...(pos?{positions:pos}:{}),info:{ver:VERSION,backfill:more,windowsLeft:all.length-todo.length,interval:this.cfg.intervalSec,days:this.cfg.backfillDays,ipLocked:!!this.ipLocked,missingLog:missing,warn,at:now,requests:this.bybit.count}});
  this.lastError=null;return {more,fills:nf,funding:ng,windows:todo.length,left:all.length-todo.length,equity:eq?eq.equity:null,missing,warn};
 }
}

const BACKOFF={BYBIT_IP_BLOCKED:[15*MIN,60*MIN],BYBIT_AUTH_ERROR:[30*MIN,60*MIN],BYBIT_RATE_LIMIT:[2*MIN,15*MIN],BYBIT_NETWORK_ERROR:[MIN,10*MIN],BYBIT_UNAVAILABLE:[2*MIN,15*MIN],
 SUPABASE_TOKEN_REJECTED:[10*MIN,30*MIN],SUPABASE_SQL_NOT_INSTALLED:[10*MIN,30*MIN],BYBIT_ACCOUNT_MISMATCH:[60*MIN,60*MIN]};
export function backoffFor(code,failures){const [a,b]=BACKOFF[code]||[MIN,10*MIN];return Math.min(b,a*2**Math.max(0,failures-1));}
const HELP={BYBIT_AUTH_ERROR:'API 키·비밀키가 틀렸거나 권한/IP 제한에 걸렸습니다(.env 값, Bybit 키의 IP 제한에 이 서버 IP가 있는지 확인).',
 BYBIT_IP_BLOCKED:'Bybit 가 이 서버 IP 요청을 막았습니다(요청 과다 또는 지역 차단). 15분 뒤 다시 시도합니다.',
 SUPABASE_SQL_NOT_INSTALLED:'Supabase SQL Editor 에서 bybit1.sql 을 먼저 실행하세요.',SUPABASE_TOKEN_REJECTED:'수집기 토큰이 거부되었습니다(앱에서 키움 수집기 토큰을 새로 만들었다면 이 .env 의 KW_COLLECTOR_TOKEN 도 바꾸세요).',
 BYBIT_ACCOUNT_MISMATCH:'처음 연결한 Bybit 계정과 다른 계정의 키입니다. 계정을 바꾸려면 안내(README)를 보세요.'};

async function main(){
 const once=process.argv.includes('--once'),check=process.argv.includes('--check'),log=makeLogger(process.env);
 let c;try{c=new Collector(process.env,{log});}catch(e){
  const m={CONFIG_SECRET_KEY_REFUSED:'SUPABASE_KEY 에 secret/service_role 키는 쓸 수 없습니다. Publishable key 를 넣으세요.',CONFIG_BYBIT_KEY:'.env 에 BYBIT_API_KEY / BYBIT_API_SECRET 를 넣으세요(sudo nano /opt/bybit-collector/.env).',CONFIG_COLLECTOR_TOKEN:'.env 의 KW_COLLECTOR_TOKEN 이 비었거나 형식이 틀렸습니다(키움 수집기 .env 와 같은 값).'}[e.message];
  log('ERROR','설정 오류 '+e.message+(m?' · '+m:''));process.exit(78);}
 if(check){try{const k=await keyInfo(c.bybit);log(k.readOnly?'INFO':'ERROR',`키 확인 · 읽기 전용 ${k.readOnly?'예':'아니오(수집 안 함)'} · 계정 해시 ${uidHash(k.uid)} · IP 제한 ${k.ips.length&&!k.ips.includes('*')?k.ips.length+'개':'없음(권장: 이 서버 IP 등록)'}`);process.exit(k.readOnly?0:78);}catch(e){log('ERROR','키 확인 실패 · '+(e.code||e.message)+(HELP[e.code]?' · '+HELP[e.code]:''));process.exit(1);}}
 log('INFO',`Bybit 수집기 v${VERSION} 시작 · USDT 무기한(linear) · ${c.cfg.intervalSec}초 간격 · 첫 백필 ${c.cfg.backfillDays}일`);
 let stopping=false,timer=null,wake=null,failures=0;const stop=()=>{stopping=true;if(timer)clearTimeout(timer);wake?.();};process.on('SIGTERM',stop);process.on('SIGINT',stop);
 while(!stopping){
  let wait=c.cfg.intervalSec*1000;
  try{const r=await c.tick();failures=0;
   if(r.fills||r.funding||r.more||c.ticks===1||c.ticks%60===0)log('INFO',`${r.more?'백필 중(남은 7일 창 '+r.left+'개) · ':''}새 체결 ${r.fills}건 · 펀딩 ${r.funding}건 · 계좌 ${r.equity??'—'} USDT${r.missing?' · 거래 로그 대기 '+r.missing+'건':''}${r.warn?' · 경고 '+r.warn:''}`);
   if(r.more)wait=5000;}
  catch(e){const code=e.code||String(e.message||'').split(' ')[0];failures++;
   if(code==='BYBIT_KEY_NOT_READ_ONLY'){log('ERROR','읽기 전용 키가 아니라 수집을 멈춥니다. Bybit 에서 Read-Only 키를 만들어 .env 를 바꾼 뒤 sudo systemctl restart bybit-collector');process.exit(78);}
   wait=backoffFor(code,failures);log(failures>=3?'ERROR':'WARN',`수집 실패 ${code}${HELP[code]?' · '+HELP[code]:''} · ${Math.round(wait/MIN)}분 뒤 다시`);}
  if(once)break;
  await new Promise(r=>{wake=r;timer=setTimeout(r,wait);});
 }
 log('INFO','멈춤');
}
if(import.meta.url===`file://${process.argv[1]}`)main();

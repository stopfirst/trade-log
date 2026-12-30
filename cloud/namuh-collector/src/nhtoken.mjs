// 나무 접근 토큰 출처 1.1.1(1.1.0 부터) — chart-viewer Worker(GET /api/kr/nhtoken) 한 곳에서만 받음 (계약: chart-viewer docs/NH_TOKEN.md, 2026-12-30).
// 이유: 같은 앱키(앱키당 유효 토큰 1개)를 Worker 와 수집기가 따로 발급하면 서로 무효화(IGW40043) → 장중 시세 끊김.
// - 시작할 때 1번 GET, expires_at 5분 전에 1번 GET, 그 사이는 메모리(+ 600 파일 캐시) 재사용.
// - NH 가 401, 또는 400/403 + IGW40043 일 때만 Worker 에 invalid 를 알림(그 토큰에 1번, 전체 1분에 1번). 429·네트워크·5xx 로는 안 부름.
// - 예비 자체 발급: 평일 08:20–16:00 KST 금지(계약 08:30 + 장 전 자체 토큰 버리기 10분 여유), 그 밖 시간에 Worker 연결 실패·타임아웃·5xx(알려진 503 제외)일 때만, 10분에 1번.
// - 토큰 값·해시는 로그·하트비트·Supabase 에 남기지 않음(mask/secrets).
// - Worker 요청은 node:https 로 직접(헤더 = CF-Access-Client-Id/Secret 만, fetch 가 붙이는 Sec-Fetch-Mode 등 없음). 3xx 는 따라가지 않고 오류(redirect: 'error' 와 같음), 20초 타임아웃.
//   쿠키 저장소 없음: 응답 Set-Cookie 는 버리고 요청에 Cookie 를 붙이지 않음(GET·POST invalid 모두).
// - 1.1.1: Worker 400·401·403 이면 로그 한 줄에 응답 본문 앞 100자(개행 제거·32자+ 영숫자 가림)와 cf-ray 만 덧붙임.
import {createHash} from 'node:crypto';
import https from 'node:https';
import {NamuhError,kstParts,MIN,invalidWorthy} from './namuh.mjs';
export {invalidWorthy};

export const TOKEN_URL_RE=/^https:\/\/[A-Za-z0-9.-]+(?::\d{2,5})?\/api\/kr\/nhtoken$/;
export const SELF_BAN_FROM=8*60+20,SELF_BAN_TO=16*60; // 평일 08:20–16:00 KST: 자체 발급·자체 토큰 사용 안 함(계약 08:30–16:00 + 08:30 전 버리기)
export const sha256=t=>createHash('sha256').update(String(t),'utf8').digest('hex');
/* 평일 08:20–16:00 KST(휴장 평일도 — 단순하게) */
export function selfBlocked(ms){const p=kstParts(ms);if(p.wd==='Sat'||p.wd==='Sun')return false;return p.hm>=SELF_BAN_FROM&&p.hm<SELF_BAN_TO;}
const hm=ms=>{if(!Number.isFinite(ms))return '?';const p=kstParts(ms);return `${p.date} ${String(Math.floor(p.hm/60)).padStart(2,'0')}:${String(p.hm%60).padStart(2,'0')} KST`;};
const kerr=(kind,status)=>Object.assign(new Error('worker '+kind),{kind,status});

/* 1.1.1: 로그용 응답 본문 요약 — 제어문자·개행 → 공백, 토큰처럼 보이는 32자+ 영숫자(+_-./=) 덩어리 가림, 앞 100자 */
export function bodyHint(text){let s=String(text??'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/[A-Za-z0-9_\-+/=.]{32,}/g,'[가림]').replace(/\s+/g,' ').trim();
 return s?s.slice(0,100):'(빈 본문)';}
/* cf-ray 값만(모양 검사: 영숫자·하이픈 60자까지) */
export const rayOf=v=>{const s=Array.isArray(v)?v[0]:v;return typeof s==='string'&&/^[A-Za-z0-9-]{1,60}$/.test(s.trim())?s.trim():null;};
/* Worker HTTP(S) 한 번. 반환 {status,text,ray}(ray = cf-ray 헤더, 다른 응답 헤더·Set-Cookie 는 버림). 실패 = 예외 {kind:'net'|'timeout'|'redirect'|'too_large'} */
export function workerHttp(url,{method='GET',headers={},body=null,timeoutMs=20000,tls={}}={}){
 return new Promise((resolve,reject)=>{let done=false;const fin=(f,v)=>{if(!done){done=true;clearTimeout(timer);f(v);}};
  let u;try{u=new URL(url);}catch{return reject(kerr('net'));}
  const h={...headers};if(body!=null)h['Content-Length']=String(Buffer.byteLength(body));
  let req;try{req=https.request(u,{method,headers:h,...tls},res=>{const st=res.statusCode||0;
   if(st>=300&&st<400){res.resume();req.destroy();return fin(reject,kerr('redirect',st));}
   const chunks=[];let n=0;res.on('data',c=>{n+=c.length;if(n>65536){req.destroy();fin(reject,kerr('too_large',st));}else chunks.push(c);});
   res.on('end',()=>fin(resolve,{status:st,text:Buffer.concat(chunks).toString('utf8'),ray:rayOf(res.headers['cf-ray'])}));res.on('error',()=>fin(reject,kerr('net')));});}
  catch{return reject(kerr('net'));}
  const timer=setTimeout(()=>{req.destroy();fin(reject,kerr('timeout'));},timeoutMs);
  req.on('error',()=>fin(reject,kerr('net')));
  if(body!=null)req.write(body);req.end();});
}

export class TokenBroker{
 /* url = NH_TOKEN_URL(비면 사용 안 함 = '설정 필요'), cfId/cfSecret = Cloudflare Access 서비스 토큰.
    issuer = () => Promise<{token,expiresInSec}> (NamuhClient.issue: POST /oauth2/token, 예비 자체 발급 전용).
    wfetch = workerHttp 와 같은 모양(테스트에서 목 Worker). store = TokenStore(파일 캐시, 600) */
 constructor({url,cfId,cfSecret,keyHash,issuer,wfetch=workerHttp,store,now=Date.now,log=()=>{}}){
  this.url=url||null;this.cfId=cfId||'';this.cfSecret=cfSecret||'';this.keyHash=keyHash;this.issuer=issuer;this.wfetch=wfetch;this.store=store;this.now=now;this.log=log;
  this.cur=null;this.started=false;this.lastGetAt=0;this.cacheLoaded=false;this.cycleTried=false;this.workerNextAt=0;this.lastSelfAt=0;this.selfIssued=0;this.workerGets=0;this.invalidCalls=0;
  this.reported=new Set();this.stillValid=new Set();this.lastInvalidAt=0;this.old=[];this.state={status:null,error:null};this.lastStateKey=null;}
 get enabled(){return !!(this.url&&this.cfId&&this.cfSecret);}
 get host(){try{return new URL(this.url).host;}catch{return '?';}}
 /* 로그 가리기용: 지금·예전 토큰, 그 해시(전체·앞 16자), CF 비밀 */
 secrets(){const out=[this.cfSecret,this.cfId];for(const t of [this.cur&&this.cur.token,...this.old]){if(!t)continue;const h=sha256(t);out.push(t,h,h.slice(0,16));}return out.filter(x=>typeof x==='string'&&x.length>=8);}
 mask(m){let s=String(m??'');for(const x of this.secrets())s=s.split(x).join('[비공개]');return s;}
 /* 매 회차 시작: 자체 토큰을 들고 있으면 이번 회차에 Worker GET 을 1번 먼저 시도 */
 newCycle(){this.cycleTried=false;}
 info(){return {tokenSource:this.cur&&!this.cur.dead?this.cur.source:null,tokenWorker:this.state.status==null?null:String(this.state.status)+(this.state.error?' '+this.state.error:''),selfTokens:this.selfIssued};}
 usable(rec,now=this.now()){return !!rec&&!rec.dead&&rec.expiresAt-60000>now&&!(rec.source==='self'&&selfBlocked(now));}
 remember(t){if(t&&!this.old.includes(t)){this.old.push(t);if(this.old.length>8)this.old.shift();}}
 async setCur(rec){if(this.cur&&this.cur.token!==rec.token)this.remember(this.cur.token);this.remember(rec.token);this.cur=rec;
  try{await this.store.save({token:rec.token,expiresAt:rec.expiresAt,issuedAt:rec.issuedAt||null,source:rec.source,keyHash:this.keyHash,lastSelfAt:this.lastSelfAt||0});}catch{}}
 async drop(why){if(!this.cur)return;this.remember(this.cur.token);this.cur=null;try{await this.store.clear();}catch{}if(why)this.log('INFO',why);}
 markDead(token){if(this.cur&&this.cur.token===token)this.cur.dead=true;}
 async loadCache(){if(this.cacheLoaded)return;this.cacheLoaded=true;let c=null;try{c=await this.store.load(this.keyHash);}catch{}
  if(!c)return;if(Number.isFinite(c.lastSelfAt))this.lastSelfAt=Math.max(this.lastSelfAt,c.lastSelfAt);
  const rec={token:c.token,expiresAt:c.expiresAt,issuedAt:typeof c.issuedAt==='string'?c.issuedAt:null,source:c.source==='worker'?'worker':'self'}; // 1.0.x 캐시(출처 없음) = 자체 토큰
  if(rec.expiresAt-60000>this.now()){this.cur=rec;this.remember(rec.token);}}
 note(status,error,line,level='WARN'){this.state={status,error:error||null};const key=status+'|'+(error||'');if(key!==this.lastStateKey){this.lastStateKey=key;if(line)this.log(level,line);}}
 headers(json){const h={'CF-Access-Client-Id':this.cfId,'CF-Access-Client-Secret':this.cfSecret};if(json)h['Content-Type']='application/json';return h;}
 /* Worker 응답 → {ok,rec} 또는 {ok:false,code,fallback,retryAfterMs,msg} */
 parse(res,op){const st=res.status;let j=null;try{j=JSON.parse(res.text);}catch{}
  const why=()=>` · 응답 본문: ${bodyHint(res.text)} · cf-ray: ${rayOf(res.ray)||'없음'}`; // 1.1.1: 400·401·403 원인 확인용(토큰·비밀은 bodyHint·mask 로 가림)
  if(st===200){const t=j&&j.access_token,exp=Date.parse(j&&j.expires_at);
   if(typeof t!=='string'||!t||t.length>8192||!/^[\x21-\x7e]+$/.test(t)||!Number.isFinite(exp))return {ok:false,code:'NHTOKEN_BAD_RESPONSE',fallback:false,status:st,msg:'Worker 200 인데 토큰·expires_at 모양이 아님'};
   return {ok:true,status:st,renewed:j.renewed===true,stillValid:j.still_valid===true,rec:{token:t,expiresAt:exp,issuedAt:typeof j.issued_at==='string'?j.issued_at.slice(0,40):null,source:'worker'}};}
  const err=j&&typeof j.error==='string'?j.error.replace(/[^a-z_]/g,'').slice(0,24):null;
  if(st===503&&err==='token_cooldown'){const n=Number(j.retry_after_sec);const sec=Number.isFinite(n)&&n>0?Math.min(n,3600):600;return {ok:false,code:'NHTOKEN_COOLDOWN',fallback:false,status:st,error:err,retryAfterMs:sec*1000,msg:`Worker 재발급 쿨다운 ${Math.round(sec)}초`};}
  if(st===503&&(err==='rate'||err==='probe'||err==='token_busy')||st===429)return {ok:false,code:'NHTOKEN_BUSY',fallback:false,status:st,error:err||'rate',retryAfterMs:MIN,msg:`Worker ${err||'rate'} → 1분 뒤 다시`};
  if(st===403||st===401)return {ok:false,code:'NHTOKEN_FORBIDDEN',fallback:false,status:st,msg:`Worker HTTP ${st} — Cloudflare Access 서비스 토큰(NH_TOKEN_CF_CLIENT_ID/SECRET)·chart-viewer Service Auth 정책·Worker ALLOWED_NHTOKEN_CLIENT_ID 확인 · 자체 발급 안 함${why()}`};
  if(st===400)return {ok:false,code:'NHTOKEN_BAD_REQUEST',fallback:false,status:st,msg:`Worker ${op} HTTP 400 — 요청 형식 오류(수집기 버그) · 자체 발급 안 함${why()}`};
  if(st>=500)return {ok:false,code:'NHTOKEN_UNREACHABLE',fallback:true,status:st,error:err,msg:`Worker HTTP ${st}${err?' '+err:''}`};
  return {ok:false,code:'NHTOKEN_BAD_RESPONSE',fallback:false,status:st,msg:`Worker ${op} HTTP ${st}`};}
 async call(op){const isInv=op==='invalid';const url=isInv?this.url+'/invalid':this.url;
  let res;try{res=await this.wfetch(url,isInv?{method:'POST',headers:this.headers(true),body:this.body,timeoutMs:20000}:{method:'GET',headers:this.headers(false),timeoutMs:20000});}
  catch(e){const k=e&&e.kind;
   if(k==='redirect')return {ok:false,code:'NHTOKEN_REDIRECT',fallback:false,status:e.status||302,msg:`Worker 가 리다이렉트(HTTP ${e.status||302}, Access 로그인 페이지) — 서비스 토큰(NH_TOKEN_CF_CLIENT_ID/SECRET)이 거부됨 · 자체 발급 안 함`};
   return {ok:false,code:'NHTOKEN_UNREACHABLE',fallback:true,status:k==='timeout'?'timeout':'net',msg:k==='timeout'?'Worker 응답 없음(20초)':'Worker 연결 실패'};}
  return this.parse(res,op);}
 fail(r,extra){return new NamuhError(r.code,r.msg,{retryAfterMs:r.retryAfterMs,workerStatus:r.status,...(extra||{})});}
 /* 지금 쓸 토큰. 필요할 때만 Worker GET, 닿지 않으면(장 밖) 예비 자체 발급 */
 async get(){
  if(!this.enabled)throw new NamuhError('NH_TOKEN_CONFIG_MISSING','.env NH_TOKEN_URL·NH_TOKEN_CF_CLIENT_ID·NH_TOKEN_CF_CLIENT_SECRET 필요');
  await this.loadCache();let now=this.now();
  if(this.cur&&this.cur.source==='self'&&selfBlocked(now))await this.drop('NH 토큰: 장 전(평일 08:20–16:00 KST) 자체 토큰 버림 → Worker 토큰으로');
  const c=this.cur;
  /* 만료 5분 전 다시 GET — Worker 가 아직 같은(곧 만료) 토큰을 주면 1분에 1번까지만 */
  const need=!this.started||!c||c.dead||(c.expiresAt-5*MIN<=now&&(now-this.lastGetAt>=MIN||c.expiresAt-60000<=now))||(c.source==='self'&&!this.cycleTried);
  if(!need)return c.token;
  if(now<this.workerNextAt){if(this.usable(c,now))return c.token;
   throw new NamuhError(this.state.error==='token_cooldown'?'NHTOKEN_COOLDOWN':'NHTOKEN_BUSY','Worker 대기 중 '+Math.ceil((this.workerNextAt-now)/1000)+'초',{retryAfterMs:this.workerNextAt-now});}
  this.started=true;this.cycleTried=true;this.lastGetAt=now;
  this.workerGets++;const r=await this.call('get');now=this.now();
  if(r.ok){const wasSelf=this.cur&&this.cur.source==='self';
   if(wasSelf)this.log('INFO','NH 토큰: Worker 200 → 자체 토큰 버리고 Worker 토큰 사용');
   await this.setCur(r.rec);this.note(200,null,`NH 토큰 Worker 에서 받음(source=worker · 만료 ${hm(r.rec.expiresAt)})`,'INFO');return r.rec.token;}
  if(r.retryAfterMs)this.workerNextAt=now+r.retryAfterMs;
  this.note(r.status,r.error,'NH 토큰: '+r.msg+(this.usable(this.cur,now)?' · 갖고 있는 토큰('+this.cur.source+') 계속 사용':''));
  if(this.usable(this.cur,now))return this.cur.token; // 발급 없이 쓸 수 있는 토큰(캐시된 Worker 토큰·장 밖 자체 토큰)
  if(!r.fallback)throw this.fail(r);
  /* 예비 자체 발급: 장 밖 + Worker 에 닿지 않음 + 10분에 1번 */
  if(selfBlocked(now))throw this.fail(r,{detail:r.msg+' · 장중(평일 08:20–16:00 KST)이라 자체 발급 안 함 · 다음 회차에 다시'});
  if(this.lastSelfAt&&now-this.lastSelfAt<10*MIN)throw this.fail(r,{detail:r.msg+' · 자체 발급은 10분에 1번'});
  return this.issueSelf(r.msg);}
 async issueSelf(why){this.lastSelfAt=this.now();const t=await this.issuer();const exp=Number(t.expiresInSec);
  const rec={token:t.token,expiresAt:this.now()+(Number.isFinite(exp)&&exp>0?Math.min(exp,86400):86400)*1000,issuedAt:null,source:'self'};
  await this.setCur(rec);this.selfIssued++;this.log('WARN',`NH 토큰: ${why} → 예비로 자체 발급(source=self · 장 밖만 · 10분에 1번 · Worker 에 알리지 않음)`);return rec.token;}
 /* NH 가 토큰을 거부(401 또는 400/403+IGW40043). 새 토큰이 준비되면 그 토큰을 반환(호출자가 실패 요청을 1번만 다시), 아니면 예외 */
 async rejected(token,status,cd){
  const now=this.now(),rec=this.cur&&this.cur.token===token?this.cur:null,source=rec?rec.source:'worker',h=sha256(token),what=`HTTP ${status}${cd?' '+cd:''}`;
  if(rec)rec.dead=true;
  if(source==='self'){/* 자체 토큰: invalid 부르지 않고 Worker GET 부터(닿지 않을 때만 다시 자체 발급, 10분 1번) */
   await this.drop(`NH 토큰: 자체 토큰 거부(${what}) → Worker 에 알리지 않고 Worker GET 부터`);this.cycleTried=false;
   const t=await this.get();if(t===token)throw new NamuhError('NAMUH_AUTH_ERROR','토큰 거부 '+what);return t;}
  if(this.stillValid.has(h)){if(rec)rec.dead=false;throw new NamuhError('NHTOKEN_STILL_VALID','토큰 거부 '+what+' · Worker 가 아직 유효하다고 함 → 이번 회차만 오류(invalid 다시 안 부름)');}
  if(this.reported.has(h)){/* 이미 알린 토큰: 다시 알리지 않고 Worker 가 바꿔 뒀는지 GET 만 */
   const t=await this.get();if(sha256(t)===h)throw new NamuhError('NAMUH_AUTH_ERROR','토큰 거부 '+what+' · 이 토큰은 Worker 에 이미 알림 → 다음 회차에 다시');return t;}
  if(this.lastInvalidAt&&now-this.lastInvalidAt<MIN)throw new NamuhError('NAMUH_AUTH_ERROR','토큰 거부 '+what+' · Worker 무효 알림은 1분에 1번 → 다음 회차에',{retryAfterMs:MIN});
  this.reported.add(h);this.lastInvalidAt=now;this.invalidCalls++;this.body=JSON.stringify({token_hash:h});
  this.log('WARN',`NH 토큰 거부(${what}) → Worker 에 무효 알림 1번`);
  const r=await this.call('invalid');this.body=null;
  if(r.ok){
   if(r.stillValid||r.rec.token===token){this.stillValid.add(h);if(rec)rec.dead=false;this.note(200,'still_valid','NH 토큰: Worker 확인 결과 아직 유효(still_valid) — 토큰 문제 아님으로 보고 이번 회차만 오류','WARN');
    throw new NamuhError('NHTOKEN_STILL_VALID','토큰 거부 '+what+' · Worker: still_valid');}
   await this.setCur(r.rec);this.note(200,r.renewed?'renewed':'replaced',`NH 토큰: Worker ${r.renewed?'새로 발급(renewed)':'이미 다른 토큰(renewed:false)'} → 실패한 요청 1번만 다시 (만료 ${hm(r.rec.expiresAt)})`,'INFO');return r.rec.token;}
  if(r.retryAfterMs)this.workerNextAt=now+r.retryAfterMs;
  this.note(r.status,r.error,'NH 토큰 무효 알림: '+r.msg);
  throw this.fail(r);}
}

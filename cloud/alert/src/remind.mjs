// trade-alert 2.20.0 (alert23) — 일지 동기화 기다림: 어제(HL UTC 하루 · US ET 날짜) 서버가 실제 체결을 봤는데(HL 주계정 userFillsByTime 무기한 체결 — 탄창·Scalping 하위계정은 별도 주소라 제외,
//   US 키움 수집 주문 스냅샷의 체결) 일지(review_gaps)에 그날 체결이 적힌 거래가 0건이면 = 앱을 아직 안 열어 동기화 전 → '보냄' 표시하지 않고 REMIND_RECHECK_MIN(기본 15분, 10~60)마다
//   다시 확인, 23:00 KST까지. 일지가 차면 그때 보냄. REVIEW_NUDGE_AT(기본 12:00, 0 = 끔)까지도 없으면 짧은 안내 1번. 체결도 없으면 예전처럼 '거래 없음 → 안 보냄'.
//   체결 확인 실패(그리고 확인된 체결 0건)면 예전 동작 + WARN. .env REMIND_WAIT_JOURNAL=0 → 2.19.0과 같음. 23:00까지 안 차면 '마감 → 안 보냄' 로그.
// (이전) 2.19.0 (alert22) — 일지 빈 칸 = 앱 v132-lukjournal과 같은 기준: '진입 코멘트' · (끝난 거래만) '청산 코멘트'.
//   코멘트 칸이 저장된 적 없으면(문자열 아님) 옛 칸에 글이 있을 때 채운 것으로 봄 — 진입: 진입 근거·스탑 이유 / 청산: 보유 중 생각·청산 이유·사후 평가 메모·사후 메모.
//   저장했는데 빈 글('')이면 빈 칸(옛 칸 무시, 앱과 같음). 끝난 거래 = 앱 calcTrade done(scalp.mjs calc) && API 수수료 미확정 아님(review_gaps feePend).
//   손익비·가격 반응·타임프레임은 더 이상 빈 칸 아님. 판정 데이터 = review_gaps v13(alert22.sql) — 없으면 예전 기준(아래 2.12.0)으로 폴백 + 로그 WARN 1회.
//   .env JOURNAL_V132=0 → 예전 기준(2.18.0과 같음, 앱 ?v132=0과 같은 화면 기준).
// (이전) 2.14.0 — 매일 복기 알림 · 2.14.0(앱 v121·v122): 예외 없는 단타(끝난 거래, 가장 긴 0→0 왕복 보유 < 앱 settings.v121Min → .env SCALP_MIN 기본 30분)는 빼고 '단타 n건 제외' 한 줄.
//   예외(규칙 위반·복수매매·손익비 미달·위험 초과·실현 R < −1)는 남김(scalp.mjs). 판정 데이터는 review_gaps v12(alert18.sql) — 없으면 예전처럼 단타도 알림(로그 WARN 1회). SCALP_MIN=0 = 끔.
//   단타를 빼고 나면 대상이 없거나, 남은 게 예외 단타뿐이고 빈 칸이 없으면 안 보냄.
// (이전) 2.12.0 — 매일 복기 알림 (앱 v92 '진입 전 체크'와 같은 5개 항목, 빈 칸 판정은 앱 v106 v92Gaps와 같음).
// 매일 REVIEW_REMIND_AT(KST, 기본 09:30)에 한 번: 어제(KST 날짜 − 1 = HL UTC 하루 · 미국 ET 거래일) 거래했거나 그때 들고 있던 거래 중
// 진입 근거 · 스탑 이유 · 손익비(미기록일 때만) · 가격 반응 확인 · 타임프레임(LTF 진입이면 청산도 LTF)이 빈 것을 텔레그램으로.
// 2.12.0(앱 v106): 계획 손익비가 기록돼 있으면 기준(v92MinRR) 미달이어도 빈 칸 아님(기록된 사실). 앱에서 ×로 숨긴 거래(t.v92Hide → review_gaps 'hide')는 알림에서 뺌.
// 대상 = 첫 진입이 앱 설정 v92From(기본 2026-11-01) 이후. 어제 거래가 없으면 보내지 않음. alert11.sql(review_gaps) 없으면 로그 1회 후 하루 1번만 다시 확인.
import * as sc from './scalp.mjs';
import {hlFills,usFills} from './sources.mjs';
import {etDate} from './calendar.mjs';
export const TF_LTF='ltf';
const num=v=>{const x=typeof v==='number'?v:typeof v==='string'&&v.trim()!==''?Number(v):NaN;return Number.isFinite(x)?x:null;};
const evKey=e=>String(e.date||'')+' '+String(e.time||'00:00:00')+' '+String(num(e.seq)??0).padStart(16,'0');
export function remindConfig(env){
 const v=String(env.REVIEW_REMIND??'').trim().toLowerCase(),at=String(env.REVIEW_REMIND_AT||'09:30').trim(),m=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(at);
 return {enabled:!v||['1','true','yes','on','켬'].includes(v),at:m?[Number(m[1]),Number(m[2])]:null,atText:at};
}
export function kstParts(t){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));
 return {date:`${p.year}-${p.month}-${p.day}`,mins:Number(p.hour)*60+Number(p.minute)};}
export const prevDate=d=>new Date(Date.parse(d+'T00:00:00Z')-864e5).toISOString().slice(0,10);
/** 계획 손익비: plan0.rr(첫 청산 때 고정) → 없으면 (목표 − 첫 청산 전 평균 진입) ÷ (평균 진입 − 최초 손절). 앱 v79Live와 같은 식. */
export function planRR(t){
 const fixed=num(t.planRR);if(fixed>0)return fixed;
 const s0=num(t.stop0),tg=num(t.target)>0?num(t.target):num(t.rrTp);if(!(s0>0&&tg>0))return null;
 const fills=[...(t.fills||[])].filter(f=>num(f.shares)>0).sort((a,b)=>evKey(a)<evKey(b)?-1:1),cut=fills.length?evKey(fills[0]):null;
 const ent=(t.entries||[]).filter(e=>num(e.shares)>0&&num(e.price)>0&&(!cut||evKey(e)<=cut));if(!ent.length)return null;
 const q=ent.reduce((s,e)=>s+num(e.shares),0),avg=ent.reduce((s,e)=>s+num(e.shares)*num(e.price),0)/q;if(!(avg>0)||avg===s0)return null;
 const rr=(tg-avg)/(avg-s0);return rr>0&&Number.isFinite(rr)?rr:null;
}
/** 빈 칸(앱 v106 v92Gaps = v92Checks 중 !ok, 단 손익비 미달 제외). minRR은 예전 호출 호환용(판정에 안 씀). */
export function gaps(t,minRR=2){const rr=planRR(t),ti=String(t.tfIn||''),to=String(t.tfOut||''),out=[];
 if(!t.entryNote)out.push({k:'entry',text:'진입 근거'});
 if(!t.stopNote)out.push({k:'stop',text:'스탑 이유'});
 if(rr===null)out.push({k:'rr',text:'손익비'}); // 기준 미달은 빈 칸 아님(앱 v106)
 if(!t.react)out.push({k:'react',text:'가격 반응 확인'});
 if(!ti)out.push({k:'tf',text:'타임프레임'});else if(ti===TF_LTF&&to&&to!==TF_LTF)out.push({k:'tf',text:'LTF 진입인데 HTF 청산',bad:true});
 return out;}
/** .env JOURNAL_V132: 빈칸·1 = 켬(앱 v132 기준), 0 = 예전 기준(진입 근거·스탑 이유·손익비·가격 반응·TF). */
export function journalConfig(env){const v=String(env?.JOURNAL_V132??'').trim().toLowerCase();return {v132:!['0','false','no','off','끔'].includes(v),raw:v};}
/** review_gaps가 v13(alert22.sql)인지 = 거래에 코멘트 판정 칸(ecom·xcom·eOld·xOld·feePend)이 있는지. 거래가 없으면 판단 불가 → true. */
export function hasV132Data(journal){for(const scp of ['HL','US']){const tr=journal?.[scp]?.trades;if(Array.isArray(tr))for(const t of tr)if(t&&typeof t==='object'){const h=k=>Object.prototype.hasOwnProperty.call(t,k);return h('ecom')&&h('xcom')&&h('eOld')&&h('xOld')&&h('feePend');}}return true;}
/** 앱 v132Has: 코멘트가 저장됐으면(ecom/xcom = true|false) 그 값, 저장된 적 없으면(null) 옛 칸에 글이 있는지. */
export const hasComment=(t,k)=>{const c=t?.[k==='entry'?'ecom':'xcom'];if(c===true||c===false)return c;return t?.[k==='entry'?'eOld':'xOld']===true;};
/** 앱 calcTrade(t).done: 끝난 거래(유효·진입 있음·수량 0)이고 API 수수료 미확정(sync && !sync.feeComplete)이 아님. */
export const closedV132=(t,hl)=>{if(t?.feePend===true)return false;try{return !!sc.calc(t,hl).done;}catch{return false;}};
/** 빈 칸(앱 v132 v92Gaps): 진입 코멘트 없음 · (끝난 거래) 청산 코멘트 없음. */
export function gapsV132(t,hl){const out=[];if(!hasComment(t,'entry'))out.push({k:'ecom',text:'진입 코멘트'});
 if(closedV132(t,hl)&&!hasComment(t,'exit'))out.push({k:'xcom',text:'청산 코멘트'});return out;}
function span(t){const ev=[...(t.entries||[]),...(t.fills||[])].filter(e=>e&&typeof e.date==='string'&&e.date).map(e=>e.date).sort();if(!ev.length)return null;
 const qin=(t.entries||[]).reduce((s,e)=>s+(num(e.shares)||0),0),qout=(t.fills||[]).reduce((s,e)=>s+(num(e.shares)||0),0);
 return {first:ev[0],last:ev[ev.length-1],dates:new Set(ev),open:qin-qout>1e-9};}
/** 앱에서 ×로 숨긴 거래(t.v92Hide, 앱은 참 같은 값이면 숨김 → 여기서도 JS 참이면 숨김). */
export const hidden=t=>!!(t&&t.hide);
/** review_gaps가 'hide' 키를 주는지(alert11.sql 2.12.0판). 예전 SQL이면 거래에 키 자체가 없음. */
export const hasHideField=journal=>{for(const sc of ['HL','US']){const tr=journal?.[sc]?.trades;if(Array.isArray(tr))for(const t of tr)if(t&&typeof t==='object')return Object.prototype.hasOwnProperty.call(t,'hide');}return true;};
/** journal = review_gaps().journal, day = 어제(YYYY-MM-DD) → [{market, name, direction, gaps[], ok, open, scalp?}].
 * opts.onHidden(t) = 숨겨서 뺀 대상 거래. opts.scalp = scalpConfig(env)(없으면 단타 판정 안 함) · opts.onScalp(t, info, min) = 단타라서 뺀 대상 거래.
 * 남은 단타(예외)는 row.scalp = {hold, exc[]}. opts.v132 = true면 빈 칸을 앱 v132 기준(gapsV132)으로 — review_gaps v13일 때만 켤 것(Reminder가 판단). */
export function pick(journal,day,opts={}){const rows=[];const useScalp=!!(opts.scalp&&opts.scalp.enabled&&sc.hasScalpData(journal));
 for(const scp of ['HL','US']){const j=journal?.[scp];if(!j||!Array.isArray(j.trades))continue;
  const from=/^\d{4}-\d{2}-\d{2}$/.test(String(j.from||''))?j.from:'2026-11-01',mr=num(j.minRR)>0?num(j.minRR):2;
  const min=useScalp?sc.scopeMin(j,opts.scalp):0;let M=null;const model=()=>M||(M=sc.model(j,scp==='HL',min,{streakMode:opts.scalp?.streakMode,newloss:opts.scalp?.newloss||null}));
  for(const t of j.trades){const s=span(t);if(!s||s.first<from)continue;if(!(s.dates.has(day)||(s.open&&s.first<=day)))continue;
   if(hidden(t)){opts.onHidden?.(t);continue;} // 앱 v106 × 숨김
   let si=null;if(min>0){si=model().get(t)||null;if(si&&si.scalp&&!si.exc.length){opts.onScalp?.(t,si,min);continue;}} // 앱 v121 예외 없는 단타
   const g=opts.v132?gapsV132(t,scp==='HL'):gaps(t,mr);rows.push({market:scp,name:String(t.name||'?').slice(0,40),direction:t.direction==='short'?'short':'long',gaps:g,ok:!g.length,open:s.open,...(si&&si.scalp?{scalp:{hold:si.hold,exc:si.exc,min}}:{})});}}
 return rows;}
const DOW=['일','월','화','수','목','금','토'];
/** opts.scalpSkip = 뺀 단타 건수, opts.scalpMin = 기준 분(시장마다 다르면 null), opts.v132 = 앱 v132 기준 문구 */
export function text(rows,day,opts={}){const md=day.slice(5).replace('-','/'),dw=DOW[new Date(day+'T00:00:00Z').getUTCDay()];
 const bad=rows.filter(r=>!r.ok),good=rows.length-bad.length,sk=opts.scalpSkip||0;
 const L=[`📝 복기 시간 · ${md}(${dw}) 거래 ${rows.length}건`];
 if(sk)L.push(`단타 ${sk}건 제외${opts.scalpMin?` · 보유 ${opts.scalpMin}분 미만`:''} (규칙 위반·−1R 넘긴 손실은 남김)`);
 const sx=r=>r.scalp?` [단타 ${sc.holdText(r.scalp.hold)} · 예외: ${r.scalp.exc.join(', ')}]`:'';
 if(bad.length){L.push(`일지 빈 칸 ${bad.length}건${good?` · 다 채운 거래 ${good}건`:''}`);
  for(const r of bad.slice(0,10))L.push(`• ${r.market==='HL'?'HL':'US'} ${r.name} ${r.direction==='short'?'숏':'롱'}${r.open?'(보유 중)':''} — ${r.gaps.map(g=>(g.bad?'⚠️ ':'')+g.text).join(' · ')}${sx(r)}`);
  if(bad.length>10)L.push(`외 ${bad.length-10}건`);
 }else L.push(opts.v132?`✅ ${rows.length}건 모두 진입 코멘트 · 청산 코멘트(끝난 거래) 기록 완료`:`✅ ${rows.length}건 모두 진입 근거 · 스탑 이유 · 손익비 · 가격 반응 · 타임프레임 기록 완료`);
 L.push('','오늘 할 일: 앱 → 복기 탭에서 어제 거래 다시 읽고 일간 복기 쓰기.');
 return L.join('\n');}
/** 보낼지: 대상이 없으면 안 보냄 · 단타를 뺐고 남은 게 예외 단타뿐인데 빈 칸이 없으면 안 보냄(단타만 있는 날). */
export function shouldSend(rows,scalpSkip){if(!rows.length)return false;if(scalpSkip>0&&rows.every(r=>r.scalp)&&rows.every(r=>r.ok))return false;return true;}
/** 앱 v132 기준을 쓸지: .env가 켬(JOURNAL_V132≠0)이고 review_gaps가 v13 칸을 줄 때만. */
export const useV132=(jc,journal)=>!!(jc&&jc.v132&&hasV132Data(journal));
// ---- 2.20.0 일지 동기화 기다림 ------------------------------------------------------------------
const OFF=v=>['0','false','no','off','끔'].includes(String(v??'').trim().toLowerCase());
/** .env REMIND_WAIT_JOURNAL(기본 켬, 0 = 2.19.0과 같음) · REVIEW_NUDGE_AT(KST HH:MM, 기본 12:00, 0 = 안내 끔) · REMIND_RECHECK_MIN(기본 15, 10~60) */
export function waitConfig(env){
 const raw=String(env?.REVIEW_NUDGE_AT??'').trim();let nudge=[12,0],nudgeText='12:00',nudgeBad=false;
 if(OFF(raw)){nudge=null;nudgeText='끔';}else if(raw){const m=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(raw);if(m){nudge=[Number(m[1]),Number(m[2])];nudgeText=String(m[1]).padStart(2,'0')+':'+m[2];}else nudgeBad=true;}
 const rr=String(env?.REMIND_RECHECK_MIN??'').trim(),rn=Number(rr),recheckBad=!!rr&&!(Number.isInteger(rn)&&rn>=10&&rn<=60);
 return {enabled:!OFF(env?.REMIND_WAIT_JOURNAL),nudge,nudgeText,nudgeBad,nudgeRaw:raw,recheckMin:rr&&!recheckBad?rn:15,recheckBad,recheckRaw:rr,until:[23,0]};
}
const DAYMS=864e5,utcDay=ms=>new Date(ms).toISOString().slice(0,10);
/** 서버가 본 어제 체결 수. seen = {HL: 주계정 원시 체결 배열 | null(조회 실패) | 없음(HL 안 봄), US: 키움 주문 배열 | null | 없음}.
 * HL = 무기한 체결(sources.hlFills, 현물 제외) 중 UTC 날짜 = day · US = 체결 수량 > 0인 매수·매도(sources.usFills) 중 ET 날짜 = day. */
export function fillCounts(seen,day){const r={HL:0,US:0,total:0,failed:[]};
 const h=seen?.HL;if(h===null)r.failed.push('HL');else if(Array.isArray(h))r.HL=hlFills(h).filter(f=>utcDay(f.t)===day).length;
 const u=seen?.US;if(u===null)r.failed.push('US');else if(Array.isArray(u))r.US=usFills(u).filter(f=>etDate(f.t)===day).length;
 r.total=r.HL+r.US;return r;}
/** 일지(review_gaps)에서 그날(day) 진입·청산이 적힌 거래 수(숨김·단타·v92From 이전 포함 — 동기화됐는지만 봄) */
export function journalDayCount(journal,day){const r={HL:0,US:0,total:0};
 for(const scp of ['HL','US']){const tr=journal?.[scp]?.trades;if(!Array.isArray(tr))continue;for(const t of tr){if(!t||typeof t!=='object')continue;
  if([...(t.entries||[]),...(t.fills||[])].some(e=>e&&e.date===day))r[scp]++;}}
 r.total=r.HL+r.US;return r;}
const fcText=fc=>`체결 ${fc.total}건${fc.HL&&fc.US?`(HL ${fc.HL} · US ${fc.US})`:fc.HL?'(HL)':fc.US?'(US)':''}`;
/** 12:00 안내 문구 */
export function nudgeText(day,fc){const md=day.slice(5).replace('-','/'),dw=DOW[new Date(day+'T00:00:00Z').getUTCDay()];
 return `📝 어제(${md} ${dw}) ${fcText(fc)}이 아직 일지에 없어요 — 앱을 열면 복기 알림을 보낼게요`;}
/** --remind-dry 한 줄: '체결 n건 / 일지 n건 / 기다림 여부' */
export function waitLine(W,fc,jc){
 const f=fc?`${fcText(fc)}${fc.failed.length?` · 체결 확인 실패 ${fc.failed.join('·')}`:''}`:'체결 확인 실패';
 let w;if(!W||!W.enabled)w='끔(REMIND_WAIT_JOURNAL=0 — 2.19.0과 같음)';
 else if(fc&&jc.total===0&&fc.total>0)w=`예 — 일지 동기화 전, ${W.recheckMin}분마다 다시 확인 · 23:00 KST까지${W.nudge?` · ${W.nudgeText} 안내 1번`:''}`;
 else if((!fc||fc.failed.length)&&jc.total===0)w='아니오(체결 확인 실패 → 예전 동작)';
 else w='아니오';
 return `${f} / 일지 ${jc.total}건${jc.HL&&jc.US?`(HL ${jc.HL} · US ${jc.US})`:''} / 기다림: ${w}`;}
/** 확인 루프에서 호출. deps: {rpc, token, cfg(remindConfig), scalp(scalpConfig), journal(journalConfig), wait(waitConfig), state:()=>S, log, deliver(text)}
 * afterCheck(t, seen) — seen = 서버가 이번 회차에 가진 체결 {HL, US}(fillCounts 참고). 없으면(예전 호출) 기다림 없이 2.19.0처럼. */
export class Reminder{
 constructor(d){Object.assign(this,d);if(!this.scalp)this.scalp={min:0,enabled:false};if(!this.journal)this.journal={v132:false};if(!this.wait)this.wait={enabled:false};this.missingLogged=false;this.oldSqlLogged=false;this.noScalpLogged=false;this.noV132Logged=false;this.failWarned=null;}
 due(t){if(!this.cfg.enabled||!this.cfg.at)return null;const {date,mins}=kstParts(t),[h,m]=this.cfg.at;if(mins<h*60+m||mins>=23*60)return null;
  const S=this.state(),k='remind:'+date;if(S.sent[k])return null;if(S.remindMissing&&S.remindMissing===date)return null;return {key:k,date};}
 /** 2.20.0 기다리던 날의 마감(23:00 KST) 또는 날짜가 바뀐 기다림 정리 */
 closeWait(t){const S=this.state(),Wt=S.remindWait;if(!Wt)return;const {date,mins}=kstParts(t);
  if(Wt.date===date&&mins<23*60)return;
  this.log('INFO',`매일 복기 알림: ${Wt.day} 체결 ${(Wt.fills?.HL||0)+(Wt.fills?.US||0)}건이 23:00까지 일지에 안 들어옴 → 마감, 안 보냄(다시 확인 ${Wt.checks||1}번)`);
  if(Wt.date===date)S.sent['remind:'+date]=S.sent['remind:'+date]||t;delete S.remindWait;}
 async afterCheck(t,seen){const S=this.state();this.closeWait(t);const d=this.due(t);if(!d)return null;const day=prevDate(d.date),W=this.wait||{enabled:false};
  const Wt=S.remindWait&&S.remindWait.date===d.date?S.remindWait:null,nk='remind-nudge:'+d.date,mins=kstParts(t).mins;
  const nudgeDue=!!(Wt&&W.enabled&&W.nudge&&!S.sent[nk]&&mins>=W.nudge[0]*60+W.nudge[1]);
  if(Wt){if(!W.enabled){delete S.remindWait;}else{if(!nudgeDue&&t-(Wt.last||0)<W.recheckMin*60000)return null;Wt.last=t;}} // 과도한 RPC 방지: 기다리는 동안 review_gaps는 recheckMin마다(안내 시각엔 바로)
  let data;try{data=await this.rpc.call('review_gaps',{p_token:this.token,p_since:day});}
  catch(e){const c=String(e.message||e);if(/SQL_NOT_INSTALLED/.test(c)){S.remindMissing=d.date;if(!this.missingLogged){this.missingLogged=true;this.log('WARN','매일 복기 알림: Supabase에 alert11.sql(review_gaps)이 없어 건너뜀 → SQL Editor에서 alert11.sql 실행. 손실 한도 알림은 그대로.');}return null;}
   this.log('WARN','매일 복기 알림 조회 실패(다음 확인 때 다시): '+c.slice(0,80));return null;}
  delete S.remindMissing;
  // 2.20.0 일지 동기화 기다림
  if(W.enabled&&seen!==undefined){const fc=fillCounts(seen,day),jc=journalDayCount(data.journal,day);
   if(jc.total===0&&fc.total>0){
    S.remindWait={date:d.date,day,since:Wt?.since||t,last:t,fills:{HL:fc.HL,US:fc.US},checks:(Wt?.checks||0)+1};
    if(!Wt)this.log('INFO',`매일 복기 알림: ${day} ${fcText(fc)}인데 일지에 그날 거래 0건 → 앱 동기화 기다림(${W.recheckMin}분마다 다시 확인 · 23:00 KST까지${W.nudge?` · ${W.nudgeText}까지 없으면 안내 1번`:''})${fc.failed.length?` · 체결 확인 실패 ${fc.failed.join('·')}`:''}`);
    if(W.nudge&&!S.sent[nk]&&mins>=W.nudge[0]*60+W.nudge[1]){const msg=nudgeText(day,fc);S.sent[nk]=t;S.outbox.push({key:nk,at:t,text:msg});this.log('INFO',`매일 복기 알림: ${day} ${W.nudgeText} 안내 보냄 — ${fcText(fc)} 아직 일지에 없음`);return msg;}
    return null;}
   if(jc.total===0&&fc.failed.length&&this.failWarned!==d.date){this.failWarned=d.date;this.log('WARN',`매일 복기 알림: ${day} 체결 확인 실패(${fc.failed.join('·')}) → 일지 동기화 기다림 없이 예전처럼 판정`);}
   if(Wt)this.log('INFO',`매일 복기 알림: ${day} 일지에 그날 거래 ${jc.total}건 들어옴(기다린 지 ${Math.round((t-Wt.since)/60000)}분) → 판정`);}
  delete S.remindWait;
  let nh=0,ns=0;const mins2=new Set(),v132=useV132(this.journal,data.journal);const rows=pick(data.journal,day,{onHidden:()=>nh++,scalp:this.scalp,onScalp:(t,i,m)=>{ns++;mins2.add(m);},v132});S.sent[d.key]=t;
  if(this.journal.v132&&!v132&&!this.noV132Logged){this.noV132Logged=true;this.log('WARN','매일 복기 알림: Supabase에 alert22.sql(review_gaps v13)이 없어 일지 빈 칸을 예전 기준(진입 근거·스탑 이유·손익비·가격 반응·TF)으로 셈 → SQL Editor에서 alert22.sql 실행하면 앱 v132(진입·청산 코멘트)와 같아짐.');}
  if(!this.oldSqlLogged&&!hasHideField(data.journal)){this.oldSqlLogged=true;this.log('WARN','매일 복기 알림: Supabase alert11.sql이 예전 판(숨김 정보 없음) → 앱에서 ×로 숨긴 거래도 알림에 나옴. SQL Editor에서 새 alert11.sql 다시 실행.');}
  if(this.scalp.enabled&&!this.noScalpLogged&&!sc.hasScalpData(data.journal)){this.noScalpLogged=true;this.log('WARN','매일 복기 알림: Supabase에 alert18.sql(review_gaps v12)이 없어 단타 제외를 못 함 → 단타도 예전처럼 알림. SQL Editor에서 alert18.sql 실행하면 앱 v121과 같게 빠짐.');}
  const extra=`${nh?` · 숨긴 거래 ${nh}건 제외`:''}${ns?` · 단타 ${ns}건 제외`:''}`;
  if(!shouldSend(rows,ns)){{const why=[nh?`숨긴 거래 ${nh}건 제외`:'',ns?`단타 ${ns}건 제외`:''].filter(Boolean).join(' · ');this.log('INFO',`매일 복기 알림: ${day} ${rows.length?`남은 거래 ${rows.length}건(예외 단타) 빈 칸 없음${extra}`:`거래 없음${why?`(${why})`:''}`} → 안 보냄`);};return null;}
  const msg=text(rows,day,{scalpSkip:ns,scalpMin:mins2.size===1?[...mins2][0]:null,v132});S.outbox.push({key:d.key,at:t,text:msg});this.log('INFO',`매일 복기 알림: ${day} 거래 ${rows.length}건 · 빈 칸 ${rows.filter(r=>!r.ok).length}건${extra}`);return msg;}
}

// trade-alert 2.22.0 (alert25, 앱 v175-pool · v179-r1sync): 텔레그램 즉시 복기의 'R'(1R 금액 = 기준액 × 기본 위험 %)을 앱의 '1R 합산 기준' 설정과 같게.
//  앱 v175: 새 거래 수량·진입 전 계산기의 1R 금액 분모 = HL + 미국 주식 + 국내 주식(+ Lighter, 설정) 계좌 합계(원화로 합친 뒤 이 일지 통화로).
//  서버가 1R 금액을 쓰는 곳은 즉시 복기 R 표시(청산 손익 ÷ 1R)뿐 → HL 일지 기준(own = HL)으로 앱 v175Pool 과 같은 계산.
//  손실 한도(하루·주·월)·복수매매·탄창 등 일지별 판정은 그대로(이 파일은 쓰지 않음).
//  값: HL = 서버가 보는 HL 계좌 가치(예전과 같은 값), 다른 일지 = 앱이 journal_digest 에 써 둔 요약의 계좌 기준액(acct),
//      앱 설정(합산 켬·Lighter 포함)·환율 = 요약의 r1(앱 v179가 씀) 중 가장 새 것. 모두 Supabase r1_status(토큰, alert25.sql)로 5분마다.
//  대체(앱과 같음): 앱 설정 꺼짐/모름 → HL만(예전) · 다른 일지 값 없음 · 환율 없음 · 합산 값 이상 → HL만 + 알림에 그 이유 한 줄.
//      24시간 넘은 값(요약·환율)은 앱처럼 쓰되 '합산 기준 오래됨' 표시.
//  .env COMBINED_1R=0 = 앱 설정과 상관없이 예전(HL만). 기본 auto = 앱 설정을 따름(앱에서 켰을 때만 합산).
export const LABEL={HL:'Hyperliquid',US:'미국 주식',NAMUH:'국내 주식',LIGHTER:'Lighter',BYBIT:'Bybit'};
export const CUR={HL:'USDC',US:'USD',NAMUH:'KRW',LIGHTER:'USDC',BYBIT:'USDT'};
const DAY=86400000;
const fin=x=>typeof x==='number'&&Number.isFinite(x);
const numOf=v=>{if(v===null||v===undefined||v==='')return NaN;const x=Number(v);return Number.isFinite(x)?x:NaN;};

/** .env COMBINED_1R: 비움·auto·1 = 앱 설정 따름(기본) · 0 = 끔(HL만) */
export function r1Config(env){const raw=String(env.COMBINED_1R??'').trim().toLowerCase();
 const off=['0','false','no','off','끔'].includes(raw),on=!raw||['1','true','yes','on','auto','켬'].includes(raw);
 return {enabled:!off,raw,bad:!off&&!on};}

/** 앱 v175FxGet 과 같은 검사: 100 < rate < 100000, at 숫자 */
function fxOk(o){return o&&typeof o==='object'&&numOf(o.rate)>100&&numOf(o.rate)<100000&&fin(Number(o.at))?{rate:Number(o.rate),at:Number(o.at)}:null;}

/** r1_status 응답 → {digests:{SC:{scope,acct,at}}, app:{on,lighter,at}|null, fx:{rate,at}|null}. 이상한 칸은 버림. */
export function parseR1(r){
 const out={digests:{},app:null,fx:null};const d=r&&r.ok!==false&&r.digests&&typeof r.digests==='object'?r.digests:{};
 for(const sc of Object.keys(LABEL)){const g=d[sc];if(!g||typeof g!=='object')continue;
  const acct=numOf(g.acct),at=numOf(g.at);out.digests[sc]={scope:sc,acct:Number.isFinite(acct)?acct:null,at:Number.isFinite(at)?at:null};
  const s=g.r1;if(!s||typeof s!=='object')continue;
  if(typeof s.on==='boolean'&&Number.isFinite(at)&&(!out.app||at>out.app.at))out.app={on:s.on,lighter:s.lighter===true,at,scope:sc};
  const f=fxOk(s.fx);if(f&&(!out.fx||f.at>out.fx.at))out.fx=f;}
 return out;}

/** 앱 v175Digest 의 ok(): scope 같음 · at 숫자 · acct > 0 */
const digestOk=(g,sc)=>g&&g.scope===sc&&fin(g.at)&&Number(g.acct)>0;

/**
 * 1R 기준액(HL 일지 통화 USDC). 앱 index.html v175Pool(own = 'HL')과 같은 계산.
 * in: {hl: HL 계좌 가치, st: parseR1 결과 | null(alert25.sql 없음·읽기 실패), cfg: r1Config, now}
 * out: {mode, value, use, parts[], missing[], stale, reason, fx, krw}
 *   mode: 'env-off'(COMBINED_1R=0) · 'unknown'(앱 설정 못 읽음) · 'app-off'(앱에서 끔) · 'pool'(합산) · 'fallback'(켰지만 HL만, reason)
 */
export function poolBasis({hl,st,cfg,now}){
 const own='HL',ownAcct=Number(hl)>0?Number(hl):null;
 const out={mode:'',value:ownAcct,use:false,parts:[],missing:[],stale:false,reason:'',fx:st&&st.fx||null,krw:null};
 if(cfg&&cfg.enabled===false){out.mode='env-off';return out;}
 if(!st||!st.app){out.mode='unknown';out.reason=st?'앱 1R 합산 설정 없음(앱 v179 이상에서 한 번 열면 생김)':'r1_status 없음(alert25.sql)';return out;}
 if(!st.app.on){out.mode='app-off';return out;}
 out.mode='fallback';
 const scopes=['HL','US','NAMUH'].concat(st.app.lighter?['LIGHTER']:[]);
 if(!(ownAcct>0)){out.reason='이 일지 계좌 기준액 없음';return out;}
 const fx=out.fx,toKrw=(v,cur)=>cur==='KRW'?v:(fx?v*fx.rate:NaN);
 for(const sc of scopes){const cur=CUR[sc];let acct,at;
  if(sc===own){acct=ownAcct;at=now;}else{const g=st.digests[sc];if(!digestOk(g,sc)){out.missing.push(LABEL[sc]);continue;}acct=Number(g.acct);at=g.at;}
  const krw=toKrw(acct,cur);const stale=now-at>DAY;if(stale)out.stale=true;out.parts.push({scope:sc,label:LABEL[sc],cur,acct,krw,at,stale});}
 const needFx=out.parts.some(p=>p.cur!=='KRW');if(needFx&&!fx){out.reason='환율 없음';return out;}if(fx&&now-fx.at>DAY)out.stale=true;
 if(out.parts.length<2){out.reason='다른 일지 계좌 값 없음';return out;}
 const krw=out.parts.reduce((s,p)=>s+p.krw,0);if(!(krw>0)){out.reason='합산 값 이상';return out;}
 out.krw=krw;out.value=Math.round(krw/fx.rate*100)/100;out.use=true;out.mode='pool';return out;}

/** 앱 v175Fmt 과 같은 금액 글 */
export function money(v,cur){if(!Number.isFinite(v))return '—';if(cur==='KRW')return '₩'+Math.round(v).toLocaleString('en-US');const s=Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});return cur==='USD'?(v<0?'−':'')+'$'+s:(v<0?'−':'')+s+' '+cur;}
const usd0=v=>'$'+Math.round(v).toLocaleString('en-US');

/** 즉시 복기 메시지 꼬리 한 줄(1R 기준). it = {rUnit, riskPct, equity, pool?} */
export function footText(it){
 if(!it||!it.rUnit)return null;const P=it.pool,tail=' · 앱의 초기 1R과 다를 수 있음';
 if(P&&P.mode==='pool'){
  const parts=(P.parts||[]).map(x=>(x.scope==='HL'?'HL':x.label)+' '+money(x.acct,x.cur)+(x.stale?'(오래됨)':'')).join(' + ');
  return `※ R = 기본 위험 ${it.riskPct}% × 1R 합산 ${usd0(P.value)} 기준(1R $${it.rUnit.toFixed(2)}) = ${parts}`+(P.fx?` · 환율 ${P.fx.rate.toFixed(2)}원`:'')+(P.missing&&P.missing.length?' · 빠짐: '+P.missing.join('·'):'')+(P.stale?' · 합산 기준 오래됨':'')+tail;}
 const base=`※ R = 기본 위험 ${it.riskPct}% × ${P?'HL ':''}잔고 ${usd0(it.equity)} 기준(1R $${it.rUnit.toFixed(2)})`;
 if(P&&P.mode==='fallback')return base+` — 1R 합산 켜짐이지만 ${P.reason||'값 없음'} → HL만`+tail;
 return base+tail;}

/** 로그·--test 한 줄 */
export function statusText(P,cfg){
 if(cfg&&cfg.enabled===false)return '꺼짐(COMBINED_1R=0) · HL 잔고만';
 if(!P)return '확인 전';
 if(P.mode==='unknown')return '앱 설정 모름 → HL 잔고만 · '+P.reason;
 if(P.mode==='app-off')return '앱에서 꺼짐 → HL 잔고만';
 if(P.mode==='fallback')return '앱에서 켜짐 · '+(P.reason||'값 없음')+' → HL 잔고만';
 return `앱에서 켜짐 · 합산 ${usd0(P.value)} = `+P.parts.map(x=>(x.scope==='HL'?'HL':x.label)+' '+money(x.acct,x.cur)+(x.stale?'(오래됨)':'')).join(' + ')+(P.fx?` · 환율 ${P.fx.rate.toFixed(2)}원`:'')+(P.missing.length?' · 빠짐: '+P.missing.join('·'):'');}

// 나무증권(NH투자증권 Namuh) Open API — 조회 전용 클라이언트 1.1.0 (매매일지 v173 '국내 주식' 일지).
// 필드명은 https://www.nhplug.com/openapi-docs/common/llms-full.txt · krstock/llms-full.txt (API명세서 261218) 그대로.
// 주문·정정·취소·예약 경로는 아예 부를 수 없게 막아 둠(허용 목록 READ_PATHS 밖은 예외).
import {createHash} from 'node:crypto';
import {readFile,writeFile,rename,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';

export const VERSION='1.1.6';
/* 1.1.4: 연속 나무 호출 최소 간격(ms). 같은 앱키를 수집기·알림 중계·Cron·차트가 함께 씀(앱키당 초당 5건) → 수집기 몫을 초당 3건 아래로. .env NH_CALL_GAP_MS(300–2000) */
export const CALL_GAP_MS=350;
export const BASE='https://api.nhplug.com:8443';
export const MASTER_URL='https://www.nhplug.com/instruments/m_new_stock.mst';
export const MIN=60000,DAY=86400000;
/* 조회 API만. 경로 문자열이 정확히 같아야 함 */
export const READ_PATHS=Object.freeze(['/oauth2/token','/n2/acctinfo','/krstock/inquiry/v1/dailyOrderExecution','/krstock/inquiry/v1/balance','/krstock/inquiry/v1/assetStatus','/common/inquiry/v1/periodPnlDetail']);

export class NamuhError extends Error{constructor(code,msg,extra){super(code+(msg?' '+msg:''));this.code=code;this.detail=msg||'';Object.assign(this,extra||{});}}

/* ---------- 숫자: 문자열·숫자 모두 받아 소수 문자열로(지수 표기·NaN 거부) ---------- */
export function dec(v){
 if(v===null||v===undefined)return null;
 let s=typeof v==='number'?(Number.isFinite(v)?String(v):''):typeof v==='string'?v.trim().replace(/,/g,''):'';
 if(s==='')return null;
 if(typeof v==='number'&&/e/i.test(s)){s=v.toFixed(6);}
 if(!/^[+-]?\d+(\.\d+)?$/.test(s))return null;
 const neg=s.startsWith('-'),[w0,f0='']=s.replace(/^[+-]/,'').split('.');
 const w=w0.replace(/^0+(?=\d)/,''),f=f0.slice(0,12).replace(/0+$/,'');
 if(w==='0'&&!f)return '0';
 return (neg?'-':'')+w+(f?'.'+f:'');
}
const U=1000000000000n;
export function units(s){const neg=s.startsWith('-'),a=s.replace(/^[+-]/,'').split('.');return (BigInt(a[0])*U+BigInt((a[1]||'').padEnd(12,'0').slice(0,12)))*(neg?-1n:1n);}
export function ustr(v){const neg=v<0n;if(neg)v=-v;const f=String(v%U).padStart(12,'0').replace(/0+$/,'');const s=String(v/U)+(f?'.'+f:'');return s==='0'?'0':(neg?'-':'')+s;}
export const add=(...xs)=>ustr(xs.filter(x=>x!=null).reduce((a,x)=>a+units(x),0n));
/* 원 단위 반올림(세금·수수료 추정) */
export function wonRound(x){return String(Math.round(x));}

export function kstDate(ms){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));}
export function kstParts(ms){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'}).formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
 return {date:`${p.year}-${p.month}-${p.day}`,hm:Number(p.hour)*60+Number(p.minute),wd:p.weekday};}
export function checkDate(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d)||new Date(d+'T00:00:00Z').toISOString().slice(0,10)!==d)throw new NamuhError('NAMUH_DATE_INVALID');return d;}
export const ymd=d=>checkDate(d).replaceAll('-','');
export function accountHash(acct){return createHash('sha256').update(String(acct)).digest('hex').slice(0,16);}
/* 종목코드: 6자리(앞 'A' 붙은 형태도 받음). ETN 등 영숫자 6자리도 허용 */
export function code(v){const s=String(v??'').trim().toUpperCase();const m=/^A?([0-9A-Z]{6})$/.exec(s);return m?m[1]:null;}
const txt=(v,max=60)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,max):'';

/* ---------- 종목 마스터(m_new_stock.mst · CP949 고정 길이 237바이트, m_new_stock.h) ---------- */
export const MST_FIELDS=[['sCode',6],['sMarket',1],['sKorName',41],['sEngName',41],['sOldName',40],['eCapSize',1],['sUpCodeM',6],['sUpCodeS',6],['sGroup',2],['gManuf',1],['sParvalue',7],['sPrePrice',7],['eRights',1],['eUnder',1],['eStop',1],['eWarn',1],['eGongsi',1],['gTonghap',1],['gVenture',1],['gKrx300',1],['gKospi50',1],['eAccept',1],['gKospiIT',1],['gKospiBD',1],['gIT',1],['gKosdaq150',1],['gKospi100',1],['prdy_avls',12],['invt_epmd_issu_yn',1],['short_over_issu_cls_code',1],['alert_gb',1],['sltr_yn',1],['stck_sdpr',7],['nxt_yn',1],['eNXTStop',1],['sUpCodeL',6],['nxt_comp_deal_tr_code',2],['filler',29],['dummy',1]];
export const MST_RECORD=MST_FIELDS.reduce((a,[,l])=>a+l,0); // 237
export function parseMaster(buf){
 const b=buf instanceof Uint8Array?buf:new Uint8Array(buf);
 if(!b.length||b.length%MST_RECORD!==0)throw new NamuhError('NAMUH_MASTER_SIZE','파일 크기 '+b.length+' 가 레코드 '+MST_RECORD+' 의 배수가 아님');
 const dec949=new TextDecoder('euc-kr'),off={};let o=0;for(const [n,l] of MST_FIELDS){off[n]=[o,l];o+=l;}
 const f=(rec,n)=>{const [a,l]=off[n];return dec949.decode(rec.subarray(a,a+l)).replace(/ +$/,'');};
 const map=new Map();
 for(let i=0;i<b.length;i+=MST_RECORD){const rec=b.subarray(i,i+MST_RECORD);const c=code(f(rec,'sCode'));if(!c)continue;
  const name=f(rec,'sKorName').replace(/^[*#]/,'').trim();const up=f(rec,'sUpCodeM');const mk=f(rec,'sMarket');
  map.set(c,{name,market:mk==='1'?'KOSPI':mk==='4'?'KOSDAQ':mk==='A'?'ETN':'OTHER',etf:up==='000000',nxt:f(rec,'nxt_yn')==='Y'});}
 return map;
}

/* ---------- 매도 세금·수수료 추정(브로커 값이 없을 때만) ----------
   증권거래세: 코스피 0.05% + 농어촌특별세 0.15%, 코스닥 0.20%, ETF·ETN 0, 그 밖(코넥스 등) 0.10%. 수수료 기본 1bp(0.01%) 매수·매도 각각.
   .env 로 바꿀 수 있음(bp = 0.01%). */
export function taxRates(env={}){const bp=(k,d)=>{const n=Number(env[k]);return Number.isFinite(n)&&n>=0&&n<=100?n:d;};
 return {kospi:bp('NAMUH_TAX_KOSPI_BP',5)+bp('NAMUH_TAX_KOSPI_RURAL_BP',15),kosdaq:bp('NAMUH_TAX_KOSDAQ_BP',20),other:bp('NAMUH_TAX_OTHER_BP',10),fee:bp('NAMUH_FEE_BP',1)};}
export function marketOf(sym,master,hint){const m=master&&master.get(sym);if(m)return m.etf||m.market==='ETN'?'ETF':m.market;
 const h=String(hint||'');if(/코스닥|KOSDAQ/i.test(h))return 'KOSDAQ';if(/거래소|코스피|KOSPI|유가/i.test(h))return 'KOSPI';return 'UNKNOWN';}
export function sellTaxBp(mk,rates){return mk==='ETF'?0:mk==='KOSPI'?rates.kospi:mk==='KOSDAQ'?rates.kosdaq:mk==='UNKNOWN'?rates.kospi:rates.other;}

/* ---------- 정규화: 응답 행 → 일지 스냅샷 행 ---------- */
export function sideOf(nm){const s=String(nm||'');if(/매수/.test(s))return '매수';if(/매도/.test(s))return '매도';return null;}
/* 1.1.3: 스톱지정가(호가유형 16) 주문 → 주문 행에 stopPrice(앱 v169·v172 '키움 STOP → 최초 손절' 경로가 그대로 읽음).
   나무 주문체결조회 Output_0 명세에는 정지조건가(sop_cnd_pr) 칸이 없음 → 이름에 sop·stop·cnd 가 든 가격 칸이 실제로 오고 0보다 크면 그 값(출처 = 칸 이름),
   아니면 주문가격 orr_pr(스톱지정가의 지정가, 출처 'orr_pr'). 취소·거부 주문에는 안 붙임 */
export const STOP_KEY=/sop|stop|cnd/i;
export function isStopRow(row){return /스톱|stop/i.test(String(row&&row.nmn_pr_tp_cd_nm||''));}
export function stopCandidates(row){const out=[];if(!row||typeof row!=='object')return out;
 for(const [k,v] of Object.entries(row)){if(!STOP_KEY.test(k)||/(_nm|_cd|_yn|_gb|_tp|_dit)$/i.test(k))continue;const d=dec(v);if(d!=null)out.push([k,d]);}return out;}
export function stopInfo(row){if(!isStopRow(row))return null;
 const c=stopCandidates(row).find(([,d])=>Number(d)>0);const lim=dec(row.orr_pr);
 if(c)return {stopPrice:c[1],stopPriceSource:c[0],limitPrice:lim&&Number(lim)>0?lim:null};
 if(lim&&Number(lim)>0)return {stopPrice:lim,stopPriceSource:'orr_pr',limitPrice:lim};return null;}
/* 1.1.4: 거부사유명 칸에 '정상'·'없음'·'0'·'-' 같은 값이 와도 거부로 보지 않음(거부로 보면 스톱 칸이 빠져 앱 최초 손절이 안 생김) */
export function rejText(v){const t=txt(v,40);return /^(정상.*|없음|해당\s*없음|0+|-+|00+\s*정상.*)$/.test(t)?'':t;}
/* 주식일별주문체결조회 Output_0 행 → 주문 행(키움 수집기 주문 행과 같은 모양 + name·venue·market). 매수/매도 아니면 null(정정·취소 표시 행 등) */
export function normalizeOrder(row,date,names){
 checkDate(date);if(!row||typeof row!=='object'||Array.isArray(row))throw new NamuhError('NAMUH_SCHEMA_CHANGED','주문 행');
 const sym=code(row.iem_cd),side=sideOf(row.sby_dit_cd_nm);if(!sym||!side)return null;
 const no=dec(row.itg_orr_no);if(!no||!/^\d+$/.test(no)||no==='0')throw new NamuhError('NAMUH_SCHEMA_CHANGED','통합주문번호');
 const q=dec(row.tot_cns_qty)||'0';if(q.startsWith('-'))throw new NamuhError('NAMUH_SCHEMA_CHANGED','체결수량');
 const px=dec(row.cns_avg_uit_pr);if(q!=='0'&&!(Number(px)>0))throw new NamuhError('NAMUH_SCHEMA_CHANGED','체결평균단가');
 const orderId=no.padStart(10,'0'),rej=rejText(row.orr_rjt_rsn_cd_nm),ny=dec(row.ny_cns_qty),can=dec(row.can_qty);
 const status=rej?'거부 '+rej:q==='0'?(Number(can)>0?'취소':'미체결'):(Number(ny)>0?'부분체결':'체결');
 return {key:date+':'+sym+':'+orderId,orderDate:date,orderId,symbol:sym,name:names.get(sym)||txt(row.iem_nm)||sym,side,currency:'KRW',
  orderQuantity:dec(row.orr_qty),reportedQuantity:q,reportedPrice:q==='0'?null:px,remaining:ny,status,reportedTime:null,granularity:'order_snapshot',fee:null,executionId:null,executionDate:null,timeZone:null,
  venue:txt(row.rmt_mkt_cd,3)||null,market:txt(row.orr_mkt_cd_nm,20)||null,credit:txt(row.cfd_lon_cd,2)||null,originalOrderId:dec(row.org_itg_orr_no)&&dec(row.org_itg_orr_no)!=='0'?dec(row.org_itg_orr_no):null,
  ...stopFields(row,status)};
}
function stopFields(row,status){if(/^(취소|거부)/.test(status))return {};const s=stopInfo(row);if(!s)return {};
 return {orderType:txt(row.nmn_pr_tp_cd_nm,30)||'스톱지정가',stopKind:'stop_limit',stopPrice:s.stopPrice,stopPriceSource:s.stopPriceSource,limitPrice:s.limitPrice};}
/* 기간손익 상세 Output_0(주문일·종목·매매구분별) → 종목별 일별 실현 행(매도 행만 합침).
   reportedNet = 실현손익(rzt_pls_amt) 합, commission = 매매수수료(fc_sby_fee)+매입수수료(fc_phs_fee), tax = 매매세금(fc_sby_trd_tax).
   브로커가 세금·수수료 칸을 안 주면 추정(taxEstimated·feeEstimated 표시). 실현손익 칸이 없으면 매도금액 − 매입금액 − 비용으로 계산. */
export function normalizeRealized(rows,date,names,master,rates,orderHints={}){
 checkDate(date);const by=new Map();
 for(const r of rows){if(!r||typeof r!=='object')throw new NamuhError('NAMUH_SCHEMA_CHANGED','손익 행');
  const sym=code(r.iem_cd);if(!sym)continue;if(sideOf(r.sby_dit_cd_nm)!=='매도')continue;
  const q=dec(r.dcp_cns_qty)||'0';if(q==='0')continue;
  const g=by.get(sym)||{sym,q:'0',sell:'0',buy:'0',net:'0',netKnown:true,fee:'0',feeKnown:true,tax:'0',taxKnown:true,name:txt(r.iem_nm)};
  g.q=add(g.q,q);g.sell=add(g.sell,dec(r.fc_sby_cns_amt)||'0');g.buy=add(g.buy,dec(r.fc_phs_amt)||'0');
  const net=dec(r.rzt_pls_amt);if(net==null)g.netKnown=false;else g.net=add(g.net,net);
  const f1=dec(r.fc_sby_fee),f2=dec(r.fc_phs_fee);if(f1==null&&f2==null)g.feeKnown=false;else g.fee=add(g.fee,f1||'0',f2||'0');
  const t=dec(r.fc_sby_trd_tax);if(t==null)g.taxKnown=false;else g.tax=add(g.tax,t);
  by.set(sym,g);}
 const out=[];const warnings=[];
 for(const g of by.values()){
  const mk=marketOf(g.sym,master,orderHints[g.sym]);const sell=Number(g.sell),buy=Number(g.buy);
  let tax=g.tax,fee=g.fee;
  if(!g.taxKnown){tax=wonRound(sell*sellTaxBp(mk,rates)/10000);warnings.push(g.sym+' 매도 세금 칸이 없어 추정('+(sellTaxBp(mk,rates)/100)+'%)');}
  if(!g.feeKnown){fee=wonRound((sell+buy)*rates.fee/10000);warnings.push(g.sym+' 수수료 칸이 없어 추정('+(rates.fee/100)+'%)');}
  const net=g.netKnown?g.net:ustr(units(g.sell)-units(g.buy)-units(fee)-units(tax));
  const qn=Number(g.q);
  out.push({date,symbol:g.sym,name:names.get(g.sym)||g.name||g.sym,currency:'KRW',quantity:g.q,averageBuyPrice:qn>0&&buy>0?dec((buy/qn).toFixed(4)):null,averageSellPrice:qn>0&&sell>0?dec((sell/qn).toFixed(4)):null,
   reportedNet:net,commission:fee,tax,market:mk,taxEstimated:!g.taxKnown,feeEstimated:!g.feeKnown,netComputed:!g.netKnown});
 }
 out.sort((a,b)=>a.symbol.localeCompare(b.symbol));
 return {rows:out,reportedTotal:add('0',...out.map(r=>r.reportedNet)),currency:'KRW',apiId:'periodPnlDetail',dateBasis:'broker_query_date',warnings};
}
/* 주식잔고조회 → 보유 행 + 요약 */
export function normalizeBalance(summary,rows,names){
 const pos=[],seen=new Set(),skip={code:0,qty:0,valNoQty:0}; // 1.1.1: 빠진 행 이유 개수(종목코드 못 읽음 · 수량 0/없음) — 로그 진단용 · 1.1.2: 평가액>0 인데 수량 0
 const pos0=x=>{const d=dec(x);return d&&d!=='0'&&!d.startsWith('-')?d:null;};
 for(const r of rows){if(!r||typeof r!=='object')throw new NamuhError('NAMUH_SCHEMA_CHANGED','잔고 행');const sym=code(r.iem_cd);if(!sym){skip.code++;continue;}
  /* 1.1.2: 보유 수량 = 잔량수량(rsdl_qty)>0 이면 그것(당일 매수·미결제 포함, 12/30 실제 --diag), 아니면 통합잔고수량(itg_bnc_qty)>0.
     미결제수량(ny_stl_qty)은 안 씀 — 오늘 사서 다 판 종목도 양수로 옴 */
  const q=pos0(r.rsdl_qty)||pos0(r.itg_bnc_qty);if(!q){skip.qty++;if(pos0(r.eal_amt))skip.valNoQty++;continue;}
  if(seen.has(sym)){/* 같은 종목 여러 잔고유형(신용 등) → 수량·평가 합침, 평균가는 매입금액 가중 */const p=pos.find(x=>x.symbol===sym);const tq=Number(p.quantity)+Number(q);
   const avg=(Number(p.averagePrice||0)*Number(p.quantity)+Number(dec(r.phs_pr)||0)*Number(q))/tq;p.quantity=add(p.quantity,q);p.averagePrice=dec(avg.toFixed(4));p.reportedValue=add(p.reportedValue||'0',dec(r.eal_amt)||'0');p.reportedPnl=add(p.reportedPnl||'0',dec(r.eal_pls_amt)||'0');continue;}
  seen.add(sym);pos.push({symbol:sym,name:names.get(sym)||txt(r.iem_nm)||sym,currency:'KRW',quantity:q,averagePrice:dec(r.phs_pr),currentPrice:dec(r.now_pr),reportedValue:dec(r.eal_amt),reportedPnl:dec(r.eal_pls_amt)});}
 const s=summary||{};
 const out={currency:'KRW',reportedSecuritiesValue:dec(s.tot_eal_amt),netAsset:dec(s.nas_amt),totalAsset:dec(s.tot_aet_amt),
  cash:{apiId:'balance',currency:'KRW',d0:dec(s.dca),d1:dec(s.nxt_dd_dca),d2:dec(s.nxt2_dd_dca),withdrawable:dec(s.drn_pbl_amt),loan:dec(s.lon_amt),unpaid:dec(s.rba)}};
 return {positions:pos,summary:out,rows:rows.length,skip};
}
/* 1.0.1: 잔고조회 요약(Output_0)이 없거나 비었을 때(보유 0종목이면 요약 블록이 안 올 수 있음 — 나무 설명 '데이터가 있을 때만')
   투자계좌자산현황조회(assetStatus, HTS 8655, 조회 전용) Output_0 의 같은 이름 칸으로 채움. 원래 값이 있는 칸은 그대로 */
export function fillSummary(summary,a){if(!a||typeof a!=='object'||Array.isArray(a))return summary;const o={...summary,cash:{...(summary&&summary.cash||{})}};let n=0;
 const set=(obj,k,v)=>{const d=dec(v);if(d!=null&&(obj[k]==null||(obj[k]==='0'&&d!=='0'))){obj[k]=d;n++;}}; // 1.0.2: 잔고조회가 0 으로 준 칸도 자산현황 값(0 아님)으로
 set(o,'reportedSecuritiesValue',a.tot_eal_amt);set(o,'netAsset',a.nas_amt);set(o,'totalAsset',a.tot_aet_amt);
 set(o.cash,'d0',a.dca);set(o.cash,'d1',a.nxt_dd_dca);set(o.cash,'d2',a.nxt2_dd_dca);set(o.cash,'withdrawable',a.drn_pbl_amt);set(o.cash,'loan',a.lon_amt);set(o.cash,'unpaid',a.rba);
 if(n)o.source='assetStatus';return o;}
/* 계좌 기준액: 순자산(nas_amt)이 있으면 그것, 없으면 주식 평가 + D+2 예수금 */
export function accountTotal(summary){const na=Number(summary?.netAsset);if(Number.isFinite(na)&&na>0)return na;
 const sec=Number(summary?.reportedSecuritiesValue||0),d2=Number(summary?.cash?.d2??summary?.cash?.d0);const t=(Number.isFinite(sec)?sec:0)+(Number.isFinite(d2)?d2:0);return t>0?t:null;}

/* ---------- 토큰 파일 캐시 ---------- */
export class TokenStore{
 constructor(dir){this.dir=dir;this.file=dir?join(dir,'token.json'):null;this.mem=null;}
 async load(keyHash){if(this.mem&&this.mem.keyHash===keyHash)return this.mem;if(!this.file)return null;
  try{const j=JSON.parse(await readFile(this.file,'utf8'));if(j&&j.keyHash===keyHash&&typeof j.token==='string'&&j.token&&Number.isFinite(j.expiresAt)){this.mem=j;return j;}}catch{}return null;} // 1.1.0: source 'worker'|'self'(없으면 1.0.x 자체 토큰)
 async save(rec){this.mem=rec;if(!this.file)return;await mkdir(this.dir,{recursive:true,mode:0o700});const tmp=this.file+'.'+process.pid+'.tmp';
  try{await writeFile(tmp,JSON.stringify(rec),{mode:0o600});await rename(tmp,this.file);}finally{await rm(tmp,{force:true}).catch(()=>{});}}
 async clear(){this.mem=null;if(this.file)await rm(this.file,{force:true}).catch(()=>{});}
}

/* 1.0.2: 나무 게이트웨이(IGW)가 토큰 무효·만료를 401 말고 400(IGW40043)으로도 줌 → 같은 '토큰 거부'로 봄 */
export const TOKEN_CODES=Object.freeze(['IGW40043','IGW00001','IGW00002']);
const TOKEN_WORD=/토큰|token/i,TOKEN_BAD=/만료|유효하지|무효|잘못|오류|없|틀|인증|폐기|invalid|expired|expire|not valid|unauthori[sz]ed|revoked|malformed|missing|bad/i;
/* 1.1.0: Worker 에 invalid 를 알릴 응답 = 401, 또는 400/403 + IGW40043 만(계약) */
export function invalidWorthy(status,cd){if(status===401)return true;return (status===400||status===403)&&String(cd||'').trim().toUpperCase()==='IGW40043';}
export function tokenRejected(status,cd,msg){if(status===401)return true;if(status!==400&&status!==403)return false;
 const c=String(cd||'').trim().toUpperCase();if(TOKEN_CODES.includes(c))return true;
 const m=String(msg||'');return TOKEN_WORD.test(m)&&TOKEN_BAD.test(m);}

/* ---------- 클라이언트 ---------- */
const EMPTY_RE=/(내역이|자료가|데이터가|조회할|조회된|해당).{0,12}없|없습니다|0건|조회.{0,6}(완료|되었|성공)|정상.{0,6}(처리|조회|완료)|처리.{0,4}(완료|되었)/;
export class NamuhClient{
 constructor({appkey,appsecret,base=BASE,fetcher=globalThis.fetch,now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms)),store=new TokenStore(null),log=()=>{},broker=null,gapMs=CALL_GAP_MS}){
  this.gapMs=Number.isFinite(Number(gapMs))?Math.min(2000,Math.max(300,Number(gapMs))):CALL_GAP_MS;
  this.appkey=appkey;this.appsecret=appsecret;this.base=base;this.fetcher=fetcher;this.now=now;this.sleep=sleep;this.store=store;this.log=log;this.broker=broker;
  this.keyHash=createHash('sha256').update(String(appkey)).digest('hex').slice(0,16);this.last=0;this.count=0;this.issued=0;this.lastFail=null;}
 secrets(){return [this.appkey,this.appsecret,...(this.broker?this.broker.secrets():[])].filter(Boolean);}
 safe(m){let s=String(m??'');for(const x of this.secrets())s=s.split(x).join('[비공개]');return s.replace(/[\u0000-\u001f]/g,' ').replace(/\d(?:[ -]?\d){7,}/g,'[번호 비공개]').replace(/(?:Bearer\s+)?[A-Za-z0-9._~+\/=-]{32,}/g,'[비공개]').slice(0,200);}
 async pace(){const wait=Math.max(0,this.gapMs-(this.now()-this.last));if(wait)await this.sleep(wait);this.last=this.now();this.count++;}
 /* 1.1.0: 토큰은 broker(nhtoken.mjs, Worker 한 곳)에서. 이 함수는 broker 가 '예비 자체 발급'(장 밖·Worker 닿지 않을 때·10분 1번)으로만 부름 */
 async issue(){
  await this.pace();
  const q=new URLSearchParams({appkey:this.appkey,appsecretkey:this.appsecret,grant_type:'client_credentials',scope:'oob'});
  let r;try{r=await this.fetcher(this.base+'/oauth2/token?'+q.toString(),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'',redirect:'error',signal:AbortSignal.timeout(20000)});}
  catch{throw new NamuhError('NAMUH_NETWORK_ERROR','토큰');}
  if(r.status===429)throw new NamuhError('NAMUH_RATE_LIMIT','토큰');
  const raw=await r.text();let j=null;try{j=JSON.parse(raw);}catch{}
  if(!r.ok||!j||typeof j.access_token!=='string'||!j.access_token||j.access_token.length>8192){this.lastFail={path:'/oauth2/token',http:r.status,code:j&&j.rsp_cd||null,msg:this.safe(j&&(j.rsp_msg||j.error_description||j.message))};throw new NamuhError('NAMUH_AUTH_ERROR','토큰 발급 실패 HTTP '+r.status);}
  this.issued++;return {token:j.access_token,expiresInSec:Number(j.expires_in)};
 }
 async token(){if(!this.broker)throw new NamuhError('NH_TOKEN_CONFIG_MISSING');return this.broker.get();}
 /* POST 조회 한 페이지. 반환 {data, cts, more}
    1.1.0: 토큰 거부 = HTTP 401, 또는 HTTP 400·403 + IGW40043 → broker.rejected(Worker 에 무효 알림 1번, 자체 토큰이면 알리지 않고 Worker GET) → 새 토큰으로 1번만 다시.
    그 밖의 토큰 류 오류(400 IGW00001·토큰 문구 등)는 Worker 에 알리지 않고 NAMUH_AUTH_ERROR. 429 는 같은 토큰으로 기다렸다 다시(알림 없음) */
 async post(path,input,cts){
  if(!READ_PATHS.includes(path)||path==='/oauth2/token')throw new NamuhError('NAMUH_PATH_NOT_ALLOWED',path);
  let reauthed=false,next=null;
  for(let attempt=0;;attempt++){
   const token=next||await this.token();next=null;await this.pace();
   const headers={'Content-Type':'application/json; charset=utf-8',Authorization:'Bearer '+token};if(cts){headers.cts=cts;headers.cts_flag='Y';}
   let r;try{r=await this.fetcher(this.base+path,{method:'POST',headers,body:JSON.stringify({Input_0:input||{}}),redirect:'error',signal:AbortSignal.timeout(20000)});}
   catch{throw new NamuhError('NAMUH_NETWORK_ERROR',path);}
   let raw='';try{raw=await r.text();}catch{raw='';}if(raw.length>8_000_000)throw new NamuhError('NAMUH_RESPONSE_TOO_LARGE',path);let j=null;try{j=JSON.parse(raw);}catch{}
   const rawMsg=j&&typeof j==='object'?(j.rsp_msg??j.message??j.error_description??j.msg??''):'';
   const msg=this.safe(rawMsg),cd=j&&typeof j==='object'&&j.rsp_cd!=null?String(j.rsp_cd).slice(0,12):null;
   if(tokenRejected(r.status,cd,rawMsg)){
    this.lastFail={path,http:r.status,code:cd,msg};const what='HTTP '+r.status+(cd?' '+cd:'');
    if(!invalidWorthy(r.status,cd))throw new NamuhError('NAMUH_AUTH_ERROR',path+' 토큰 류 오류 '+what+'(401·IGW40043 아님 → Worker 에 알리지 않음)');
    if(reauthed){this.broker&&this.broker.markDead(token);throw new NamuhError('NAMUH_AUTH_ERROR',path+' 토큰 거부 '+what+'(새 토큰으로 1번 다시 했는데도)');}
    if(!this.broker)throw new NamuhError('NAMUH_AUTH_ERROR',path+' 토큰 거부 '+what);
    next=await this.broker.rejected(token,r.status,cd);reauthed=true;continue;}
   if(r.status===429||/초과|too many|rate/i.test(msg)&&!(j&&(j.Output_0||j.Output_1))){this.lastFail={path,http:r.status,code:cd,msg};
    if(attempt<3+(reauthed?1:0)){await this.sleep(1500*2**Math.min(attempt,3));continue;} throw new NamuhError('NAMUH_RATE_LIMIT',path);} // 같은 토큰으로 다시
   if(r.status===403){this.lastFail={path,http:r.status,code:cd,msg};throw new NamuhError('NAMUH_AUTH_ERROR',path+' 403');}
   if(!r.ok){this.lastFail={path,http:r.status,code:cd,msg};throw new NamuhError(r.status>=500?'NAMUH_UNAVAILABLE':'NAMUH_GATEWAY_ERROR',path+' HTTP '+r.status);}
   if(!j||typeof j!=='object'||Array.isArray(j))throw new NamuhError('NAMUH_SCHEMA_CHANGED',path);
   const get=k=>{try{return r.headers.get(k);}catch{return null;}};
   const nx=get('cts'),flag=get('cts_flag');
   return {data:j,msg,code:cd,cts:nx||null,more:String(flag||'').toUpperCase()==='Y'&&!!nx};
  }
 }
 /* 연속조회(cts)까지. block = 기대 배열 블록 이름. 블록이 없으면 rsp_msg 로 '0건'/'오류' 구분 */
 async pages(path,input,block,{max=40}={}){
  const rows=[],seen=new Set();let cts=null,first=null,last=null;
  for(let p=0;p<max;p++){
   const r=await this.post(path,input,cts);if(!first)first=r;last=r;
   const arr=r.data[block];
   if(arr==null){if(p===0&&!EMPTY_RE.test(r.msg||'')&&r.msg){this.lastFail={path,http:200,code:r.code,msg:r.msg};throw new NamuhError('NAMUH_API_ERROR',path+' · '+r.msg);}}
   else if(Array.isArray(arr))rows.push(...arr);else if(typeof arr==='object')rows.push(arr);else throw new NamuhError('NAMUH_SCHEMA_CHANGED',path+' '+block);
   if(rows.length>20000)throw new NamuhError('NAMUH_RESPONSE_TOO_LARGE',path);
   if(!r.more)return {rows,first,last};
   if(seen.has(r.cts)||r.cts===cts)return {rows,first,last,stalled:true}; // 같은 cts 면 중단
   seen.add(r.cts);cts=r.cts;
  }
  throw new NamuhError('NAMUH_PAGINATION_LIMIT',path);
 }
 /* 계좌 목록(나무 문서: acct_type 01 운영 일반 · 02 운영 주문대리인 · 03 모의투자 = moapi 전용, act_no = acct_no 그대로).
    want(.env NAMUH_ACCOUNT, 끝자리 또는 전체 또는 1.0.3 '앞자리*끝자리')가 있으면 모든 행에서 찾음: 숫자 끝자리 → 없으면 뒤 상품코드(2·3자리) 뗀 본번호 끝자리.
    01·02 우선, 그 밖의 구분(빈 값 등)도 쓰되 note 로 알림. 03 뿐이면 NAMUH_ACCOUNT_TYPE(운영 주소로 조회 불가).
    want 없으면 첫 01(없으면 첫 02). list = 끝 2자리·구분·모양·상품명 칸만(전체 번호 없음) */
 async account(want){
  const r=await this.post('/n2/acctinfo',{});const o=r.data.Output_0;const raw=Array.isArray(o)?o:o&&typeof o==='object'?[o]:[];
  const PROD=/(prd|pdt|prdt|product|goods|gds|acct_tp|act_tp|acnt_tp|type).*(nm|name)$|^(prd|pdt|prdt)_?nm$/i;
  const rows=raw.filter(x=>x&&typeof x==='object').map(x=>{const send=String(x.acct_no??'').trim().replace(/[\s-]/g,'');const digits=send.replace(/\D/g,'');
   const prod=Object.entries(x).filter(([k,v])=>PROD.test(k)&&typeof v==='string'&&v.trim()).map(([k,v])=>k+'='+txt(v,30)).join(' ');
   return {send,digits,type:String(x.acct_type??'').trim(),tail:digits.slice(-2),len:digits.length,shape:String(x.acct_no??'').trim().replace(/\d(?=(?:\D*\d){2})/g,'#').slice(0,30),prod,keys:Object.keys(x).filter(k=>k!=='acct_no'&&k!=='acct_type').slice(0,12)};});
  /* 1.0.3: acctinfo 가 같은 계좌(같은 번호·같은 구분)를 여러 행으로 줄 때가 있음 → 첫 행만 후보, 뒤 행은 dup 표시(diag '같은 번호 중복') */
  const seen=new Set();for(const x of rows){const k=x.digits+'|'+x.type;x.dup=!!x.digits&&seen.has(k);if(x.digits)seen.add(k);}
  const list=rows.map(({tail,type,len,shape,prod,keys,dup})=>({tail,type,len,shape,prod,keys,dup}));
  const ok=rows.filter(x=>!x.dup&&x.digits.length>=6&&x.digits.length<=20&&/^[0-9A-Za-z]+$/.test(x.send));
  const lst=()=>list.filter(x=>!x.dup).map(x=>'**'+x.tail+' '+(x.type||'?')).join(', ');
  /* 1.0.3: want = 전체·끝자리(숫자) 또는 '앞자리*끝자리'(예: 20101*39 · 201-01*39, 하이픈·공백 무시) */
  const LIVE=['01','02'];const ws=String(want||'').replace(/[^\d*]/g,'');const star=ws.includes('*');const w=ws.replace(/\*/g,'');
  const pre=star?ws.slice(0,ws.indexOf('*')).replace(/\*/g,''):'',suf=star?ws.slice(ws.indexOf('*')+1).replace(/\*/g,''):w;let pick,how='';
  const end=(x,n)=>x.digits.length>8&&x.digits.slice(0,-n).endsWith(suf);
  const rules=star?[['앞자리+끝자리',x=>x.digits.startsWith(pre)&&x.digits.endsWith(suf)],['앞자리+상품코드 2자리 뗀 본번호 끝자리',x=>x.digits.startsWith(pre)&&end(x,2)],['앞자리+상품코드 3자리 뗀 본번호 끝자리',x=>x.digits.startsWith(pre)&&end(x,3)]]
   :[['전체',x=>x.digits===w],['끝자리',x=>x.digits.endsWith(w)],['상품코드 2자리 뗀 본번호 끝자리',x=>end(x,2)],['상품코드 3자리 뗀 본번호 끝자리',x=>end(x,3)]];
  if(w){let m=[];
   for(const [label,f] of rules){m=ok.filter(f);if(m.length){how=label;break;}}
   const usable=m.filter(x=>x.type!=='03'),live=usable.filter(x=>LIVE.includes(x.type));
   if(!m.length)throw new NamuhError('NAMUH_ACCOUNT_PICK','NAMUH_ACCOUNT 와 맞는 계좌 없음 · 전체 번호·끝자리 또는 앞자리*끝자리(예: 12345*39)로 지정 · 목록 '+lst(),{list});
   if(!usable.length)throw new NamuhError('NAMUH_ACCOUNT_TYPE','NAMUH_ACCOUNT 와 맞는 계좌가 acct_type 03(모의투자, 운영 주소로 조회 불가)',{list});
   const pool=live.length?live:usable;if(pool.length!==1)throw new NamuhError('NAMUH_ACCOUNT_PICK','NAMUH_ACCOUNT 와 맞는 계좌 '+pool.length+'개 · 전체 번호 또는 앞자리*끝자리(예: 12345*39)로 지정 · 목록 '+lst(),{list});
   pick=pool[0];}
  else{pick=ok.find(x=>x.type==='01')||ok.find(x=>x.type==='02');if(!pick)throw new NamuhError('NAMUH_NO_ACCOUNT','운영(acct_type 01·02) 계좌 없음(목록 '+rows.length+'개 · NAMUH_ACCOUNT 로 지정 가능)',{list});how='첫 '+pick.type;}
  const note=LIVE.includes(pick.type)?null:'acct_type '+(pick.type||'빈 값')+' 계좌(문서상 운영은 01·02) — 조회가 거절되면 --diag 결과를 확인';
  return {acct:pick.send,type:pick.type,count:ok.filter(x=>LIVE.includes(x.type)).length,list,picked:pick.tail,how,note,index:rows.indexOf(pick)};
 }
}

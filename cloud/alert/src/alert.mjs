// trade-alert 2.23.0 (새 출발: 저장본이 바뀌면 바로 다시 읽음 · 늦게 알면 위반 표시 취소 / 복수매매 기록: 한 항목 거부가 나머지를 막지 않게 · alert15.sql newloss) · 2.22.0 (alert25, 앱 v175-pool · v179-r1sync): 텔레그램 즉시 복기의 R(청산 손익 ÷ 1R 금액)의 1R 기준액 = 앱 '1R 합산 기준'(HL + 미국 주식 + 국내 주식, Lighter 선택)과 같게.
//   앱 설정·다른 일지 계좌 기준액·환율 = 앱이 journal_digest 에 써 둔 요약(r1_status, alert25.sql, 5분마다). 앱에서 끄거나 설정을 모르면 예전(HL 잔고만).
//   켜졌는데 다른 일지 값·환율이 없으면 HL만 + 메시지에 이유 한 줄(pool.mjs). 손실 한도·복수매매·탄창 등 일지별 판정은 그대로. .env COMBINED_1R=0 = 2.21.0과 같음.
// (이전) 2.20.0 (alert23): 매일 복기 알림이 앱을 열기 전(일지 동기화 전)에 '거래 없음'으로 끝나던 문제 — 어제 서버가 실제 체결(HL 주계정 무기한 · 키움 주문)을 봤는데
//   일지(review_gaps)에 그날 거래 0건이면 '보냄' 표시 없이 REMIND_RECHECK_MIN(기본 15분)마다 다시 확인(23:00 KST까지), 일지가 차면 보냄 · REVIEW_NUDGE_AT(기본 12:00)에 안내 1번(remind.mjs).
//   체결 확인 실패면 예전 동작 + WARN. REMIND_WAIT_JOURNAL=0 = 2.19.0과 같음. --remind-dry에 '체결 n건 / 일지 n건 / 기다림' 한 줄. SQL 변경 없음.
// (이전) 2.19.0 (alert22): 매일 복기 알림 '일지 빈 칸'을 앱 v132-lukjournal과 같게 — 진입 코멘트 없음 · (끝난 거래) 청산 코멘트 없음(옛 칸에 글이 있으면 채움).
//   손익비·가격 반응·타임프레임은 빈 칸 아님(remind.mjs gapsV132). 데이터 = alert22.sql(review_gaps v13), 없으면 예전 기준 + WARN 1회. .env JOURNAL_V132=0 = 예전 기준(2.18.0).
// (이전) 2.18.0: 텔레그램 /risk → 같은 서버 riskboard 보드 답장(src/riskcmd.mjs).
// trade-alert 2.21.0 (alert24, 앱 v149-newloss): 복수매매 '오늘은 여기까지'(같은 날 연속 손실 3회) → '오늘 신규 진입 중지'(그날 새로 연 포지션의 실현손실 합 ≤ −기준% × 하루 한도 분모).
//   기준 % = 앱 settings.v149Pct(newloss_status, alert24.sql, 5분마다) → 없으면 .env NEWLOSS_PCT(기본 1, 0 = 끔). 이월 포지션 손익 제외. NEWLOSS_V149=0 = 2.20.0(연속 손실).
//   서버 단타 예외 'n연패 후 진입'도 '신규 −x% 뒤 진입'으로(scalp.mjs). 손실 한도·백업·존·쿨다운·갈아타기·위험 증가·방향 전환·탄창·새 출발 그대로.
// (이전) 2.17.0 (alert21): 앱 v126 '새 출발' — 앱 settings.v126(기준 시각·세대·기준 계좌 가치)을 fresh_status(alert21.sql)로 5분마다 읽어 그 시각 이전 체결·펀딩을 판정에서 뺌
//   (손실 한도 하루·주·월·연속 손실·복수매매·방향 전환·즉시 복기·탄창 점검 — 이월 포지션은 새 출발 뒤 청산분부터). 새 출발이 든 하루·주·월 분모 = 앱 기준 계좌 가치(fresh.mjs).
//   alert21.sql 없으면 예전(2.16.0)처럼 전체 체결로 판정 + WARN 1회. .env FRESH_START=0이면 끔. 매일 복기 알림은 앱 일지(활성 거래)를 읽으므로 원래 새 출발 뒤만.
// (이전) 2.16.0 (alert20): HL 하위계정 '탄창' — 목록 = 앱 설정 v123Subs(alert20.sql mag_status) → 없으면 .env HL_SUBS(Scalping 제외). 손실 한도(하루·주·월) 분모 = 주계정 + 탄창 마감(portfolio 근삿값),
//   실현손익 = 주계정 + 탄창 체결·펀딩, 주↔탄창 이체 = 내부 이동(앱 v123과 같음). 새 텔레그램 알림(.env로 각각 끔): 🧯 탄창 소진 · 장중 재충전 · 금고에서 거래 · 09:00 탄창 점검(mag.mjs).
//   복수매매·방향 전환·즉시 복기도 탄창 체결 포함(계정별로 구간을 만든 뒤 합침). Supabase pg_cron이 탄창 체결·펀딩도 수집(alert20.sql). --mag-dry(= --dry)로 오늘 탄창 상태. MAG=0 = 2.15.0 그대로.
// (이전) 2.15.0 (alert19): 복수매매 '오늘은 여기까지'를 같은 날 '연속' 손실 청산 DAILY_LOSS_STREAK_MAX(3)회로 — 청산 순서대로 손실 +1 · 이익 청산(순손익 > 0) 0으로 · 순손익 0은 유지(revenge.mjs streakReach). 도달 뒤 그날 진입 위반 경고·서버 단타 예외 'n연패 후 진입'도 같은 함수. DAILY_LOSS_STREAK_MODE=count = 2.14.0 횟수 방식. 메시지 '손실 청산 3회' → '연속 손실 3회'. 손실 한도·쿨다운·갈아타기·위험 증가·방향 전환·백업 로직 변경 없음. SQL 없음.
// (이전) 2.14.0 (alert18): 매일 복기 알림에서 단타 제외(앱 v121·v122와 같은 판정) — 끝난 거래의 가장 긴 0→0 왕복 보유 < 앱 설정 단타 기준(없으면 .env SCALP_MIN, 기본 30분)이면 빈 칸 알림에서 빼고 '단타 n건 제외' 한 줄. 규칙 위반·복수매매·손익비 미달·위험 초과·실현 R < −1은 남김(scalp.mjs). 판정 데이터 = review_gaps v12(alert18.sql, 없으면 예전처럼). SCALP_MIN=0 = 끔. 손실 한도·백업·존·복수매매·방향 전환 로직 변경 없음.
// (이전) 2.13.0 (alert17): HL 포지션 방향 전환(롱↔숏) 감지 경고 '[방향 전환 의심]' — 한 주문으로 부호 반전(reduce-only 아닌 반대 주문) 또는 청산 뒤 FLIP_WINDOW_MIN(5)분 안 반대 진입(flip.mjs). 기록 = Supabase flip_alerts(alert17.sql, 없으면 텔레그램만). 손실 한도·복수매매 등 다른 로직 변경 없음.
// (이전) 2.12.0 (alert16): 매일 복기 알림 판정을 앱 v106과 맞춤 — 계획 손익비가 기록돼 있으면 기준 미달이어도 빈 칸 아님(미기록만), 앱에서 ×로 숨긴 거래(t.v92Hide) 제외(remind.mjs · alert11.sql review_gaps 'hide'). 손실 한도·백업·존·복수매매 로직 변경 없음.
// (이전) 2.11.0 (alert15): 복수매매 차단 알림 — 손실 청산 뒤 REVENGE_COOLDOWN_MIN(15)분 안 진입 '[복수매매 의심]', US 손절한 날 다른 종목 진입(버튼 '미리 정한 가격'/'강해 보여서'), 하루 손실 DAILY_LOSS_STREAK_MAX(3)회 '오늘은 여기까지'+이후 진입 경고, 손실 직후 위험 증가 강한 경고(revenge.mjs). 기록 = Supabase revenge_alerts(alert15.sql, 없으면 텔레그램만). 판정 로직 변경 없음.
// (이전) 2.10.0 (alert14): flow-chart 존 터치 알림 — BB+FVG(가까운 2개)·OB 백도식(방향별 1개)에 가격이 닿으면 텔레그램 1회(zones.mjs·zonewatch.mjs). 기본 꺼짐(.env ZONE_ALERT=1 또는 텔레그램 /zones on). 판정 로직 변경 없음.
// (이전) 2.9.0 (alert13): 서버 일일 백업(backup.mjs, alert13.sql).
// (이전) 2.6.0 (alert9): 텔레그램 즉시 복기 — HL 청산 때 [규칙 준수][규칙 위반][나중에] 버튼, 답은 Supabase quick_reviews(alert9.sql) → 앱 v37 반영. .env QUICK_REVIEW=0이면 끔. 판정 로직 변경 없음.
// (이전) 2.5.1 (alert8): 텔레그램 메시지 가독성 — 제목 · 빈 줄 · '라벨: 값', 시장 블록 구분 제목, 제목만 굵게(HTML), 위반 진입 알림 묶음, 4096자 분할. 판정 로직 변경 없음.
// (이전) 2.5.0 (alert7): 미래 한도 기준일 — 기존 중단 전부 해제·그 전엔 판정/알림/재시작 절반 없음·요약 'MM/DD부터 적용'. 규칙 이름 v1.6 그대로.
// (이전) 2.4.0 (alert6): 손실한도 판정 v1.6 — 주·월 한도 분모 = 기간 시작 직전 마감 잔액(없으면 현재 기준액, 앱 v31과 같음).
// (이전) 2.3.0 (alert5): 손실한도 판정 v1.5 — 텔레그램 알림 + Supabase 거래 중단 상태(앱 배너) + 규칙 위반 기록.
// v1.5: 주·월 한도와 연속 손실일도 실현손익 기준(앱 v29 limitStatus와 같음) — 주·월 % = 기간 실현손익 합 ÷ 현재 기준액,
//       연속 손실일 = 그날 실현손익 ÷ 직전 마감. 입출금이 손실로 잡히지 않음. 미실현 포함 변동은 '참고' 줄로만.
//       데이터 = risk_day_data v5(alert5.sql: 키움 일별 실현 45일·HL 날짜별 합계) + HL 공개 API. alert5.sql이 없으면 주·월·연속은 v1.4(자산 변화).
//       DAY_LIMIT_BASIS=equity면 전부 v1.2/v1.4 자산 변화 기준.
// v1.4: .env RISK_START_DATE=YYYY-MM-DD(선택) = 손실 한도 기준일. HL = 그날 UTC 00:00(KST 09:00), US = 그 날짜(ET) 거래일부터.
//       그 이전 손익은 하루·주·월 합계와 연속 손실일에서 제외, 기준일 전 손실로 걸린 중단은 해제. 비우면 v1.3 그대로.
// v1.3: 하루 한도 = 오늘 실현손익 ÷ 직전 마감(앱 v28과 같은 기준, day.mjs). 데이터 = risk_day_data(alert3.sql) + HL 공개 API.
//       alert3.sql이 아직 없으면 v1.2 하루 판정(자산 변화)으로 동작. DAY_LIMIT_BASIS=equity로 v1.2 방식 유지 가능.
// 미국주식(키움)과 하이퍼리퀴드를 각자 계좌 순자산 기준으로 따로 판정합니다. 주문을 내거나 취소하지 않습니다.
// Run: node --env-file=.env src/alert.mjs                   (systemd)
//      node --env-file=.env src/alert.mjs --find-chat       (봇에게 메시지 보낸 대화방 번호)
//      node --env-file=.env src/alert.mjs --test            (테스트 메시지 + 현재 판정)
//      node --env-file=.env src/alert.mjs --once [--dry-run] (1회 판정; --dry-run은 보내지도 저장하지도 않음)
//      node --env-file=.env src/alert.mjs --flow US 500 "입금"   (입출금 수동 등록: + 입금 / − 출금, 지금 시각)
//      node --env-file=.env src/alert.mjs --flow-remove <ref>     (수동 등록 취소)
//      node --env-file=.env src/alert.mjs --clear-stops US        (잘못 걸린 중단 해제 — 기록 남김)
//      node --env-file=.env src/alert.mjs --zones-dry             (2.10.0 존 목록만 출력 — 보내지도 저장하지도 않음, 꺼져 있어도 동작)
//      node --env-file=.env src/alert.mjs --flip-dry [--from YYYY-MM-DD] [--to YYYY-MM-DD]  (2.13.0 지난 HL 체결로 방향 전환 경고가 몇 건 나왔을지 — 보내지도 저장하지도 않음)
//      node --env-file=.env src/alert.mjs --remind-dry [--day YYYY-MM-DD]  (2.14.0 그날 거래로 매일 복기 알림이 어떻게 나올지·뺀 단타 목록 — 보내지도 저장하지도 않음, 기본 어제)
//      node --env-file=.env src/alert.mjs --mag-dry   (= --dry)  (2.16.0 오늘 탄창 상태·목표·지금 조건이면 보낼 탄창 알림 — 보내지도 저장하지도 않음)
//      node --env-file=.env src/alert.mjs --revenge-dry [--from YYYY-MM-DD] [--to YYYY-MM-DD]  (2.11.0 지난 체결로 복수매매 경고가 몇 건 나왔을지 — 보내지도 저장하지도 않음)
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import * as risk from './risk.mjs';
import * as src from './sources.mjs';
import * as day from './day.mjs';
import {usCalendar,usUtcCalendar,hlCalendar,untilText,addDays,etDate} from './calendar.mjs';
import * as fmt from './format.mjs';
import * as qr from './quick.mjs';
import * as rm from './remind.mjs';
import * as scm from './scalp.mjs';
import * as spot from './spot.mjs';
import * as zw from './zonewatch.mjs';
import * as rv from './revenge.mjs';
import * as fl from './flip.mjs';
import * as mg from './mag.mjs';
import * as fr from './fresh.mjs';
import * as rk from './riskcmd.mjs';
import * as r1 from './pool.mjs';
const require=createRequire(import.meta.url);
const {fetchAccountBalance}=require('./hl-balance.cjs');

export const VERSION='2.24.2';
export const RULES='손실한도 판정 v1.6';
const MIN=60000;
const MK={US:'us',HL:'hl'};

// ---- config ------------------------------------------------------------------------------
function cfgErr(field){return Object.assign(Error('CONFIG_INCOMPLETE'),{fields:[field]});}
function numIn(env,k,d,min,max,{int=false}={}){const v=env[k];if(v===undefined||String(v).trim()==='')return d;const x=Number(String(v).trim());if(!Number.isFinite(x)||x<min||x>max||(int&&!Number.isInteger(x)))throw cfgErr(`${k} (${min}–${max})`);return x;}
function bool(env,k,d){const v=String(env[k]??'').trim().toLowerCase();if(!v)return d;return ['1','true','yes','on','켬'].includes(v);}
function triple(env,k){const v=String(env[k]??'').trim();if(!v)return null;const a=v.split(',').map(x=>Number(x.trim()));if(a.length!==3||a.some(x=>!(Number.isFinite(x)&&x>=0&&x<=100)))throw cfgErr(k+' (하루,주,달 % 예: 3,6,10 · 0 = 끔)');return a;}
export function readConfig(env,{needSupabase=true,needTelegram=true}={}){
 const problems=[];const P=f=>problems.push(f);
 let url='';try{const u=new URL(String(env.SUPABASE_URL||'').trim());if(u.protocol!=='https:'||!/^[-a-z0-9]+\.supabase\.co$/.test(u.hostname)||u.pathname!=='/'||u.search||u.hash||u.username||u.password||u.port)throw Error();url=u.origin;}catch{if(needSupabase)P('SUPABASE_URL (https://프로젝트ID.supabase.co)');}
 const key=String(env.SUPABASE_KEY||'').trim();
 if(key.startsWith('sb_secret_'))throw Error('CONFIG_SECRET_KEY_REFUSED');
 if(key.startsWith('eyJ')){let role='';try{role=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8')).role;}catch{}if(role!=='anon')throw Error('CONFIG_SECRET_KEY_REFUSED');}
 else if(needSupabase&&!/^sb_publishable_[A-Za-z0-9_-]{16,}$/.test(key))P('SUPABASE_KEY (sb_publishable_…)');
 const token=String(env.KW_COLLECTOR_TOKEN||'').trim();
 if(needSupabase&&!/^kwc_[A-Za-z0-9_-]{43}$/.test(token))P('KW_COLLECTOR_TOKEN (앱에서 만든 kwc_… 토큰)');
 const bot=String(env.TELEGRAM_BOT_TOKEN||'').trim();
 if(!/^\d{5,15}:[A-Za-z0-9_-]{30,64}$/.test(bot))P('TELEGRAM_BOT_TOKEN (BotFather가 준 123456:ABC… 토큰)');
 const chat=String(env.TELEGRAM_CHAT_ID||'').trim();
 if(needTelegram&&!/^-?\d{1,20}$/.test(chat))P('TELEGRAM_CHAT_ID (--find-chat 로 확인한 숫자)');
 const markets=String(env.ALERT_MARKETS||'auto').trim().toUpperCase().replace(/\s/g,'');
 if(!/^(AUTO|US|HL|US,HL|HL,US)$/.test(markets))P('ALERT_MARKETS (auto, US, HL, US,HL)');
 let warn=[50,80];const tv=String(env.ALERT_THRESHOLDS??'').trim();
 if(tv){warn=[...new Set(tv.split(',').map(Number))].filter(x=>x<100).sort((a,b)=>a-b);if(tv.split(',').some(x=>!Number.isFinite(Number(x))||Number(x)<=0||Number(x)>100))P('ALERT_THRESHOLDS (한도 대비 % 사전 경고, 예: 50,80)');}
 if(String(env.ALERT_THRESHOLDS??'').trim()==='0')warn=[];
 const st=String(env.DAILY_SUMMARY_TIME_ET||'16:15').trim();const sm=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(st);if(!sm)P('DAILY_SUMMARY_TIME_ET (HH:MM, 미국 동부)');
 if(!rm.remindConfig(env).at)P('REVIEW_REMIND_AT (HH:MM, 한국 시간 · 기본 09:30)');
 const hlAddr=String(env.HL_ADDRESS||'').trim();if(hlAddr&&!/^0x[0-9a-fA-F]{40}$/.test(hlAddr))P('HL_ADDRESS (0x… 40자리, 비우면 앱에 저장한 HL 자동 수집 주소)');
 const dayBasis=String(env.DAY_LIMIT_BASIS||'realized').trim().toLowerCase();if(!['realized','equity'].includes(dayBasis))P('DAY_LIMIT_BASIS (realized = 실현손익·전일 마감 기준(기본), equity = v1.2 자산 변화 기준)');
 const rsd=String(env.RISK_START_DATE||'').trim();if(rsd&&!(/^\d{4}-\d{2}-\d{2}$/.test(rsd)&&!Number.isNaN(Date.parse(rsd+'T00:00:00Z'))&&new Date(rsd+'T00:00:00Z').toISOString().slice(0,10)===rsd))P('RISK_START_DATE (YYYY-MM-DD, 예: 2026-10-20 · 비우면 기준일 없음)');
 const zoneCfg=zw.zoneConfig(env);for(const f of zoneCfg.errors)P(f);
 const revCfg=rv.revengeConfig(env);for(const f of revCfg.errors)P(f);
 const flipCfg=fl.flipConfig(env);for(const f of flipCfg.errors)P(f);
 const magCfg=mg.magConfig(env);for(const f of magCfg.errors)P(f);
 const usDayMode=String(env.US_DAY_MODE||'utc').trim().toLowerCase();if(!['utc','et'].includes(usDayMode))P('US_DAY_MODE (utc = 미국 하루 UTC 00:00 = 한국시간 09:00 경계(기본, 앱 v188과 같음), et = 미국 장 마감 16:00 ET 경계(2.23.0까지))');
 const extra=String(env.US_EXTRA_HOLIDAYS||'').split(',').map(s=>s.trim()).filter(Boolean);if(extra.some(d=>!/^\d{4}-\d{2}-\d{2}$/.test(d)))P('US_EXTRA_HOLIDAYS (YYYY-MM-DD,YYYY-MM-DD)');
 let cfg;
 try{
  const base=[numIn(env,'RISK_DAY_PCT',3,0,100),numIn(env,'RISK_WEEK_PCT',6,0,100),numIn(env,'RISK_MONTH_PCT',10,0,100)];
  const lim=a=>({day:a[0]||null,week:a[1]||null,month:a[2]||null});
  cfg={supabaseUrl:url,supabaseKey:key,token,bot,chat,markets:markets==='AUTO'?null:markets.split(','),
   limits:{US:lim(triple(env,'US_RISK_PCT')||base),HL:lim(triple(env,'HL_RISK_PCT')||base)},
   warn,streakLossPct:numIn(env,'STREAK_LOSS_PCT',0.5,0,50),streakDays:numIn(env,'STREAK_DAYS',3,0,20,{int:true}),streakStopDays:numIn(env,'STREAK_STOP_DAYS',1,0,10,{int:true}),
   restartFactor:numIn(env,'RESTART_RISK_FACTOR',0.5,0.05,1),
   checkSec:numIn(env,'RISK_CHECK_SEC',60,60,300,{int:true}),idleSec:numIn(env,'RISK_IDLE_SEC',300,60,1800,{int:true}),pushMin:numIn(env,'RISK_PUSH_MIN',5,1,30,{int:true}),
   usFlowMin:numIn(env,'US_FLOW_MIN_USD',50,1,1e7),usStaleMin:numIn(env,'US_STALE_MIN',20,5,240,{int:true}),anchorMaxGapMin:numIn(env,'ANCHOR_MAX_GAP_MIN',20,2,120,{int:true}),
   usExtraHolidays:extra,usDayMode,dayBasis,riskStartDate:rsd||null,hlAddress:hlAddr?hlAddr.toLowerCase():null,
   dailySummary:bool(env,'DAILY_SUMMARY',true),quickReview:qr.qrConfig(env).enabled,r1:r1.r1Config(env),remind:rm.remindConfig(env),remindWait:rm.waitConfig(env),journal:rm.journalConfig(env),scalp:scm.scalpConfig(env),spotInBasis:bool(env,'SPOT_IN_BASIS',true),telegramHtml:bool(env,'TELEGRAM_HTML',true),zones:zoneCfg,revenge:revCfg,flip:flipCfg,mag:magCfg,fresh:fr.freshConfig(env),riskCmd:rk.readRiskCmdConfig(env),summaryTime:sm?[Number(sm[1]),Number(sm[2])]:[16,15],
   stateDir:String(env.STATE_DIRECTORY||env.ALERT_STATE_DIR||'/var/lib/trade-alert').split(':')[0]};
 }catch(e){if(e.fields)problems.push(...e.fields);else throw e;}
 if(problems.length){const e=Error('CONFIG_INCOMPLETE');e.fields=problems;throw e;}
 return cfg;
}
/** 2.24.0 ET(16:00) → UTC 하루 전환 때 진행 중인 US 중단의 끝을 그 끝이 든 UTC 하루의 끝(다음 00:00 UTC = 09:00 KST)으로. 늘린 개수 */
export function usStopsToUtc(eng,cal,now){let n=0;for(const s of eng?.stops||[]){if(s.cleared||!(s.until>now))continue;const nu=cal.dayEnd(cal.dayOf(s.until-1));if(nu>s.until){s.untilEt=s.until;s.until=nu;n++;}}return n;}
/** 한도 기준일 → 시장별 기준 시각. HL = 그날 UTC 00:00(KST 09:00) · 하루 기록(KST) 키 = 그 날짜. US = cal 기준: UTC 하루(2.24.0 기본)면 그날 UTC 00:00, ET 달력(US_DAY_MODE=et)이면 그 날짜(휴장이면 다음 거래일)의 ET 거래일 시작(직전 거래일 16:00 ET). */
export function riskStartFor(date,market,cal){
 if(!date)return null;
 if(market==='HL')return {date,day:date,realKey:date,at:Date.parse(date+'T00:00:00Z')};
 const d=cal.isTradingDay(date)?date:cal.next(date);return {date,day:d,realKey:d,at:cal.dayStart(d)};
}
/** risk_state.status에 붙이는 서버 버전·판정 기준(앱 v30이 배너·설정 카드에 표시) */
export function statusMeta(st){const pr=st.periodBasis==='realized',dr=st.dayBasis==='realized',ps=pr&&st.periodDenom==='start-close';
 return {version:VERSION,rules:RULES,basis:{day:st.dayBasis||'equity',period:st.periodBasis||'equity',
  label:ps?'손익 = 실현손익(수수료·펀딩 포함) — 하루 ÷ 직전 마감, 주·월 ÷ 기간 시작 직전 마감(없으면 현재 기준액), 연속 손실일 ÷ 그날 직전 마감 · 입출금은 손실 아님 · 미실현 포함 변동은 참고만'
   :pr?'손익 = 실현손익(수수료·펀딩 포함) — 하루 ÷ 직전 마감, 주·월 ÷ 현재 기준액, 연속 손실일 ÷ 그날 직전 마감 · 입출금은 손실 아님 · 미실현 포함 변동은 참고만'
   :dr?'하루 = 실현손익 ÷ 직전 마감 · 주·월·연속 손실 = 계좌 순자산 변화(실현+미실현) − 입출금, 분모 = 기간 시작 자산 (alert5.sql 미설치)'
   :'손익 = 계좌 순자산 변화(실현+미실현, 수수료·펀딩 포함) − 입출금, 분모 = 기간 시작 자산'}};}
export function engineCfg(cfg,market,defaultRisk,dayMode='equity',cal=null){return {dayMode,riskStart:cfg.riskStartDate&&cal?riskStartFor(cfg.riskStartDate,market,cal):null,limits:cfg.limits[market],warn:cfg.warn,streakLossPct:cfg.streakLossPct,streakDays:cfg.streakDays,streakStopDays:cfg.streakStopDays,restartFactor:cfg.restartFactor,checkSec:cfg.checkSec,defaultRisk:Number(defaultRisk)>0?Number(defaultRisk):null,anchorMaxGapMs:cfg.anchorMaxGapMin*MIN};}

// ---- logging (never prints secrets) ------------------------------------------------------
export function makeLogger(env,out=l=>console.log(l)){
 const secrets=()=>[env.TELEGRAM_BOT_TOKEN,env.KW_COLLECTOR_TOKEN,env.KW_BACKUP_TOKEN,env.SUPABASE_KEY].filter(x=>!!x&&String(x).length>=4).map(String);
 return (level,msg)=>{let m=String(msg);for(const s of secrets())m=m.split(s).join('[비공개]');m=m.replace(/kwc_[A-Za-z0-9_-]{10,}/g,'kwc_[비공개]').replace(/bot\d{5,15}:[A-Za-z0-9_-]{20,}/g,'bot[비공개]').replace(/\d{5,15}:[A-Za-z0-9_-]{30,}/g,'[비공개]').replace(/[\u0000-\u0009\u000b-\u001f]/g,' ').slice(0,1200);out(`${new Date().toISOString()} ${level} ${m}`);};
}

// ---- Telegram ----------------------------------------------------------------------------
export class Telegram{
 constructor(bot,chat,fetcher=fetch,sleep=ms=>new Promise(r=>setTimeout(r,ms)),{html=true}={}){this.bot=bot;this.chat=chat;this.fetcher=fetcher;this.sleep=sleep;this.html=html;}
 async api(method,body,timeoutMs=20000){
  for(let attempt=0;;attempt++){
   let r;try{r=await this.fetcher(`https://api.telegram.org/bot${this.bot}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{}),redirect:'error',signal:AbortSignal.timeout(timeoutMs)});}
   catch{if(attempt<2){await this.sleep(2000*2**attempt);continue;}throw Error('TELEGRAM_NETWORK_ERROR');}
   let data=null;try{data=await r.json();}catch{}
   if(r.status===429&&attempt<2){const wait=Math.min(60,Number(data?.parameters?.retry_after)||5);await this.sleep(wait*1000);continue;}
   if(r.status>=500&&attempt<2){await this.sleep(2000*2**attempt);continue;}
   if(r.status===401||r.status===404)throw Error('TELEGRAM_BOT_TOKEN_REJECTED');
   if(r.status===409)throw Error('TELEGRAM_WEBHOOK_ACTIVE');
   if(!r.ok||!data?.ok){const d=String(data?.description||'').replace(/[^A-Za-z0-9 :_.-]/g,'').slice(0,80);if(/chat not found/i.test(d))throw Error('TELEGRAM_CHAT_NOT_FOUND');if(/blocked/i.test(d))throw Error('TELEGRAM_BOT_BLOCKED');throw Error('TELEGRAM_HTTP_'+r.status+(d?' '+d:''));}
   return data.result;
  }
 }
 // 2.5.1: 3800자 넘으면 블록·줄 경계에서 나눠 보냄. HTML(제목만 <b>, 나머지 이스케이프) → 400이면 같은 내용을 plain으로 다시.
 async send(text){let last;for(const part of fmt.splitText(String(text)))last=await this.sendOne(part);return last;}
 async sendOne(part){
  if(this.html){try{return await this.api('sendMessage',{chat_id:this.chat,text:fmt.toHtml(part),parse_mode:'HTML',disable_web_page_preview:true});}
   catch(e){if(!/^TELEGRAM_HTTP_400/.test(String(e.message||e)))throw e;}}
  return this.api('sendMessage',{chat_id:this.chat,text:part,disable_web_page_preview:true});
 }
 async findChats(){
  const updates=await this.api('getUpdates',{limit:100,timeout:0,allowed_updates:['message','channel_post','my_chat_member']});
  const chats=new Map();
  for(const u of updates||[]){const m=u.message||u.channel_post||u.my_chat_member;const c=m?.chat;if(!c||c.id===undefined)continue;
   chats.set(String(c.id),{id:String(c.id),type:c.type,name:c.title||[c.first_name,c.last_name].filter(Boolean).join(' ')||'',username:c.username?'@'+c.username:''});}
  return [...chats.values()];
 }
}

// ---- Supabase ----------------------------------------------------------------------------
export class SupabaseRpc{
 constructor(cfg,fetcher=fetch,sleep=ms=>new Promise(r=>setTimeout(r,ms))){this.cfg=cfg;this.fetcher=fetcher;this.sleep=sleep;}
 async call(name,body){
  const headers={'Content-Type':'application/json',apikey:this.cfg.supabaseKey};if(this.cfg.supabaseKey.startsWith('eyJ'))headers.Authorization='Bearer '+this.cfg.supabaseKey;
  for(let attempt=0;;attempt++){
   let r;try{r=await this.fetcher(this.cfg.supabaseUrl+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(30000)});}
   catch{if(attempt<2){await this.sleep(2000*2**attempt);continue;}throw Error('SUPABASE_NETWORK_ERROR');}
   if(r.status===429||r.status>=500){if(attempt<2){await this.sleep(2000*2**attempt);continue;}throw Error('SUPABASE_UNAVAILABLE_'+r.status);}
   const text=await r.text();let data=null;try{data=JSON.parse(text);}catch{}
   if(r.status===401||r.status===403||/invalid collector token/.test(String(data?.message||'')))throw Error('SUPABASE_TOKEN_REJECTED');
   if(r.status===404||/risk_status|risk_push|risk_day_data|quick_review_push|revenge_push|revenge_data|flip_push|mag_status|fresh_status|newloss_status|r1_status|could not find the function/i.test(String(data?.message||'')))throw Error(name==='risk_day_data'?'SUPABASE_ALERT3_SQL_NOT_INSTALLED':name==='quick_review_push'?'SUPABASE_ALERT9_SQL_NOT_INSTALLED':/^revenge_/.test(name)?'SUPABASE_ALERT15_SQL_NOT_INSTALLED':name==='flip_push'?'SUPABASE_ALERT17_SQL_NOT_INSTALLED':name==='mag_status'?'SUPABASE_ALERT20_SQL_NOT_INSTALLED':name==='fresh_status'?'SUPABASE_ALERT21_SQL_NOT_INSTALLED':name==='newloss_status'?'SUPABASE_ALERT24_SQL_NOT_INSTALLED':name==='r1_status'?'SUPABASE_ALERT25_SQL_NOT_INSTALLED':'SUPABASE_SQL_NOT_INSTALLED');
   if(!r.ok)throw Error('SUPABASE_HTTP_'+r.status);
   if(!data||typeof data!=='object')throw Error('SUPABASE_BAD_RESPONSE');
   if(data.ok===false)throw Error('SUPABASE_REJECTED_'+String(data.error||'unknown').replace(/[^a-z_]/g,'').slice(0,40));
   return data;
  }
 }
}

// ---- Hyperliquid (공개 /info, 읽기 전용) ---------------------------------------------------
export class HLClient{
 constructor(address,fetcher=fetch,now=Date.now){this.address=address.toLowerCase();this.fetcher=fetcher;this.now=now;}
 async info(q){const body=['perpDexs','metaAndAssetCtxs'].includes(q.type)?q:{...q,user:this.address};const r=await this.fetcher('https://api.hyperliquid.xyz/info',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HL_HTTP_'+r.status);return r.json();}
 async balance(){const base=await this.info({type:'clearinghouseState'});const b=await fetchAccountBalance(q=>this.info(q),base,this.address);const eq=Number(b.equity);if(!(eq>0))throw Error('HL_BALANCE_ZERO');return {value:Math.round(eq*1e6)/1e6,t:this.now(),source:'HL BALANCE · '+b.scope};}
 async fills(startTime){const out=[];let from=startTime;for(let i=0;i<10;i++){const page=await this.info({type:'userFillsByTime',startTime:from,aggregateByTime:false});if(!Array.isArray(page))throw Error('HL_BAD_FILLS');out.push(...page);if(page.length<2000)break;from=Math.max(...page.map(f=>f.time))+1;}return out;}
 async funding(startTime){const out=[];let from=startTime;for(let i=0;i<10;i++){const page=await this.info({type:'userFunding',startTime:from});if(!Array.isArray(page))throw Error('HL_BAD_FUNDING');out.push(...page);if(page.length<500)break;from=Math.max(...page.map(f=>f.time))+1;}return out;}
 async ledger(startTime){const r=await this.info({type:'userNonFundingLedgerUpdates',startTime});if(!Array.isArray(r))throw Error('HL_BAD_LEDGER');return r;}
 async portfolio(){return this.info({type:'portfolio'});}
 async raw(body){const r=await this.fetcher('https://api.hyperliquid.xyz/info',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HL_HTTP_'+r.status);return r.json();}
}

// ---- state -------------------------------------------------------------------------------
const emptyLocal=()=>({v:2,engine:{},usObs:null,journal:{},sent:{},outbox:[],pending:{events:[],flows:[],days:[]},lastPush:{}});
export async function loadState(dir){try{const s=JSON.parse(await readFile(path.join(dir,'state2.json'),'utf8'));return s&&s.v===2?{...emptyLocal(),...s}:emptyLocal();}catch{return emptyLocal();}}
export async function saveState(dir,state){await mkdir(dir,{recursive:true});const f=path.join(dir,'state2.json'),tmp=f+'.tmp';await writeFile(tmp,JSON.stringify(state),{mode:0o600});await rename(tmp,f);}

// ---- the loop ----------------------------------------------------------------------------
export class Alerter{
 constructor(env,{fetcher=fetch,now=Date.now,log,sleep,dryRun=false,out=l=>console.log(l)}={}){
  this.env=env;this.cfg=readConfig(env);this.fetcher=fetcher;this.now=now;this.log=log||makeLogger(env);this.dryRun=dryRun;this.out=out;
  this.rpc=new SupabaseRpc(this.cfg,fetcher,sleep);this.tg=new Telegram(this.cfg.bot,this.cfg.chat,fetcher,sleep,{html:this.cfg.telegramHtml});
  // 2.24.0 US 하루 = UTC 날짜(앱 v188, 한국시간 09:00 경계) · US_DAY_MODE=et 이면 16:00 ET. 복수매매 '같은 날'(갈아타기·연속 손실·위험 증가)은 앱 v99처럼 ET 거래일 그대로(calEt).
  this.calEt=usCalendar({extraHolidays:this.cfg.usExtraHolidays});this.usUtc=this.cfg.usDayMode==='utc';
  this.cal={US:this.usUtc?usUtcCalendar():this.calEt,HL:hlCalendar()};this.rcal=day.utcCalendar();this.periodMissing=false;
  this.state=emptyLocal();this.hl={addr:null,fills:new Map(),fillsAt:0,funding:new Map(),fundingAt:0,ledger:[],ledgerAt:0,portfolio:null,portfolioAt:0};this.failures=0;this.lastStatus={};this.dayData=null;this.dayDataMissing=false;
  // 2.6.0 즉시 복기(dry-run·--test에선 없음). 상태는 state2.json의 qr에, 저장은 persist()로 직렬화(버튼 루프와 확인 루프가 같은 파일을 씀)
  this.qr=this.cfg.quickReview&&!dryRun?new qr.QuickReview({tg:this.tg,rpc:this.rpc,token:this.cfg.token,chat:this.cfg.chat,log:this.log,now:this.now,state:()=>this.state,save:()=>this.persist(),...(sleep?{sleep}:{})}):null;this.qrSeen=null;
  // 2.8.0 매일 복기 알림(dry-run에선 메시지 출력만)
  this.reminder=new rm.Reminder({rpc:this.rpc,token:this.cfg.token,cfg:this.cfg.remind,scalp:this.cfg.scalp,journal:this.cfg.journal,wait:this.cfg.remindWait,state:()=>this.state,log:this.log});
  // 2.10.0 존 터치 알림(별도 1분 루프 · 상태는 state2.json의 zones · 판정과 무관)
  this.zones=new zw.ZoneWatch({cfg:this.cfg.zones,fetcher,now:this.now,log:this.log,state:()=>this.state,save:()=>this.persist(),send:t=>this.tg.send(t),dryRun});
  // 2.11.0 복수매매 차단 알림(dry-run·--test에선 없음). 상태는 state2.json의 rv
  this.revenge=this.cfg.revenge.enabled&&!dryRun?new rv.Revenge({cfg:this.cfg.revenge,tg:this.tg,rpc:this.rpc,token:this.cfg.token,chat:this.cfg.chat,log:this.log,now:this.now,state:()=>this.state,save:()=>this.persist(),cal:{US:this.calEt,HL:this.cal.HL,USday:this.cal.US}}):null;this.rvIn=null;this.rvDataMissing=false;
  // 2.13.0 방향 전환 감지(dry-run·--test에선 없음). 상태는 state2.json의 flip
  this.flip=this.cfg.flip.enabled&&!dryRun?new fl.Flip({cfg:this.cfg.flip,tg:this.tg,rpc:this.rpc,token:this.cfg.token,log:this.log,now:this.now,state:()=>this.state,save:()=>this.persist()}):null;this.flipIn=null;
  // 2.16.0 탄창(하위계정) — 데이터·합산은 dry-run에서도, 알림 처리기는 dry-run·--test에선 없음. 상태는 state2.json의 mag
  this.magAlert=this.cfg.mag.enabled&&!dryRun?new mg.Mag({cfg:this.cfg.mag,tg:this.tg,log:this.log,now:this.now,state:()=>this.state,save:()=>this.persist()}):null;this.magS=null;this.magLast=null;this.magWarned={};
  // 2.18.0 텔레그램 /risk(riskboard 보드 답장) — dry-run·--test에선 없음
  this.riskCmd=this.cfg.riskCmd.enabled&&!dryRun?new rk.RiskCmd({cfg:this.cfg.riskCmd,tg:this.tg,log:this.log,now:this.now}):null;
 }
 /** 2.10.0 텔레그램 메시지(명령) — TELEGRAM_CHAT_ID 대화방의 /zones on|off|status만 */
 async onTgMessage(m){
  if(String(m?.chat?.id??'')!==String(this.cfg.chat))return false;
  const text=String(m?.text||'');
  if(this.riskCmd&&rk.isRiskCmd(text))return this.riskCmd.command(text); // 2.18.0 /risk
  if(!this.cfg.zones.commands||!/^\/zones\b/i.test(text.trim()))return false;
  let reply;try{reply=await this.zones.command(text);}catch(e){reply='존 명령 처리 실패: '+String(e.message||e).slice(0,80);}
  if(reply){try{await this.tg.send(reply);}catch(e){this.log('WARN','존 명령 답장 실패: '+String(e.message||e).slice(0,80));}}
  return true;
 }
 async zoneLoop(stop=()=>false){
  while(!stop()){
   try{await this.zones.tick();}catch(e){this.log('WARN','존 확인 실패(손실 한도 알림과 무관): '+String(e.message||e).slice(0,80));}
   await new Promise(r=>setTimeout(r,this.cfg.zones.checkSec*1000));
  }
 }
 persist(){if(this.dryRun)return Promise.resolve();const p=(this._saving||Promise.resolve()).catch(()=>{}).then(()=>saveState(this.cfg.stateDir,this.state));this._saving=p;return p;}
 async init(){this.state=await loadState(this.cfg.stateDir);}
 want(m,auto){return this.cfg.markets?this.cfg.markets.includes(m):auto;}
 async hlData(addr,t){
  const h=this.hl;if(h.addr!==addr){Object.assign(h,{addr,fills:new Map(),fillsAt:0,funding:new Map(),fundingAt:0,ledger:[],ledgerAt:0,portfolio:null,portfolioAt:0});h.client=new HLClient(addr,this.fetcher,this.now);}
  const {from,pStart}=this.hlWindow(t);
  let equity=null;try{equity=await h.client.balance();}catch(e){this.log('WARN','하이퍼리퀴드 BALANCE 조회 실패 → 이번 회차 HL 판정 건너뜀: '+String(e.message||e).slice(0,80));}
  try{const start=h.fillsAt?Math.max(from,h.fillsAt-2*3600000):from;for(const f of await h.client.fills(start))h.fills.set(String(f.tid??f.hash+':'+f.time),f);h.fillsAt=t;for(const [k,f] of h.fills)if(f.time<from-86400000)h.fills.delete(k);}
  catch(e){this.log('WARN','하이퍼리퀴드 체결 조회 실패: '+String(e.message||e).slice(0,80));}
  // 입출금 원장은 매 확인마다(잔고 조회 뒤에) 읽음 → 출금 직후 잔고 감소를 손실로 오판하지 않음
  try{h.ledger=await h.client.ledger(from);h.ledgerAt=t;}catch(e){equity=null;this.log('WARN','하이퍼리퀴드 입출금 원장 조회 실패 → 출금을 손실로 오판하지 않도록 이번 회차 HL 판정 건너뜀: '+String(e.message||e).slice(0,80));}
  // v1.3 하루 실현손익용 펀딩(UTC 어제 00:00부터)
  if(this.cfg.dayBasis==='realized'){const fs=Math.min(day.utcStart(day.utcDate(t))-86400000,pStart); // v1.5: 주·월·연속 손실용으로 이번 달·주·14일 전부터
   try{const start=h.fundingAt?Math.max(fs,h.fundingAt-2*3600000):fs;for(const f of await h.client.funding(start)){const c=f?.delta?.coin;if(f&&Number.isFinite(f.time)&&typeof c==='string')h.funding.set(f.time+':'+c,f);}h.fundingAt=t;for(const [k,f] of h.funding)if(f.time<fs)h.funding.delete(k);}
   catch(e){this.log('WARN','하이퍼리퀴드 펀딩 조회 실패(Supabase 수집분으로 계산): '+String(e.message||e).slice(0,80));}}
  if(t-h.portfolioAt>=60*MIN){try{h.portfolio=await h.client.portfolio();h.portfolioAt=t;}catch{}}
  return {equity,ledger:h.ledger,fillsOk:h.fillsAt>0&&t-h.fillsAt<=15*MIN,fills:src.hlFills([...h.fills.values()]),rawFills:[...h.fills.values()],rawFunding:[...h.funding.values()],flows:src.hlFlows(h.ledger,addr),portfolio:h.portfolio,client:h.client}; // 2.8.1: 현물 평가(spotB)가 h.client.raw를 씀 — 2.7.0~2.8.0엔 빠져 현물이 분모에 안 들어갔음
 }
 /** 체결·원장 조회 범위(주계정·탄창 공통) */
 hlWindow(t){const cal=this.cal.HL,today=cal.dayOf(t),since=cal.dayStart(cal.firstOf(today,'month'))-3*86400000,weekSince=cal.dayStart(cal.firstOf(today,'week'))-86400000,
   pStart=this.cfg.dayBasis==='realized'?day.utcStart(day.periodFrom(this.rcal,day.utcDate(t))):Infinity,from=Math.min(since,weekSince,pStart-86400000);
  return {from,pStart,fs:Math.min(day.utcStart(day.utcDate(t))-86400000,pStart)};}
 magWarn(k,m){if(this.magWarned[k])return;this.magWarned[k]=1;this.log('WARN',m);}
 /** 2.16.0 탄창 데이터: 목록(앱 설정 mag_status → .env HL_SUBS) · 잔고(subAccounts) · 탄창별 체결·펀딩(HL 공개 API + Supabase 수집분) · portfolio(마감값). 탄창 없으면 subs = [] */
 async magData(main,t,h){
  const c=this.cfg.mag,M=this.magS||(this.magS={settings:null,setAt:0,sqlMissing:false,envSent:null,watch:null,db:{fills:[],funding:[]},c:{},list:null});
  if(t-M.setAt>=5*MIN){M.setAt=t;const envStr=c.envSubs.join(',');
   try{const r=await this.rpc.call('mag_status',{p_token:this.cfg.token,p_env:this.dryRun||M.envSent===envStr?null:envStr,p_from:day.utcStart(day.utcDate(t))-86400000});
    M.settings=r.settings&&typeof r.settings==='object'?r.settings:{};M.watch=Array.isArray(r.watch)?r.watch:null;M.db={fills:Array.isArray(r.fills)?r.fills:[],funding:Array.isArray(r.funding)?r.funding:[]};M.envSent=envStr;
    if(M.sqlMissing)this.log('INFO','alert20.sql 확인 → 탄창 목록을 앱 설정에서 읽고 Supabase가 탄창 체결도 수집합니다.');M.sqlMissing=false;}
   catch(e){const code=String(e.message||e);if(code==='SUPABASE_ALERT20_SQL_NOT_INSTALLED'){M.sqlMissing=true;M.settings=null;M.watch=null;M.db={fills:[],funding:[]};this.magWarn('sql','alert20.sql이 아직 없습니다 → 탄창 목록은 .env HL_SUBS만 씁니다(앱 설정 못 읽음, Supabase 탄창 수집 없음). Supabase SQL Editor에서 alert20.sql을 실행하세요.');}
    else this.log('WARN','탄창 설정 조회 실패(직전 값으로): '+code.slice(0,80));}}
  let list=null;try{list=mg.parseSubAccounts(await h.client.raw({type:'subAccounts',user:main}));M.list=list;}catch(e){this.log('WARN','HL 하위계정 목록(subAccounts) 조회 실패 → 이번 회차 탄창 잔고 모름: '+String(e.message||e).slice(0,80));}
  const R=mg.resolveSubs({settings:M.settings,cfg:c,main,list:list||M.list||[]});
  if(list){const drop=R.subs.filter(a=>!list.some(x=>x.addr===a));if(drop.length){R.subs=R.subs.filter(a=>!drop.includes(a));this.magWarn('drop:'+drop.join(),`탄창 ${drop.map(mg.short).join(', ')}은(는) 주계정의 하위계정 목록에 없어 뺍니다(주소 확인: ${R.source==='env'?'.env HL_SUBS':'앱 설정'}).`);}}
  if(list)M.balAt=t;else if(t-(M.balAt||0)<=10*MIN&&M.list)list=M.list; // subAccounts 일시 실패 → 10분 안의 직전 잔고
  if(!R.subs.length)return {resolved:R,subs:[],balSum:null,watch:M.watch,sqlMissing:M.sqlMissing};
  const {from,fs}=this.hlWindow(t),subs=[];
  for(const a of R.subs){
   const X=M.c[a]||(M.c[a]={client:new HLClient(a,this.fetcher,this.now),fills:new Map(),fillsAt:0,funding:new Map(),fundingAt:0,portfolio:null,portfolioAt:0});
   try{const start=X.fillsAt?Math.max(from,X.fillsAt-2*3600000):from;for(const f of await X.client.fills(start))X.fills.set(String(f.tid??f.hash+':'+f.time),f);X.fillsAt=t;for(const [k,f] of X.fills)if(f.time<from-86400000)X.fills.delete(k);}
   catch(e){this.log('WARN',`탄창 ${mg.short(a)} 체결 조회 실패(Supabase 수집분으로): `+String(e.message||e).slice(0,80));}
   try{const start=X.fundingAt?Math.max(fs,X.fundingAt-2*3600000):fs;for(const f of await X.client.funding(start)){const cn=f?.delta?.coin;if(f&&Number.isFinite(f.time)&&typeof cn==='string')X.funding.set(f.time+':'+cn,f);}X.fundingAt=t;for(const [k,f] of X.funding)if(f.time<fs)X.funding.delete(k);}
   catch(e){this.log('WARN',`탄창 ${mg.short(a)} 펀딩 조회 실패: `+String(e.message||e).slice(0,80));}
   if(t-X.portfolioAt>=30*MIN||X.portfolio===null){try{X.portfolio=await X.client.portfolio();X.portfolioAt=t;}catch(e){this.log('WARN',`탄창 ${mg.short(a)} portfolio 조회 실패(마감값 모름): `+String(e.message||e).slice(0,60));}}
   const dbF=M.db.fills.filter(x=>x&&x.address===a).map(x=>x.raw).filter(Boolean),dbU=M.db.funding.filter(x=>x&&x.address===a);
   const sa=(list||[]).find(x=>x.addr===a);
   subs.push({addr:a,name:sa?.name||(M.list||[]).find(x=>x.addr===a)?.name||mg.short(a),bal:list?(sa?mg.subBalance(sa).value:null):null,
    rawFills:day.mergeHlFills([...X.fills.values()],dbF),rawFunding:[...X.funding.values(),...dbU.map(x=>({time:Number(x.time),delta:{coin:x.coin,usdc:x.usdc}}))],portfolio:X.portfolio,client:X.client});
  }
  const balSum=subs.every(s=>Number.isFinite(s.bal))?Math.round(subs.reduce((a,s)=>a+s.bal,0)*100)/100:null;
  return {resolved:R,subs,balSum,watch:M.watch,sqlMissing:M.sqlMissing};
 }
 /** 2.17.0 앱 새 출발(settings.v126) — 5분마다 fresh_status. 없으면(alert21.sql 미설치) null, 일시 실패면 직전 값 */
 async freshData(t,rev=null){if(!this.cfg.fresh||!this.cfg.fresh.enabled)return null;const F=this.freshS||(this.freshS={at:0,data:null,missing:false,seen:null,rev:null});
  // 2.23.0: 일지 저장본(journal_cloud revision)이 바뀌면 5분을 기다리지 않고 바로 다시 읽음(앱에서 새 출발 직후 진입이 옛 중단으로 '위반' 처리되던 틈 · 20초에 한 번까지)
  const revChanged=rev!==null&&F.rev!==null&&rev!==F.rev&&t-F.at>=20000;
  if(t-F.at>=5*MIN||revChanged){F.at=t;F.rev=rev;try{const r=await this.rpc.call('fresh_status',{p_token:this.cfg.token});F.data=fr.parseFresh(r);if(F.missing)this.log('INFO','alert21.sql 확인 → 앱 새 출발 기준 시각을 읽습니다.');F.missing=false;
    const sig=JSON.stringify(Object.entries(F.data).map(([m,x])=>[m,x.epoch]));if(sig!==F.seen){F.seen=sig;const L=Object.entries(F.data).map(([m,x])=>fr.freshText(x,m));this.log('INFO',L.length?'앱 새 출발: '+L.join(' · ')+' → 그 이전 체결·펀딩은 판정에서 뺌':'앱 새 출발 없음(전체 체결로 판정)');}}
   catch(e){const code=String(e.message||e);if(code==='SUPABASE_ALERT21_SQL_NOT_INSTALLED'){if(!F.missing)this.log('WARN','alert21.sql이 아직 없습니다 → 앱 새 출발(기준 시각)을 서버가 몰라 전체 체결로 판정합니다(2.16.0과 같음). Supabase SQL Editor에서 alert21.sql을 실행하세요.');F.missing=true;F.data=null;}
    else this.log('WARN','새 출발 설정 조회 실패(직전 값으로): '+code.slice(0,80));}}
  return F.data;}
 /** 2.21.0 앱 settings.v149Pct(일지별) — 5분마다 newloss_status(alert24.sql). 반환 {HL:pct|null, US:pct|null} · 없으면(미설치) {} → .env NEWLOSS_PCT */
 async newlossData(t){const rc=this.cfg.revenge;if(!rc||!rc.enabled||!rc.newloss)return null;const N=this.nlS||(this.nlS={at:0,data:{},missing:false,seen:null});
  if(t-N.at>=5*MIN){N.at=t;try{const r=await this.rpc.call('newloss_status',{p_token:this.cfg.token});N.data=rv.parseNewloss(r);if(N.missing)this.log('INFO','alert24.sql 확인 → 앱 신규 거래 손실 기준(v149Pct)을 읽습니다.');N.missing=false;}
   catch(e){const code=String(e.message||e);if(code==='SUPABASE_ALERT24_SQL_NOT_INSTALLED'){if(!N.missing)this.log('WARN',`alert24.sql이 아직 없습니다 → 신규 거래 손실 기준은 .env NEWLOSS_PCT(${rc.newlossPct}%)로 판정합니다. 앱에서 바꾼 기준을 따르려면 Supabase SQL Editor에서 alert24.sql을 실행하세요.`);N.missing=true;N.data={};}
    else this.log('WARN','신규 거래 손실 기준 조회 실패(직전 값으로): '+code.slice(0,80));}
   const sig=JSON.stringify(N.data);if(sig!==N.seen){N.seen=sig;this.log('INFO','신규 진입 중지 기준: '+['HL','US'].map(m=>m+' −'+rv.newlossPctFor(m,N.data,rc)+'%'+(Number.isFinite(N.data?.[m])?'(앱)':'(.env)')).join(' · '));}}
  return N.data;}
 /** 2.22.0 앱 1R 합산 설정·다른 일지 계좌 기준액·환율 — 5분마다 r1_status(alert25.sql). 반환 parseR1 결과 | null(미설치·실패 → HL 잔고만) */
 async r1Data(t){if(!this.cfg.r1||!this.cfg.r1.enabled)return null;const R=this.r1S||(this.r1S={at:0,data:null,missing:false,seen:null});
  if(t-R.at>=5*MIN){R.at=t;try{R.data=r1.parseR1(await this.rpc.call('r1_status',{p_token:this.cfg.token}));if(R.missing)this.log('INFO','alert25.sql 확인 → 앱 1R 합산 기준을 읽습니다.');R.missing=false;}
   catch(e){const code=String(e.message||e);if(code==='SUPABASE_ALERT25_SQL_NOT_INSTALLED'){if(!R.missing)this.log('WARN','alert25.sql이 아직 없습니다 → 즉시 복기 R은 예전처럼 HL 잔고 기준. 앱 1R 합산 기준을 따르려면 Supabase SQL Editor에서 alert25.sql을 실행하세요.');R.missing=true;R.data=null;}
    else this.log('WARN','r1_status 실패(다음에 다시, 그동안 마지막 값): '+code.slice(0,80));}}
  return R.data;}
 /** 2.22.0 즉시 복기 1R 기준액(필요할 때만 부름) */
 async r1Pool(hl,t){const P=r1.poolBasis({hl,st:await this.r1Data(t),cfg:this.cfg.r1,now:t});const sig=r1.statusText(P,this.cfg.r1);
  if(sig!==this.r1Seen){this.r1Seen=sig;this.log(P.mode==='fallback'?'WARN':'INFO','즉시 복기 1R 기준: '+sig);}return P;}
 /** 2.21.0 복수매매 입력에 붙일 newloss 설정: {pct, denomFor(day) = 하루 한도와 같은 분모(직전 마감 → 현재 → 앱 기준액)} */
 nlFor(m,nlData,denomFor){const rc=this.cfg.revenge;if(!rc||!rc.newloss)return null;return {pct:rv.newlossPctFor(m,nlData||{},rc),denomFor,...(m==='US'&&this.usUtc?{dayOf:day.utcDate,utc:true}:{})};} // 2.24.0 US 신규 거래 하루 = 손실 한도 하루(UTC, 앱 v149Index)
 async check(){
  const t=this.now(),S=this.state;this.qrSeen=null;this.rmSeen={};this.rvIn={};this.flipIn=null;this.magLast=null;
  const data=await this.rpc.call('risk_status',{p_token:this.cfg.token,p_us_revision:S.journal.US?.revision??null,p_hl_revision:S.journal.HL?.revision??null});
  for(const sc of ['US','HL']){const j=data.journal?.[sc];if(j&&!j.unchanged)S.journal[sc]={revision:j.revision,defaultRisk:Number(j.defaultRisk)||null,account:Number(j.account)>0?Number(j.account):null};}
  let FR={};try{FR=await this.freshData(t,JSON.stringify([S.journal.US?.revision??null,S.journal.HL?.revision??null]))||{};}catch(e){FR={};this.log('WARN','새 출발 확인 실패(전체 체결로 판정): '+String(e.message||e).slice(0,80));}
  // v1.3 하루 한도 데이터(alert3.sql risk_day_data). 미설치 → v1.2 하루 판정, 일시 실패 → 10분 안의 직전 값, 그보다 오래되면 하루 판정 건너뜀
  let dayMode='equity',dd=null;
  if(this.cfg.dayBasis==='realized'){
   try{const r=await this.rpc.call('risk_day_data',{p_token:this.cfg.token});this.dayData={at:t,data:r};if(this.dayDataMissing)this.log('INFO','alert3.sql 확인 → 하루 한도를 실현손익·전일 마감 기준으로 판정합니다.');this.dayDataMissing=false;}
   catch(e){const code=String(e.message||e);if(code==='SUPABASE_ALERT3_SQL_NOT_INSTALLED'){if(!this.dayDataMissing)this.log('WARN','alert3.sql이 아직 없습니다 → 하루 한도는 v1.2(자산 변화) 기준으로 판정합니다. Supabase SQL Editor에서 alert3.sql을 실행하세요.');this.dayDataMissing=true;this.dayData=null;}
    else this.log('WARN','하루 실현손익 데이터 조회 실패: '+code.slice(0,80));}
   if(!this.dayDataMissing){dayMode='realized';dd=this.dayData&&t-this.dayData.at<=10*MIN?this.dayData.data:null;}
  }
  // v1.5 주·월·연속 손실 실현 기준: risk_day_data version ≥ 5(alert5.sql). 한 번 확인되면 일시 장애 때도 자산 변화로 되돌아가지 않음(판정 건너뜀).
  let periodMode='equity';
  if(dayMode==='realized'){
   if(this.dayData&&t-this.dayData.at<=10*MIN){const v=Number(this.dayData.data?.version)||0;
    if(v>=5){if(this.periodMissing||!S.periodSql)this.log('INFO','alert5.sql 확인 → 주·월 한도·연속 손실일을 실현손익 기준(앱과 같음)으로 판정합니다.');this.periodMissing=false;S.periodSql=v;}
    else{if(!this.periodMissing)this.log('WARN','alert5.sql이 아직 없습니다 → 주·월 한도·연속 손실일은 v1.4(계좌 자산 변화) 기준으로 판정합니다(입출금이 손실로 잡힐 수 있음). Supabase SQL Editor에서 alert5.sql을 실행하세요.');this.periodMissing=true;S.periodSql=0;}}
   if(S.periodSql>=5)periodMode='realized';
  }
  const pdd=periodMode==='realized'&&dd&&Number(dd.version)>=5?dd:null;
  const refs=new Set((data.risk?.events||[]).map(e=>e.ref));for(const e of S.pending.events)refs.add(e.ref);
  // 다른 곳(--clear-stops 등)이 더 새 판정 상태를 저장했으면 그것을 씀
  for(const r of data.risk?.state||[]){const m=r.market==='us'?'US':'HL';const db=r.engine;if(db&&db.rev&&(!S.engine[m]||(db.rev||0)>(S.engine[m].rev||0)))S.engine[m]=db;}
  const dbFlows=m=>(data.risk?.flows||[]).filter(f=>f.market===MK[m]).map(f=>({ref:f.ref,at:Number(f.at),amount:Number(f.amount),kind:f.kind,source:f.source}));
  const results=[];
  this.rmSeen.US=Array.isArray(data.kw?.orders)?data.kw.orders:[]; // 2.20.0 매일 복기 알림 기다림용(키움 수집 주문 최근 7일)
  // --- 미국주식
  if(this.want('US',!!data.kw?.latest)){
   const cal=this.cal.US,latest=data.kw?.latest;const eq=src.usEquity(latest,t,this.cfg.usStaleMin);
   // 2.17.0 새 출발: 그 이전 키움 주문 빼고, 그날 일별 실현은 처음 본 합계를 뺌
   const FU=FR.US||null,rsFU=FU?fr.riskStartOf(FU,'US',cal):null,ubase=FU?fr.usBaseFor(S,FU,rsFU,(dd||pdd)?.kw_days):null;
   const kwOrders=FU?(data.kw?.orders||[]).filter(o=>{const tt=src.orderTime(o);return !(tt&&tt<FU.cutoff);}):data.kw?.orders;
   const ddU=FU&&dd?{...dd,kw_days:fr.cutKwDays(dd.kw_days,ubase)}:dd,pddU=FU&&pdd?{...pdd,kw_days:fr.cutKwDays(pdd.kw_days,ubase)}:pdd;
   const newFlows=[];if(latest){if(!S.usObs)this.log('INFO','미국주식 입출금 추정: 직전 관측이 없어 이번 스냅샷을 기준으로 시작합니다(그 전의 입출금은 추정 못 함).');
    const r=src.usImpliedFlow(S.usObs,latest,data.kw.orders,this.cfg.usFlowMin);
    // v1.5: 추정한 입출금을 관측 갱신과 같은 회차에 보관(저장 전에 확인이 실패해도 다음 회차에 저장) — 2.2.0까지는 이 회차가 실패하면 사라졌음
    if(r.flow&&!dbFlows('US').some(f=>f.ref===r.flow.ref)&&!S.pending.flows.some(f=>f.ref===r.flow.ref)){S.pending.flows.push({market:'us',...r.flow});newFlows.push(r.flow);this.log('INFO',`미국주식 입출금 추정 ${r.flow.amount} USD (${r.flow.note}) → 손익에서 제외`);}S.usObs=r.obs;}
   const fmU=new Map();for(const f of [...dbFlows('US'),...S.pending.flows.filter(f=>f.market==='us')])if(!fmU.has(f.ref))fmU.set(f.ref,f);const flows=[...fmU.values()];
   let dayRealized=null;
   if(dayMode==='realized'&&dd){const k=cal.dayOf(t),cur=src.usEquity(latest,t,1e9);const D=day.usDayRealized(ddU.kw_days,k,{from:cal.dayStart(k),until:cal.dayEnd(k)});D.denom=day.dayDenom({acct:dd.acct,k0:k,market:'US',current:cur?.value,manual:S.journal.US?.account});if(FU&&FU.eq>0&&k===rsFU.day)D.denom=fr.freshDen(FU);dayRealized=D;}
   let periodRealized=null;
   if(pdd){const k=cal.dayOf(t),cur=src.usEquity(latest,t,1e9),basis=day.basisDenom(cur?.value,S.journal.US?.account,'US'),{rows,days}=day.usPeriodDays(pddU.kw_days,cal,day.periodFrom(cal,k),k,src.usFills(kwOrders));
    const dn=fr.wrapDenomAt(day.dayDenomFor(pdd.acct,'US',basis),FU,rsFU);for(const d of days)d.denom=dn(d.key);periodRealized={key:k,cal,rows,days,basis,denomAt:dn};} // v1.6: 주·월 분모 = 기간 시작 직전 마감
   const ecU=engineCfg(this.cfg,'US',S.journal.US?.defaultRisk,dayMode,cal),usFb=src.usFallback(data.acct_us,cal);if(rsFU)ecU.riskStart=fr.pickStart(ecU.riskStart,rsFU);
   const anchorU=ecU.riskStart?(ecU.riskStart.fresh&&ecU.riskStart.base0)?()=>ecU.riskStart.base0:()=>{const rs=ecU.riskStart,pc=cal.utc&&dd?day.prevClose(day.closeRows(dd.acct,'US'),rs.day,'US'):null,pk=pc?pc.key:cal.prev(rs.day),r=dd?day.closeRows(dd.acct,'US')[pk]:null;if(r&&r.value>0)return {equity:r.value,at:r.capturedAt||rs.at,source:'키움 마감 잔액 '+pk};return usFb(rs.day,'day');}:null;
   // 2.24.0 처음 UTC 하루로 바뀐 회차: 진행 중인 US 중단(16:00 ET 끝)을 그 UTC 하루 끝(09:00 KST)까지 늘림(한 번만, et → utc 일 때만)
   if(this.usUtc&&S.usDayMode!=='utc'){const n=usStopsToUtc(S.engine.US,cal,t);if(n)this.log('INFO',`미국 하루 = UTC 00:00(KST 09:00) 경계로 바뀜 → 진행 중인 미국 중단 ${n}개를 그 UTC 하루 끝(09:00 KST)까지 늘림`);}
   S.usDayMode=this.usUtc?'utc':'et';
   const res=risk.step(S.engine.US,{now:t,cal,cfg:ecU,equity:eq,flows,fills:src.usFills(kwOrders),fallbackStart:usFb,eventRefs:refs,dayMode,dayRealized,anchorAt:anchorU,periodMode,periodRealized});
   if(eq?.stale)res.status.note=`키움 스냅샷이 ${Math.round((t-eq.t)/MIN)}분 전 값입니다(시세만 바뀌면 수집기가 최대 10분마다 올림)`;
   if(FU)res.status.fresh={epoch:FU.epoch,cutoff:FU.cutoff,eq:FU.eq,usBase:ubase?ubase.base:null};
   results.push({m:'US',res,newFlows});
   if(this.revenge){try{this.rvIn.US=await this.usRevengeInput(FU?{...data,kw:{...data.kw,orders:kwOrders}}:data,t);
     const kU=cal.dayOf(t),curU=src.usEquity(latest,t,1e9)?.value,denU=d=>{if(d===kU&&dayRealized?.denom?.value>0)return dayRealized.denom.value;try{return day.dayDenom({acct:dd?.acct,k0:d,market:'US',current:curU,manual:S.journal.US?.account})?.value||null;}catch{return null;}};
     if(this.rvIn.US)this.rvIn.US.nl=this.nlFor('US',await this.newlossData(t),denU);}catch(e){this.log('WARN','복수매매 US 입력 실패(손실 한도 알림과 무관): '+String(e.message||e).slice(0,80));}}
  }
  // --- 하이퍼리퀴드
  const addr=this.cfg.hlAddress||data.hl_address;
  if(addr&&this.want('HL',true)){
   const cal=this.cal.HL,h0=await this.hlData(String(addr).toLowerCase(),t);
   this.rmSeen.HL=h0.fillsOk?h0.rawFills:null; // 2.20.0 주계정 체결(탄창·Scalping 제외) — 15분 넘게 조회 실패면 null(확인 실패)
   // 2.17.0 새 출발: 그 이전 체결·펀딩(주계정·탄창·Supabase 수집분) 빼고 판정
   const FH=FR.HL||null,rsFH=FH?fr.riskStartOf(FH,'HL',cal):null,cutDb=x=>x&&FH?{...x,fills:fr.cutRaw(x.fills,FH.cutoff),funding:fr.cutRaw(x.funding,FH.cutoff),days:fr.cutDbDays(x.days,rsFH)}:x;
   const h=FH?{...h0,rawFills:fr.cutRaw(h0.rawFills,FH.cutoff),fills:fr.cutNorm(h0.fills,FH.cutoff),rawFunding:fr.cutRaw(h0.rawFunding,FH.cutoff)}:h0;
   // 2.16.0 탄창: 체결·실현손익·분모 = 주계정 + 탄창, 주↔탄창 이체 = 내부 이동(입출금 아님)
   let mgd=null;if(this.cfg.mag.enabled){try{mgd=await this.magData(String(addr).toLowerCase(),t,h);}catch(e){this.log('WARN','탄창 데이터 실패 → 이번 회차 주계정만: '+String(e.message||e).slice(0,80));mgd=null;}}
   const subs=mgd?.subs?.length?(FH?mgd.subs.map(x=>({...x,rawFills:fr.cutRaw(x.rawFills,FH.cutoff),rawFunding:fr.cutRaw(x.rawFunding,FH.cutoff)})):mgd.subs):null,intl=subs?mg.internalRefs(h.ledger,addr,subs.map(x=>x.addr)):new Set();
   if(subs){h.flows=h.flows.filter(f=>!intl.has(f.ref));
    if(mgd.balSum===null){h.equity=null;this.log('WARN','탄창 잔고를 몰라 이번 회차 HL 판정을 건너뜁니다(주계정만으로 섞인 숫자를 만들지 않음).');}
    else if(h.equity)h.equity={...h.equity,value:Math.round((h.equity.value+mgd.balSum)*1e6)/1e6,source:h.equity.source+' + 탄창',main:h.equity.value,mag:mgd.balSum};}
   const isIntl=f=>subs&&intl.has(f.ref);
   const known=new Set(dbFlows('HL').map(f=>f.ref));const newFlows=h.flows.filter(f=>!known.has(f.ref)&&!S.pending.flows.some(p=>p.ref===f.ref));
   const fm=new Map();for(const f of [...dbFlows('HL'),...S.pending.flows.filter(f=>f.market==='hl'),...h.flows])if(!isIntl(f))fm.set(f.ref,f);const flows=[...fm.values()];
   const fb=src.hlPortfolioFallback(h.portfolio,cal,h.equity);
   // 2.7.0 현물 포함 분모: 마감값·현재 기준액에 현물 평가 더함(SPOT_IN_BASIS=0이면 끔)
   let acctH=dd?.acct,acctP=pdd?.acct,curH=h.equity?.value,spotNote=null;
   if(this.cfg.spotInBasis&&(dd||pdd)){try{const sb=this.spotB||(this.spotB=new spot.SpotBasis({post:q=>h.client.raw(q),now:this.now,log:this.log}));const a=String(addr).toLowerCase();
     const c=await sb.current(a);if(c.items.length){
      const lim=spot.addDaysKey(day.utcDate(t),-45),keys=[...new Set([...(dd?.acct||[]),...(pdd?.acct||[])].filter(r=>r&&r.market==='hl'&&r.day>=lim).map(r=>r.day))];
      const m=await sb.closes(a,keys);acctH=spot.withSpot(dd?.acct,m);acctP=spot.withSpot(pdd?.acct,m);
      if(!c.miss&&curH>0)curH=curH+c.usd;spotNote=`현물 포함(지금 ${c.items.map(i=>i.coin).join('·')} ≈ $${c.usd.toFixed(2)})`;}}
    catch(e){this.log('WARN','현물 평가 실패 → 이번 회차 분모 USDC만: '+String(e.message||e).slice(0,80));acctH=dd?.acct;acctP=pdd?.acct;curH=h.equity?.value;spotNote=null;}}
   // 2.16.0 탄창 마감값(portfolio 근삿값)을 마감 행에 더함 — 모르는 날은 주계정만(missing). curH는 h.equity가 이미 합산(위)
   let magMissing=new Set();if(subs){const a1=mg.withSubCloses(acctH,subs),a2=mg.withSubCloses(acctP,subs);acctH=a1.rows;acctP=a2.rows;magMissing=new Set([...a1.missing,...a2.missing]);}
   let dayRealized=null;
   if(dayMode==='realized'){const k=day.utcDate(t),db=dd?.hl&&String(dd.hl.address||'').toLowerCase()===String(addr).toLowerCase()?cutDb(dd.hl):null;
    let D=day.hlDayRealized(day.mergeHlFills(h.rawFills,db?.fills),day.mergeHlFunding(h.rawFunding,db?.funding),k);
    if(subs)D=mg.addDay(D,mg.subDayRealized(subs,k));
    D.denom=day.dayDenom({acct:acctH,k0:k,market:'HL',current:curH,manual:S.journal.HL?.account});if(FH&&FH.eq>0&&k===rsFH.day)D.denom=fr.freshDen(FH);if(D.denom&&spotNote)D.denom.spot=spotNote;
    if(D.denom&&subs){if(D.denom.mode==='close'&&magMissing.has(D.denom.key))D.denom.magPending=true;else if(D.denom.mode==='close')D.denom.mag=true;}dayRealized=D;}
   let periodRealized=null;
   if(pdd){const k=day.utcDate(t),rc=this.rcal,db=pdd.hl&&String(pdd.hl.address||'').toLowerCase()===String(addr).toLowerCase()?cutDb(pdd.hl):null,basis=day.basisDenom(curH,S.journal.HL?.account,'HL');
    let days=day.hlPeriodDays(day.mergeHlFills(h.rawFills,db?.fills),day.mergeHlFunding(h.rawFunding,db?.funding),db?.days||null,day.periodFrom(rc,k),k);
    if(subs)days=mg.addPeriodDays(days,subs,day.periodFrom(rc,k),k);
    const dn=fr.wrapDenomAt(day.dayDenomFor(acctP,'HL',basis),FH,rsFH);for(const d of days)d.denom=dn(d.key);periodRealized={key:k,cal:rc,rows:days.map(d=>({label:d.key,pnl:d.pnl})),days,basis,denomAt:dn};} // v1.6
   const ecH=engineCfg(this.cfg,'HL',S.journal.HL?.defaultRisk,dayMode,cal);if(rsFH)ecH.riskStart=fr.pickStart(ecH.riskStart,rsFH);
   const anchorH=ecH.riskStart?(ecH.riskStart.fresh&&ecH.riskStart.base0)?()=>ecH.riskStart.base0:ms=>{const pk=addDays(ecH.riskStart.date,-1),r=dd?day.closeRows(dd.acct,'HL')[pk]:null;if(r&&r.value>0)return {equity:r.value,at:ecH.riskStart.at,source:'HL 마감 '+pk.slice(5).replace('-','/')+' UTC'};return src.hlPortfolioAt(h.portfolio,ms,h.equity);}:null;
   const fillsAll=subs?[...h.fills,...subs.flatMap(x=>src.hlFills(x.rawFills))].sort((a,b)=>a.t-b.t):h.fills;
   const res=risk.step(S.engine.HL,{now:t,cal,cfg:ecH,equity:h.equity,flows,fills:fillsAll,fallbackStart:fb,eventRefs:refs,dayMode,dayRealized,anchorAt:anchorH,periodMode,periodRealized});
   if(spotNote&&this.spotB?.cur&&!this.spotB.cur.miss)res.status.spot={usd:Math.round(this.spotB.cur.usd*100)/100,coins:this.spotB.cur.items.map(i=>i.coin)};
   // 2.16.0 오늘 탄창(알림·표시용, 판정과 무관)
   if(mgd){const dn=dayRealized?.denom,comb=dn&&dn.mode==='close'&&!!dn.mag;
    const m=mg.model({t,cfg:this.cfg.mag,main:String(addr).toLowerCase(),subs:subs||[],balSum:mgd.balSum,source:mgd.resolved.source,pct:mgd.resolved.pct,since:mgd.resolved.since,denom:comb?dn.value:null,denomPending:!!(subs&&dn&&dn.magPending),
      pnl:subs?mg.subDayRealized(subs,day.utcDate(t)).pnl:null,mainRawFills:h.rawFills,ledger:h.ledger});
    this.magLast={model:m,resolved:mgd.resolved,watch:mgd.watch,sqlMissing:mgd.sqlMissing};
    if(subs)res.status.mag={subs:m.subs.map(x=>({name:x.name,addr:x.addr,bal:x.bal})),balSum:m.balSum,target:m.target,pct:m.pct,state:m.state,source:m.source,denomPending:m.denomPending};}
   if(FH)res.status.fresh={epoch:FH.epoch,cutoff:FH.cutoff,eq:FH.eq};
   results.push({m:'HL',res,newFlows});
   {const eqv=h.equity?.value;this.qrSeen={rawFills:h.rawFills,rawFunding:h.rawFunding,equity:eqv,defaultRisk:S.journal.HL?.defaultRisk,subs:subs||[],pool:()=>this.r1Pool(eqv,this.now())};} // 2.6.0 즉시 복기용(판정과 무관) · 2.16.0 탄창도 · 2.22.0 1R 합산(새 청산 있을 때만)
   if(this.flip)this.flipIn={rawFills:h.rawFills,client:h.client,subs:subs||[]}; // 2.13.0 방향 전환(판정과 무관) · 2.16.0 탄창도(계정별로 판정)
   if(this.revenge){try{this.rvIn.HL=await this.hlRevengeInput(h,t,subs||[]);
     const kH=day.utcDate(t),denH=d=>{if(d===kH&&dayRealized?.denom?.value>0)return dayRealized.denom.value;try{return day.dayDenom({acct:acctH,k0:d,market:'HL',current:curH,manual:S.journal.HL?.account})?.value||null;}catch{return null;}};
     if(this.rvIn.HL)this.rvIn.HL.nl=this.nlFor('HL',await this.newlossData(t),denH);}catch(e){this.log('WARN','복수매매 HL 입력 실패(손실 한도 알림과 무관): '+String(e.message||e).slice(0,80));}}
  }
  // --- 상태 반영 + 알림 + 저장
  const payload={states:[],days:[],events:[],flows:[]};
  for(const {m,res,newFlows} of results){
   Object.assign(res.status,statusMeta(res.status));
   const changed=res.events.length||res.days.some(d=>d.final)||newFlows.length||JSON.stringify(res.status.stops)!==JSON.stringify(this.lastStatus[m]?.stops)||res.status.halfRisk.active!==this.lastStatus[m]?.halfRisk?.active;
   res.state.rev=(S.engine[m]?.rev||0)+1;res.state.updatedAt=t;S.engine[m]=res.state;this.lastStatus[m]=res.status;
   const due=changed||t-(S.lastPush[m]||0)>=this.cfg.pushMin*MIN;
   if(due){payload.states.push({market:MK[m],status:res.status,engine:res.state});S.lastPush[m]=t;}
   for(const d of res.days)if(d.final||due)payload.days.push({market:MK[m],day:d.day,rec:d});
   for(const e of res.events)payload.events.push({market:MK[m],...e});
   for(const f of newFlows)payload.flows.push({market:MK[m],...f});
   for(const msg of res.messages)S.outbox.push({...msg,at:t});
   if(res.messages.length)this.log('INFO',`${risk.MARKET_LABEL[m]} 판정: `+res.messages.map(x=>x.text.split('\n')[0]).join(' | '));
  }
  // 이전에 실패한 저장분 같이
  payload.events.unshift(...S.pending.events.filter(p=>!payload.events.some(e=>e.ref===p.ref)));payload.flows.unshift(...S.pending.flows.filter(p=>!payload.flows.some(e=>e.ref===p.ref)));payload.days.unshift(...S.pending.days.filter(p=>!payload.days.some(d=>d.market===p.market&&d.day===p.day)));
  if(!this.dryRun&&(payload.states.length||payload.events.length||payload.flows.length||payload.days.length)){
   try{await this.rpc.call('risk_push',{p_token:this.cfg.token,p_payload:payload});S.pending={events:[],flows:[],days:[]};}
   catch(e){S.pending={events:payload.events.slice(-200),flows:payload.flows.slice(-200),days:payload.days.slice(-100)};for(const m of ['US','HL'])S.lastPush[m]=0;this.log('ERROR','Supabase 저장 실패(다음 확인 때 다시): '+(e.message||e));}
  }
  // 일일 요약(미국 장 마감 후)
  const sk=this.summaryDue(t);if(sk&&results.length){S.outbox.push({key:sk,at:t,text:this.summaryText(results.map(r=>r.res.status),t)});S.sent[sk]=t;}
  try{await this.reminder.afterCheck(t,this.rmSeen);}catch(e){this.log('WARN','매일 복기 알림 실패(손실 한도 알림과 무관): '+String(e.message||e).slice(0,80));}
  // 텔레그램(실패분은 2시간 동안 재시도)
  const keep=[];let sent=0;
  for(const msg of S.outbox){if(t-msg.at>2*3600000)continue;try{await this.deliver(msg.text);sent++;}catch(e){keep.push(msg);this.log('ERROR','텔레그램 전송 실패: '+(e.message||e)+' (다음 확인 때 다시 시도)');}}
  S.outbox=this.dryRun?[]:keep;
  for(const [k,v] of Object.entries(S.sent))if(v<t-45*86400000)delete S.sent[k];
  if(this.qr){try{await this.qr.afterCheck(this.qrSeen,t);for(const x of this.qrSeen?.subs||[])await this.qr.afterCheck({rawFills:x.rawFills,rawFunding:x.rawFunding,equity:this.qrSeen.equity,defaultRisk:this.qrSeen.defaultRisk,pool:this.qrSeen.pool},t);}catch(e){this.log('WARN','즉시 복기 처리 실패(손실 한도 알림과 무관): '+String(e.message||e).slice(0,80));}}
  if(this.revenge){try{await this.revenge.afterCheck(this.rvIn,t);}catch(e){this.log('WARN','복수매매 알림 처리 실패(손실 한도 알림과 무관): '+String(e.message||e).slice(0,80));}}
  if(this.flip){try{await this.flip.afterCheck(this.flipIn?.rawFills||null,this.flipIn?.client||null,t);for(const x of this.flipIn?.subs||[])await this.flip.afterCheck(x.rawFills,x.client,t);}catch(e){this.log('WARN','방향 전환 알림 처리 실패(손실 한도 알림과 무관): '+String(e.message||e).slice(0,80));}}
  if(this.magAlert){try{await this.magAlert.afterCheck(this.magLast?.model||null,t);}catch(e){this.log('WARN','탄창 알림 처리 실패(손실 한도 알림과 무관): '+String(e.message||e).slice(0,80));}}
  await this.persist();
  return {results,sent,messages:results.flatMap(r=>r.res.messages.map(x=>x.text)),statuses:results.map(r=>r.res.status)};
 }
 /** 2.11.0 HL 복수매매 입력: 체결 구간 + 청산 손익(detectCloses, 펀딩 포함) + 열린 스탑 위험(frontendOpenOrders, 실패해도 명목으로) */
 async hlRevengeInput(h,t,subs=[]){
  // 2.16.0: 주계정·탄창 각각 구간을 만든 뒤(포지션은 계정별) 이벤트를 합침 → 쿨다운·오늘은 여기까지·위험 증가가 두 계정을 함께 봄
  const out={closes:[],entries:[]};
  for(const acc of [{rawFills:h.rawFills,rawFunding:h.rawFunding,client:h.client},...subs]){
   const segs=rv.hlSegments(acc.rawFills);
   if(segs.some(s=>!s.closed&&s.openTime&&t-s.openTime<=2*86400000)){try{const oo=await acc.client.info({type:'frontendOpenOrders'});this.revenge.noteStops(rv.hlStopRisks(segs,oo));}catch(e){this.log('WARN','HL 열린 스탑 조회 실패(명목 금액으로 비교): '+String(e.message||e).slice(0,60));}}
   const closes=new Map(qr.detectCloses(acc.rawFills,acc.rawFunding).map(c=>[c.tid,c]));
   const ev=rv.hlEvents(acc.rawFills,closes,this.revenge.S.stopRisk);out.closes.push(...ev.closes);out.entries.push(...ev.entries);
  }
  out.closes.sort((a,b)=>a.time-b.time);out.entries.sort((a,b)=>a.time-b.time);
  return out;
 }
 /** 2.11.0 US 복수매매 입력: 키움 주문 + 최신 보유 + 종목별 실현(alert15.sql revenge_data, 없으면 평균단가 추정) — 최근 6시간 체결이 있을 때만 Supabase 1회 더 */
 async usRevengeInput(data,t){
  const fills=src.usFills(data.kw?.orders);if(!fills.some(f=>t-f.t<=this.cfg.revenge.maxAgeMs))return {closes:[],entries:[]};
  let realized=null,positions=data.kw?.latest?.positions||[];
  if(!this.rvDataMissing||t-(this.rvDataMissingAt||0)>3600000){
   try{const d=await this.rpc.call('revenge_data',{p_token:this.cfg.token,p_days:8});realized=Array.isArray(d.realized)?d.realized:null;this.rvDataMissing=false;}
   catch(e){const c=String(e.message||e);if(/ALERT15_SQL_NOT_INSTALLED/.test(c)){if(!this.rvDataMissing)this.log('WARN','alert15.sql이 아직 없습니다 → US 손절 판정은 키움 주문의 평균단가로 추정합니다(수수료 제외).');this.rvDataMissing=true;this.rvDataMissingAt=t;}else this.log('WARN','US 종목별 실현손익 조회 실패(추정으로): '+c.slice(0,60));}}
  return rv.usEvents(fills,positions,realized);
 }
 async deliver(text){if(this.dryRun){this.out('[보낼 메시지]\n'+text);return;}await this.tg.send(text);}
 summaryDue(t){
  if(!this.cfg.dailySummary)return null;const cal=this.calEt;/* 장마감 요약 = NYSE 거래일(하루 경계와 무관) */const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));
  const d=`${p.year}-${p.month}-${p.day}`,mins=Number(p.hour)*60+Number(p.minute);if(!cal.isTradingDay(d))return null;
  const [h,m]=this.cfg.summaryTime;if(mins<h*60+m||mins>=23*60)return null;const key='summary:'+d;return this.state.sent[key]?null:key;
 }
 summaryText(statuses,t){
  return fmt.multi(`📊 손실 한도 요약 · 미국 ${fmt.dayWithDow(etDate(t))} 장마감`,hlFirst(statuses).map(st=>this.block(st,false)));
 }
 /** 시장 블록 2.7.1(가독성): 기간마다 '상태 이모지 % / 한도 + 막대' 한 줄 + '손익 · 남은 한도' 한 줄. HL 먼저. */
 block(s,detail){
  const P=s.periods||{},mk=s.market,rs=s.riskStart||null,HLm=mk==='HL';
  const C=x=>{if(!Number.isFinite(x))return '—';const a=Math.abs(x),t=a>=1000?Math.round(a).toLocaleString('en-US'):a.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});return (x<0?'−':'')+(HLm?'':'$')+t;};
  const SC=x=>(x>0?'+':'')+C(x);
  const hk=HLm&&/^\d{4}-\d{2}-\d{2}$/.test(String(P.day?.key||''))?P.day.key:null;
  const rows=[`${fmt.MARKET_HEAD[mk]} · ${hk?fmt.dayWithDow(hk):s.todayLabel}`];
  if(detail&&s.equity){const e=s.equity.value,sp=s.spot&&s.spot.usd>0?s.spot.usd:0;rows.push(`자산 ${C(sp?e+sp:e)}${HLm?' USDC':''}${sp?` (거래 ${C(e)} + 현물 ${C(sp)})`:''}`);}
  else if(detail)rows.push('자산 없음');
  for(const [k,nm] of [['day','오늘'],['week','주간'],['month','월간']]){
   const x=P[k];
   if(!x||x.pct===null||x.pct===undefined||!Number.isFinite(x.pct)){rows.push(fmt.usageRow(nm,{...(x||{}),pct:null,startDay:rs?rs.day:null,beforeStart:!!x?.beforeStart||(!!rs?.before&&!x)}).replace(/\s{3}/,'  '));continue;}
   const lim=x.limit,ratio=lim>0?(Number.isFinite(x.ratio)?Math.max(0,x.ratio):Math.max(0,-x.pct)/lim):0;
   const ic=!(lim>0)?'⚪':ratio>=1?'⛔':ratio>=0.8?'🔴':ratio>=0.5?'🟡':'🟢';
   const bar=lim>0?' '+'▰'.repeat(Math.min(10,Math.round(ratio*10)))+'▱'.repeat(10-Math.min(10,Math.round(ratio*10))):'';
   rows.push(`${ic} ${nm} ${risk.pctText(x.pct)} / ${lim>0?lim+'%':'한도 끔'}${bar}`);
   const left=x.budget>0?Math.max(0,x.budget+(Number.isFinite(x.pnl)?x.pnl:0)):null;
   rows.push(`      손익 ${SC(x.pnl)}${left!==null?' · 남은 '+C(left):''}`);
  }
  const st=s.stops?.length?s.stops.map(x=>`⛔ 중단: ${x.label} ~ ${x.untilText}`):null;
  rows.push(`연속 손실 ${s.streak?.count??0}/${s.streak?.need??0}일 · ${st?'중단 있음':'중단 없음'}`);if(st)rows.push(...st);
  if(s.halfRisk?.active)rows.push(`✅ 재시작 첫날: 1회 위험 ${Math.round(s.halfRisk.factor*100)}%`);
  if(HLm&&s.mag&&s.mag.subs?.length){const g=s.mag;rows.push(`🔋 탄창 ${g.subs.map(x=>x.name).join('·')} ${C(g.balSum)}${g.target?` / 목표 ${C(g.target)} (${g.pct}%)`:''}${g.state?' · '+({empty:'소진',full:'가득',use:'사용 중'}[g.state]):''}${g.denomPending?' · 탄창 마감값 확인 중(분모 주계정만)':''}`);}
  if(rs?.before)rows.push(`한도 적용: ${fmt.applyText(mk==='US'&&this.usUtc?'US-UTC':mk,rs.day,rs.at)}`);
  if(detail){const d=P.day,w=P.week,m=P.month,md=k=>k?String(k).slice(5).replace('-','/'):'';const parts=[];
   if(d&&Number.isFinite(d.startEquity))parts.push(`오늘 ${C(d.startEquity)}`);
   const wl=w&&Number.isFinite(w.startEquity)?`${C(w.startEquity)}${w.denomKey?'('+md(w.denomKey)+' 마감)':''}`:null,ml=m&&Number.isFinite(m.startEquity)?`${C(m.startEquity)}${m.denomKey?'('+md(m.denomKey)+' 마감)':''}`:null;
   if(wl&&wl===ml)parts.push('주·월 '+wl);else{if(wl)parts.push('주 '+wl);if(ml)parts.push('월 '+ml);}
   if(parts.length)rows.push(`기준 잔액: ${parts.join(' · ')}${s.spot&&s.spot.usd>0?' · 현물 포함':''}`);}
  if(s.note&&!rs?.before)rows.push('※ '+s.note);
  return rows;
 }
 /** --test 각주: 긴 '기준:' 설명은 여기서 한 번만 */
 testFoot(statuses){
  const foot=[],labels=[...new Set(statuses.map(s=>s.basis?.label).filter(Boolean))];
  if(statuses.some(s=>s.basis?.day==='realized'))foot.push('※ 손익 = 실현손익(수수료·펀딩 포함), 미실현 제외 · 입출금은 손실 아님 · 오늘 ÷ 전일 마감, 주·월 ÷ 기간 시작 직전 마감');
  else if(labels.length)foot.push('※ 기준: '+labels[0]);
  for(const s of statuses){const rs=s.riskStart;if(s.market==='US'&&rs?.before&&!this.usUtc){const [kst,et]=String(untilText(rs.at,'US')).split(' · 미국 ');foot.push(`※ 미국 ${rs.day.slice(5).replace('-','/')} 거래일 몫 = ${et}(${kst}) 이후 체결부터 (애프터·프리마켓 포함)`);}}
  return foot;
 }
 testText(statuses){statuses=hlFirst(statuses);return fmt.multi(`✅ trade-alert ${VERSION} 테스트`,statuses.map(s=>this.block(s,true)),this.testFoot(statuses));}
 describe(statuses){return hlFirst(statuses).map(s=>this.block(s,true).join('\n')).join('\n\n');}
 delay(){const t=this.now();const hasHL=!!this.lastStatus.HL;if(hasHL)return this.cfg.checkSec*1000;
  const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t));const g=k=>p.find(x=>x.type===k)?.value;const mins=Number(g('hour'))*60+Number(g('minute'));
  const active=!['Sat','Sun'].includes(g('weekday'))&&mins>=4*60&&mins<20*60+5;return (active?this.cfg.checkSec:this.cfg.idleSec)*1000;}
 async run(){
  await this.init();const c=this.cfg;
  this.log('INFO',`trade-alert ${VERSION} 시작 · ${RULES} · 하루 한도 ${c.dayBasis==='realized'?'실현손익÷전일 마감(HL UTC 00:00) · 주·월(÷ 기간 시작 직전 마감)·연속 실현손익(alert5.sql 있으면)':'자산 변화(v1.2)'} · 미국 하루 ${this.usUtc?'UTC 00:00 = 한국시간 09:00 경계(앱 v188과 같음, 되돌리기 US_DAY_MODE=et)':'미국 장 마감 16:00 ET 경계(US_DAY_MODE=et)'} · US ${fmtL(c.limits.US)} · HL ${fmtL(c.limits.HL)} · 연속 손실 ${c.streakDays}일(≤−${c.streakLossPct}%)→${c.streakStopDays}거래일 · 재시작 위험 ×${c.restartFactor} · ${c.checkSec}초마다`+(c.riskStartDate?` · 한도 기준일 ${c.riskStartDate}(HL UTC 00:00 · US ${this.usUtc?'UTC 00:00':'그 날짜 거래일'})부터`:'')+` · 텔레그램 즉시 복기 ${c.quickReview?'켜짐(HL 청산, alert9.sql 필요)':'꺼짐(QUICK_REVIEW=0)'}`+` · 매일 복기 알림 ${c.remind.enabled?c.remind.atText+' KST(alert11.sql 필요)':'꺼짐(REVIEW_REMIND=0)'}`);
  const rc=c.revenge;
  this.log('INFO',`복수매매 차단 알림 ${rc.enabled?'켜짐':'꺼짐(REVENGE_ALERT=0)'}`+(rc.enabled?` · 쿨다운 ${rc.cooldownMin||'끔'}분 · ${rc.newloss?`신규 진입 중지 신규 거래 −${rc.newlossPct}%(.env 기본 · 앱 v149Pct 있으면 그 값, alert24.sql)`:`오늘은 여기까지 ${rc.streakMax?rv.streakWord(rc.streakMode)+' '+rc.streakMax+'회'+(rc.streakMode==='count'?'(횟수, DAILY_LOSS_STREAK_MODE=count)':'(이익 청산이면 리셋)'):'끔'}(NEWLOSS_V149=0)`} · US 갈아타기 ${rc.usSwitch?'켬':'끔'} · 위험 증가 ${rc.riskUp?'켬':'끔'} · 기록 alert15.sql`:''));
  {const q=c.r1;this.log(q.bad?'WARN':'INFO',`즉시 복기 1R 기준 ${q.enabled?'앱 설정 따름(앱 1R 합산 켬 → HL + 미국 주식 + 국내 주식, alert25.sql 필요 · 끔/모름 → HL 잔고만)':'HL 잔고만(COMBINED_1R=0)'}`+(q.bad?` · COMBINED_1R='${q.raw}' 형식 오류 → auto`:''));}
  this.log('INFO',`매일 복기 알림 일지 빈 칸 기준 ${c.journal.v132?'앱 v132(진입 코멘트 · 끝난 거래 청산 코멘트, 옛 칸 글 있으면 채움) · alert22.sql 필요(없으면 예전 기준)':'예전(진입 근거·스탑 이유·손익비·가격 반응·TF — JOURNAL_V132=0)'}`);
  {const w=c.remindWait,bad=[w.nudgeBad?`REVIEW_NUDGE_AT='${w.nudgeRaw}' 형식 오류 → 12:00`:'',w.recheckBad?`REMIND_RECHECK_MIN='${w.recheckRaw}' (10~60) 오류 → 15분`:''].filter(Boolean).join(' · ');
   this.log(bad?'WARN':'INFO',`매일 복기 알림 일지 동기화 기다림 ${c.remind.enabled?(w.enabled?`켜짐 · 어제 체결이 있는데 일지에 그날 거래가 없으면 ${w.recheckMin}분마다 다시 확인(23:00 KST까지) · 안내 ${w.nudge?w.nudgeText+' KST 1번':'끔(REVIEW_NUDGE_AT=0)'}`:'꺼짐(REMIND_WAIT_JOURNAL=0 — 2.19.0과 같음)'):'(복기 알림 꺼짐)'}${bad?' · '+bad:''}`);}
  {const sp=c.scalp;this.log(sp.bad?'WARN':'INFO',`매일 복기 알림 단타 제외 ${c.remind.enabled?(sp.enabled?`켜짐 · 앱 설정 단타 기준(없으면 ${sp.min}분) 미만 끝난 거래는 규칙 위반·−1R 넘긴 손실 아니면 뺌 · alert18.sql 필요`:'꺼짐(SCALP_MIN=0)'):'(복기 알림 꺼짐)'}${sp.bad?` · SCALP_MIN='${sp.raw}' 형식 오류 → 30분`:''}`);}
  {const g=c.mag,A=g.alerts;this.log('INFO',`탄창(하위계정) ${g.enabled?`켜짐 · 목록 앱 설정(alert20.sql)${g.envSubs.length?` → 없으면 .env HL_SUBS ${g.envSubs.length}개`:' (HL_SUBS 없음)'} · 분모·실현손익 = 주계정 + 탄창 · 주↔탄창 이체 = 내부 이동 · 알림 소진 ${A.empty?'켬':'끔'} · 장중 재충전 ${A.refill?'켬':'끔'} · 금고에서 거래 ${A.vault?'켬':'끔'} · 09:${String(g.openMin).padStart(2,'0')} 점검 ${A.open?`켬(±${g.openTolPct}%)`:'끔'}`:'꺼짐(MAG=0 — 2.15.0처럼 주계정만)'}`);}
  this.log('INFO',`방향 전환 감지 ${c.flip.enabled?`켜짐 · 한 주문 반전 + 청산 뒤 ${c.flip.windowMin?c.flip.windowMin+'분 안 반대 진입':'반대 진입 규칙 끔'} · 기록 alert17.sql`:'꺼짐(FLIP_ALERT=0)'}`);
  const zc=c.zones;
  this.log('INFO',`존 터치 알림 ${this.zones.enabled()?'켜짐':'꺼짐'} · ${zc.symbols.join(',')} ${zc.tf} · ${zc.kinds.join(',')} · ${zc.checkSec}초마다 · 소스 ${zc.source}`+(zc.commands?' · 텔레그램 /zones on|off|status':''));
  // 텔레그램 받기 루프: 즉시 복기(버튼) + 2.10.0 /zones 명령. QUICK_REVIEW=0이어도 ZONE_ALERT=1이면 명령용으로 받음.
  let poller=this.qr;
  if(!poller&&!this.dryRun&&((zc.commands&&zc.envOn)||this.revenge||this.riskCmd))poller=new qr.QuickReview({tg:this.tg,rpc:this.rpc,token:this.cfg.token,chat:this.cfg.chat,log:this.log,now:this.now,state:()=>this.state,save:()=>this.persist()});
  if(poller&&(zc.commands||this.riskCmd))poller.onMessage=m=>this.onTgMessage(m);
  this.log('INFO',`텔레그램 /risk ${this.riskCmd?'켜짐 · '+this.cfg.riskCmd.script:'꺼짐(RISK_BOARD_CMD=0)'}`);
  if(poller&&this.revenge)poller.onCallback=cq=>this.revenge.handle(cq); // 2.11.0 'rv|…' 버튼
  if(poller)poller.loop().catch(e=>this.log('ERROR','텔레그램 버튼 응답 루프 종료: '+String(e?.message||e)));
  this.zoneLoop().catch(e=>this.log('ERROR','존 확인 루프 종료: '+String(e?.message||e)));
  for(;;){
   try{await this.check();if(this.failures)this.log('INFO','정상 복구');this.failures=0;}
   catch(e){this.failures++;const code=String(e.message||e);this.log('ERROR',`확인 실패(${this.failures}): ${code}`+(code==='SUPABASE_SQL_NOT_INSTALLED'?' → Supabase SQL Editor에서 alert2.sql을 실행하세요.':code==='SUPABASE_TOKEN_REJECTED'?' → KW_COLLECTOR_TOKEN이 앱의 현재 토큰과 같은지 확인하세요.':''));}
   const wait=this.failures?Math.min(30*MIN,this.delay()*2**Math.min(this.failures-1,4)):this.delay();
   await new Promise(r=>setTimeout(r,wait));
  }
 }
}
const hlFirst=a=>[...(a||[])].sort((x,y)=>(x.market==='HL'?0:1)-(y.market==='HL'?0:1));
const fmtL=l=>`${l.day?'−'+l.day:'끔'}/${l.week?'−'+l.week:'끔'}/${l.month?'−'+l.month:'끔'}%`;

function explainConfig(e,log){if(e.message==='CONFIG_SECRET_KEY_REFUSED')log('ERROR','SUPABASE_KEY에 secret/service_role 키를 넣지 마세요. sb_publishable_… 키만 사용합니다.');else if(e.message==='CONFIG_INCOMPLETE')log('ERROR','.env 값이 비었거나 형식이 다릅니다: '+e.fields.join(', ')+'  → sudo nano /opt/trade-alert/.env');else log('ERROR',String(e.message||e));}

async function adminPush(a,market,mutate){
 const data=await a.rpc.call('risk_status',{p_token:a.cfg.token});const row=(data.risk?.state||[]).find(r=>r.market===MK[market]);
 const eng=row?.engine&&row.engine.v?row.engine:null;if(!eng)return {msg:'저장된 판정 상태가 없습니다(서비스가 한 번 이상 실행된 뒤 사용).'};
 const r=mutate(eng);if(!r)return {msg:'바꿀 것이 없습니다.'};
 r.state.rev=(eng.rev||0)+1000;r.state.updatedAt=Date.now();
 await a.rpc.call('risk_push',{p_token:a.cfg.token,p_payload:{states:[{market:MK[market],status:{...(row.status||{}),stops:[],stopped:false,note:'수동 해제됨 — 다음 확인 때 갱신'},engine:r.state}],events:r.events||[]}});
 return {msg:r.msg};
}

/** 2.11.0 --revenge-dry: 지난 체결(HL 공개 API · 키움 주문)로 복수매매 경고가 몇 건 나왔을지 출력. 보내지 않음 · 저장 안 함 · 판정 상태 안 건드림.
 *  기간 기본 = 지난달 1일 ~ 오늘(KST). --from/--to YYYY-MM-DD(KST 날짜, to 포함). US는 alert15.sql(revenge_data) 있으면 최대 62일 + 종목별 실현, 없으면 최근 7일 주문 + 평균단가 추정. */
export async function revengeDry(argv,env,log,{fetcher=fetch,out=l=>console.log(l),now=Date.now}={}){
 let cfg;try{cfg=readConfig(env,{needTelegram:false});}catch(e){explainConfig(e,log);return 2;}
 const arg=k=>{const i=argv.indexOf(k);return i>=0?String(argv[i+1]||''):null;};
 const okD=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 const kd=new Date(now()+9*3600000).toISOString().slice(0,10);
 const lm=(()=>{const [y,m]=kd.split('-').map(Number);return new Date(Date.UTC(m===1?y-1:y,m===1?11:m-2,1)).toISOString().slice(0,10);})();
 const from=arg('--from')||lm,to=arg('--to')||kd;
 if(!okD(from)||!okD(to)||from>to){out('사용법: --revenge-dry [--from YYYY-MM-DD] [--to YYYY-MM-DD]  (한국 날짜, to 포함)');return 2;}
 const fromMs=Date.parse(from+'T00:00:00+09:00'),toMs=Date.parse(addDays(to,1)+'T00:00:00+09:00');
 const rcfg={...cfg.revenge,enabled:true},cal={US:usCalendar({extraHolidays:cfg.usExtraHolidays}),HL:hlCalendar()};
 const rpc=new SupabaseRpc(cfg,fetcher);let data=null;
 try{data=await rpc.call('risk_status',{p_token:cfg.token});}catch(e){log('WARN','Supabase risk_status 실패(HL은 HL_ADDRESS로만): '+String(e.message||e).slice(0,80));}
 const results=[];const inRange=x=>x>=fromMs&&x<toMs;
 let nlApp={};if(rcfg.newloss){try{nlApp=rv.parseNewloss(await rpc.call('newloss_status',{p_token:cfg.token}));}catch{nlApp={};}}
 const acctDry=await (async()=>{try{const d=await rpc.call('risk_day_data',{p_token:cfg.token});return d?.acct||null;}catch{return null;}})();
 const nlDry=m=>rcfg.newloss?{pct:rv.newlossPctFor(m,nlApp,rcfg),denomFor:d=>{try{return day.dayDenom({acct:acctDry,k0:d,market:m,manual:null})?.value||null;}catch{return null;}},...(m==='US'&&cfg.usDayMode==='utc'?{dayOf:day.utcDate,utc:true}:{})}:null;
 const pick=(m,ev,note)=>{const dayOf=m==='HL'?ms=>new Date(ms).toISOString().slice(0,10):ms=>cal.US.dayOf(ms);const nl=nlDry(m);const j=rv.judge(ev,rcfg,dayOf,nl);
  const cl=ev.closes.filter(c=>inRange(c.time));results.push({market:m,nl,closes:cl.length,losses:cl.filter(c=>c.pnl<0).length,entries:ev.entries.filter(e=>inRange(e.time)).length,
   alerts:j.alerts.filter(a=>inRange(a.entry.time)),stops:j.stops.filter(s=>inRange(s.at)),note});};
 const addr=cfg.hlAddress||data?.hl_address;
 if(addr&&(!cfg.markets||cfg.markets.includes('HL'))){
  try{const c=new HLClient(String(addr).toLowerCase(),fetcher,now);const start=fromMs-3*86400000;
   const fills=(await c.fills(start)).filter(f=>f.time<toMs),funding=(await c.funding(start)).filter(f=>f.time<toMs);
   const closes=new Map(qr.detectCloses(fills,funding).map(x=>[x.tid,x]));
   pick('HL',rv.hlEvents(fills,closes,{}),`체결 ${fills.length}건 · 위험 = 명목(지난 스탑 주문은 조회 불가)`);}
  catch(e){log('ERROR','HL 체결 조회 실패: '+String(e.message||e).slice(0,80));}
 }
 if(data?.kw&&(!cfg.markets||cfg.markets.includes('US'))){
  const days=Math.min(62,Math.max(1,Math.ceil((now()-fromMs)/86400000)+1));let orders=data.kw.orders,realized=null,positions=data.kw.latest?.positions||[],note;
  try{const d=await rpc.call('revenge_data',{p_token:cfg.token,p_days:days});orders=d.orders||orders;realized=d.realized||null;if(Array.isArray(d.positions))positions=d.positions;note=`키움 주문 ${days}일 · 종목별 실현손익(alert15.sql)`;}
  catch(e){note=/ALERT15/.test(String(e.message))?'alert15.sql 없음 → 키움 최근 7일 주문만 · 손익은 평균단가 추정':'revenge_data 실패 → 최근 7일 주문만 · 손익 추정';}
  pick('US',rv.usEvents(src.usFills(orders),positions,realized),note);
 }
 if(!results.length){out('볼 시장이 없습니다(HL 주소·키움 수집 데이터 없음).');return 1;}
 out(rv.dryReport(results,rcfg,cal.US,{from,to}).text);
 out(`\n복수매매 차단 알림: ${cfg.revenge.enabled?'켜짐':'꺼짐'} (.env REVENGE_ALERT=${cfg.revenge.enabled?1:0}) · 위 목록은 보내지 않았고 저장하지 않았습니다. 설치 뒤 새 체결부터 알립니다(지난 체결은 보내지 않음).`);
 return 0;
}

/** 2.13.0 --flip-dry: 지난 HL 공개 체결로 방향 전환 경고가 몇 건 나왔을지 출력. 보내지 않음 · 저장 안 함.
 *  기간 기본 = 지난달 1일 ~ 오늘(KST). --from/--to YYYY-MM-DD(KST 날짜, to 포함). HL 주소 = .env HL_ADDRESS 또는 앱에 저장한 주소(Supabase).
 *  --address 0x…를 주면 Supabase·텔레그램 값 없이도 동작. 주문 정보(reduce-only)는 orderStatus로 조회(--no-orders면 생략). */
export async function flipDry(argv,env,log,{fetcher=fetch,out=l=>console.log(l),now=Date.now}={}){
 const arg=k=>{const i=argv.indexOf(k);return i>=0?String(argv[i+1]||''):null;};
 const okD=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 let addr=arg('--address');if(addr!==null&&!/^0x[0-9a-fA-F]{40}$/.test(addr)){out('사용법: --flip-dry [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--address 0x…] [--no-orders]');return 2;}
 const fcfg=fl.flipConfig(env);if(fcfg.errors.length){log('ERROR','.env 방향 전환 설정 형식이 다릅니다: '+fcfg.errors.join(', '));return 2;}
 if(!addr){let cfg;try{cfg=readConfig(env,{needTelegram:false});}catch(e){explainConfig(e,log);return 2;}
  addr=cfg.hlAddress;if(!addr){try{addr=(await new SupabaseRpc(cfg,fetcher).call('risk_status',{p_token:cfg.token}))?.hl_address||null;}catch(e){log('WARN','Supabase risk_status 실패: '+String(e.message||e).slice(0,80));}}}
 if(!addr){out('HL 주소가 없습니다(.env HL_ADDRESS 또는 --address 0x…).');return 1;}
 const kd=new Date(now()+9*3600000).toISOString().slice(0,10);
 const lm=(()=>{const [y,m]=kd.split('-').map(Number);return new Date(Date.UTC(m===1?y-1:y,m===1?11:m-2,1)).toISOString().slice(0,10);})();
 const from=arg('--from')||lm,to=arg('--to')||kd;
 if(!okD(from)||!okD(to)||from>to){out('사용법: --flip-dry [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--address 0x…] [--no-orders]  (한국 날짜, to 포함)');return 2;}
 const fromMs=Date.parse(from+'T00:00:00+09:00'),toMs=Date.parse(addDays(to,1)+'T00:00:00+09:00');
 const c=new HLClient(String(addr).toLowerCase(),fetcher,now);let fills;
 try{fills=(await c.fills(fromMs-DAY_MS)).filter(f=>f.time<toMs);}catch(e){log('ERROR','HL 체결 조회 실패: '+String(e.message||e).slice(0,80));return 1;}
 const events=fl.detectFlips(fills,fcfg).filter(e=>e.time>=fromMs&&e.time<toMs);
 const orders=new Map();
 if(!argv.includes('--no-orders'))for(const e of events){if(!e.oid||orders.has(e.oid))continue;try{const r=await c.info({type:'orderStatus',oid:Number(e.oid)});orders.set(e.oid,r?.order?.order||null);}catch{orders.set(e.oid,null);}}
 out(fl.dryReport(events,orders,fcfg,{from,to,fills:fills.filter(f=>f.time>=fromMs).length}).text);
 out(`\n방향 전환 감지: ${fcfg.enabled?'켜짐':'꺼짐'} (.env FLIP_ALERT=${fcfg.enabled?1:0}) · 위 목록은 보내지 않았고 저장하지 않았습니다. 설치 뒤 새 체결부터 알립니다(지난 체결은 보내지 않음).`);
 return 0;
}
const DAY_MS=86400000;
/** 2.14.0 --remind-dry [--day YYYY-MM-DD] (2.19.0: 일지 빈 칸 기준 표시 · 2.20.0: '체결 n건 / 일지 n건 / 기다림' 한 줄 — HL 주계정 체결 공개 API 1회 + risk_status 1회, 읽기만): 그날(기본 어제 KST) 매일 복기 알림 미리 보기 + 뺀 단타 목록. 보내지 않음 · 저장 안 함(서버 .env 그대로 사용). */
export async function remindDry(argv,env,log,{rpc,fetcher=fetch,now=Date.now}={}){
 let cfg;try{cfg=readConfig(env,{needTelegram:false});}catch(e){explainConfig(e,log);return 2;}
 const di=argv.indexOf('--day'),day=di>=0?String(argv[di+1]||''):rm.prevDate(rm.kstParts(Date.now()).date);if(!/^\d{4}-\d{2}-\d{2}$/.test(day)){log('ERROR','--day는 YYYY-MM-DD');return 2;}
 const R=rpc||new SupabaseRpc(cfg,fetcher);let d;try{d=await R.call('review_gaps',{p_token:cfg.token,p_since:day});}catch(e){log('ERROR',/SQL_NOT_INSTALLED/.test(String(e.message))?'alert11.sql(review_gaps)이 없습니다 → Supabase SQL Editor에서 alert11.sql, alert18.sql 실행':'review_gaps 실패: '+String(e.message||e).slice(0,120));return 1;}
 let nh=0;const sk=[],mins=new Set(),v132=rm.useV132(cfg.journal,d.journal);const rows=rm.pick(d.journal,day,{onHidden:()=>nh++,scalp:cfg.scalp,onScalp:(t,i,m)=>{sk.push({t,i});mins.add(m);},v132});
 const jt=!cfg.journal.v132?'일지 빈 칸 예전 기준(JOURNAL_V132=0)':v132?'일지 빈 칸 앱 v132 기준 · alert22.sql 확인됨':'alert22.sql 없음 → 일지 빈 칸 예전 기준';
 const st=!cfg.scalp.enabled?'단타 제외 꺼짐(SCALP_MIN=0)':scm.hasScalpData(d.journal)?`단타 제외 켜짐 · alert18.sql 확인됨 · 기준 ${[...mins].join('/')||'앱 설정(없으면 '+cfg.scalp.min+')'}분`:'alert18.sql 없음 → 단타 제외 안 됨(예전처럼 알림)';
 console.log(`매일 복기 알림 미리 보기 · ${day} · ${st} · ${jt}${nh?` · 숨긴 거래 ${nh}건 제외`:''}`);
 // 2.20.0 서버가 본 그날 체결 vs 일지 — HL 주계정 userFillsByTime(그날 UTC) · US 키움 주문(risk_status, 최근 7일)
 let fc=null;const jc=rm.journalDayCount(d.journal,day),W=cfg.remindWait;
 try{const st=await R.call('risk_status',{p_token:cfg.token}),addr=cfg.hlAddress||st?.hl_address;let hlRaw;
  if(addr){try{const s0=Date.parse(day+'T00:00:00Z');hlRaw=(await new HLClient(String(addr).toLowerCase(),fetcher,now).fills(s0)).filter(f=>f.time>=s0&&f.time<s0+DAY_MS);}catch(e){hlRaw=null;log('WARN','HL 체결 조회 실패: '+String(e.message||e).slice(0,80));}}
  fc=rm.fillCounts({HL:hlRaw,US:Array.isArray(st?.kw?.orders)?st.kw.orders:[]},day);}
 catch(e){log('WARN','risk_status 실패(체결 확인 못 함): '+String(e.message||e).slice(0,80));}
 console.log('  '+rm.waitLine(W,fc,jc));
 const waiting=!!(W.enabled&&fc&&jc.total===0&&fc.total>0);
 for(const {t,i} of sk)console.log(`  뺀 단타: ${t.market||''} ${String(t.name||'?')} ${t.direction==='short'?'숏':'롱'} · 보유 ${scm.holdText(i.hold)} · R ${i.R===null?'모름(1R 없음)':i.R}`);
 for(const r of rows.filter(r=>r.scalp))console.log(`  남은 단타(예외): ${r.market} ${r.name} · ${scm.holdText(r.scalp.hold)} · ${r.scalp.exc.join(', ')}`);
 if(waiting){console.log(`\n→ 지금은 알림 대신 기다립니다(일지에 그날 거래가 들어오면 보냄 · 23:00 KST 마감).${W.nudge?` ${W.nudgeText}까지 없으면 이 안내 1번:\n`+rm.nudgeText(day,fc):''}\n\n(보내지 않았습니다)`);return 0;}
 if(!rm.shouldSend(rows,sk.length)){console.log('\n→ 이 날은 알림을 보내지 않습니다('+(rows.length?'남은 게 빈 칸 없는 예외 단타뿐':'대상 거래 없음')+').');return 0;}
 console.log('\n'+rm.text(rows,day,{scalpSkip:sk.length,scalpMin:mins.size===1?[...mins][0]:null,v132})+'\n\n(보내지 않았습니다)');return 0;}

/** 2.16.0 --mag-dry (= --dry): 오늘 탄창 상태 + 지금 조건이면 보낼 탄창 알림. 보내지 않음 · 저장 안 함(판정 1회 dry-run과 같은 데이터) */
export async function magDry(argv,env,log,{fetcher=fetch,now=Date.now,out=l=>console.log(l)}={}){
 let a;try{a=new Alerter(env,{dryRun:true,log,fetcher,now,out:()=>{}});}catch(e){explainConfig(e,log);return 2;}
 if(!a.cfg.mag.enabled){out('탄창 기능이 꺼져 있습니다(.env MAG=0) → 2.15.0처럼 주계정만 판정합니다.');return 0;}
 await a.init();let r;try{r=await a.check();}catch(e){log('ERROR','판정 데이터 실패: '+String(e.message||e).slice(0,120));return 1;}
 const L=a.magLast;const hl=r.statuses.find(s=>s.market==='HL');
 const d=hl?.periods?.day;const note=hl?`HL 오늘 한도: ${d&&Number.isFinite(d.pct)?risk.pctText(d.pct)+' / '+(d.limit||'끔')+'%':'—'} · 실현 ${d&&Number.isFinite(d.pnl)?d.pnl.toFixed(2):'—'} USDC · 분모 ${d&&Number.isFinite(d.startEquity)?d.startEquity.toFixed(2):'—'} USDC${hl.mag?' (주계정 + 탄창)':''}`:'HL 판정 없음(HL 주소 없음 또는 조회 실패)';
 out(mg.dryText(L?.model||null,a.cfg.mag,now(),{resolved:L?.resolved,watch:L?.watch,sqlMissing:L?.sqlMissing,note}));
 out('\n(보내지 않았습니다 · 저장 안 함)');return 0;
}

export async function main(argv=process.argv.slice(2),env=process.env){
 const log=makeLogger(env);
 if(argv.includes('--version')){console.log(VERSION);return 0;}
 if(argv.includes('--zones-dry')){ // 2.10.0: .env 존 설정만 읽음(Supabase·텔레그램 값 없어도 됨) · 보내지 않음 · 저장 안 함
  const zc=zw.zoneConfig(env);if(zc.errors.length){log('ERROR','.env 존 설정 형식이 다릅니다: '+zc.errors.join(', '));return 2;}
  let on=zc.envOn,how=`.env ZONE_ALERT=${zc.envOn?1:0}`;try{const st=await loadState(String(env.STATE_DIRECTORY||env.ALERT_STATE_DIR||'/var/lib/trade-alert').split(':')[0]);const o=st.zones?.override;if(o&&o.envOn===zc.envOn){on=!!o.on;how='텔레그램 /zones로 설정';}}catch{}
  try{console.log(await zw.dryList(zc,{log}));console.log(`\n존 터치 알림: ${on?'켜짐':'꺼짐'} (${how}) · 위 목록은 보내지 않았습니다.`);return 0;}
  catch(e){log('ERROR','존 목록 실패: '+String(e.message||e));return 1;}
 }
 if(argv.includes('--remind-dry'))return remindDry(argv,env,log);
 if(argv.includes('--revenge-dry'))return revengeDry(argv,env,log);
 if(argv.includes('--flip-dry'))return flipDry(argv,env,log);
 if(argv.includes('--mag-dry')||argv.includes('--dry'))return magDry(argv,env,log);
 if(argv.includes('--find-chat')){
  let cfg;try{cfg=readConfig(env,{needSupabase:false,needTelegram:false});}catch(e){explainConfig(e,log);return 2;}
  try{const chats=await new Telegram(cfg.bot,'').findChats();
   if(!chats.length){console.log('최근 메시지가 없습니다. 텔레그램에서 내 봇을 열고 아무 메시지(예: 안녕)를 보낸 뒤 다시 실행하세요.');return 1;}
   console.log('봇에게 메시지를 보낸 대화방:');for(const c of chats)console.log(`  TELEGRAM_CHAT_ID=${c.id}   (${c.type}${c.name?' · '+c.name:''}${c.username?' '+c.username:''})`);
   console.log('위 줄 하나를 /opt/trade-alert/.env 에 그대로 넣으세요.');return 0;}
  catch(e){log('ERROR',String(e.message)+(e.message==='TELEGRAM_WEBHOOK_ACTIVE'?' → trade-alert 서비스가 텔레그램 버튼 응답(즉시 복기)을 받는 중일 수 있습니다: sudo systemctl stop trade-alert 후 다시 실행하고, 끝나면 sudo systemctl start trade-alert':''));return 1;}
 }
 const dryRun=argv.includes('--dry-run');
 if(argv.includes('--test')){
  let cfg;try{cfg=readConfig(env,{needSupabase:false});}catch(e){explainConfig(e,log);return 2;}
  let text='',hlEqTest=null;const T=`✅ trade-alert ${VERSION} 테스트 · ${RULES}`;
  try{const a=new Alerter(env,{dryRun:true,log,out:()=>{}});await a.init();const r=await a.check();hlEqTest=Number(a.qrSeen?.equity)>0?Number(a.qrSeen.equity):null;text=r.statuses.length?a.testText(r.statuses):fmt.card(T,['판정할 시장 없음: 키움 수집 스냅샷·HL 주소가 없습니다']);}
  catch(e){text=fmt.card(T,['Supabase 확인 실패: '+(e.fields?'.env 미입력 '+e.fields.join(', '):String(e.message||e))]);}
  try{await new Telegram(cfg.bot,cfg.chat,fetch,undefined,{html:cfg.telegramHtml}).send(text);console.log('테스트 메시지를 보냈습니다.\n'+text);
   if(cfg.quickReview){let q='꺼짐';try{const p=new qr.QuickReview({tg:null,rpc:new SupabaseRpc(cfg),token:cfg.token,chat:cfg.chat,log:()=>{},now:Date.now,state:()=>({}),save:async()=>{}});q=(await p.probe())?'켜짐 · alert9.sql 확인됨':'켜짐 · alert9.sql 없음(실행하면 다음 청산부터 질문)';}catch{q='켜짐 · 확인 실패';}console.log('텔레그램 즉시 복기: '+q);}
   else console.log('텔레그램 즉시 복기: 꺼짐 (QUICK_REVIEW=0)');
   if(cfg.quickReview){let q;if(!cfg.r1.enabled)q=r1.statusText(null,cfg.r1);else{try{const st=r1.parseR1(await new SupabaseRpc(cfg).call('r1_status',{p_token:cfg.token}));const hl=hlEqTest;
     q='alert25.sql 확인됨 · '+(hl>0?r1.statusText(r1.poolBasis({hl,st,cfg:cfg.r1,now:Date.now()}),cfg.r1):'앱 '+(st.app?(st.app.on?'켜짐':'꺼짐'):'설정 모름')+` · 요약 ${Object.keys(st.digests).join('·')||'없음'} · 환율 ${st.fx?st.fx.rate.toFixed(2)+'원':'없음'}`);}
    catch(e){q=/ALERT25/.test(String(e.message))?'alert25.sql 없음 → HL 잔고만':'확인 실패: '+String(e.message||e).slice(0,60);}}
    console.log('즉시 복기 1R 기준: '+q);}
   if(cfg.remind.enabled){let q;try{const dy=rm.prevDate(rm.kstParts(Date.now()).date),d=await new SupabaseRpc(cfg).call('review_gaps',{p_token:cfg.token,p_since:dy});let ns=0;const rows=rm.pick(d.journal,dy,{scalp:cfg.scalp,onScalp:()=>ns++});
    const sq=!cfg.scalp.enabled?' · 단타 제외 꺼짐(SCALP_MIN=0)':scm.hasScalpData(d.journal)?` · alert18.sql 확인됨 · 단타 제외 켜짐(앱 기준, 없으면 ${cfg.scalp.min}분)${ns?` · 어제 단타 ${ns}건 제외`:''}`:' · alert18.sql 없음(단타 제외 안 됨 — 예전처럼 알림)';
    const jq=!cfg.journal.v132?' · 일지 빈 칸 예전 기준(JOURNAL_V132=0)':rm.hasV132Data(d.journal)?' · alert22.sql 확인됨(앱 v132 기준)':' · alert22.sql 없음(일지 빈 칸 예전 기준)';
    q=`켜짐 · 매일 ${cfg.remind.atText} KST · alert11.sql 확인됨 · 어제 대상 거래 ${rows.length}건${sq}${jq}`;}catch(e){q=/SQL_NOT_INSTALLED/.test(String(e.message))?`켜짐 · 매일 ${cfg.remind.atText} KST · alert11.sql 없음(실행해야 알림이 감)`:'켜짐 · 확인 실패 '+String(e.message||e).slice(0,60);}console.log('매일 복기 알림: '+q);}
   else console.log('매일 복기 알림: 꺼짐 (REVIEW_REMIND=0)');
   {const z=cfg.zones;let on=z.envOn;try{const st=await loadState(cfg.stateDir);const o=st.zones?.override;if(o&&o.envOn===z.envOn)on=!!o.on;}catch{}
    console.log(`존 터치 알림: ${on?'켜짐':'꺼짐'} · ${z.symbols.join(',')} ${z.tf.toUpperCase()} · ${z.kinds.join(',')} (지금 목록: --zones-dry)`);}
   {const r=cfg.revenge;let q='';if(r.enabled){try{await new SupabaseRpc(cfg).call('revenge_push',{p_token:cfg.token,p_payload:{items:[]}});q=' · alert15.sql 확인됨';}catch(e){q=/ALERT15/.test(String(e.message))?' · alert15.sql 없음(텔레그램만, 기록은 서버에만)':' · 기록 확인 실패';}}
    {const f=cfg.flip;let q='';if(f.enabled){try{await new SupabaseRpc(cfg).call('flip_push',{p_token:cfg.token,p_payload:{items:[]}});q=' · alert17.sql 확인됨';}catch(e){q=/ALERT17/.test(String(e.message))?' · alert17.sql 없음(텔레그램만, 기록은 서버에만)':' · 기록 확인 실패';}}
     console.log(`방향 전환 감지: ${f.enabled?`켜짐 · 청산 뒤 반대 진입 ${f.windowMin}분${q}`:'꺼짐 (FLIP_ALERT=0)'} (지난 체결로 보기: --flip-dry)`);}
    {const g=cfg.mag;let q='';if(g.enabled){try{await new SupabaseRpc(cfg).call('mag_status',{p_token:cfg.token});q=' · alert20.sql 확인됨';}catch(e){q=/ALERT20/.test(String(e.message))?' · alert20.sql 없음(.env HL_SUBS만, Supabase 탄창 수집 없음)':' · 확인 실패';}}
     console.log(`탄창(하위계정): ${g.enabled?`켜짐${q}${g.envSubs.length?` · .env HL_SUBS ${g.envSubs.length}개`:''}`:'꺼짐 (MAG=0)'} (오늘 탄창: --mag-dry)`);}
    console.log(`복수매매 차단 알림: ${r.enabled?`켜짐 · 쿨다운 ${r.cooldownMin}분 · ${r.newloss?`신규 진입 중지 −${r.newlossPct}%(.env · 앱 값 우선)`:`오늘은 여기까지 ${r.streakMax?rv.streakWord(r.streakMode)+' '+r.streakMax+'회':'끔'}`}${q}`:'꺼짐 (REVENGE_ALERT=0)'} (지난 체결로 보기: --revenge-dry)`);}
   return 0;}
  catch(e){log('ERROR','테스트 전송 실패: '+String(e.message));return 1;}
 }
 let a;try{a=new Alerter(env,{dryRun,log});}catch(e){explainConfig(e,log);return 2;}
 const ai=argv.indexOf('--flow');
 if(ai>=0){const market=String(argv[ai+1]||'').toUpperCase(),amt=Number(argv[ai+2]);const note=argv[ai+3]?String(argv[ai+3]).slice(0,200):null;
  if(!['US','HL'].includes(market)||!Number.isFinite(amt)||amt===0){console.log('사용법: --flow US|HL <금액(+입금/−출금)> "메모"');return 2;}
  const t=Date.now(),ref=`manual:${market}:${t}`;
  try{await a.rpc.call('risk_push',{p_token:a.cfg.token,p_payload:{flows:[{market:MK[market],ref,at:t,amount:amt,kind:amt>0?'입금(수동)':'출금(수동)',source:'manual',note}]}});console.log(`등록했습니다: ${market} ${amt>0?'+':''}${amt} (${new Date(t).toISOString()}) · ref ${ref}\n취소: --flow-remove ${ref}`);return 0;}
  catch(e){log('ERROR',String(e.message||e));return 1;}}
 const ri=argv.indexOf('--flow-remove');
 if(ri>=0){const ref=String(argv[ri+1]||'');try{const r=await a.rpc.call('risk_push',{p_token:a.cfg.token,p_payload:{flow_deletes:[ref]}});console.log(r.flow_deletes?'취소했습니다: '+ref:'해당 수동 등록이 없습니다: '+ref);return 0;}catch(e){log('ERROR',String(e.message||e));return 1;}}
 const ci=argv.indexOf('--clear-stops');
 if(ci>=0){const market=String(argv[ci+1]||'').toUpperCase();if(!['US','HL'].includes(market)){console.log('사용법: --clear-stops US|HL');return 2;}
  try{const r=await adminPush(a,market,eng=>{const t=Date.now();const c=risk.clearStops(eng,t);if(!c.ids.length)return null;return {state:c.state,events:c.ids.map(id=>({market:MK[market],ref:'clear:'+id+':'+t,kind:'clear',rule:'manual',at:t,detail:{stopId:id}})),msg:'해제했습니다: '+c.ids.join(', ')};});console.log(r.msg);return 0;}
  catch(e){log('ERROR',String(e.message||e));return 1;}}
 if(argv.includes('--once')||dryRun){await a.init();try{const r=await a.check();console.log(a.describe(r.statuses));console.log(`메시지 ${r.messages.length}건${dryRun?' (dry-run: 보내지 않음, 저장 안 함)':''}`);return 0;}catch(e){log('ERROR',String(e.message||e));return 1;}}
 await a.run();return 0;
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 main().then(code=>{if(code)process.exitCode=code;},e=>{makeLogger(process.env)('ERROR',String(e?.message||e));process.exitCode=1;});
}

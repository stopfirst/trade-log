// node --test tests/*.test.mjs — 모의 나무 API·모의 Supabase(메모리), 외부 연결 없음.
import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import crypto from 'node:crypto';import os from 'node:os';import path from 'node:path';
import {dec,units,ustr,add,parseMaster,normalizeOrder,normalizeRealized,normalizeBalance,accountTotal,taxRates,sellTaxBp,marketOf,NamuhClient,TokenStore,READ_PATHS,code,accountHash,tokenRejected,VERSION,fillSummary,CALL_GAP_MS,rejText} from '../src/namuh.mjs';
import {loadConfig,makeLogger,Collector,backoffFor,phase,nextDelay,kstIso} from '../src/collector.mjs';
import {APPKEY,APPSECRET,ACCT,server,master,worker,CF_ID,CF_SECRET} from './mock.mjs';
import {TokenBroker,selfBlocked,sha256,invalidWorthy,workerHttp,bodyHint,rayOf} from '../src/nhtoken.mjs';
const K=(d,h)=>Date.parse(d+'T'+h+':00+09:00'); // 한국 시각

const TOKEN='kwc_'+'B'.repeat(43);
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'nh-'));
const WURL='https://cv.example.test/api/kr/nhtoken';
const ENV=d=>({SUPABASE_URL:'https://abcd.supabase.co',SUPABASE_KEY:'sb_publishable_xyz123',NH_COLLECTOR_TOKEN:TOKEN,NAMUH_APPKEY:APPKEY,NAMUH_APPSECRET:APPSECRET,NAMUH_STATE_DIR:d,NH_TOKEN_URL:WURL,NH_TOKEN_CF_CLIENT_ID:CF_ID,NH_TOKEN_CF_CLIENT_SECRET:CF_SECRET});
function memSupabase(){const S={snaps:new Map(),pushes:0,beats:[],bal:new Map()};
 return {S,fetcher:async(url,init)=>{const name=url.split('/rpc/')[1],b=JSON.parse(init.body);assert.equal(b.p_token,TOKEN);
  const R=o=>({status:200,ok:true,text:async()=>JSON.stringify(o)});
  if(name==='nh_push'){S.pushes++;S.snaps.set(b.p_snapshot.orderDate,b.p_snapshot);return R({ok:true,stored:true,seq:S.pushes});}
  if(name==='nh_heartbeat'){S.beats.push(b.p_info);return R({ok:true});}
  if(name==='nh_push_balance'){const had=S.bal.has(b.p_day);if(!had)S.bal.set(b.p_day,b.p_value);return R({ok:true,stored:!had});}
  return {status:404,ok:false,text:async()=>'{}'};}};}
function rig(opt={}){let t=opt.now||K('2026-12-28','14:00');const now=()=>t;const nh=opt.nh||server({now,fail:opt.fail});const sb=opt.sb||memSupabase();const dir=opt.dir||tmp();
 const w=opt.w||worker(nh,{now,...(opt.worker||{})});
 const fetcher=(url,init)=>String(url).includes('supabase.co')?sb.fetcher(url,init):nh.fetcher(url,init);const lines=[];
 const env={...ENV(dir),...(opt.env||{})};
 const c=new Collector(env,{fetcher,now,sleep:async ms=>{t+=ms;},log:makeLogger(env,l=>lines.push(l)),wfetch:w.wfetch});
 return {c,nh,w,sb,lines,dir,adv:ms=>{t+=ms;},set:ms=>{t=ms;},now};}

test('숫자: 문자열·숫자 → 소수 문자열, 합계는 정수 단위로 정확',()=>{
 assert.equal(dec(70000),'70000');assert.equal(dec('1,234.500'),'1234.5');assert.equal(dec('-0.0'),'0');assert.equal(dec(''),null);assert.equal(dec('abc'),null);assert.equal(dec(null),null);
 assert.equal(add('0.1','0.2'),'0.3');assert.equal(ustr(units('-1561')+units('10000')),'8439');assert.equal(code('A005930'),'005930');assert.equal(code('005930 '),'005930');assert.equal(code('12'),null);
});
test('종목 마스터: CP949 고정 237바이트, 지수 표식 제거, ETF 구분',()=>{const m=parseMaster(master());
 assert.equal(m.get('005930').name,'삼성전자');assert.equal(m.get('005930').market,'KOSPI');assert.equal(m.get('035720').name,'카카오');assert.equal(m.get('035720').market,'KOSDAQ');assert.equal(m.get('069500').etf,true);
 assert.throws(()=>parseMaster(new Uint8Array(100)),/NAMUH_MASTER_SIZE/);
});
test('세금 추정: 코스피 0.05+0.15, 코스닥 0.20, ETF 0',()=>{const r=taxRates({}),m=parseMaster(master());
 assert.equal(sellTaxBp(marketOf('005930',m),r),20);assert.equal(sellTaxBp(marketOf('035720',m),r),20);assert.equal(sellTaxBp(marketOf('069500',m),r),0);
 assert.equal(taxRates({NAMUH_TAX_KOSPI_BP:'3'}).kospi,18);assert.equal(r.fee,1);
 const rows=[{iem_cd:'069500',sby_dit_cd_nm:'매도',dcp_cns_qty:10,fc_sby_cns_amt:400000,fc_phs_amt:390000}];
 const x=normalizeRealized(rows,'2026-12-28',new Map(),m,r);assert.equal(x.rows[0].tax,'0');assert.equal(x.rows[0].commission,'79');assert.equal(x.rows[0].reportedNet,'9921');assert.equal(x.rows[0].taxEstimated,true);assert.equal(x.rows[0].netComputed,true);
});
test('주문 행: 매수/매도만, 통합주문번호 10자리, 체결 없으면 가격 null',()=>{const names=new Map([['005930','삼성전자']]);
 const o=normalizeOrder({itg_orr_no:102,iem_cd:'A005930',iem_nm:'삼성전자',sby_dit_cd_nm:'현금매도',orr_qty:10,tot_cns_qty:10,cns_avg_uit_pr:71000,ny_cns_qty:0,rmt_mkt_cd:'NXT',orr_mkt_cd_nm:'거래소'},'2026-12-28',names);
 assert.equal(o.key,'2026-12-28:005930:0000000102');assert.equal(o.side,'매도');assert.equal(o.reportedPrice,'71000');assert.equal(o.venue,'NXT');assert.equal(o.currency,'KRW');assert.equal(o.reportedTime,null);
 assert.equal(normalizeOrder({itg_orr_no:1,iem_cd:'005930',sby_dit_cd_nm:'정정',tot_cns_qty:0},'2026-12-28',names),null);
 assert.equal(normalizeOrder({itg_orr_no:5,iem_cd:'005930',sby_dit_cd_nm:'매수',orr_qty:3,tot_cns_qty:0,can_qty:3},'2026-12-28',names).reportedPrice,null);
 assert.throws(()=>normalizeOrder({itg_orr_no:6,iem_cd:'005930',sby_dit_cd_nm:'매수',tot_cns_qty:3,cns_avg_uit_pr:0},'2026-12-28',names),/NAMUH_SCHEMA_CHANGED/);
});
test('잔고: 순자산 = 계좌 기준액',()=>{const b=normalizeBalance({tot_eal_amt:205000,nas_amt:1213369,nxt2_dd_dca:1008369},[{iem_cd:'035720',iem_nm:'카카오',itg_bnc_qty:5,phs_pr:40000,now_pr:41000,eal_amt:205000,eal_pls_amt:5000}],new Map());
 assert.equal(b.positions.length,1);assert.equal(accountTotal(b.summary),1213369);assert.equal(accountTotal({reportedSecuritiesValue:'100',cash:{d2:'50'}}),150);
});
test('조회 경로만: 주문 경로 부르면 예외(네트워크 안 감)',async()=>{let hit=0;const c=new NamuhClient({appkey:APPKEY,appsecret:APPSECRET,fetcher:async()=>{hit++;throw Error('no');}});
 for(const p of ['/krstock/order/v1/cashBuy','/krstock/order/v1/cashSell','/krstock/order/v1/cancel','/krstock/order/v1/modify','/krstock/order/v1/reservedOrder','/oauth2/token'])await assert.rejects(c.post(p,{}),/NAMUH_PATH_NOT_ALLOWED/);
 assert.equal(hit,0);assert.ok(READ_PATHS.every(p=>!/order\/v1/.test(p)));
 const src=['namuh','collector','nhtoken'].map(f=>fs.readFileSync(new URL('../src/'+f+'.mjs',import.meta.url),'utf8')).join('\n');
 assert.ok(!/cashBuy|cashSell|creditBuy|creditSell|shortSell|reservedOrder|\/order\/v1\//.test(src.replace(/\/\/.*$/mg,'')),'주문 경로 문자열 없음');
});
test('설정: service_role 거부, 키 비면 거부, 운영 주소만',()=>{const d=tmp();
 assert.throws(()=>loadConfig({...ENV(d),SUPABASE_KEY:'sb_secret_abc'}),/CONFIG_SECRET_KEY_REFUSED/);
 assert.throws(()=>loadConfig({...ENV(d),NAMUH_APPKEY:'여기에_붙여넣기'}),/CONFIG_NAMUH_KEY/);
 assert.throws(()=>loadConfig({...ENV(d),NAMUH_BASE:'https://moapi.nhplug.com:8443'}),/CONFIG_NAMUH_BASE/);
 assert.equal(loadConfig({...ENV(d),NH_COLLECTOR_TOKEN:'',KW_COLLECTOR_TOKEN:TOKEN}).token,TOKEN);
 assert.equal(loadConfig(ENV(d)).sessionSec,60);
});
test('장 시간(KST): 평일 07:50–20:10 장중, 주말',()=>{
 assert.equal(phase(Date.parse('2026-12-28T08:00:00+09:00')),'session');assert.equal(phase(Date.parse('2026-12-28T19:30:00+09:00')),'session');
 assert.equal(phase(Date.parse('2026-12-28T21:00:00+09:00')),'offhours');assert.equal(phase(Date.parse('2026-12-27T11:00:00+09:00')),'weekend');
});
test('한 회차: 01 계좌 선택·cts 2쪽·스냅샷 모양·전송·상태 보고, 토큰 1번만',async()=>{const r=rig();const out=await r.c.tick();
 const s=r.sb.S.snaps.get('2026-12-28');assert.ok(s,'오늘 스냅샷');
 assert.equal(s.source,'namuh');assert.equal(s.account,accountHash(ACCT));assert.equal(s.orders.length,3,'두 쪽 합침');assert.equal(s.orders[0].name,'삼성전자');
 assert.deepEqual(s.realized.rows.map(x=>[x.symbol,x.quantity,x.reportedNet,x.commission,x.tax]),[['005930','10','8439','141','1420']]);assert.equal(s.realized.reportedTotal,'8439');
 assert.equal(s.positions[0].symbol,'035720');assert.equal(s.summary.netAsset,'1213369');assert.equal(s.summary.currency,'KRW');
 assert.equal(r.nh.st.token,0,'자체 발급 0');assert.equal(r.w.st.gets,1,'Worker GET 1번');assert.equal(r.sb.S.beats.length,1);assert.equal(r.sb.S.beats[0].phase,'session');
 assert.equal(r.sb.S.beats[0].tokenSource,'worker');assert.equal(r.sb.S.beats[0].tokenWorker,'200');assert.equal(r.sb.S.beats[0].tokens,0);
 assert.ok(!r.nh.st.paths.has('/krstock/order/v1/cashBuy'));
 /* 다음 회차: 같은 내용 → 전송 안 함, 토큰 재사용(Worker GET 안 함) */
 r.adv(60000);await r.c.tick();assert.equal(r.w.st.gets,1,'토큰 재사용');assert.equal(r.nh.st.token,0);
 const before=r.sb.S.pushes;r.adv(60000);await r.c.tick();assert.equal(r.sb.S.pushes,before,'변경 없음');
});
test('1.1.0 토큰 파일 캐시(600, source=worker): 새 프로세스는 시작 때 Worker GET 1번 — 발급 없음(Worker 가 같은 토큰)',async()=>{const d=tmp();const a=rig({dir:d});await a.c.tick();assert.equal(a.w.st.gets,1);
 const f=JSON.parse(fs.readFileSync(path.join(d,'token.json'),'utf8'));assert.ok(f.token&&f.expiresAt>a.now());assert.equal(f.source,'worker');assert.equal((fs.statSync(path.join(d,'token.json')).mode&0o777),0o600);
 const b=rig({dir:d,nh:a.nh,w:a.w,sb:a.sb,now:a.now()+3600e3});await b.c.tick();assert.equal(a.w.st.gets,2,'시작 때 GET');assert.equal(a.nh.st.minted,1,'Worker 도 재발급 없음');assert.equal(a.nh.st.token,0);
});
test('1.1.0 401 → Worker invalid 1번(renewed) → 1번만 다시 / 429 → invalid 안 부름·같은 토큰',async()=>{const r=rig({fail:{rate429:2}});await r.c.tick();assert.equal(r.w.st.invalids.length,0,'429 는 invalid 안 부름');assert.equal(r.nh.st.minted,1);assert.equal(r.nh.st.token,0);
 const r2=rig({fail:{auth401:1}});await r2.c.tick();assert.equal(r2.w.st.invalids.length,1,'401 뒤 invalid 1번');assert.equal(r2.nh.st.minted,2,'Worker 가 새로 발급');assert.equal(r2.nh.st.token,0,'수집기 자체 발급 0');
 assert.equal(r2.w.st.invalids[0].token_hash,sha256('wtok1_'+'w'.repeat(40)));assert.deepEqual(Object.keys(r2.w.st.invalids[0]),['token_hash']);assert.ok(r2.sb.S.snaps.get('2026-12-28'));
 const r3=rig({fail:{auth401:5}});await assert.rejects(r3.c.tick(),/NAMUH_AUTH_ERROR/);assert.equal(r3.w.st.invalids.length,1,'연속 401 이어도 invalid 1번 ('+r3.w.st.invalids.length+')');assert.equal(r3.nh.st.token,0);
});
test('장 마감 잔액: 20:10 KST 뒤 하루 한 번',async()=>{const r=rig({now:Date.parse('2026-12-28T20:15:00+09:00')});await r.c.tick();assert.equal(r.sb.S.bal.get('2026-12-28'),1213369);
 r.adv(60000);await r.c.tick();assert.equal(r.sb.S.bal.size,1);
});
test('백필: 평일만, 거래 없는 날 건너뜀, 1년 넘으면 거부',async()=>{const r=rig({now:Date.parse('2026-12-30T22:00:00+09:00')});
 const b=await r.c.backfill('2026-12-26','2026-12-29',{delayMs:10});assert.deepEqual(b.done,['2026-12-28']);assert.deepEqual(b.failed,[]);
 await assert.rejects(r.c.backfill('2025-01-01','2025-01-02'),/BACKFILL_TOO_OLD/);
});
test('로그에 앱키·시크릿·토큰·계좌번호 안 나옴',()=>{const out=[];const e={...ENV(tmp()),NAMUH_ACCOUNT:ACCT};const log=makeLogger(e,l=>out.push(l));log('INFO',`x ${APPKEY} ${APPSECRET} ${TOKEN} ${ACCT} Bearer abc.def`);
 assert.ok(!out[0].includes(APPKEY)&&!out[0].includes(APPSECRET)&&!out[0].includes('BBBB')&&!out[0].includes(ACCT)&&!out[0].includes('abc.def'));});
test('백오프',()=>{assert.equal(backoffFor('NAMUH_AUTH_ERROR',1),30*60000);assert.equal(backoffFor('NAMUH_RATE_LIMIT',9),15*60000);});

test('1.0.1 보유 0종목 · 잔고 요약 없음 → 자산현황조회로 계좌 기준액(순자산 500,000원) · 스냅샷 요약 · 장 마감 잔액 · 로그에 금액(계좌번호 없음)',async()=>{
 const r=rig({fail:{emptyBalance:true},now:Date.parse('2026-12-29T20:20:00+09:00')});const out=await r.c.tick();
 const s=r.sb.S.snaps.get('2026-12-29');assert.ok(s);assert.equal(s.positions.length,0);assert.equal(s.summary.netAsset,'500000');assert.equal(s.summary.cash.d2,'500000');assert.equal(s.summary.source,'assetStatus');
 assert.equal(accountTotal(s.summary),500000);assert.ok(r.nh.st.paths.has('/krstock/inquiry/v1/assetStatus'));assert.ok(READ_PATHS.includes('/krstock/inquiry/v1/assetStatus'));
 assert.equal(out.balance,'계좌 500,000원 (순자산 500,000원 · 주식 0원 · D+2 예수금 500,000원) · 자산현황조회');assert.equal(out.balanceChanged,true);
 assert.equal(r.sb.S.bal.get('2026-12-29'),500000,'장 마감 잔액도 올라감');
 assert.ok(!r.lines.join('\n').includes(ACCT));
 r.adv(60000);const o2=await r.c.tick();assert.equal(o2.balanceChanged,false);
});
test('1.0.1 잔고 요약 있으면 자산현황조회 안 부름 · 로그 줄에 계좌 금액',async()=>{const r=rig();const out=await r.c.tick();assert.ok(!r.nh.st.paths.has('/krstock/inquiry/v1/assetStatus'));
 assert.match(out.balance,/^계좌 1,213,369원 \(순자산 1,213,369원 · 주식 205,000원 · D\+2 예수금 1,008,369원\)$/);});
test('1.0.1 자산현황조회도 실패 → 수집은 계속 · 계좌 금액 없음 로그 · 경고 한 번',async()=>{const r=rig({fail:{emptyBalance:true,assetError:true}});const out=await r.c.tick();
 assert.match(out.balance,/^계좌 금액 없음\(나무 잔고 요약 안 옴\)$/);assert.ok(r.sb.S.snaps.get('2026-12-28'));r.adv(60000);await r.c.tick();
 assert.equal(r.lines.filter(l=>/자산현황 조회 실패/.test(l)).length,1);});

test('1.0.2 토큰 거부 판정: 401 · 400/403 IGW 토큰 코드 · 토큰 무효/만료 메시지만(일반 400·IGW 유량 코드는 아님)',()=>{
 assert.equal(VERSION,'1.1.6');
 assert.equal(invalidWorthy(401,null),true);assert.equal(invalidWorthy(400,'IGW40043'),true);assert.equal(invalidWorthy(403,'igw40043'),true);assert.equal(invalidWorthy(400,'IGW00001'),false);assert.equal(invalidWorthy(429,'IGW42902'),false);assert.equal(invalidWorthy(500,'IGW40043'),false);
 assert.equal(tokenRejected(401,null,''),true);assert.equal(tokenRejected(400,'IGW40043',''),true);assert.equal(tokenRejected(400,'igw00002',''),true);assert.equal(tokenRejected(403,'IGW00001',''),true);
 assert.equal(tokenRejected(400,'IGW49999','접근 토큰이 만료되었습니다'),true);assert.equal(tokenRejected(400,null,'Invalid access token'),true);
 assert.equal(tokenRejected(400,'40001','계좌번호를 확인하세요.'),false);assert.equal(tokenRejected(400,'IGW00201','초당 거래건수를 초과하였습니다.'),false);assert.equal(tokenRejected(500,'IGW40043',''),false);assert.equal(tokenRejected(429,null,'token rate'),false);
});
test('1.1.0 HTTP 400 IGW40043 → Worker invalid 1번 → 새 토큰으로 1번 다시 · 캐시에 새 토큰 · 로그에 토큰 없음',async()=>{const r=rig({fail:{tok400:1}});await r.c.tick();
 assert.equal(r.w.st.invalids.length,1);assert.equal(r.nh.st.minted,2);assert.equal(r.nh.st.token,0);assert.ok(r.sb.S.snaps.get('2026-12-28'),'수집 계속');
 const f=JSON.parse(fs.readFileSync(path.join(r.dir,'token.json'),'utf8'));assert.equal(f.token,r.nh.st.issued.at(-1),'새 토큰 캐시');assert.equal(f.source,'worker');
 assert.ok(r.lines.some(l=>/NH 토큰 거부\(HTTP 400 IGW40043\) → Worker 에 무효 알림 1번/.test(l)));assert.ok(r.lines.some(l=>/Worker 새로 발급\(renewed\) → 실패한 요청 1번만 다시/.test(l)));
 assert.ok(!r.lines.join('\n').includes('wtok'),'로그에 토큰 없음');
 r.adv(60000);await r.c.tick();assert.equal(r.w.st.invalids.length,1,'다음 회차는 재사용');assert.equal(r.w.st.gets,1);});
test('1.1.0 재시작 뒤 캐시에 남은 1.0.x 자체 토큰(출처 없음) → 장중엔 버리고 Worker GET · 자체 발급 0',async()=>{const d=tmp();
 const kh=crypto.createHash('sha256').update(APPKEY).digest('hex').slice(0,16);
 fs.writeFileSync(path.join(d,'token.json'),JSON.stringify({token:'deadtoken_'+'z'.repeat(40),expiresAt:K('2026-12-29','09:00'),keyHash:kh,issuedAt:0}),{mode:0o600});
 const r=rig({dir:d,fail:{stale400:true}});await r.c.tick();assert.equal(r.nh.st.token,0);assert.equal(r.w.st.gets,1);assert.equal(r.w.st.invalids.length,0);assert.ok(r.sb.S.snaps.get('2026-12-28'));
 assert.equal(JSON.parse(fs.readFileSync(path.join(d,'token.json'),'utf8')).source,'worker');assert.ok(!r.lines.join('\n').includes('deadtoken'));});
test('1.1.0 계속 400 IGW40043 → invalid 토큰당 1번·전체 1분에 1번 · 자체 발급 0 · 계좌번호·토큰 로그 없음',async()=>{const r=rig({fail:{tok400:99}});
 await assert.rejects(r.c.tick(),/NAMUH_AUTH_ERROR/);assert.equal(r.w.st.invalids.length,1,'처음 토큰 1번');
 assert.equal(r.c.api.lastFail.http,400);assert.equal(r.c.api.lastFail.code,'IGW40043');
 await assert.rejects(r.c.tick(),/NAMUH_AUTH_ERROR/);assert.equal(r.w.st.invalids.length,1,'1분 안: 새 토큰도 알리지 않음');
 r.adv(61000);await assert.rejects(r.c.tick(),/NAMUH_AUTH_ERROR/);assert.equal(r.w.st.invalids.length,2,'1분 지나 새 토큰 1번');
 r.adv(61000);await assert.rejects(r.c.tick());r.adv(61000);await assert.rejects(r.c.tick());
 const hs=r.w.st.invalids.map(x=>x.token_hash);assert.equal(new Set(hs).size,hs.length,'같은 토큰 두 번 안 알림');assert.equal(r.nh.st.token,0,'자체 발급 0');
 const all=r.lines.join('\n');assert.ok(!all.includes(ACCT)&&!/wtok\d+_w/.test(all));});

const A39='20111111139',A12='20222222212';
test('1.0.2 NAMUH_ACCOUNT=39 → 끝자리 39 계좌(acct_type 02 주문대리인도 운영) 선택 · 스냅샷 계좌 해시 · 경고 없음',async()=>{
 const r=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:A39,accounts:[{acct_no:ACCT,acct_type:'01'},{acct_no:A39,acct_type:'02'},{acct_no:'30987654339',acct_type:'03'}]}});await r.c.tick();
 assert.equal(r.sb.S.snaps.get('2026-12-28').account,accountHash(A39));assert.ok(!r.lines.some(l=>/운영 계좌 \d+개/.test(l)));});
test('1.0.2 운영 계좌 여럿 · NAMUH_ACCOUNT 비어 있음 → 첫 01 · 한 번만 경고(끝 2자리만)',async()=>{
 const r=rig({fail:{accounts:[{acct_no:A12,acct_type:'02'},{acct_no:ACCT,acct_type:'01'},{acct_no:A39,acct_type:'01'}]}});await r.c.tick();r.adv(7*3600e3);await r.c.tick();
 assert.equal(r.sb.S.snaps.get('2026-12-28').account,accountHash(ACCT));const w=r.lines.filter(l=>/운영 계좌 3개/.test(l));assert.equal(w.length,1);
 assert.match(w[0],/\*\*12 02, \*\*89 01, \*\*39 01/);assert.match(w[0],/\*\*89\(01\) 사용/);assert.ok(!w[0].includes(ACCT)&&!w[0].includes(A39));});
test('1.0.2 NAMUH_ACCOUNT 가 모의투자(03) 계좌만 맞음 → NAMUH_ACCOUNT_TYPE',async()=>{const r=rig({env:{NAMUH_ACCOUNT:'21'}});await assert.rejects(r.c.tick(),/NAMUH_ACCOUNT_TYPE/);});
test('1.0.2 --diag: 계좌 끝 2자리·구분·선택, 잔고·자산현황 Output_0 숫자 칸만(계좌번호·이름·코드 칸 없음), 조회 경로만 · Supabase 전송 없음',async()=>{
 const r=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:A39,accounts:[{acct_no:ACCT,acct_type:'01'},{acct_no:A39,acct_type:'02'}]}});const out=(await r.c.diag()).join('\n');
 assert.match(out,/acctinfo 계좌 2개/);assert.match(out,/#1 \*\*89 · acct_type 01 \(운영 일반\) · 모양 #########89 \(11자리\)\n/);assert.match(out,/#2 \*\*39 · acct_type 02 \(운영 주문대리인\) · 모양 #########39 \(11자리\)  ← 선택/);assert.match(out,/선택: \*\*39 \(acct_type 02/);
 assert.match(out,/잔고조회 \(\/krstock\/inquiry\/v1\/balance\) · rsp_cd 00000 · Output_1 1행 · Output_0 있음/);assert.match(out,/nas_amt=1213369/);assert.match(out,/nxt2_dd_dca=1008369/);assert.match(out,/mgg_rt=0/);
 assert.match(out,/자산현황조회 \(\/krstock\/inquiry\/v1\/assetStatus\).*Output_0 있음/);assert.match(out,/dca=500000/);
 assert.ok(!out.includes(ACCT)&&!out.includes(A39)&&!/act_atv|cfd_pdt|일반/.test(out.replace(/운영 일반/g,'')),out);
 assert.equal(r.sb.S.pushes,0);assert.equal(r.sb.S.beats.length,0);assert.ok([...r.nh.st.paths].every(p=>READ_PATHS.includes(p)));});
test('1.0.2 --diag: 계좌 선택 실패여도 목록은 보여 줌',async()=>{const r=rig({env:{NAMUH_ACCOUNT:'77'},fail:{accounts:[{acct_no:ACCT,acct_type:'01'},{acct_no:A39,acct_type:'01'}]}});const out=(await r.c.diag()).join('\n');
 assert.match(out,/계좌 선택 실패 · NAMUH_ACCOUNT_PICK/);assert.match(out,/#2 \*\*39 · acct_type 01/);assert.ok(!out.includes(A39));});
test('1.0.2 잔고조회가 0 으로 준 요약 칸은 자산현황 값(0 아님)으로',()=>{const f=fillSummary({netAsset:'0',reportedSecuritiesValue:'0',cash:{d2:'0',d0:'0'}},{nas_amt:300000,dca:300000,nxt2_dd_dca:300000,tot_eal_amt:0});
 assert.equal(f.netAsset,'300000');assert.equal(f.cash.d2,'300000');assert.equal(f.reportedSecuritiesValue,'0');assert.equal(accountTotal(f),300000);});

test('1.0.2 NAMUH_ACCOUNT=39 · acct_no 뒤에 상품코드(01) 붙은 모양 → 본번호 끝자리로 찾음 · act_no 는 acct_no 그대로',async()=>{const AP='2011111113901';
 const r=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:AP,accounts:[{acct_no:ACCT,acct_type:'01'},{acct_no:AP,acct_type:'01'}]}});await r.c.tick();
 assert.equal(r.sb.S.snaps.get('2026-12-28').account,accountHash(AP));assert.ok(r.lines.some(l=>/계좌 \*\*01 사용 \(acct_type 01 · 상품코드 2자리 뗀 본번호 끝자리\)/.test(l)));assert.ok(!r.lines.join('\n').includes(AP));});
test('1.0.2 NAMUH_ACCOUNT 맞는 계좌가 01·02 아닌 구분(예: 05·빈 값)이어도 사용 + WARN 으로 구분 알림 · diag 는 모든 행·상품명',async()=>{
 const accts=[{acct_no:ACCT,acct_type:'01',prd_nm:'종합매매'},{acct_no:A39,acct_type:'05',prd_nm:'CMA'},{acct_no:'30987654321',acct_type:'03'},{acct_no:'abc',acct_type:''}];
 const r=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:A39,accounts:accts}});await r.c.tick();assert.equal(r.sb.S.snaps.get('2026-12-28').account,accountHash(A39));
 assert.ok(r.lines.some(l=>/WARN 나무 계좌 \*\*39 사용 \(acct_type 05 · 끝자리 · acct_type 05 계좌/.test(l)));
 const r2=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:A39,accounts:accts}});const out=(await r2.c.diag()).join('\n');
 assert.match(out,/acctinfo 계좌 4개/);assert.match(out,/#2 \*\*39 · acct_type 05 \(알 수 없음\) · 모양 #########39 \(11자리\) · prd_nm=CMA · 다른 칸 prd_nm  ← 선택/);assert.match(out,/#1 .*prd_nm=종합매매/);assert.match(out,/#3 \*\*21 · acct_type 03 \(모의투자\)/);assert.match(out,/#4 \*\* · acct_type \?/);
 assert.match(out,/nas_amt=1213369/);assert.ok(!out.includes(A39)&&!out.includes(ACCT));});

/* 1.0.3: acctinfo 가 같은 계좌를 여러 행으로 줄 때(사용자 서버: **39 01 · **47 03 ×3 · **39 01) */
const DUP5=[{acct_no:A39,acct_type:'01'},{acct_no:'20333333347',acct_type:'03'},{acct_no:'20333333347',acct_type:'03'},{acct_no:'20333333347',acct_type:'03'},{acct_no:A39,acct_type:'01'}];
test('1.0.3 NAMUH_ACCOUNT=39 · 같은 번호 39(01) 2행 + 47(03) 중복 3행 → 39 선택 성공(PICK 오류 없음) · 계좌번호 로그 없음',async()=>{
 const r=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:A39,accounts:DUP5}});await r.c.tick();
 assert.equal(r.sb.S.snaps.get('2026-12-28').account,accountHash(A39));assert.ok(r.lines.some(l=>/나무 계좌 \*\*39 사용 \(acct_type 01 · 끝자리\)/.test(l)));
 assert.ok(!r.lines.some(l=>/NAMUH_ACCOUNT_PICK|운영 계좌 \d+개/.test(l)));assert.ok(!r.lines.join('\n').includes(A39));});
test('1.0.3 NAMUH_ACCOUNT 비어 있음 · 같은 번호 중복 → 운영 계좌 1개로 셈(경고 없음) · 39 선택',async()=>{
 const r=rig({fail:{acct:A39,accounts:DUP5}});await r.c.tick();assert.equal(r.sb.S.snaps.get('2026-12-28').account,accountHash(A39));
 assert.ok(!r.lines.some(l=>/운영 계좌 \d+개/.test(l)));});
test('1.0.3 끝자리 39 인 서로 다른 번호 2개(01) → 예전처럼 NAMUH_ACCOUNT_PICK',async()=>{
 const r=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:A39,accounts:[{acct_no:A39,acct_type:'01'},{acct_no:'20444444439',acct_type:'01'},{acct_no:A39,acct_type:'01'}]}});
 await assert.rejects(r.c.tick(),e=>/NAMUH_ACCOUNT_PICK/.test(e.code||e.message)&&/계좌 2개 · 전체 번호 또는 앞자리\*끝자리\(예: 12345\*39\)로 지정/.test(e.detail||e.message));});
test('1.0.3 NAMUH_ACCOUNT=47 · 모의투자(03) 같은 번호 3행 → 중복 무시해도 NAMUH_ACCOUNT_TYPE',async()=>{
 const r=rig({env:{NAMUH_ACCOUNT:'47'},fail:{accounts:DUP5}});await assert.rejects(r.c.tick(),/NAMUH_ACCOUNT_TYPE/);});
test('1.0.3 --diag: 중복 행 (같은 번호 중복) · 첫 39 행 ← 선택 · 선택 줄 · 잔고조회 rsp_cd · 계좌번호 없음',async()=>{
 const r=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:A39,accounts:DUP5}});const out=(await r.c.diag()).join('\n');
 assert.match(out,/acctinfo 계좌 5개/);
 assert.match(out,/#1 \*\*39 · acct_type 01 \(운영 일반\) · 모양 #########39 \(11자리\)  ← 선택\n/);
 assert.match(out,/#2 \*\*47 · acct_type 03 \(모의투자\) · 모양 #########47 \(11자리\)\n/);
 assert.match(out,/#3 \*\*47 · acct_type 03 \(모의투자\) · 모양 #########47 \(11자리\) \(같은 번호 중복\)\n/);
 assert.match(out,/#4 \*\*47 .* \(같은 번호 중복\)\n/);assert.match(out,/#5 \*\*39 · acct_type 01 \(운영 일반\) · 모양 #########39 \(11자리\) \(같은 번호 중복\)\n/);
 assert.match(out,/선택: \*\*39 \(acct_type 01 운영 일반 · 끝자리\)/);assert.match(out,/잔고조회 \(\/krstock\/inquiry\/v1\/balance\) · rsp_cd 00000/);
 assert.ok(!out.includes(A39)&&!out.includes('20333333347'));assert.equal(r.sb.S.pushes,0);});

/* 1.0.3: 끝자리 39 인 서로 다른 계좌 2개(사용자: 거래 계좌는 앞자리 201-01) → NAMUH_ACCOUNT=앞자리*끝자리 */
const T39='20101234539',O39='30311111139',REAL5=[{acct_no:O39,acct_type:'01'},{acct_no:'20333333347',acct_type:'03'},{acct_no:'20333333347',acct_type:'03'},{acct_no:'20333333347',acct_type:'03'},{acct_no:T39,acct_type:'01'}];
test('1.0.3 서로 다른 39 계좌 2개 · NAMUH_ACCOUNT=39 → PICK(안내 문구) / 20101*39 · 201-01*39 → 앞자리+끝자리로 거래 계좌 선택',async()=>{
 const r0=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:T39,accounts:REAL5}});await assert.rejects(r0.c.tick(),e=>/NAMUH_ACCOUNT_PICK/.test(e.code)&&/계좌 2개 · 전체 번호 또는 앞자리\*끝자리/.test(e.detail||e.message));
 for(const v of ['20101*39','201-01*39',' 201-01 * 39 ']){const r=rig({env:{NAMUH_ACCOUNT:v},fail:{acct:T39,accounts:REAL5}});await r.c.tick();
  assert.equal(r.sb.S.snaps.get('2026-12-28').account,accountHash(T39),v);assert.ok(r.lines.some(l=>/나무 계좌 \*\*39 사용 \(acct_type 01 · 앞자리\+끝자리\)/.test(l)),v);
  const all=r.lines.join('\n');assert.ok(!all.includes(T39)&&!all.includes(O39)&&!all.includes('20101'),v);}
 const r1=rig({env:{NAMUH_ACCOUNT:'30311*39'},fail:{acct:O39,accounts:REAL5}});await r1.c.tick();assert.equal(r1.sb.S.snaps.get('2026-12-28').account,accountHash(O39));
 const r2=rig({env:{NAMUH_ACCOUNT:'99999*39'},fail:{acct:T39,accounts:REAL5}});await assert.rejects(r2.c.tick(),e=>/NAMUH_ACCOUNT_PICK/.test(e.code)&&/맞는 계좌 없음/.test(e.detail||e.message));
 const r3=rig({env:{NAMUH_ACCOUNT:T39},fail:{acct:T39,accounts:REAL5}});await r3.c.tick();assert.equal(r3.sb.S.snaps.get('2026-12-28').account,accountHash(T39));assert.ok(r3.lines.some(l=>/acct_type 01 · 전체\)/.test(l)));});
test('1.0.3 --diag · NAMUH_ACCOUNT=20101*39 → 선택: **39 (앞자리+끝자리) · 5번째 행 ← 선택 · 47 중복 표시 · 목록·헤더에 앞자리 없음 · 잔고조회 rsp_cd',async()=>{
 const r=rig({env:{NAMUH_ACCOUNT:'20101*39'},fail:{acct:T39,accounts:REAL5}});const out=(await r.c.diag()).join('\n');
 assert.match(out,/NAMUH_ACCOUNT 앞자리\*끝자리 39 지정/);assert.match(out,/#1 \*\*39 · acct_type 01 \(운영 일반\) · 모양 #########39 \(11자리\)\n/);
 assert.match(out,/#3 \*\*47 .*\(같은 번호 중복\)\n/);assert.match(out,/#5 \*\*39 · acct_type 01 \(운영 일반\) · 모양 #########39 \(11자리\)  ← 선택/);
 assert.match(out,/선택: \*\*39 \(acct_type 01 운영 일반 · 앞자리\+끝자리\)/);assert.match(out,/잔고조회 \(\/krstock\/inquiry\/v1\/balance\) · rsp_cd 00000/);
 assert.ok(!out.includes('20101')&&!out.includes('30311')&&!out.includes(T39),out);assert.equal(r.sb.S.pushes,0);});

/* ================= 1.1.0: NH 토큰은 Worker 한 곳에서 (chart-viewer docs/NH_TOKEN.md) ================= */
const MKT=K('2026-12-28','14:00'),NIGHT=K('2026-12-28','21:00'),SUN=K('2026-12-27','11:00');
const noSecrets=(r,extra='')=>{const all=r.lines.join('\n')+JSON.stringify(r.sb.S.beats)+JSON.stringify([...r.sb.S.snaps.values()])+extra;
 for(const t of r.nh.st.all){const h=sha256(t);assert.ok(!all.includes(t),'토큰 값 노출');assert.ok(!all.includes(h)&&!all.includes(h.slice(0,16)),'토큰 해시 노출');}
 assert.ok(!all.includes(CF_SECRET)&&!all.includes(CF_ID),'CF 서비스 토큰 노출');assert.ok(!all.includes(APPSECRET)&&!all.includes(APPKEY));};
test('1.1.0 장중 판정: 평일 08:20–16:00 KST 자체 발급·자체 토큰 금지(주말 아님)',()=>{
 assert.equal(selfBlocked(K('2026-12-28','08:19')),false);assert.equal(selfBlocked(K('2026-12-28','08:20')),true);assert.equal(selfBlocked(K('2026-12-28','08:30')),true);
 assert.equal(selfBlocked(K('2026-12-28','15:59')),true);assert.equal(selfBlocked(K('2026-12-28','16:00')),false);assert.equal(selfBlocked(SUN),false);assert.equal(selfBlocked(K('2026-12-26','10:00')),false);});
test('1.1.0 Worker 요청 헤더 = CF-Access-Client-Id/Secret 만(GET) · POST 는 + Content-Type · 쿠키·Origin·Sec-Fetch 없음',async()=>{const r=rig({fail:{auth401:1}});await r.c.tick();
 const [g,p]=[r.w.st.headers[0],r.w.st.headers.find(h=>h['Content-Type'])];assert.deepEqual(Object.keys(g).sort(),['CF-Access-Client-Id','CF-Access-Client-Secret']);
 assert.deepEqual(Object.keys(p).sort(),['CF-Access-Client-Id','CF-Access-Client-Secret','Content-Type']);assert.deepEqual(r.w.st.urls,[WURL,WURL+'/invalid']);noSecrets(r);});
test('1.1.0 Worker 403 → NHTOKEN_FORBIDDEN · 장 밖이어도 자체 발급 안 함 · 원인 로그 한 줄(반복 회차에도 1줄)',async()=>{
 for(const now of [MKT,NIGHT]){const r=rig({now,worker:{mode:403}});
  await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_FORBIDDEN');r.adv(5*60000);await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_FORBIDDEN');
  assert.equal(r.nh.st.token,0,'자체 발급 0');assert.equal(r.nh.st.calls.filter(p=>p!=='/instruments/m_new_stock.mst').length,0,'나무 호출 없음');
  const l=r.lines.filter(x=>/Worker HTTP 403/.test(x));assert.equal(l.length,1);assert.match(l[0],/WARN NH 토큰: Worker HTTP 403 — Cloudflare Access 서비스 토큰\(NH_TOKEN_CF_CLIENT_ID\/SECRET\)·chart-viewer Service Auth 정책·Worker ALLOWED_NHTOKEN_CLIENT_ID 확인 · 자체 발급 안 함/);
  assert.equal(r.c.broker.info().tokenWorker,'403');await r.c.failBeat('NHTOKEN_FORBIDDEN');const hb=r.sb.S.beats.at(-1);assert.equal(hb.lastError,'NHTOKEN_FORBIDDEN');assert.equal(hb.tokenWorker,'403');assert.equal(hb.tokenSource,null);noSecrets(r);}});
test('1.1.0 Worker 302(리다이렉트) → NHTOKEN_REDIRECT · 자체 발급 안 함 / Worker 400 → NHTOKEN_BAD_REQUEST',async()=>{
 const r=rig({now:NIGHT,worker:{mode:'redirect'}});await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_REDIRECT');assert.equal(r.nh.st.token,0);assert.ok(r.lines.some(l=>/리다이렉트\(HTTP 302/.test(l)));
 const r2=rig({now:NIGHT,worker:{mode:400}});await assert.rejects(r2.c.tick(),e=>e.code==='NHTOKEN_BAD_REQUEST');assert.equal(r2.nh.st.token,0);});
test('1.1.0 Worker 503 token_cooldown → retry_after 뒤에만 GET · 자체 발급 금지(장 밖이어도)',async()=>{const r=rig({now:NIGHT,worker:{mode:'cooldown',cooldownSec:420}});
 let err;await assert.rejects(r.c.tick(),e=>{err=e;return e.code==='NHTOKEN_COOLDOWN';});assert.equal(err.retryAfterMs,420000);assert.equal(backoffFor('NHTOKEN_COOLDOWN',1,err.retryAfterMs),420000);
 assert.equal(r.w.st.gets,1);r.w.st.mode='ok';r.adv(60000);await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_COOLDOWN');assert.equal(r.w.st.gets,1,'쿨다운 중 GET 안 함');
 r.adv(361000);await r.c.tick();assert.equal(r.w.st.gets,2);assert.equal(r.nh.st.token,0,'자체 발급 0');assert.ok(r.sb.S.snaps.get('2026-12-28'));});
test('1.1.0 Worker 503 rate·probe·token_busy → 1분 뒤 GET · 자체 발급 안 함',async()=>{for(const m of ['rate','probe','token_busy']){const r=rig({now:NIGHT,worker:{mode:m}});
 let err;await assert.rejects(r.c.tick(),e=>{err=e;return e.code==='NHTOKEN_BUSY';});assert.equal(err.retryAfterMs,60000);assert.equal(r.nh.st.token,0,m);
 r.adv(30000);await assert.rejects(r.c.tick());assert.equal(r.w.st.gets,1,m+' 1분 안 GET 안 함');r.w.st.mode='ok';r.adv(31000);await r.c.tick();assert.equal(r.w.st.gets,2);assert.equal(r.nh.st.token,0);}});
test('1.1.0 장중 Worker 연결 실패·타임아웃·5xx → 자체 발급 0회(회차 건너뜀)',async()=>{for(const m of ['net','timeout',500,502]){const r=rig({worker:{mode:m}});
 for(let i=0;i<5;i++){await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_UNREACHABLE'&&/장중\(평일 08:20–16:00 KST\)이라 자체 발급 안 함/.test(e.detail));r.adv(60000);}
 assert.equal(r.nh.st.token,0,String(m));assert.equal(r.w.st.gets,5);}});
test('1.1.0 장 밖 Worker 연결 실패 → 예비 자체 발급(10분 1번) · 자체 토큰엔 invalid 안 부름 · Worker 돌아오면 자체 토큰 버림',async()=>{
 const r=rig({now:NIGHT,worker:{mode:'net'}});await r.c.tick();assert.equal(r.nh.st.token,1,'자체 발급 1');assert.ok(r.sb.S.snaps.get('2026-12-28'));
 assert.equal(r.sb.S.beats.at(-1).tokenSource,'self');assert.equal(r.sb.S.beats.at(-1).tokens,1);assert.equal(JSON.parse(fs.readFileSync(path.join(r.dir,'token.json'),'utf8')).source,'self');
 assert.ok(r.lines.some(l=>/Worker 연결 실패 → 예비로 자체 발급\(source=self · 장 밖만 · 10분에 1번 · Worker 에 알리지 않음\)/.test(l)));
 r.adv(60000);await r.c.tick();assert.equal(r.w.st.gets,2,'자체 토큰 보유 중엔 매 회차 Worker GET 먼저');assert.equal(r.nh.st.token,1,'자체 토큰 재사용');
 /* 자체 토큰이 무효(Worker 가 발급했다 치고) → invalid 안 부름, Worker GET(실패), 10분 안이라 자체 발급 안 함 */
 r.nh.st.issued=[];r.adv(60000);await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_UNREACHABLE'&&/10분에 1번/.test(e.detail));assert.equal(r.w.st.invalids.length,0);assert.equal(r.nh.st.token,1);
 r.adv(10*60000);await r.c.tick();assert.equal(r.nh.st.token,2,'10분 지나 자체 발급 1번 더');assert.equal(r.w.st.invalids.length,0);
 r.w.st.mode='ok';r.adv(60000);await r.c.tick();assert.equal(r.c.broker.cur.source,'worker');assert.equal(r.nh.st.token,2);assert.ok(r.lines.some(l=>/Worker 200 → 자체 토큰 버리고 Worker 토큰 사용/.test(l)));
 assert.equal(r.sb.S.beats.at(-1).tokenSource,'worker');noSecrets(r);});
test('1.1.0 장 밖 Worker 5xx(알려진 503 아님) → 예비 자체 발급 / 주말도 장 밖',async()=>{for(const [now,m] of [[NIGHT,500],[NIGHT,502],[SUN,'timeout']]){const r=rig({now,worker:{mode:m}});await r.c.tick();assert.equal(r.nh.st.token,1,String(m));}});
test('1.1.0 08:20 전에 들고 있던 자체 토큰은 버리고 Worker GET · 그 뒤 장중엔 자체 발급 안 함',async()=>{const r=rig({now:K('2026-12-29','08:00'),worker:{mode:'net'}});
 await r.c.tick();assert.equal(r.nh.st.token,1);r.adv(20*60000);await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_UNREACHABLE');assert.equal(r.nh.st.token,1,'장중 자체 발급 0');
 assert.ok(r.lines.some(l=>/장 전\(평일 08:20–16:00 KST\) 자체 토큰 버림/.test(l)));assert.ok(!fs.existsSync(path.join(r.dir,'token.json')),'캐시도 지움');
 r.w.st.mode='ok';r.adv(60000);await r.c.tick();assert.equal(r.c.broker.cur.source,'worker');});
test('1.1.0 장중 재시작 · Worker 닿지 않음 · 캐시된 Worker 토큰 → 발급 없이 그 토큰 사용',async()=>{const d=tmp();const a=rig({dir:d});await a.c.tick();
 a.w.st.mode='net';const b=rig({dir:d,nh:a.nh,w:a.w,now:a.now()+600e3});await b.c.tick();assert.equal(a.nh.st.token,0);assert.equal(a.nh.st.minted,1);assert.equal(b.c.broker.cur.source,'worker');
 assert.ok(b.lines.some(l=>/Worker 연결 실패 · 갖고 있는 토큰\(worker\) 계속 사용/.test(l)));});
test('1.1.0 still_valid → 이번 회차만 오류 · 다음 회차 같은 토큰 · invalid 다시 안 부름',async()=>{const r=rig({fail:{flaky401:2},worker:{invalid:'still'}});
 await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_STILL_VALID');assert.equal(r.w.st.invalids.length,1);
 r.adv(61000);await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_STILL_VALID');assert.equal(r.w.st.invalids.length,1,'같은 토큰 다시 안 알림');
 r.adv(61000);await r.c.tick();assert.equal(r.w.st.invalids.length,1);assert.equal(r.nh.st.minted,1,'토큰 그대로');assert.equal(r.w.st.gets,1);assert.ok(r.sb.S.snaps.get('2026-12-28'));
 assert.ok(r.lines.some(l=>/아직 유효\(still_valid\)/.test(l)));});
test('1.1.0 invalid 응답: renewed:false(이미 다른 토큰) → 그 토큰으로 1번 다시 / 503 token_cooldown → 자체 발급 금지 · 대기',async()=>{
 const r=rig();await r.c.balance();r.nh.mint();/* Worker 가 다른 곳 때문에 이미 바꿔 둔 상태 */
 const other=r.nh.st.all.at(-1);r.w.st.stored={token:other,issued_at:new Date(r.now()).toISOString(),expires_at:new Date(r.now()+86400e3).toISOString()};
 r.nh.st.auth401=1;await r.c.tick();assert.equal(r.w.st.invalids.length,1);assert.equal(r.nh.st.minted,2);assert.equal(r.c.broker.cur.token,other);assert.ok(r.lines.some(l=>/이미 다른 토큰\(renewed:false\)/.test(l)));
 const r2=rig({now:NIGHT,fail:{auth401:1},worker:{invalid:'cooldown',cooldownSec:300}});let err;await assert.rejects(r2.c.tick(),e=>{err=e;return e.code==='NHTOKEN_COOLDOWN';});assert.equal(err.retryAfterMs,300000);
 r2.adv(60000);await assert.rejects(r2.c.tick(),e=>e.code==='NHTOKEN_COOLDOWN');assert.equal(r2.nh.st.token,0,'쿨다운이면 장 밖이어도 자체 발급 안 함');assert.equal(r2.w.st.gets,1);
 r2.adv(241000);await r2.c.tick();assert.equal(r2.w.st.gets,2);assert.equal(r2.nh.st.token,0);});
test('1.1.0 invalid 는 401·IGW40043 에만: 400 IGW00001·429 에는 안 부름',async()=>{const r=rig({fail:{badTok400:1}});await assert.rejects(r.c.tick(),e=>e.code==='NAMUH_AUTH_ERROR'&&/Worker 에 알리지 않음/.test(e.message));assert.equal(r.w.st.invalids.length,0);
 r.adv(60000);await r.c.tick();assert.equal(r.w.st.invalids.length,0);assert.equal(r.w.st.gets,1);
 const r2=rig({fail:{rate429:3}});await r2.c.tick();assert.equal(r2.w.st.invalids.length,0);assert.equal(r2.w.st.gets,1);});
test('1.1.0 만료 5분 전에만 다시 GET(매 조회마다 GET 안 함 · 곧 만료 토큰을 또 주면 1분에 1번까지)',async()=>{const r=rig({worker:{ttlMs:60*60000}});await r.c.tick();assert.equal(r.w.st.gets,1);
 const exp=r.c.broker.cur.expiresAt;let n=0;while(r.now()+90000<exp-5*60000){r.adv(60000);await r.c.tick();n++;}assert.ok(n>=45);assert.equal(r.w.st.gets,1,n+'회차 동안 GET 1번');
 r.set(exp-5*60000+1000);await r.c.tick();assert.equal(r.w.st.gets,2,'만료 5분 전 다시 GET(목 Worker 는 같은 토큰)');
 r.adv(30000);await r.c.tick();assert.equal(r.w.st.gets,2,'1분 안 또 GET 안 함');r.adv(31000);await r.c.tick();assert.equal(r.w.st.gets,3);assert.equal(r.nh.st.token,0);
 r.adv(5*60000);await r.c.tick();assert.ok(r.w.st.gets<=5);assert.ok(r.c.broker.cur.expiresAt>r.now()+50*60000,'만료 뒤 Worker 새 토큰 '+[(r.c.broker.cur.expiresAt-r.now())/1000,r.w.st.gets,r.nh.st.minted]);assert.equal(r.nh.st.token,0);});
test('1.1.0 로그·하트비트·스냅샷에 토큰·해시·CF 비밀 없음(여러 흐름) · 로거가 64자 hex·JWT 가림',async()=>{
 const r=rig({fail:{tok400:1,auth401:0}});await r.c.tick();r.adv(61000);r.nh.st.auth401=1;await r.c.tick();noSecrets(r);
 const r2=rig({now:NIGHT,worker:{mode:'net'}});await r2.c.tick();r2.w.st.mode='ok';r2.adv(60000);await r2.c.tick();noSecrets(r2,(await r2.c.diag()).join('\n'));
 const out=[];const log=makeLogger(ENV(tmp()),l=>out.push(l));const h=sha256('x');log('INFO',`h=${h} jwt=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghij cf=${CF_SECRET}`);
 assert.ok(!out[0].includes(h)&&!out[0].includes('eyJhbGci')&&!out[0].includes(CF_SECRET),out[0]);});
test('1.1.0 NH_TOKEN_URL 비었음(또는 CF 값 비었음·여기에_붙여넣기) → 설정 필요: 나무·Worker 호출 0 · 30분마다 경고·상태 보고',async()=>{
 for(const env of [{NH_TOKEN_URL:''},{NH_TOKEN_CF_CLIENT_ID:'여기에_붙여넣기'},{NH_TOKEN_CF_CLIENT_SECRET:''}]){for(const now of [MKT,NIGHT]){const r=rig({now,env});
  const o=await r.c.tick();assert.equal(o.idle,true);r.adv(60000);await r.c.tick();
  assert.equal(r.nh.st.calls.length,0,'나무 호출 0');assert.equal(r.nh.st.token,0);assert.equal(r.w.st.gets,0);
  const w=r.lines.filter(l=>/설정 필요/.test(l));assert.equal(w.length,1);assert.match(w[0],/WARN 설정 필요: \.env (NH_TOKEN_URL|NH_TOKEN_CF_CLIENT_ID|NH_TOKEN_CF_CLIENT_SECRET) 비어 있음 → 나무 조회·토큰 발급 안 함\(장중·장 밖 모두\)/);
  assert.equal(r.sb.S.beats.length,1);assert.equal(r.sb.S.beats[0].lastError,'NH_TOKEN_CONFIG_MISSING');
  r.adv(30*60000);await r.c.tick();assert.equal(r.lines.filter(l=>/설정 필요/.test(l)).length,2);assert.equal(r.sb.S.beats.length,2);
  const d=(await r.c.diag()).join('\n');assert.match(d,/NH 토큰 설정 필요 · \.env .* 비어 있음 → 나무 조회 안 함/);assert.equal(r.nh.st.calls.length,0);
  await assert.rejects(r.c.backfill('2026-12-21','2026-12-22'),/NH_TOKEN_CONFIG_MISSING/);}}
 assert.throws(()=>loadConfig({...ENV(tmp()),NH_TOKEN_URL:'http://cv.example.test/api/kr/nhtoken'}),/CONFIG_NH_TOKEN_URL/);
 assert.throws(()=>loadConfig({...ENV(tmp()),NH_TOKEN_URL:'https://cv.example.test/other'}),/CONFIG_NH_TOKEN_URL/);
 assert.throws(()=>loadConfig({...ENV(tmp()),NH_TOKEN_CF_CLIENT_SECRET:'a b'}),/CONFIG_NH_TOKEN_CF/);
 assert.equal(loadConfig({...ENV(tmp()),NH_TOKEN_URL:WURL+'/'}).tokenUrl,WURL);assert.equal(loadConfig(ENV(tmp())).tokenReady,true);});
test('1.1.0 --diag: Worker 토큰 사용 · 출처·Worker 상태만 표시 · 장중 Worker 실패면 자체 발급 안 함',async()=>{
 const r=rig({env:{NAMUH_ACCOUNT:'39'},fail:{acct:A39,accounts:[{acct_no:A39,acct_type:'01'}]}});const out=(await r.c.diag()).join('\n');
 assert.match(out,/NH 토큰 출처 worker · Worker HTTP 200\n/);assert.match(out,/NH 토큰 출처 worker · 자체 발급 0번 · 요청 \d+건$/);assert.equal(r.nh.st.token,0);noSecrets(r,out);
 const r2=rig({worker:{mode:403}});const o2=(await r2.c.diag()).join('\n');assert.match(o2,/NH 토큰 실패 · NHTOKEN_FORBIDDEN · Worker HTTP 403/);assert.equal(r2.nh.st.calls.length,0);
 const r3=rig({worker:{mode:'net'}});const o3=(await r3.c.diag()).join('\n');assert.match(o3,/NH 토큰 실패 · NHTOKEN_UNREACHABLE · Worker HTTP net · Worker 연결 실패 · 장중/);assert.equal(r3.nh.st.token,0);
 const r4=rig({now:NIGHT,worker:{mode:'net'}});const o4=(await r4.c.diag()).join('\n');assert.match(o4,/NH 토큰 출처 self · Worker HTTP net/);assert.equal(r4.nh.st.token,1);});
test('1.1.0 백필: Worker 403 이면 바로 중단(자체 발급 없음)',async()=>{const r=rig({now:K('2026-12-30','22:00'),worker:{mode:403}});await assert.rejects(r.c.backfill('2026-12-28','2026-12-29',{delayMs:10}),e=>e.code==='NHTOKEN_FORBIDDEN');assert.equal(r.nh.st.token,0);});
test('1.1.0 소스: nhtoken.mjs 에 주문 경로·나무 주소 없음(나무는 issuer 로만)',()=>{const src=fs.readFileSync(new URL('../src/nhtoken.mjs',import.meta.url),'utf8');
 assert.ok(!/cashBuy|cashSell|creditBuy|creditSell|shortSell|reservedOrder|\/order\/v1\/|nhplug/.test(src.replace(/\/\/.*$/mg,'')));});

/* ================= 1.1.1: Worker 403·400 응답 본문·cf-ray 한 줄 · 403 고정 5분 재시도 ================= */
test('1.1.1 NHTOKEN_FORBIDDEN 재시도 = 고정 5분(실패 횟수와 무관) · 다른 코드 백오프는 그대로',()=>{
 for(let f=1;f<=12;f++)assert.equal(backoffFor('NHTOKEN_FORBIDDEN',f),5*60000,'f='+f);
 assert.equal(backoffFor('NHTOKEN_REDIRECT',3),20*60000);assert.equal(backoffFor('NHTOKEN_BAD_REQUEST',2),20*60000);assert.equal(backoffFor('NAMUH_AUTH_ERROR',1),30*60000);});
test('1.1.1 bodyHint: 개행·제어문자 제거 · 32자+ 영숫자 덩어리 가림 · 앞 100자 · 빈 본문 / rayOf 모양 검사',()=>{
 assert.equal(bodyHint('{"error":"forbidden"}\n'),'{"error":"forbidden"}');assert.equal(bodyHint(''),'(빈 본문)');assert.equal(bodyHint(null),'(빈 본문)');
 const tok='A'.repeat(20)+'b9'.repeat(10);const h=bodyHint(`line1\r\nline2\t${tok} x ${'c'.repeat(31)}`);assert.equal(h,`line1 line2 [가림] x ${'c'.repeat(31)}`);
 assert.equal(bodyHint('가'.repeat(150)).length,100);assert.ok(!bodyHint(`${'z'.repeat(90)} ${'q'.repeat(40)}`).includes('qqqq'),'100자 경계에 걸친 토큰도 앞부분이 안 남음');
 assert.equal(rayOf('8f2c1a0b3d4e5f60-ICN'),'8f2c1a0b3d4e5f60-ICN');assert.equal(rayOf(['abc-NRT']),'abc-NRT');assert.equal(rayOf('x y'),null);assert.equal(rayOf('a\nb'),null);assert.equal(rayOf(undefined),null);});
test('1.1.1 Worker GET 403 → 로그 한 줄에 응답 본문 앞 100자(개행 제거·토큰·비밀·해시 가림)·cf-ray · 반복 회차에도 1줄 · 5분 뒤 다시',async()=>{
 const leak='wtok9_'+'w'.repeat(40),h=sha256('anything');
 const body=`<html>\n<title>Forbidden</title>\nAccess denied ${leak} id=${CF_ID} s=${CF_SECRET} h=${h}\n`+'x '.repeat(80);
 const r=rig({now:NIGHT,worker:{mode:403,body403:body}});
 await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_FORBIDDEN');r.adv(5*60000);await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_FORBIDDEN');
 const l=r.lines.filter(x=>/Worker HTTP 403/.test(x));assert.equal(l.length,1);
 const m=l[0].match(/ · 응답 본문: (.*) · cf-ray: (\S+)$/);assert.ok(m,l[0]);assert.ok(m[1].length<=100,m[1]);assert.equal(m[2],'8f2c1a0b3d4e5f60-ICN');
 assert.match(m[1],/^<html> <title>Forbidden<\/title> Access denied \[가림\] id=/);
 for(const x of [leak,CF_SECRET,CF_ID,h,'wwwwwwww'])assert.ok(!l[0].includes(x),x);assert.equal(r.nh.st.token,0,'자체 발급 0');noSecrets(r);
 const r2=rig({now:NIGHT,worker:{mode:403,ray:null}});await assert.rejects(r2.c.tick());assert.match(r2.lines.find(x=>/Worker HTTP 403/.test(x)),/ · 응답 본문: \{"error":"forbidden"\} · cf-ray: 없음$/);});
test('1.1.1 Worker GET 400 · invalid POST 403/400 → 같은 한 줄(본문 100자·cf-ray) · 자체 발급 안 함',async()=>{
 const r=rig({now:NIGHT,worker:{mode:400,body400:'{"error":"bad_request","detail":"missing\nheader"}'}});await assert.rejects(r.c.tick(),e=>e.code==='NHTOKEN_BAD_REQUEST');
 assert.ok(r.lines.some(x=>/WARN NH 토큰: Worker get HTTP 400 — 요청 형식 오류\(수집기 버그\) · 자체 발급 안 함 · 응답 본문: \{"error":"bad_request","detail":"missing header"\} · cf-ray: 8f2c1a0b3d4e5f60-ICN$/.test(x)),r.lines.join('\n'));
 for(const inv of [403,400]){const ri=rig({fail:{auth401:1},worker:{invalid:inv}});await assert.rejects(ri.c.tick(),e=>e.code===(inv===403?'NHTOKEN_FORBIDDEN':'NHTOKEN_BAD_REQUEST'));
  const l=ri.lines.filter(x=>/NH 토큰 무효 알림: Worker/.test(x));assert.equal(l.length,1,ri.lines.join('\n'));assert.match(l[0],new RegExp(`HTTP ${inv} .* · 응답 본문: \\{"error":"${inv===403?'forbidden':'bad_request'}"\\} · cf-ray: 8f2c1a0b3d4e5f60-ICN$`));
  assert.equal(ri.nh.st.token,0);noSecrets(ri);}});

/* ================= 1.1.1: 주식 평가액은 있는데 보유 0(12/30 12:03 실제 로그) — 진단 칸 · WARN ================= */
const BR0=[{iem_nm:'삼성전자',iem_cd:'A005930',tp_cd_nm:'현금',itg_bnc_qty:0,ny_stl_qty:10,rsdl_qty:0,phs_pr:78300,now_pr:78300,eal_amt:783000,eal_pls_amt:0,pft_rt:0,lon_byn_dt:'',wtm_rt:'100'}];
test('1.1.1 수집: Output_1 행이 있는데 보유 0 · tot_eal_amt>0 → WARN 한 줄(30분에 1번) · 이유 개수 · 계좌번호·종목 없음',async()=>{
 const r=rig({fail:{balRows:BR0}});const o=await r.c.tick();assert.equal(o.positions,0);
 const w=()=>r.lines.filter(l=>/잔고 행 \d+개인데 보유 0/.test(l));assert.equal(w().length,1);
 assert.match(w()[0],/WARN 잔고 행 1개인데 보유 0 — --diag 로 칸 확인 \(주식 평가 205,000원 · 종목코드 못 읽음 0 · 잔량·통합잔고수량 0\/없음 1 · 그중 평가액 있음 1\)$/);
 assert.ok(!w()[0].includes('005930')&&!w()[0].includes('삼성')&&!w()[0].includes(ACCT));
 r.adv(10*60000);await r.c.tick();assert.equal(w().length,1,'30분 안엔 다시 안 씀');r.adv(21*60000);await r.c.tick();assert.equal(w().length,2,'30분 지나면 1줄 더');
 const r2=rig({fail:{balRows:[{...BR0[0],iem_cd:'KR7005930003',itg_bnc_qty:10}]}});await r2.c.tick();assert.ok(r2.lines.some(l=>/종목코드 못 읽음 1 · 잔량·통합잔고수량 0\/없음 0 · 그중 평가액 있음 0/.test(l)));
 const r3=rig();await r3.c.tick();assert.equal(r3.lines.filter(l=>/보유 0 —/.test(l)).length,0,'보유 있으면 안 씀');
 const r4=rig({fail:{emptyBalance:true}});await r4.c.tick();assert.equal(r4.lines.filter(l=>/보유 0 —/.test(l)).length,0,'주식 평가 0 이면 안 씀');noSecrets(r);});
test('1.1.1 --diag 잔고조회: Output_1 행#n 칸 이름 목록 · qty/amt/pr 숫자 칸만 이름=값 · 종목코드는 모양만 · 종목명·계좌·코드 칸 없음',async()=>{
 const rows=[...BR0,{iem_nm:'카카오',iem_cd:'KR7035720002',itg_bnc_qty:'',bnc_qty:3,ord_psb_qty:3,act_no:ACCT,acct_amt:ACCT,phs_pr:40000}];
 const r=rig({fail:{balRows:rows}});const out=(await r.c.diag()).join('\n');
 assert.match(out,/  행#1 칸 13개: iem_nm,iem_cd,tp_cd_nm,itg_bnc_qty,ny_stl_qty,rsdl_qty,phs_pr,now_pr,eal_amt,eal_pls_amt,pft_rt,lon_byn_dt,wtm_rt · 종목코드 모양 X999999 \(읽음\)\n/);
 assert.match(out,/  행#1  itg_bnc_qty=0  ny_stl_qty=10  rsdl_qty=0  phs_pr=78300  now_pr=78300  eal_amt=783000\n  행#1  eal_pls_amt=0\n/);
 assert.match(out,/  행#2 칸 8개: iem_nm,iem_cd,itg_bnc_qty,bnc_qty,ord_psb_qty,act_no,acct_amt,phs_pr · 종목코드 모양 XX9999999999 \(못 읽음\)\n  행#2  bnc_qty=3  ord_psb_qty=3  phs_pr=40000\n/);
 for(const x of ['삼성','카카오','005930','035720',ACCT,'tp_cd_nm=','pft_rt=','wtm_rt='])assert.ok(!out.includes(x),x);noSecrets(r,out);});
test('1.1.1→1.1.2 normalizeBalance: 잔량·통합잔고수량 0 이면 빠짐(bnc_qty 같은 보조 칸 추측 안 함) · 빠진 이유 개수',()=>{
 const b=normalizeBalance({tot_eal_amt:783000},[...BR0,{iem_cd:'KR7005930003',itg_bnc_qty:5},{iem_cd:'035720',itg_bnc_qty:'',bnc_qty:3}],new Map());
 assert.equal(b.positions.length,0);assert.deepEqual(b.skip,{code:1,qty:2,valNoQty:1});assert.equal(b.rows,3);});

/* ================= 1.1.2: 당일 매수 보유(미결제) — 12/30 12:41 실제 --diag 3행 그대로 ================= */
const D1230=[
 {iem_nm:'가종목',iem_cd:'111111',tp_cd_nm:'현금',itg_bnc_qty:0,ny_stl_qty:200,rsdl_qty:0,phs_pr:30743,now_pr:30050,eal_amt:0,eal_pls_amt:0,sll_amt:30350,sll_pls_amt:-78749,pft_rt:0,lon_byn_dt:'',xrn_dt:'',wtm_rt:0,lon_bnc_amt:0}, // 오늘 사서 다 판 종목
 {iem_nm:'',iem_cd:'',tp_cd_nm:'',itg_bnc_qty:0,ny_stl_qty:-200,rsdl_qty:0,phs_pr:0,now_pr:0,eal_amt:0,eal_pls_amt:0,sll_amt:0,sll_pls_amt:0,pft_rt:0,lon_byn_dt:'',xrn_dt:'',wtm_rt:0,lon_bnc_amt:0}, // 미결제 조정행
 {iem_nm:'나종목',iem_cd:'222222',tp_cd_nm:'현금',itg_bnc_qty:0,ny_stl_qty:100,rsdl_qty:100,phs_pr:77700,now_pr:78200,eal_amt:7820000,eal_pls_amt:50000,sll_amt:0,sll_pls_amt:0,pft_rt:0.64,lon_byn_dt:'',xrn_dt:'',wtm_rt:100,lon_bnc_amt:0}]; // 오늘 사서 보유(미결제)
test('1.1.2 normalizeBalance: 실제 3행 → 보유 1개(잔량 rsdl_qty 100 · 평균 77700 · 평가 7,820,000 · 손익 50,000) · 다 판 종목·조정행 제외',()=>{
 const b=normalizeBalance({tot_eal_amt:7820000},D1230,new Map());
 assert.equal(b.positions.length,1);const p=b.positions[0];
 assert.deepEqual({s:p.symbol,q:p.quantity,a:p.averagePrice,c:p.currentPrice,v:p.reportedValue,l:p.reportedPnl,n:p.name},{s:'222222',q:'100',a:'77700',c:'78200',v:'7820000',l:'50000',n:'나종목'});
 assert.deepEqual(b.skip,{code:1,qty:1,valNoQty:0});
 const sum=b.positions.reduce((t,x)=>t+Number(x.reportedValue),0);assert.equal(sum,7820000,'요약 tot_eal_amt 와 같음');});
test('1.1.2 normalizeBalance 회귀: 결제된 보유(itg_bnc_qty>0, rsdl_qty 같거나 없음) 그대로 · 같은 종목 합산 · rsdl 우선',()=>{
 const one=r=>normalizeBalance({},[r],new Map()).positions;
 assert.equal(one({iem_cd:'035720',itg_bnc_qty:5,phs_pr:40000,eal_amt:205000})[0].quantity,'5','rsdl 없음');
 assert.equal(one({iem_cd:'035720',itg_bnc_qty:5,rsdl_qty:5,phs_pr:40000})[0].quantity,'5','같음');
 assert.equal(one({iem_cd:'035720',itg_bnc_qty:5,rsdl_qty:0,phs_pr:40000})[0].quantity,'5','rsdl 0 → itg');
 assert.equal(one({iem_cd:'035720',itg_bnc_qty:5,rsdl_qty:'',phs_pr:40000})[0].quantity,'5','rsdl 빈칸 → itg');
 assert.equal(one({iem_cd:'035720',itg_bnc_qty:10,rsdl_qty:7,phs_pr:40000})[0].quantity,'7','오늘 일부 매도 → 잔량');
 assert.equal(one({iem_cd:'035720',itg_bnc_qty:0,rsdl_qty:-3,ny_stl_qty:3}).length,0,'음수·미결제만 → 제외');
 const m=normalizeBalance({},[{iem_cd:'035720',tp_cd_nm:'현금',itg_bnc_qty:10,rsdl_qty:10,phs_pr:40000,eal_amt:410000,eal_pls_amt:10000},{iem_cd:'035720',tp_cd_nm:'신용',itg_bnc_qty:0,rsdl_qty:10,phs_pr:42000,eal_amt:410000,eal_pls_amt:-10000}],new Map()).positions;
 assert.equal(m.length,1);assert.deepEqual([m[0].quantity,m[0].averagePrice,m[0].reportedValue,m[0].reportedPnl],['20','41000','820000','0']);});
test('1.1.2 수집: 실제 3행 → 보유 1종목(tick.positions=1 → 로그 \'보유 1종목\') · 1.1.1 보유 0 WARN 안 뜸 · 스냅샷 positions 1개',async()=>{
 const r=rig({fail:{balRows:D1230}});const o=await r.c.tick();assert.equal(o.positions,1);
 assert.equal(r.lines.filter(l=>/보유 0 —/.test(l)).length,0);const sn=r.sb.S.snaps.get('2026-12-28');assert.ok(sn);assert.equal(sn.positions.length,1);
 assert.deepEqual([sn.positions[0].symbol,sn.positions[0].quantity,sn.positions[0].averagePrice],['222222','100','77700']);noSecrets(r);});

/* ================= 1.1.3: 스톱지정가(호가유형 16) 매도 → 주문 행 stopPrice(앱 v169·v172 최초 손절 경로) ================= */
const O=(no,o)=>({itg_orr_no:no,orr_mkt_cd_nm:'거래소',org_itg_orr_no:0,iem_cd:'222222',iem_nm:'나종목',sby_dit_cd_nm:'현금매도',cfd_lon_cd:'00',nmn_pr_tp_cd_nm:'보통가',orr_cnd_dit_cd_nm:'없음',orr_qty:100,orr_pr:0,tot_cns_qty:0,cns_avg_uit_pr:0,cns_amt:0,cns_cnt:0,ny_cns_qty:0,can_qty:0,orr_mdi:'MTS',orr_rjt_rsn_cd_nm:'',rmt_mkt_cd:'KRX',sor_mkt_sli_yn:'N',...o});
const S1230=[
 O(201,{sby_dit_cd_nm:'현금매수',orr_pr:77700,tot_cns_qty:100,cns_avg_uit_pr:77700,cns_amt:7770000,cns_cnt:1}),            // 오늘 매수 체결
 O(202,{nmn_pr_tp_cd_nm:'스톱지정가',orr_pr:77200,ny_cns_qty:100}),                                                       // 스톱지정가 매도 미체결 ← 이것
 O(203,{orr_pr:79000,ny_cns_qty:100}),                                                                                      // 일반 지정가 매도 미체결(안 더함)
 O(204,{nmn_pr_tp_cd_nm:'스톱지정가',orr_qty:50,orr_pr:76000,can_qty:50}),                                                 // 스톱 취소(안 더함)
 O(206,{iem_cd:'035720',iem_nm:'카카오',orr_mkt_cd_nm:'코스닥',nmn_pr_tp_cd_nm:'스톱지정가',orr_qty:5,orr_pr:39000,tot_cns_qty:5,cns_avg_uit_pr:39000,cns_amt:195000,cns_cnt:1})]; // 발동·체결된 스톱
const R1230=(o={})=>rig({now:K('2026-12-30','13:30'),...o,fail:{balRows:D1230,orders:{'20261230':o.rows||S1230}, ...(o.fail||{})}});
test('1.1.3 normalizeOrder: 스톱지정가 → stopPrice(orr_pr, 출처 orr_pr) · 정지조건가 칸이 오면 그 값 우선 · 취소·거부·일반 지정가엔 없음',()=>{const N=new Map();
 const a=normalizeOrder(S1230[1],'2026-12-30',N);
 assert.deepEqual([a.side,a.status,a.remaining,a.reportedQuantity,a.reportedPrice,a.orderType,a.stopKind,a.stopPrice,a.stopPriceSource,a.limitPrice],['매도','미체결','100','0',null,'스톱지정가','stop_limit','77200','orr_pr','77200']);
 const b=normalizeOrder({...S1230[1],sop_cnd_pr:'77,500.000'},'2026-12-30',N);assert.deepEqual([b.stopPrice,b.stopPriceSource,b.limitPrice],['77500','sop_cnd_pr','77200']);
 const b0=normalizeOrder({...S1230[1],sop_cnd_pr:0},'2026-12-30',N);assert.deepEqual([b0.stopPrice,b0.stopPriceSource],['77200','orr_pr'],'정지조건가 0 → 주문가격');
 for(const r of [S1230[0],S1230[2],S1230[3],{...S1230[1],orr_rjt_rsn_cd_nm:'잔고부족'}]){const x=normalizeOrder(r,'2026-12-30',N);assert.ok(!('stopPrice' in x),r.itg_orr_no+' '+x.status);}
 assert.equal(normalizeOrder(S1230[4],'2026-12-30',N).stopPrice,'39000','발동·체결된 스톱도 표시(앱은 첫 STOP 만 씀)');});
test('1.1.3 수집: 체결(1) + 전체(0) 조회 → 미체결 스톱지정가 매도만 더함(일반 지정가·취소 안 더함) · stopPrice 77200 · 경고 1줄 · 로그 \'스톱 1\' · 앱 검증 칸 그대로',async()=>{
 const r=R1230();const o=await r.c.tick();const sn=r.sb.S.snaps.get('2026-12-30');assert.ok(sn);
 assert.deepEqual(r.nh.st.oce.slice(0,4),['1','1','0','0'],'체결 2쪽 + 전체 2쪽(cts)');
 assert.deepEqual(sn.orders.map(x=>x.orderId).sort(),['0000000201','0000000202','0000000206']);
 const st=sn.orders.find(x=>x.orderId==='0000000202');assert.deepEqual([st.symbol,st.side,st.status,st.remaining,st.stopPrice,st.stopPriceSource,st.reportedQuantity],['222222','매도','미체결','100','77200','orr_pr','0']);
 assert.ok(!('stopPrice' in sn.orders.find(x=>x.orderId==='0000000201')));
 assert.ok(sn.warnings.some(w=>/스톱지정가 가격은 나무 주문가격\(지정가\)/.test(w)));
 assert.equal(o.stops,1);assert.equal(o.orders,3);assert.match(fs.readFileSync(new URL('../src/collector.mjs',import.meta.url),'utf8'),/주문 \$\{r\.orders\}\$\{r\.stops\?' · 스톱 '\+r\.stops:''\}/,'main 로그 줄에 스톱 n');
 /* 앱(kiwoom validate) 조건: key 중복 없음·orderDate 같음·매수/매도·reportedQuantity 0 이면 가격 null 허용 */
 const keys=new Set(sn.orders.map(x=>x.key));assert.equal(keys.size,sn.orders.length);for(const x of sn.orders){assert.equal(x.orderDate,'2026-12-30');assert.ok(['매수','매도'].includes(x.side));assert.ok(Number(x.reportedQuantity)===0||Number(x.reportedPrice)>0);}
 noSecrets(r);});
test('1.1.3 같은 값이면 다시 안 보냄 · 스톱 가격 바뀌면(정정) 바로 전송',async()=>{const rows=S1230.map(x=>({...x}));const r=R1230({rows});await r.c.tick();const n=r.sb.S.pushes;
 r.adv(60000);await r.c.tick();assert.equal(r.sb.S.pushes,n,'변경 없음');rows[1].orr_pr=77100;r.adv(60000);const o=await r.c.tick();assert.equal(o.changed,1);assert.equal(r.sb.S.snaps.get('2026-12-30').orders.find(x=>x.orderId==='0000000202').stopPrice,'77100');});
test('1.1.3 전체(0) 조회 실패 → WARN 1줄 · 체결 스냅샷은 그대로 전송 · NH_STOPS_DISABLED=1 이면 전체 조회 안 함',async()=>{
 const r=R1230({fail:{oceFail:['0']}});const o=await r.c.tick();assert.equal(o.orders,2);assert.equal(o.stops,0);assert.ok(r.sb.S.snaps.get('2026-12-30'));
 assert.equal(r.lines.filter(l=>/WARN 주문 전체\(스톱지정가\) 조회 실패 · NAMUH_API_ERROR · 체결 수집은 계속/.test(l)).length,1);r.adv(60000);await r.c.tick();assert.equal(r.lines.filter(l=>/스톱지정가\) 조회 실패/.test(l)).length,1,'같은 이유 반복 안 씀');
 const r2=R1230({env:{NH_STOPS_DISABLED:'1'}});const o2=await r2.c.tick();assert.ok(!r2.nh.st.oce.includes('0'));assert.equal(o2.stops,0);assert.equal(o2.orders,2);});
test('1.1.3 기존 픽스처(12/28 체결만) 회귀: 주문 3개 그대로 · stopPrice 없음 · 스톱 경고 없음',async()=>{const r=rig();await r.c.tick();const sn=r.sb.S.snaps.get('2026-12-28');
 assert.equal(sn.orders.length,3);assert.ok(sn.orders.every(x=>!('stopPrice' in x)));assert.ok(!sn.warnings.some(w=>/스톱/.test(w)));});
test('1.1.3 --diag 주문체결조회: 전체·체결·미체결 행 수 · 스톱 먼저 행 요약 · 정지조건가 후보·명세 밖 칸 · 종목명·주문번호·계좌 없음',async()=>{
 const rows=[...S1230.slice(0,1),{...S1230[1],sop_cnd_pr:77500,stop_efforn_gb:'1'},...S1230.slice(2)];const r=R1230({rows});const out=(await r.c.diag()).join('\n');
 assert.match(out,/\n주문체결조회 2026-12-30 \(\/krstock\/inquiry\/v1\/dailyOrderExecution\) · 전체\(0\) 5행 · 체결\(1\) 2행 · 미체결\(2\) 2행\n/);
 assert.match(out,/\n  주문#1 호가유형 스톱지정가 · 현금매도 · 주문 100주 @77200 · 미체결 100 · 취소 0 · 체결 0 · 종목코드 999999 · 주문시장 거래소\/KRX\n  주문#1  정지조건가 후보 sop_cnd_pr=77500\n  주문#1  명세 밖 칸: sop_cnd_pr,stop_efforn_gb\n/);
 assert.match(out,/\n  주문#2 호가유형 스톱지정가 · 현금매도 · 주문 50주 @76000 · 미체결 0 · 취소 50 · 체결 0 · /);
 assert.match(out,/\n  주문#4 호가유형 보통가 · 현금매수 · 주문 100주 @77700 · 미체결 0 · 취소 0 · 체결 100 · /);
 assert.match(out,/\n→ 앱으로 보낼 미체결 스톱지정가 매도 1건 · 스톱 가격 출처 sop_cnd_pr\n/);
 for(const x of ['나종목','카카오','0000000202','202 ','orr_mdi=','MTS',ACCT])assert.ok(!out.includes(x),x);noSecrets(r,out);
 const r2=R1230();const o2=(await r2.c.diag()).join('\n');assert.match(o2,/→ 앱으로 보낼 미체결 스톱지정가 매도 1건 · 스톱 가격 출처 orr_pr\(주문가격 = 지정가\)/);
 const r3=R1230({rows:[S1230[0]]});assert.match((await r3.c.diag()).join('\n'),/→ 미체결 스톱지정가 매도 없음 — 효력 발생 전 스톱 주문이 이 조회에 안 나오는 것일 수 있음/);});

/* ================= 1.1.4: 나무 호출 간격 350ms(초당 3건 아래) · 회차 시작 매분 :37초 · 거부사유 '정상' 은 거부 아님 ================= */
test('1.1.4 회차 안 연속 나무 호출 간격 ≥ 350ms(기본) · .env NH_CALL_GAP_MS 300–2000 으로 조절(범위 밖은 끝값)',async()=>{
 assert.equal(CALL_GAP_MS,350);
 for(const [v,want] of [[undefined,350],['500',500],['200',300],['5000',2000],['abc',350]]){const r=rig({env:v===undefined?{}:{NH_CALL_GAP_MS:v}});assert.equal(r.c.cfg.callGapMs,want);assert.equal(r.c.api.gapMs,want);
  const T=[];const f=r.c.api.fetcher;r.c.api.fetcher=(u,i)=>{if(String(u).startsWith('https://api.nhplug.com'))T.push(r.now());return f(u,i);};
  await r.c.tick();assert.ok(T.length>=5,'회차당 나무 호출 '+T.length);const gaps=T.slice(1).map((t,i)=>t-T[i]);assert.ok(Math.min(...gaps)>=want,'최소 간격 '+Math.min(...gaps)+' < '+want);
  /* 어느 1초 창에도 나무 호출 3건 이하(350ms 면 최대 3) */
  if(want===350)for(const t0 of T)assert.ok(T.filter(t=>t>=t0&&t<t0+1000).length<=3);}});
test('1.1.4 nextDelay: 회차 시작 = 주기 배수 + :37초(정각 피함) · 남은 시간이 주기 절반 미만이면 한 주기 뒤 · NH_TICK_OFFSET_SEC',()=>{
 const at=s=>Date.parse('2026-12-30T05:'+s+'Z');
 assert.equal(nextDelay(at('00:40'),60,37),57000);           // :40 에 끝 → 다음 :37
 assert.equal(nextDelay(at('00:37'),60,37),60000);
 assert.equal(nextDelay(at('00:10'),60,37),87000);           // 재시작 직후(:10) → :37 은 27초 뒤라 한 주기 더
 for(const s of ['00:00','00:05','00:36.900','00:59.999']){const d=nextDelay(at(s),60,37);assert.equal(new Date(at(s)+d).getUTCSeconds(),37);assert.ok(d>=30000&&d<=90000);}
 assert.equal(new Date(at('07:00')+nextDelay(at('07:00'),900,37)).toISOString().slice(11,19),'05:15:37'); // 장외 15분: :15:37
 assert.equal(new Date(at('00:00')+nextDelay(at('00:00'),60,0)).getUTCSeconds(),0);
 const r=rig({env:{NH_TICK_OFFSET_SEC:'12'}});assert.equal(r.c.cfg.tickOffsetSec,12);assert.equal(rig().c.cfg.tickOffsetSec,37);assert.equal(rig({env:{NH_TICK_OFFSET_SEC:'99'}}).c.cfg.tickOffsetSec,59);});
test('1.1.4 거부사유명 칸: 정상·없음·0·- 는 거부 아님(스톱 칸 유지) · 실제 거부 문구는 거부',()=>{const N=new Map();
 for(const v of ['','정상','정상처리','없음','0','00','-',' 정상 '])assert.equal(rejText(v),'',JSON.stringify(v));
 assert.equal(rejText('주문가능수량 부족'),'주문가능수량 부족');
 const row=o=>({itg_orr_no:'12',orr_mkt_cd_nm:'거래소',org_itg_orr_no:'0',iem_cd:'A123450',iem_nm:'삼현',sby_dit_cd_nm:'현금매도',cfd_lon_cd:'00',nmn_pr_tp_cd_nm:'스톱지정가',orr_qty:'100',orr_pr:'77200',tot_cns_qty:'0',cns_avg_uit_pr:'0',ny_cns_qty:'100',can_qty:'0',rmt_mkt_cd:'KRX',...o});
 const a=normalizeOrder(row({orr_rjt_rsn_cd_nm:'정상'}),'2026-12-30',N);assert.deepEqual([a.status,a.stopPrice,a.symbol,a.side,a.remaining,a.reportedTime],['미체결','77200','123450','매도','100',null]);
 const b=normalizeOrder(row({orr_rjt_rsn_cd_nm:'주문가능수량 부족'}),'2026-12-30',N);assert.equal(b.status,'거부 주문가능수량 부족');assert.equal(b.stopPrice,undefined);});
test('1.1.4 시작 로그·--diag 머리 줄 그대로 · 시작 줄에 매분 :37초·호출 간격',()=>{const src=fs.readFileSync(new URL('../src/collector.mjs',import.meta.url),'utf8');
 assert.match(src,/장중\(평일 07:50–20:10 KST\) \$\{c\.cfg\.sessionSec\}초\(매분 :\$\{String\(c\.cfg\.tickOffsetSec\)\.padStart\(2,'0'\)\}초\) · 나무 호출 간격 \$\{c\.cfg\.callGapMs\}ms/);
 assert.match(src,/let wait=nextDelay\(Date\.now\(\),c\.interval\(phase\(Date\.now\(\)\)\),c\.cfg\.tickOffsetSec\)/);});
/* ================= 1.1.5: 그날 본 스톱은 장 마감 뒤 나무 조회에서 사라지거나 취소로 바뀌어도 스냅샷에 남김(앱 최초 손절 근거) ================= */
const keepRig=(rows,o={})=>R1230({rows,...o});
const only=(sn,id)=>sn.orders.find(x=>x.orderId===id);
const appOk=sn=>{const keys=new Set(sn.orders.map(x=>x.key));assert.equal(keys.size,sn.orders.length);for(const x of sn.orders){assert.equal(x.orderDate,'2026-12-30');assert.ok(['매수','매도'].includes(x.side));assert.ok(Number(x.reportedQuantity)===0||Number(x.reportedPrice)>0);}};
test('1.1.5 낮 회차 스톱 있음(stopLive true) → 장후 회차 조회에서 사라짐 → 마지막 값 유지(만료 · remaining 0 · stopLive false · stopGone) · 경고 · 로그 · 파일 0600',async()=>{
 const rows=S1230.map(x=>({...x}));const r=keepRig(rows);await r.c.tick();let sn=r.sb.S.snaps.get('2026-12-30');
 assert.equal(only(sn,'0000000202').stopLive,true);assert.equal(only(sn,'0000000206').stopLive,false,'발동·체결된 스톱은 살아 있지 않음');assert.ok(!sn.warnings.some(w=>/앞서 본 스톱/.test(w)));
 rows.splice(1,1);r.set(K('2026-12-30','16:05'));const o=await r.c.tick();sn=r.sb.S.snaps.get('2026-12-30');
 const st=only(sn,'0000000202');assert.ok(st,'사라진 스톱 유지');
 assert.deepEqual([st.symbol,st.side,st.status,st.remaining,st.stopPrice,st.stopPriceSource,st.reportedQuantity,st.stopLive,st.stopGone],['222222','매도','만료','0','77200','orr_pr','0',false,true]);
 assert.equal(o.stops,0);assert.equal(o.stopsKept,1);assert.equal(o.changed,1);appOk(sn);
 assert.ok(sn.warnings.some(w=>/앞서 본 스톱 주문 1건/.test(w)));
 const f=path.join(r.dir,'stops-seen.json');assert.equal(fs.statSync(f).mode&0o777,0o600);const j=JSON.parse(fs.readFileSync(f,'utf8'));assert.equal(j.v,1);assert.ok(!fs.readFileSync(f,'utf8').includes(ACCT),'계좌번호 없음');
 assert.deepEqual(j.days['2026-12-30'].map(x=>x.orderId).sort(),['0000000202','0000000206']);
 assert.match(fs.readFileSync(new URL('../src/collector.mjs',import.meta.url),'utf8'),/지난 스톱 '\+r\.stopsKept\+'\(만료·취소 보존\)'/);noSecrets(r,fs.readFileSync(f,'utf8'));});
test('1.1.5 장후 나무가 스톱을 취소(can_qty)로 바꿈 → stopPrice 가 빠지던 것 → status 취소 · stopPrice 유지 · stopLive false',async()=>{
 const rows=S1230.map(x=>({...x}));const r=keepRig(rows);await r.c.tick();
 rows[1]={...rows[1],ny_cns_qty:0,can_qty:100};r.set(K('2026-12-30','15:40'));await r.c.tick();const st=only(r.sb.S.snaps.get('2026-12-30'),'0000000202');
 assert.deepEqual([st.status,st.remaining,st.stopPrice,st.stopLive,st.stopGone],['취소','0','77200',false,true]);});
test('1.1.5 재시작해도 그날 본 스톱 유지(stops-seen.json) · 다른 계좌 파일은 무시 · NH_STOPS_DISABLED=1 이면 기억 안 함',async()=>{
 const rows=S1230.map(x=>({...x}));const r=keepRig(rows);await r.c.tick();const dir=r.dir;
 const rows2=S1230.filter((_,i)=>i!==1).map(x=>({...x}));const r2=rig({now:K('2026-12-30','16:30'),dir,fail:{balRows:D1230,orders:{'20261230':rows2}}});await r2.c.tick();
 const st=only(r2.sb.S.snaps.get('2026-12-30'),'0000000202');assert.ok(st);assert.equal(st.stopGone,true);assert.equal(st.stopPrice,'77200');
 const f=path.join(dir,'stops-seen.json');const j=JSON.parse(fs.readFileSync(f,'utf8'));j.account='ffffffffffffffff';fs.writeFileSync(f,JSON.stringify(j));
 const r3=rig({now:K('2026-12-30','16:40'),dir,fail:{balRows:D1230,orders:{'20261230':rows2}}});await r3.c.tick();assert.ok(!only(r3.sb.S.snaps.get('2026-12-30'),'0000000202'),'다른 계좌 기억은 안 씀');
 const r4=keepRig(S1230.map(x=>({...x})),{env:{NH_STOPS_DISABLED:'1'}});await r4.c.tick();assert.ok(!fs.existsSync(path.join(r4.dir,'stops-seen.json')));});
test('1.1.5 기억은 날짜별 · 10일 지난 날짜는 지움 · 어제 스냅샷도 같은 규칙',async()=>{
 const rows=S1230.map(x=>({...x}));const r=keepRig(rows);await r.c.tick();
 const f=path.join(r.dir,'stops-seen.json');const j=JSON.parse(fs.readFileSync(f,'utf8'));j.days['2026-12-01']=[{...j.days['2026-12-30'][0],key:'2026-12-01:222222:0000000001'}];fs.writeFileSync(f,JSON.stringify(j));r.c.seenStops=null;
 rows.splice(1,1);r.set(K('2026-12-31','08:00'));await r.c.tick();const y=r.sb.S.snaps.get('2026-12-30');assert.ok(only(y,'0000000202')&&only(y,'0000000202').stopGone,'어제(12/30) 다시 읽을 때도 유지');
 const j2=JSON.parse(fs.readFileSync(f,'utf8'));assert.ok(!j2.days['2026-12-01'],'10일 지난 날짜 지움');});
test('1.1.5 전체(0) 조회가 그 회차만 실패 → 본 스톱을 만료로 바꾸지 않고 마지막 값 그대로(stopLive true) · 다음 회차 정상',async()=>{
 const F={balRows:D1230,orders:{'20261230':S1230.map(x=>({...x}))}};const r=rig({now:K('2026-12-30','13:30'),fail:F});await r.c.tick();
 F.oceFail=['0'];r.adv(60000);await r.c.tick();let st=only(r.sb.S.snaps.get('2026-12-30'),'0000000202');
 assert.deepEqual([st.status,st.remaining,st.stopPrice,st.stopLive,!!st.stopGone],['미체결','100','77200',true,false]);assert.ok(!r.sb.S.snaps.get('2026-12-30').warnings.some(w=>/앞서 본 스톱/.test(w)));
 delete F.oceFail;r.adv(60000);await r.c.tick();st=only(r.sb.S.snaps.get('2026-12-30'),'0000000202');assert.deepEqual([st.status,st.stopLive],['미체결',true]);});

/* ================= 1.1.6: 체결 첫 관측 시각(나무 조회에 체결 시각 칸 없음 → 매분 조회 사이 창) ================= */
const BUY=(q=100)=>O(301,{sby_dit_cd_nm:'현금매수',orr_pr:77300,tot_cns_qty:q,cns_avg_uit_pr:77300,cns_amt:77300*q,cns_cnt:1,ny_cns_qty:100-q});
const fillRig=(rows,o={})=>rig({now:K('2026-12-30','10:40')+37000,...o,fail:{balRows:D1230,orders:{'20261230':rows}}});
const ISO=ms=>kstIso(ms);
test('1.1.6 kstIso: 한국 시각 초까지 +09:00',()=>{assert.equal(kstIso(Date.UTC(2026,11,30,1,41,38,512)),'2026-12-30T10:41:38+09:00');assert.equal(kstIso(Date.UTC(2026,11,31,15,0,0)),'2027-01-01T00:00:00+09:00');});
test('1.1.6 매분 회차: 앞 회차엔 없던 체결 → fillTimeAfter(앞 조회 요청) ~ fillTimeApprox(이번 응답) · 나무 호출 수 그대로 · 파일 0600',async()=>{
 const rows=[];const r=fillRig(rows);await r.c.tick();const req1=JSON.parse(fs.readFileSync(path.join(r.dir,'fills-seen.json'),'utf8')).days['2026-12-30'].last.req;
 const calls1=r.nh.st.calls.length;r.set(K('2026-12-30','10:41')+37000);rows.push(BUY());const o=await r.c.tick();const calls2=r.nh.st.calls.length-calls1;
 const b=r.sb.S.snaps.get('2026-12-30').orders.find(x=>x.orderId==='0000000301');
 assert.equal(b.fillTimeAfter,ISO(req1));assert.equal(b.fillTimeSource,'collector_poll');assert.ok(Date.parse(b.fillTimeApprox)>=K('2026-12-30','10:41')+37000&&Date.parse(b.fillTimeApprox)-Date.parse(b.fillTimeAfter)<=90000,'1분 남짓 창');
 assert.equal(b.fillSeenAt,b.fillTimeApprox);assert.equal(b.reportedTime,null,'reportedTime 은 그대로 비움');assert.equal(o.fillWin,1);assert.equal(o.fillNoWin,0);
 const rows0=[];const r0=fillRig(rows0,{env:{NH_FILLS_DISABLED:'1'}});await r0.c.tick();const c0=r0.nh.st.calls.length;r0.set(K('2026-12-30','10:41')+37000);rows0.push(BUY());await r0.c.tick();assert.equal(r0.nh.st.calls.length-c0,calls2,'호출 수 같음');
 assert.ok(!('fillTimeApprox' in r0.sb.S.snaps.get('2026-12-30').orders[0]),'끄면 칸 없음');assert.ok(!fs.existsSync(path.join(r0.dir,'fills-seen.json')));
 const f=path.join(r.dir,'fills-seen.json');assert.equal(fs.statSync(f).mode&0o777,0o600);assert.ok(!fs.readFileSync(f,'utf8').includes(ACCT),'계좌번호 없음');
 assert.ok(r.sb.S.snaps.get('2026-12-30').warnings.some(w=>/fillTimeAfter~fillTimeApprox/.test(w)));noSecrets(r,fs.readFileSync(f,'utf8'));});
test('1.1.6 재시작해도 같은 창 유지 · 다음 회차·다음 스냅샷에도 같은 값(덮어써도 안 사라짐)',async()=>{
 const rows=[];const r=fillRig(rows);await r.c.tick();r.set(K('2026-12-30','10:41')+37000);rows.push(BUY());await r.c.tick();const b1=r.sb.S.snaps.get('2026-12-30').orders[0];
 const r2=rig({now:K('2026-12-30','10:43')+37000,dir:r.dir,sb:r.sb,fail:{balRows:D1230,orders:{'20261230':rows}}});await r2.c.tick();const b2=r.sb.S.snaps.get('2026-12-30').orders[0];
 assert.deepEqual([b2.fillTimeAfter,b2.fillTimeApprox,b2.fillSeenAt],[b1.fillTimeAfter,b1.fillTimeApprox,b1.fillSeenAt]);});
test('1.1.6 수집기가 꺼져 있던 구간(앞 조회가 2.5분보다 멀면)에 생긴 체결 → 창 없음(fillSeenAt 만) · 첫 회차(앞 조회 없음)도 창 없음',async()=>{
 const rows=[];const r=fillRig(rows);await r.c.tick();rows.push(BUY());
 const r2=rig({now:K('2026-12-30','10:55'),dir:r.dir,fail:{balRows:D1230,orders:{'20261230':rows}}});const o=await r2.c.tick();const b=r2.sb.S.snaps.get('2026-12-30').orders[0];
 assert.ok(b.fillSeenAt);assert.ok(!('fillTimeApprox' in b));assert.ok(!('fillTimeAfter' in b));assert.equal(o.fillNoWin,1);
 const r3=fillRig([BUY()]);await r3.c.tick();const c=r3.sb.S.snaps.get('2026-12-30').orders[0];assert.ok(c.fillSeenAt&&!c.fillTimeApprox,'첫 회차');
 /* 회차 하나 실패(2분 간격)는 창 2분으로 유지 */
 const rows4=[];const r4=fillRig(rows4);await r4.c.tick();r4.set(K('2026-12-30','10:42'));rows4.push(BUY());await r4.c.tick();const d=r4.sb.S.snaps.get('2026-12-30').orders[0];
 assert.ok(d.fillTimeApprox&&Date.parse(d.fillTimeApprox)-Date.parse(d.fillTimeAfter)<=125000);});
test('1.1.6 분할 체결: 첫 관측 창 유지 · 수량 늘면 fillSteps 단계 추가 · 어제 스냅샷은 새로 관측 안 함(기억 값만) · 백필 날짜엔 칸 없음',async()=>{
 const rows=[];const r=fillRig(rows);await r.c.tick();r.set(K('2026-12-30','10:41'));rows.push(BUY(50));await r.c.tick();const a=r.sb.S.snaps.get('2026-12-30').orders[0];
 r.set(K('2026-12-30','10:42'));rows[0]=BUY(100);await r.c.tick();const b=r.sb.S.snaps.get('2026-12-30').orders[0];
 assert.equal(b.fillTimeApprox,a.fillTimeApprox);assert.equal(b.fillSteps.length,2);assert.deepEqual(b.fillSteps.map(x=>x.quantity),['50','100']);assert.ok(b.fillSteps[1].after);
 /* 다음 날 아침: 어제(12/30) 스냅샷에도 기억 값 그대로 */
 const r2=rig({now:K('2026-12-31','08:00'),dir:r.dir,fail:{balRows:D1230,orders:{'20261230':rows,'20261231':[]}}});await r2.c.tick();const y=r2.sb.S.snaps.get('2026-12-30');
 assert.ok(y,'어제 스냅샷');assert.equal(y.orders[0].fillTimeApprox,a.fillTimeApprox);
 const r3=rig({now:K('2026-12-31','22:00'),fail:{balRows:D1230,orders:{'20261230':[BUY()]}}});await r3.c.backfill('2026-12-30','2026-12-30',{delayMs:10});const z=r3.sb.S.snaps.get('2026-12-30').orders[0];
 assert.ok(!('fillSeenAt' in z),'백필(지난 날짜)은 관측 안 함');});

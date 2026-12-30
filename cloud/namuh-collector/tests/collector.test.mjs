// node --test tests/*.test.mjs — 모의 나무 API·모의 Supabase(메모리), 외부 연결 없음.
import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import crypto from 'node:crypto';import os from 'node:os';import path from 'node:path';
import {dec,units,ustr,add,parseMaster,normalizeOrder,normalizeRealized,normalizeBalance,accountTotal,taxRates,sellTaxBp,marketOf,NamuhClient,TokenStore,READ_PATHS,code,accountHash,tokenRejected,VERSION,fillSummary} from '../src/namuh.mjs';
import {loadConfig,makeLogger,Collector,backoffFor,phase} from '../src/collector.mjs';
import {APPKEY,APPSECRET,ACCT,server,master} from './mock.mjs';

const TOKEN='kwc_'+'B'.repeat(43);
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'nh-'));
const ENV=d=>({SUPABASE_URL:'https://abcd.supabase.co',SUPABASE_KEY:'sb_publishable_xyz123',NH_COLLECTOR_TOKEN:TOKEN,NAMUH_APPKEY:APPKEY,NAMUH_APPSECRET:APPSECRET,NAMUH_STATE_DIR:d});
function memSupabase(){const S={snaps:new Map(),pushes:0,beats:[],bal:new Map()};
 return {S,fetcher:async(url,init)=>{const name=url.split('/rpc/')[1],b=JSON.parse(init.body);assert.equal(b.p_token,TOKEN);
  const R=o=>({status:200,ok:true,text:async()=>JSON.stringify(o)});
  if(name==='nh_push'){S.pushes++;S.snaps.set(b.p_snapshot.orderDate,b.p_snapshot);return R({ok:true,stored:true,seq:S.pushes});}
  if(name==='nh_heartbeat'){S.beats.push(b.p_info);return R({ok:true});}
  if(name==='nh_push_balance'){const had=S.bal.has(b.p_day);if(!had)S.bal.set(b.p_day,b.p_value);return R({ok:true,stored:!had});}
  return {status:404,ok:false,text:async()=>'{}'};}};}
function rig(opt={}){let t=opt.now||Date.parse('2026-12-28T14:00:00+09:00');const now=()=>t;const nh=server({now,fail:opt.fail});const sb=memSupabase();const dir=opt.dir||tmp();
 const fetcher=(url,init)=>String(url).includes('supabase.co')?sb.fetcher(url,init):nh.fetcher(url,init);const lines=[];
 const c=new Collector({...ENV(dir),...(opt.env||{})},{fetcher,now,sleep:async ms=>{t+=ms;},log:makeLogger(ENV(dir),l=>lines.push(l))});
 return {c,nh,sb,lines,dir,adv:ms=>{t+=ms;},now};}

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
 const src=fs.readFileSync(new URL('../src/namuh.mjs',import.meta.url),'utf8')+fs.readFileSync(new URL('../src/collector.mjs',import.meta.url),'utf8');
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
 assert.equal(r.nh.st.token,1);assert.equal(r.sb.S.beats.length,1);assert.equal(r.sb.S.beats[0].phase,'session');
 assert.ok(!r.nh.st.paths.has('/krstock/order/v1/cashBuy'));
 /* 다음 회차: 같은 내용 → 전송 안 함, 토큰 재사용 */
 r.adv(60000);await r.c.tick();assert.equal(r.nh.st.token,1,'토큰 재사용');
 const before=r.sb.S.pushes;r.adv(60000);await r.c.tick();assert.equal(r.sb.S.pushes,before,'변경 없음');
});
test('토큰 파일 캐시: 새 프로세스(새 Collector)도 재사용 — 재발급 없음',async()=>{const d=tmp();const a=rig({dir:d});await a.c.tick();assert.equal(a.nh.st.token,1);
 const f=JSON.parse(fs.readFileSync(path.join(d,'token.json'),'utf8'));assert.ok(f.token&&f.expiresAt>a.now());assert.equal((fs.statSync(path.join(d,'token.json')).mode&0o777),0o600);
 const nh=a.nh;const sb=a.sb;let t=a.now()+3600e3;const c2=new Collector(ENV(d),{fetcher:(u,i)=>String(u).includes('supabase.co')?sb.fetcher(u,i):nh.fetcher(u,i),now:()=>t,sleep:async ms=>{t+=ms;},log:()=>{}});
 await c2.tick();assert.equal(nh.st.token,1,'두 번째 프로세스도 같은 토큰');
});
test('401 → 한 번만 재발급 / 429 → 같은 토큰으로 다시',async()=>{const r=rig({fail:{rate429:2}});await r.c.tick();assert.equal(r.nh.st.token,1,'429 는 재발급 안 함');
 const r2=rig({fail:{auth401:1}});await r2.c.tick();assert.equal(r2.nh.st.token,2,'401 뒤 1번 재발급');
 const r3=rig({fail:{auth401:5}});await assert.rejects(r3.c.tick(),/NAMUH_AUTH_ERROR/);assert.ok(r3.nh.st.token<=2,'연속 401 이면 재발급 반복 안 함 ('+r3.nh.st.token+')');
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
 assert.equal(VERSION,'1.0.3');
 assert.equal(tokenRejected(401,null,''),true);assert.equal(tokenRejected(400,'IGW40043',''),true);assert.equal(tokenRejected(400,'igw00002',''),true);assert.equal(tokenRejected(403,'IGW00001',''),true);
 assert.equal(tokenRejected(400,'IGW49999','접근 토큰이 만료되었습니다'),true);assert.equal(tokenRejected(400,null,'Invalid access token'),true);
 assert.equal(tokenRejected(400,'40001','계좌번호를 확인하세요.'),false);assert.equal(tokenRejected(400,'IGW00201','초당 거래건수를 초과하였습니다.'),false);assert.equal(tokenRejected(500,'IGW40043',''),false);assert.equal(tokenRejected(429,null,'token rate'),false);
});
test('1.0.2 HTTP 400 IGW40043 → 캐시 지우고 한 번만 재발급 · 다시 해서 성공',async()=>{const r=rig({fail:{tok400:1}});await r.c.tick();
 assert.equal(r.nh.st.token,2,'400 뒤 1번 재발급');assert.ok(r.sb.S.snaps.get('2026-12-28'),'수집 계속');
 const f=JSON.parse(fs.readFileSync(path.join(r.dir,'token.json'),'utf8'));assert.equal(f.token,r.nh.st.issued.at(-1),'새 토큰 캐시');
 assert.ok(r.lines.some(l=>/토큰 거부\(HTTP 400 IGW40043\)/.test(l)));assert.ok(!r.lines.join('\n').includes('tok1_')&&!r.lines.join('\n').includes('tok2_'),'로그에 토큰 없음');
 r.adv(60000);await r.c.tick();assert.equal(r.nh.st.token,2,'다음 회차는 재사용');});
test('1.0.2 재시작 뒤 캐시에 남은 죽은 토큰(400 IGW40043) → 한 번 재발급하고 계속(영원히 막히지 않음)',async()=>{const d=tmp();
 const kh=crypto.createHash('sha256').update(APPKEY).digest('hex').slice(0,16);
 fs.writeFileSync(path.join(d,'token.json'),JSON.stringify({token:'deadtoken_'+'z'.repeat(40),expiresAt:Date.parse('2026-12-29T00:00:00Z'),keyHash:kh,issuedAt:0}),{mode:0o600});
 const r=rig({dir:d,fail:{stale400:true}});await r.c.tick();assert.equal(r.nh.st.token,1,'한 번만 새로 받음');assert.ok(r.sb.S.snaps.get('2026-12-28'));
 assert.equal(JSON.parse(fs.readFileSync(path.join(d,'token.json'),'utf8')).token,r.nh.st.issued[0]);assert.ok(!r.lines.join('\n').includes('deadtoken'));});
test('1.0.2 계속 400 IGW40043 → NAMUH_AUTH_ERROR · 재발급 반복 없음(10분 안 다시 안 받음 · 계좌번호·토큰 로그 없음)',async()=>{const r=rig({fail:{tok400:99}});
 await assert.rejects(r.c.tick(),/NAMUH_AUTH_ERROR/);assert.equal(r.nh.st.token,2,'처음 1 + 재발급 1');
 assert.equal(r.c.api.lastFail.http,400);assert.equal(r.c.api.lastFail.code,'IGW40043');assert.ok(!JSON.stringify(r.c.api.lastFail).includes('tok'+'2_'));
 r.adv(60000);await assert.rejects(r.c.tick(),/NAMUH_AUTH_ERROR/);assert.equal(r.nh.st.token,2,'10분 안: 재발급 안 함');
 assert.ok(fs.existsSync(path.join(r.dir,'token.json')),'10분 안엔 캐시도 안 지움(다음 회차가 몰래 새로 받지 않게)');
 r.adv(60000);await assert.rejects(r.c.tick(),/NAMUH_AUTH_ERROR/);assert.equal(r.nh.st.token,2);
 r.adv(11*60000);await assert.rejects(r.c.tick(),/NAMUH_AUTH_ERROR/);assert.equal(r.nh.st.token,3,'10분 지나면 딱 1번 더');
 const all=r.lines.join('\n');assert.ok(!all.includes(ACCT)&&!/tok\d+_x/.test(all));});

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

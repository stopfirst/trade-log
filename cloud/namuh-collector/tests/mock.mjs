// 모의 나무 Open API(토큰·계좌·주문체결·잔고·기간손익 상세, cts 연속조회, 401·400 IGW40043·429) + 모의 종목 마스터. 외부 연결 없음.
// 응답 모양·필드명은 nhplug llms-full(API명세서 261218) 표기 그대로. 실제 값은 가짜.
export const APPKEY='TESTAPPKEY1234567890',APPSECRET='TESTAPPSECRET1234567890abcdef';
export const ACCT='20123456789',MOCK_ACCT='30987654321';
const enc949=s=>{/* 테스트용: 한글 두 글자 이름만 CP949 바이트로(삼성·카카) */const T={'삼':[0xBB,0xEF],'성':[0xBC,0xBA],'전':[0xC0,0xFC],'자':[0xC0,0xDA],'카':[0xC4,0xAB],'오':[0xBF,0xC0]};const out=[];for(const ch of s){if(T[ch])out.push(...T[ch]);else out.push(ch.charCodeAt(0));}return out;};
export function master(){const rec=(code,mk,name,up)=>{const b=new Uint8Array(237).fill(0x20);const put=(off,bytes)=>bytes.forEach((x,i)=>b[off+i]=x);
  put(0,[...code].map(c=>c.charCodeAt(0)));put(6,[mk.charCodeAt(0)]);put(7,enc949(name));put(130,[...up].map(c=>c.charCodeAt(0)));b[236]=0x0A;return b;};
 const parts=[rec('005930','1','*삼성전자','K00013'),rec('035720','4','#카카오','Q00001'),rec('069500','1','KODEX 200','000000')];const out=new Uint8Array(parts.length*237);parts.forEach((p,i)=>out.set(p,i*237));return out;}
export function server({now,fail={}}={}){
 const st={token:0,calls:[],auth401:fail.auth401||0,rate429:fail.rate429||0,tok400:fail.tok400||0,flaky401:fail.flaky401||0,badTok400:fail.badTok400||0,issued:[],all:[],paths:new Set()};
 const J=(o,s=200,h={})=>({status:s,ok:s>=200&&s<300,headers:{get:k=>h[k.toLowerCase()]??null},text:async()=>JSON.stringify(o),arrayBuffer:async()=>new ArrayBuffer(0)});
 const day=d=>d; // YYYYMMDD
 const orders={
  '20261228':[
   {itg_orr_no:101,orr_mkt_cd_nm:'거래소',org_itg_orr_no:0,iem_cd:'A005930',iem_nm:'삼성전자',sby_dit_cd_nm:'현금매수',cfd_lon_cd:'00',orr_qty:10,orr_pr:70000,tot_cns_qty:10,cns_avg_uit_pr:70000,cns_amt:700000,cns_cnt:1,ny_cns_qty:0,can_qty:0,rmt_mkt_cd:'KRX'},
   {itg_orr_no:102,orr_mkt_cd_nm:'거래소',org_itg_orr_no:0,iem_cd:'A005930',iem_nm:'삼성전자',sby_dit_cd_nm:'현금매도',cfd_lon_cd:'00',orr_qty:10,orr_pr:71000,tot_cns_qty:10,cns_avg_uit_pr:71000,cns_amt:710000,cns_cnt:2,ny_cns_qty:0,can_qty:0,rmt_mkt_cd:'NXT'},
   {itg_orr_no:103,orr_mkt_cd_nm:'코스닥',org_itg_orr_no:0,iem_cd:'035720',iem_nm:'카카오',sby_dit_cd_nm:'현금매수',cfd_lon_cd:'00',orr_qty:5,orr_pr:40000,tot_cns_qty:5,cns_avg_uit_pr:40000,cns_amt:200000,cns_cnt:1,ny_cns_qty:0,can_qty:0,rmt_mkt_cd:'SOR'}],
  '20261229':[]};
 const pnl={
  '20261228':[
   {iem_cd:'005930',iem_nm:'삼성전자',sby_dit_cd_nm:'매수',dcp_cns_qty:10,sby_uit_pr:70000,fc_sby_cns_amt:700000,fc_sby_fee:70,fc_sby_trd_tax:0,sdr_xps1:70,sby_pls_amt:0,rzt_pls_amt:0,fc_phs_amt:0,fc_phs_fee:0},
   {iem_cd:'005930',iem_nm:'삼성전자',sby_dit_cd_nm:'매도',dcp_cns_qty:10,sby_uit_pr:71000,fc_sby_cns_amt:710000,fc_sby_fee:71,fc_sby_trd_tax:1420,sdr_xps1:1561,sby_pls_amt:10000,rzt_pls_amt:8439,fc_phs_amt:700000,fc_phs_fee:70}],
  '20261229':[]};
 const fetcher=async(url,init={})=>{
  const u=new URL(url);st.calls.push(u.pathname);st.paths.add(u.pathname);
  if(u.hostname==='www.nhplug.com'){const b=master();return {status:200,ok:true,headers:{get:()=>null},text:async()=>'',arrayBuffer:async()=>b.buffer.slice(0)};}
  if(u.origin!=='https://api.nhplug.com:8443')throw Error('mock: 외부 주소 '+u.origin);
  if(u.pathname==='/oauth2/token'){if(init.method!=='POST'||!/x-www-form-urlencoded/.test(init.headers['Content-Type']))return J({error:'bad'},400);
   if(u.searchParams.get('appkey')!==APPKEY||u.searchParams.get('appsecretkey')!==APPSECRET||u.searchParams.get('grant_type')!=='client_credentials'||u.searchParams.get('scope')!=='oob')return J({error:'invalid_client'},401);
   st.token++;const t='tok'+st.token+'_'+'x'.repeat(40);if(fail.single)st.issued=[];st.issued.push(t);st.all.push(t);return J({access_token:t,token_type:'Bearer',expires_in:86400,scope:'oob'});}
  const auth=(init.headers||{}).Authorization||'';const tok=auth.replace(/^Bearer /,'');
  /* 1.0.2: 실제 나무 게이트웨이처럼 무효·만료 토큰에 HTTP 400 IGW40043 (fail.stale400 = 모르는 토큰도 400, fail.tok400 = n번 400 후 정상 · 받은 토큰 무효화) */
  const T400=()=>J({rsp_cd:'IGW40043',rsp_msg:'The access token is invalid or has expired. (token)'},400);
  if(!st.issued.includes(tok))return fail.stale400?T400():J({rsp_cd:'IGW00001',rsp_msg:'토큰 오류'},401);
  /* 1.1.0: fail.flaky401 = n번 401 인데 토큰은 실제로 유효(Worker still_valid 경우) · fail.badTok400 = n번 400 IGW00001(IGW40043 아님) */
  if(st.flaky401>0){st.flaky401--;return J({rsp_cd:'IGW00002',rsp_msg:'유효하지 않은 토큰'},401);}
  if(st.badTok400>0){st.badTok400--;return J({rsp_cd:'IGW00001',rsp_msg:'토큰 오류'},400);}
  if(st.tok400>0){st.tok400--;st.issued=st.issued.filter(x=>x!==tok);return T400();}
  if(st.auth401>0){st.auth401--;st.issued=st.issued.filter(x=>x!==tok);return J({rsp_cd:'IGW00002',rsp_msg:'유효하지 않은 토큰'},401);}
  if(st.rate429>0){st.rate429--;return J({rsp_cd:'IGW00201',rsp_msg:'초당 거래건수를 초과하였습니다.'},429);}
  const body=JSON.parse(init.body||'{}'),I=body.Input_0||{};const cts=(init.headers||{}).cts||null;
  if(u.pathname==='/n2/acctinfo')return J({rsp_cd:'00000',rsp_msg:'정상처리 되었습니다.',cust_no:'123',Output_0:fail.accounts||[{acct_no:MOCK_ACCT,acct_type:'03'},{acct_no:ACCT,acct_type:'01'}]});
  if(I.act_no&&I.act_no!==(fail.acct||ACCT))return J({rsp_cd:'40001',rsp_msg:'계좌번호를 확인하세요.'});
  if(u.pathname==='/krstock/inquiry/v1/dailyOrderExecution'){/* 1.1.3: fail.orders = 날짜별 행 바꾸기 · ost_cns_dit 1 체결(총체결>0) · 2 미체결(미체결>0) · 0/없음 전체 */
   st.oce=st.oce||[];st.oce.push(I.ost_cns_dit??'');const k=String(I.ost_cns_dit??'0');
   if(fail.oceFail&&fail.oceFail.includes(k))return J({rsp_cd:'99',rsp_msg:'처리 중 오류가 발생했습니다'});
   const rows=((fail.orders||orders)[I.orr_dt]||[]).filter(r=>k==='1'?Number(r.tot_cns_qty)>0:k==='2'?Number(r.ny_cns_qty)>0:true);if(!rows.length)return J({rsp_cd:'00310',rsp_msg:'조회할 내역이 없습니다.'});
   /* 2쪽으로 나눔: 첫 쪽 2행 + cts */
   if(!cts)return J({rsp_cd:'00000',rsp_msg:'조회가 완료되었습니다.',Output_0:rows.slice(0,2)},200,{cts:'NEXT1',cts_flag:'Y'});
   return J({rsp_cd:'00000',rsp_msg:'조회가 완료되었습니다.',Output_0:rows.slice(2)},200,{cts:'',cts_flag:'N'});}
  if(u.pathname==='/common/inquiry/v1/periodPnlDetail'){if(I.cur_cd!=='KRW'||I.fc_sec_trd_nat_cd!=='000')return J({rsp_cd:'1',rsp_msg:'통화코드 항목을 입력하세요.'});const rows=pnl[I.orr_dt]||[];
   return rows.length?J({rsp_cd:'00000',rsp_msg:'조회가 완료되었습니다.',Output_0:rows}):J({rsp_cd:'00310',rsp_msg:'조회할 내역이 없습니다.'});}
  /* 1.0.1: fail.emptyBalance = 보유 0종목 · 잔고조회 요약 블록 없음(나무 '데이터가 있을 때만') → 자산현황조회(assetStatus) 요약 */
  if(u.pathname==='/krstock/inquiry/v1/assetStatus'){if(I.qut_dit_cd!=='UNT'||!I.eal_aly_cd||!I.aet_bse)return J({rsp_cd:'1',rsp_msg:'항목을 입력하세요.'});if(fail.assetError)return J({rsp_cd:'99',rsp_msg:'처리 중 오류가 발생했습니다'});
   return J({rsp_cd:'00000',rsp_msg:'조회가 완료되었습니다.',Output_0:{dca:500000,nxt_dd_dca:500000,nxt2_dd_dca:500000,nas_amt:500000,tot_aet_amt:500000,tot_byn_amt:0,tot_eal_amt:0,drn_pbl_amt:500000,lon_amt:0,rba:0}});}
  if(u.pathname==='/krstock/inquiry/v1/balance'&&fail.emptyBalance)return J({rsp_cd:'00310',rsp_msg:'조회할 내역이 없습니다.'});
  if(u.pathname==='/krstock/inquiry/v1/balance'){if(I.qut_dit_cd!=='UNT')return J({rsp_cd:'1',rsp_msg:'시세구분코드 항목을 입력하세요.'});
   const rows=fail.balRows||[{iem_nm:'카카오',iem_cd:'035720',itg_bnc_qty:5,phs_pr:40000,now_pr:41000,eal_amt:205000,eal_pls_amt:5000,pft_rt:2.5}]; // 1.1.1: fail.balRows = Output_1 행 바꾸기
   if(!cts)return J({rsp_cd:'00000',rsp_msg:'조회가 완료되었습니다.',Output_1:rows},200,{cts:'B2',cts_flag:'Y'});
   return J({rsp_cd:'00000',rsp_msg:'조회가 완료되었습니다.',Output_0:{dca:1000000,nxt_dd_dca:1000000,nxt2_dd_dca:1008369,nas_amt:1213369,tot_aet_amt:1213369,tot_byn_amt:200000,tot_eal_amt:205000,tot_eal_pls:5000,drn_pbl_amt:900000,lon_amt:0,rba:0,mgg_rt:'0.00000000',cfd_pdt_tp_nm:'일반',act_atv_tp_dtl_cd:'101'},Output_1:[]},200,{cts_flag:'N'});}
  return J({rsp_cd:'99999',rsp_msg:'mock: 없는 경로'},404);
 };
 /* 1.1.0: 목 Worker 가 같은 앱키로 발급(수집기 자체 발급 st.token 과 따로 셈). fail.single = 앱키당 유효 토큰 1개 */
 st.minted=0;const mint=()=>{st.minted++;const t='wtok'+st.minted+'_'+'w'.repeat(40);if(fail.single)st.issued=[];st.issued.push(t);st.all.push(t);return t;};
 return {st,fetcher,mint};
}
/* 1.1.0: 목 chart-viewer Worker(GET /api/kr/nhtoken · POST /api/kr/nhtoken/invalid). workerHttp 와 같은 모양(wfetch) — 외부 연결 없음.
   w.mode: 'ok' | 403 | 400 | 500 | 'redirect' | 'net' | 'timeout' | 'cooldown' | 'rate' | 'probe' | 'token_busy'
   w.invalid: 'renew'(기본: 저장 토큰과 같으면 새로 발급 renewed:true, 다르면 renewed:false 저장 토큰) | 'still' | 'cooldown' | 'rate' | 403 | 400 | 'net'
   w.ttlMs = 발급 토큰 수명(기본 24시간) · 1.1.1: w.ray = 403·400 의 cf-ray(기본 8f2c1a0b3d4e5f60-ICN, null 이면 없음) · w.body403/body400 = 그 응답 본문 */
export const CF_ID='cfid0123456789abcdef.access',CF_SECRET='cfsecret_'+'S'.repeat(48);
export function worker(nh,{now,mode='ok',invalid='renew',ttlMs=86400000,cooldownSec=420,ray='8f2c1a0b3d4e5f60-ICN',body403,body400}={}){
 const st={mode,invalid,ttlMs,ray,body403,body400,gets:0,invalids:[],headers:[],stored:null,urls:[]};
 const issue=()=>{const t=nh.mint();st.stored={token:t,issued_at:new Date(now()).toISOString(),expires_at:new Date(now()+st.ttlMs).toISOString()};return st.stored;};
 const R=(o,status=200)=>({status,text:JSON.stringify(o)});
 const err=m=>{if(m==='redirect')throw Object.assign(Error('worker redirect'),{kind:'redirect',status:302});if(m==='net')throw Object.assign(Error('worker net'),{kind:'net'});if(m==='timeout')throw Object.assign(Error('worker timeout'),{kind:'timeout'});
  if(m===403)return {status:403,text:st.body403??JSON.stringify({error:'forbidden'}),ray:st.ray};if(m===400)return {status:400,text:st.body400??JSON.stringify({error:'bad_request'}),ray:st.ray};if(m===500)return R({error:'internal'},500);if(m===502)return {status:502,text:'<html>bad gateway</html>'};
  if(m==='cooldown')return R({error:'token_cooldown',retry_after_sec:st.cooldownSec??cooldownSec},503);if(m==='rate'||m==='probe'||m==='token_busy')return R({error:m},503);return null;};
 const wfetch=async(url,init={})=>{st.urls.push(url);st.headers.push({...init.headers});
  if(init.headers['CF-Access-Client-Id']!==CF_ID||init.headers['CF-Access-Client-Secret']!==CF_SECRET)return R({error:'forbidden'},403);
  if(Object.keys(init.headers).some(k=>/^(cookie|origin|sec-fetch-)/i.test(k)))return R({error:'forbidden'},403);
  const u=new URL(url);
  if(u.pathname==='/api/kr/nhtoken'&&init.method==='GET'){st.gets++;const e=err(st.mode);if(e)return e;
   const s=st.stored&&nh.st.issued.includes(st.stored.token)&&Date.parse(st.stored.expires_at)>now()?st.stored:issue();return R({access_token:s.token,expires_at:s.expires_at,issued_at:s.issued_at});}
  if(u.pathname==='/api/kr/nhtoken/invalid'&&init.method==='POST'){const b=JSON.parse(init.body||'{}');st.invalids.push(b);
   if(init.headers['Content-Type']!=='application/json'||!(/^[0-9a-f]{64}$/.test(b.token_hash||'')||b.issued_at))return R({error:'bad_request'},400);
   const e=err(st.invalid==='renew'||st.invalid==='still'?null:st.invalid);if(e)return e;
   const s=st.stored;const h=s&&(await import('node:crypto')).createHash('sha256').update(s.token).digest('hex');
   if(st.invalid==='still'&&s&&h===b.token_hash)return R({access_token:s.token,expires_at:s.expires_at,issued_at:s.issued_at,renewed:false,still_valid:true});
   if(s&&h!==b.token_hash&&nh.st.issued.includes(s.token))return R({access_token:s.token,expires_at:s.expires_at,issued_at:s.issued_at,renewed:false});
   const n=issue();return R({access_token:n.token,expires_at:n.expires_at,issued_at:n.issued_at,renewed:true});}
  return R({error:'not_found'},404);};
 return {st,wfetch};
}

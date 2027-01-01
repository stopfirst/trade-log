# 나무증권 클라우드 수집기 (매매일지 v173 '국내 주식' · 수집기 1.1.6)

## 1.1.6 (2026-12-30)
- **체결 시각(가까운 값)**: 나무 Open API 조회(주문체결·잔고·기간손익 등, API명세서 261218)에는 체결 시각 칸이 없음 — 시각이 있는 건 실시간 체결통보(웹소켓 `d2` 의 `conctime`)뿐이라 수집기(조회 전용)는 못 받음.
  그래서 장중 매분 회차의 체결 조회에서 **체결수량이 처음 늘어난 회차**를 `fills-seen.json`(상태 폴더, 0600, 계좌 해시별, 최근 10일)에 기억해 주문 행에 붙임:
  `fillTimeAfter`(앞 회차 조회 요청 시각) ~ `fillTimeApprox`(이번 조회 응답 시각) = '이 사이에 체결'(보통 1분 남짓), `fillTimeSource:'collector_poll'`, `fillSeenAt`(처음 본 시각), 분할 체결은 `fillSteps`.
  앞 회차가 2.5분보다 멀면(수집기가 꺼져 있던 구간·회차 실패 여러 번) 창 없이 `fillSeenAt` 만. 오늘 날짜만 새로 관측하고, 어제·백필 날짜는 기억한 값만 다시 붙임. 재시작해도 유지.
  나무 호출 수는 그대로(같은 체결 조회 1건). 앱 v193 이 차트 ▲ 를 그 창 안 봉에 찍고 '1분 이내 관측'으로 표시. 장중 로그에 `· 체결 시각 관측 n`. 끄기 `NH_FILLS_DISABLED=1`.
- 1.1.6 을 설치하기 **전에** 난 체결(12/30 등)은 시각을 알 수 없음 → 앱 거래 상세 차트 아래 시각 단추로 직접 입력.

## 1.1.5 (2026-12-30)
- **그날 본 스톱 주문은 사라지지 않게**: 수집기는 회차마다 그날 주문 목록을 새로 만들어 통째로 올리는데(서버도 날짜별로 덮어씀), 장 마감 뒤 나무가 당일 스톱지정가를 취소·만료로 바꾸거나 조회에서 빼면 `stopPrice` 가 사라져 앱 '최초 손절' 근거가 없어졌음(12/30 삼현 77,200 — 14:03 진단엔 있었고 22:40 앱에는 없음).
  이제 한 번이라도 본 스톱 주문은 `stops-seen.json`(상태 폴더, 0600, 계좌 해시별, 최근 10일)에 기억했다가, 조회에서 사라지면 마지막 값 + `status 만료`(전체 조회에 취소로 보이면 `취소`) · `remaining 0` · `stopLive:false` · `stopGone:true`, 주문은 있는데 스톱 칸만 빠지면 스톱 칸을 붙이고 `stopLive:false` · `stopKept:true`. 살아 있는 스톱(미체결·부분체결 + 잔량>0)은 `stopLive:true`.
  앱 v192 는 `stopLive:false` 를 최초 손절 근거로만 쓰고 현재 스탑·합산 위험에는 안 씀. 재시작해도 유지. 스냅샷 경고 1줄, 장중 로그에 `· 지난 스톱 n(만료·취소 보존)`. `NH_STOPS_DISABLED=1` 이면 기억도 안 함.
- 1.1.5 를 설치하기 **전에** 사라진 스톱(12/30 등)은 수집기가 되살릴 수 없음(기억 파일이 없었음).

## 1.1.4 (2026-12-30)
- **나무 호출 간격 250ms → 350ms**: 같은 NH 앱키를 수집기·알림 중계·Cron·차트가 함께 씀(앱키당 초당 5건). 수집기 회차 안 연속 호출은 이제 초당 최대 3건(어느 1초에도 3건 이하). `.env NH_CALL_GAP_MS`(300–2000, 기본 350).
- **회차 시작을 매분 정각 피해 :37초에**: 장중 60초 회차가 매분 `:37`초에 시작(장외 15분·주말 30분도 같은 격자 + 37초). 정각에 몰리는 Cron·중계 주기와 안 겹치게. `.env NH_TICK_OFFSET_SEC`(0–59, 기본 37). 실패 뒤 기다림(백오프)은 예전 그대로. 재시작 직후 첫 회차는 바로.
- 시작 로그: `… 장중(평일 07:50–20:10 KST) 60초(매분 :37초) · 나무 호출 간격 350ms · …`.
- 주문 거부사유명 칸에 `정상`·`없음`·`0`·`-` 같은 값이 와도 거부로 보지 않음(거부로 보면 스톱 칸이 빠져 앱 최초 손절이 안 생김). 실제 거부 문구는 그대로 '거부 …'.
- 앱 v190(국내 최초 손절): 보유 종목의 살아 있는(미체결) 매도 스톱은 주문번호가 진입 매수보다 작아도 그 보유분 것으로 봄 · 동기화로 최초 손절만 빈 거래 다시 채움 · 진단 `v190Debug().krStop`.

## 1.1.3 (2026-12-30)
- **스톱지정가(호가유형 16) 주문 → 일지 스탑**: 주문체결조회를 체결(`ost_cns_dit 1`)에 더해 전체(`0`)로 한 번 더 읽고, 호가유형명에 '스톱'이 든 주문만 주문 행으로 더함(이미 있는 주문번호·취소·거부·일반 지정가 미체결은 안 더함).
  그 주문 행에 `stopPrice`·`stopPriceSource`·`stopKind: stop_limit`·`orderType`·`limitPrice` — 키움 수집기 1.4.0 의 미국 STOP 과 같은 칸이라 앱(v169·v172 '최초 손절' 채우기)이 그대로 받음(새 SQL·앱 수정 없음).
  가격: 나무 주문체결조회 명세에 정지조건가(`sop_cnd_pr`) 칸이 없어 **주문가격 `orr_pr`(스톱지정가의 지정가)** 를 씀(`stopPriceSource: orr_pr`, 스냅샷 경고 1줄). 이름에 sop·stop·cnd 가 든 가격 칸이 실제로 오면 그 값이 우선.
  전체 조회가 실패해도 체결 스냅샷은 그대로 올림(WARN 1줄). 끄기 `NH_STOPS_DISABLED=1`. 장중 로그 줄에 `· 스톱 n`(미체결 스톱 주문 수).
- `--diag` 에 **주문체결조회(오늘, 한국 날짜)**: 전체·체결·미체결 행 수, 행마다 호가유형·매매구분·주문수량@주문가격·미체결·취소·체결·종목코드 모양·주문시장(스톱 먼저, 20행) · 정지조건가처럼 보이는 칸 이름=값 · 명세 밖 칸 이름 · `→ 앱으로 보낼 미체결 스톱지정가 매도 n건 · 스톱 가격 출처 …`. 종목명·계좌·주문번호는 안 나옴.
- 메모·직접 넣은 스탑은 앱이 안 덮음(앱 v169: 최초 손절이 비어 있을 때만, 한 번 채운 뒤 지우면 다시 안 채움, 손실 쪽 스톱만).

## 1.1.2 (2026-12-30)
- 당일 매수 보유(미결제) 누락 고침: 보유 수량 = 잔량수량 `rsdl_qty`>0 이면 그것, 아니면 `itg_bnc_qty`>0(미결제수량 `ny_stl_qty` 는 안 씀 — 오늘 사서 다 판 종목도 양수). 12/30 실제 `--diag` 기준 · 보유 0 WARN 에 '그중 평가액 있음 n' 추가.

## 1.1.1 (2026-12-30)
- Worker 400·403(·401) 이면 로그 한 줄에 `응답 본문: <앞 100자, 개행 제거·32자+ 영숫자 가림> · cf-ray: <값>` 덧붙임 · Worker 403(`NHTOKEN_FORBIDDEN`) 재시도는 고정 5분(예전 5→30분 늘림, 장중 자체 발급 금지 그대로) · Worker 요청은 쿠키 저장·전송 없음(Set-Cookie 무시) 테스트 추가.
- 주식 평가액(`tot_eal_amt`)>0 인데 보유 0 이면 WARN `잔고 행 n개인데 보유 0 — --diag 로 칸 확인 (…종목코드 못 읽음 k · 통합잔고수량 0/없음 m)`(30분 1줄) · `--diag` 잔고조회에 Output_1 `행#n` 칸 이름 목록과 qty/amt/pr 숫자 칸(종목코드는 모양만). 수량 판정은 아직 `itg_bnc_qty` 만(진단 결과 보고 정함).

## 1.1.0 (2026-12-30) — NH 접근 토큰은 chart-viewer Worker 한 곳에서
같은 앱키(앱키당 유효 토큰 1개)를 Worker 와 수집기가 따로 발급하면 서로 무효화(IGW40043)되어 12/30 10시대 한국 시세가 끊겼습니다.
이제 **Worker 가 유일한 발급처**이고 수집기는 Worker 에서 토큰을 받습니다(계약: chart-viewer `docs/NH_TOKEN.md`).
- **받기**: `GET NH_TOKEN_URL` (헤더는 `CF-Access-Client-Id`·`CF-Access-Client-Secret` 만 — 쿠키·Origin·Sec-Fetch 없음, 3xx 는 따라가지 않고 오류, 20초 타임아웃).
  시작할 때 1번, `expires_at` 5분 전에 1번. 그 사이는 메모리 + `/var/lib/namuh-collector/token.json`(600, `source` worker/self) 재사용.
- **무효 알리기**: 나무가 **401, 또는 400/403 + IGW40043** 일 때만 `POST NH_TOKEN_URL/invalid {"token_hash":…}` — 그 토큰에 1번, 전체 1분에 1번. 429·네트워크·5xx·그 밖 오류엔 안 부름.
  응답 `renewed:true/false` → 받은 토큰으로 실패 요청 1번만 다시 · `still_valid:true` → 이번 회차만 오류, 다음 회차 같은 토큰(다시 안 알림) · `503 token_cooldown` → `retry_after_sec` 뒤 GET · `503 rate/probe/token_busy` → 1분 뒤 GET · `400`·`403` → 로그 한 줄, 자체 발급 안 함.
- **예비 자체 발급**(앱키·시크릿 사용): 평일 **08:20–16:00 KST 금지**(계약 08:30 + 장 전에 자체 토큰을 버리는 10분 여유, 휴장 평일도), 그 밖 시간에 Worker 가 **연결 실패·타임아웃·5xx**(알려진 503 token_cooldown·rate·probe·token_busy 제외)일 때만, **10분에 1번**, `source=self`.
  자체 토큰은 Worker 에 알리지 않고(invalid 안 부름), 들고 있는 동안 매 회차 Worker GET 을 먼저 시도해 200 이면 버림. 평일 08:20 에 자체 토큰을 들고 있으면 버리고 Worker GET.
  Worker 에 닿지 않아도 아직 안 끝난 캐시 토큰(Worker 것)이 있으면 발급 없이 그것을 씀.
- 1.0.2 의 'IGW40043 마다 자체 재발급'은 없앰.
- **`NH_TOKEN_URL`·`NH_TOKEN_CF_CLIENT_ID`·`NH_TOKEN_CF_CLIENT_SECRET` 중 하나라도 비었으면(또는 `여기에_붙여넣기`) '설정 필요'**: 장중·장 밖 모두 나무를 부르지 않고(자체 발급도 안 함) 30분마다 경고 한 줄 + 상태 보고(`lastError NH_TOKEN_CONFIG_MISSING`). 프로세스는 살아 있음(재시작 반복 없음).
- 토큰 값·해시는 로그·상태 보고·Supabase 에 남지 않음. 상태 보고에는 `tokenSource`(worker/self)·`tokenWorker`(Worker 마지막 HTTP 상태)·`tokens`(자체 발급 횟수)만.
- `--diag` 도 Worker 토큰을 씀(장중 자체 발급 금지 같음) · `NH 토큰 출처 worker · Worker HTTP 200` 줄.

### 사용자 할 일 (Cloudflare 대시보드 · 값은 채팅·GitHub 에 쓰지 말 것)
1. Zero Trust → Access → Service credentials → Service Tokens → **Create Service Token**, 이름 `namuh-collector`, Non-expiring(또는 1년). Client ID·Secret 을 바로 복사(한 번만 보임).
2. Zero Trust → Access → Applications → chart-viewer 앱 → Policies: martin-alert 토큰이 있는 **Service Auth** 정책에 Include → Service Token → `namuh-collector` 추가.
3. Workers & Pages → chart-viewer → Settings → Variables and Secrets → Add → **Type: Secret**, 이름 `ALLOWED_NHTOKEN_CLIENT_ID`, 값 = 1번 Client ID(`….access`).

### Lightsail 업데이트
```
curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/main/cloud/namuh-collector/install.sh | sudo bash
sudo nano /opt/namuh-collector/.env
sudo systemctl restart namuh-collector
sudo journalctl -u namuh-collector -n 30 --no-pager
```
업데이트 스크립트가 `.env` 끝에 아래 3줄이 없으면 덧붙이고(기존 줄은 그대로), 두 값이 `여기에_붙여넣기` 인 동안 수집기를 멈춰 둡니다. nano 에서 두 값만 채우세요:
```
NH_TOKEN_URL=https://chart-viewer.stopfirst-cv.workers.dev/api/kr/nhtoken
NH_TOKEN_CF_CLIENT_ID=<1번 Client ID, ….access>
NH_TOKEN_CF_CLIENT_SECRET=<1번 Client Secret>
```
기대 로그: `나무 수집기 v1.1.6 시작 · … · NH 토큰 Worker(chart-viewer.stopfirst-cv.workers.dev) · …` → `NH 토큰 Worker 에서 받음(source=worker · 만료 … KST)`.
Worker 403 이면 `NH 토큰: Worker HTTP 403 — Cloudflare Access 서비스 토큰(NH_TOKEN_CF_CLIENT_ID/SECRET)·chart-viewer Service Auth 정책·Worker ALLOWED_NHTOKEN_CLIENT_ID 확인 · 자체 발급 안 함`,
302 면 `NH 토큰: Worker 가 리다이렉트(HTTP 302, Access 로그인 페이지) — …`.

## 1.0.3 (2026-12-30)
- **`NAMUH_ACCOUNT` 에 `앞자리*끝자리` 지정 추가** — 끝자리가 같은 서로 다른 계좌가 둘 이상일 때(예: 끝자리 39 계좌 2개) `NAMUH_ACCOUNT=20101*39`(또는 `201-01*39`, 하이픈·공백 무시)처럼 계좌번호 앞자리와 끝자리로 고름(숫자 번호가 앞자리로 시작하고 끝자리로 끝나는 계좌). 전체 번호·끝자리 지정은 그대로. 고른 방식은 로그·`--diag` 선택 줄에 `앞자리+끝자리` 로 표시(목록에 앞자리는 안 보임).
- 맞는 계좌가 여럿이면 `NAMUH_ACCOUNT_PICK` 메시지에 '전체 번호 또는 앞자리*끝자리(예: 12345*39)로 지정' 안내.
- 나무 계좌 목록(`/n2/acctinfo`)이 **같은 계좌번호·같은 acct_type 을 여러 행으로** 주는 경우 같은 번호·같은 구분 행은 첫 행만 후보로 보고 개수를 셈(서로 다른 번호면 예전처럼 오류). `NAMUH_ACCOUNT` 가 비었을 때의 '운영 계좌 여럿' 경고도 중복을 빼고 셈.
- `--diag` 목록에서 중복 행은 `(같은 번호 중복)`, 고른 행은 `← 선택` 으로 표시.

## 1.0.2 (2026-12-30)
- 나무 게이트웨이가 무효·만료 토큰에 **HTTP 400 `IGW40043`**(401 아님)으로 답하는 경우가 있어, 캐시된 죽은 토큰(`token.json`)으로 재시작해도 계속 `NAMUH_GATEWAY_ERROR … HTTP 400 IGW40043` 에 막히던 문제 수정.
- 토큰 거부 = HTTP 401, 또는 HTTP 400·403 인데 `rsp_cd` 가 IGW 토큰 코드(`IGW40043`·`IGW00001`·`IGW00002`)이거나 메시지가 토큰 무효/만료를 말할 때 → 캐시 지우고 **한 번만** 재발급·한 번만 다시. 또 거부되면 `NAMUH_AUTH_ERROR`(30분 뒤 다시).
- 강제 재발급은 10분에 한 번까지(회차가 바뀌어도). 그 안에 또 거부되면 캐시를 지우지 않고 바로 오류 — 재발급 반복 없음. 로그에는 토큰·계좌번호 없음.
- 계좌 선택: 나무 문서대로 `acct_type` **01(운영 일반)·02(운영 주문대리인)** 둘 다 운영 계좌로 허용(03 모의투자는 운영 주소로 조회 불가라 제외). `.env` `NAMUH_ACCOUNT`(끝자리) 가 있으면 **모든 행**에서 숫자 끝자리로 찾고, 없으면 뒤 상품코드(2·3자리)를 뗀 본번호 끝자리로 찾음. 01·02 가 아닌 구분이어도 쓰되 WARN 으로 구분을 알림. `act_no` 는 `acct_no` 그대로. 없으면 첫 01. 운영 계좌가 여럿인데 `NAMUH_ACCOUNT` 가 비었으면 시작 때 경고 한 줄(끝 2자리만).
- 잔고조회 요약이 0 으로 온 칸은 자산현황조회 값(0 아님)으로 채움.
- **진단**(조회 전용 · 전송 없음 · 같은 토큰 캐시 사용): 계좌 목록(끝 2자리·acct_type)·선택된 계좌·잔고조회/자산현황조회 `Output_0` 숫자 칸 이름=값.
  ```
  sudo -u nhcollector env NAMUH_STATE_DIR=/var/lib/namuh-collector node --env-file=/opt/namuh-collector/.env /opt/namuh-collector/src/collector.mjs --diag
  ```
- 계좌를 바꿨다면(`NAMUH_ACCOUNT` 변경) 앱의 수집기 토큰이 예전 계좌에 묶여 있어 `SUPABASE_REJECTED_account_mismatch` 가 날 수 있음 → 아래 '계좌 바꾸기'.

## 1.0.1 (2026-12-29)
- 보유 종목이 0이면 나무 잔고조회가 요약(순자산·예수금) 블록을 안 줄 수 있음 → 그때만 **투자계좌자산현황조회**(`/krstock/inquiry/v1/assetStatus`, 조회 전용)로 순자산·예수금을 채움. 앱 국내 주식 '계좌 총액'이 '미설정'으로 남던 원인 대응.
- 로그 줄에 읽은 계좌 금액(금액만, 계좌번호 없음): `… · 보유 0종목 · 계좌 500,000원 (순자산 … · 주식 … · D+2 예수금 …)`. 금액이 바뀔 때마다 한 줄. 못 읽으면 `계좌 금액 없음(나무 잔고 요약 안 옴)`.
- 계좌 금액이 없다가 생기면 바로 스냅샷 전송.


내 서버(AWS Lightsail)에서 나무증권(NH투자증권 Namuh) Open API **조회 전용** 경로만 읽어 Supabase `nh_snapshots`에 올립니다.
매매일지 앱의 **국내 주식** 일지(`?journal=namuh`)는 로그인 상태에서 그 행을 읽어 미국 주식(키움) 일지와 같은 방식으로 반영합니다.

쓰는 API (필드명은 nhplug `llms-full.txt`, API명세서 261218 기준)
- 접근 토큰: **1.1.0 부터 chart-viewer Worker `GET /api/kr/nhtoken`** 에서 받음(위 1.1.0). `POST /oauth2/token` 은 예비 자체 발급(장 밖·Worker 에 닿지 않을 때·10분에 1번)에만. **429**(유량)는 같은 토큰으로 기다렸다 다시.
- `POST /n2/acctinfo` — 계좌 목록에서 운영 계좌(`acct_type` **01** 일반 · **02** 주문대리인) 선택(여러 개면 `.env` `NAMUH_ACCOUNT` 끝자리·전체 번호·`앞자리*끝자리`, 비면 첫 01).
- `POST /krstock/inquiry/v1/dailyOrderExecution` — 주문일별 체결(HTS 8110, 과거 1년, 응답 헤더 `cts`·`cts_flag` 연속조회).
- `POST /common/inquiry/v1/periodPnlDetail` — 주문일·종목별 실현손익·매매수수료·매매세금(HTS 8224, 국내 `fc_sec_trd_nat_cd=000`·`cur_cd=KRW`).
- `POST /krstock/inquiry/v1/balance` — 잔고·예수금·순자산(HTS 8201, 통합시세 UNT·전체장).
- 종목명: `https://www.nhplug.com/instruments/m_new_stock.mst`(CP949 고정 237바이트, 인증 없음) 하루 한 번.
- **주문·정정·취소·예약 경로는 코드에 없습니다**(허용 목록 밖 경로는 호출 전에 예외).

동작
- 주기: 평일 07:50–20:10 KST(NXT 프리 08:00–08:50 · KRX 09:00–15:30 · NXT 애프터 15:30–20:00) 1분, 그 외 평일 15분, 주말 30분.
  오늘(한국 날짜)을 매 회차, 어제를 5분마다 조회. 주문·실현·보유 수량이 바뀌면 즉시, 평가만 바뀌면 10분마다 전송.
- 실현손익·수수료·세금 = 나무 기간손익 상세 **보고값**(나무 설명상 수수료율 가정 계산). 세금·수수료 칸이 비면 추정:
  매도 증권거래세 코스피 0.05% + 농특세 0.15%, 코스닥 0.20%, ETF·ETN 0, 그 밖 0.10% · 수수료 0.01%(매수·매도 각각) — `.env`로 조정.
- 체결 **시각**은 나무 주문체결 조회에 없어 비워 둡니다(거래는 날짜 단위, 같은 날 여러 왕복은 주문번호 순서로 나눔).
- 계좌 기준액 = 잔고조회 **순자산금액**(`nas_amt`), 없으면 주식 평가금액 + D+2 예수금.
- 장 마감 잔액: 평일 **20:10 KST** 이후 첫 회차에 `nh_push_balance` → `nh_days`(하루 첫 값만). 끄기 `NH_CLOSE_DISABLED=1`.
- Supabase 쓰기: Publishable key + 수집기 토큰(`kwc_…` 형식, 국내 주식 일지 설정에서 만듦 — 키움 수집기 토큰과 **따로**)으로 `nh_push`·`nh_heartbeat`·`nh_push_balance` RPC만. service_role 키 거부.
- 나무 앱키·시크릿·계좌번호·Cloudflare 서비스 토큰은 이 서버 `/opt/namuh-collector/.env`에만(스냅샷에는 계좌번호 해시 16자리만).

## 설치 (Lightsail 브라우저 SSH)
먼저 Supabase SQL Editor에서 `cloud/namuh1.sql`을 실행하고, 앱 국내 주식 일지 → 설정 → 나무증권 클라우드 수집 → **수집기 토큰 만들기**로 3줄을 복사해 두세요.
```
curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/main/cloud/namuh-collector/install.sh | sudo bash
sudo nano /opt/namuh-collector/.env
sudo systemctl restart namuh-collector
sudo journalctl -u namuh-collector -n 30 --no-pager
```

> **보안(2027-01-02)**: `install.sh`는 스크립트 안에 고정된 커밋(`PIN_REF`)의 파일을 받아 **스크립트에 박힌 SHA256(`PIN_SUMS`)** 과 대조합니다(같은 곳의 SHA256SUMS를 믿지 않음). 위 `main` 명령도 그대로 동작하지만, 가장 안전한 건 스크립트도 커밋 SHA 주소로 받는 것 — `main` 자리에 Hark가 알려 준 커밋 SHA(40자)를 넣으세요:
> `curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/<커밋SHA>/cloud/namuh-collector/install.sh | sudo bash`
> `NHC_REF=<커밋/브랜치>` 를 직접 주면 그 버전을 받고, 고정 해시와 다르면 경고 후 그 버전의 SHA256SUMS로만 확인합니다. 새 버전을 기본으로 고정: 서버 파일 PR 머지 후 `node cloud/tools/pin-install.mjs <머지 커밋 SHA>` 후속 PR.
같은 첫 줄을 다시 실행하면 코드만 업데이트합니다(.env·토큰 캐시 유지).

## 과거 기록 채우기 (백필)
```
sudo systemctl stop namuh-collector
sudo -u nhcollector env NAMUH_STATE_DIR=/var/lib/namuh-collector node --env-file=/opt/namuh-collector/.env /opt/namuh-collector/src/collector.mjs --backfill 2026-01-02
sudo systemctl start namuh-collector
```
- `--backfill 시작일 [종료일]` — 종료일 기본 어제(한국 날짜). 평일만(주말 포함 `--include-weekends`), 주문·실현이 없는 날은 안 올림(`--push-empty`로 올림), 날짜 사이 1.5초(`--delay-ms`).
- 나무 체결 조회가 1년분까지라 시작일은 364일 전까지. 서비스를 멈추는 이유: 같은 토큰 캐시·호출 한도를 백필이 혼자 쓰게.

## 관리
- 상태 `sudo systemctl status namuh-collector` · 로그 `sudo journalctl -u namuh-collector -f`
- 1회 점검: `sudo systemctl stop namuh-collector && sudo -u nhcollector env NAMUH_STATE_DIR=/var/lib/namuh-collector node --env-file=/opt/namuh-collector/.env /opt/namuh-collector/src/collector.mjs --once ; sudo systemctl start namuh-collector`
- 멈춤 `sudo systemctl disable --now namuh-collector`
- 계좌 바꾸기: 앱 국내 주식 설정에서 토큰 해제 → (필요하면 SQL `select public.nh_clear_snapshots();` 로그인 상태에서) → 새 토큰.
- 테스트(개발): `node --test tests/*.test.mjs` (모의 나무 API·모의 Worker, `nhtoken-http` 는 로컬 https 목 서버·openssl) · SQL `node tests/namuh1-sql.pglite.mjs ..` (@electric-sql/pglite 필요)

## 확인 못 한 것(실제 계좌 호출 없이 문서·모의 데이터로만 만듦)
- 응답이 0건일 때 `rsp_msg` 문구(‘조회할 내역이 없습니다’ 류로 판정), 매매구분명 값(‘현금매수’/‘매도’ 등 — ‘매수’·‘매도’ 글자로 판정).
- 기간손익 상세가 매수 행·매도 행을 나눠 주는지(매도 행만 실현으로 합침). 첫 실행 로그의 `주문 n · 실현 n종목`과 HTS 8224 화면을 대조해 주세요.

/* 각 검사 스크립트(qa/tests/<이름>.cjs)의 기대값.
   공통 검사(qa/check.cjs): 페이지 오류 0 · 넘침/잘림 0 · 스크린샷 오류 없음 · 정상 종료.
   APP_VER / data-v 같은 버전 표시는 일부러 보지 않음 → 버전이 올라가도 그대로 쓸 수 있음.
   모든 데이터는 스크립트 안의 모의 값(가짜 주소 0xabc / 0x1111…, 가짜 체결·봉). 실제 계정 데이터 없음. */
const W = ['w1440', 'w390'];
module.exports = {
  /* v43/v56 손익비 도구 → 스탑·1R 자동 채움, 사용자가 고친 값 유지 */
  t56: { check(A) { A.eq('done', true); A.eq('a', { stop0: 99.2, ir: 44, auto: true }); A.eq('manual', { stop0: 99.2, ir: 44 }); /* v112: 추적 손절(손으로 현재 스탑 변경)은 최초 손절을 안 바꿈 — 캐시 경쟁 없이 결정적 */ A.eq('rr.stop', 98.8); A.eq('rr.stop0', 98.8); A.eq('rr.ir', 60); A.near('rr.plan.rr', 2.5, 1e-6);
    A.eq('userEdit.stop0', 98.5); A.eq('rr2', { stop: 98.9, stop0: 98.5 }); A.eq('first', [100, 30, 'long']); } },
  /* v57 현물 포함 계좌 총액 카드 (현물 모의 가격) */
  t57: { check(A) { A.near('basis', 1796.14, 1e-6); A.has('card', '1,796.14 USDC'); A.has('card', '현물 UBTC 0.01'); } },
  /* v58/v59 HL 잔고 + 현물 합산 (가짜 주소 0x1111…) */
  t59: { check(A) { A.near('spot.usd', 2804.7977727138, 1e-6); A.has('card', '59,383.77 USDC'); A.has('card', '거래계좌 56,578.97'); } },
  /* v60 거래기록 가져오기 · 손익비 상자 롱/숏 */
  t60: { check(A, o) { const s = Object.assign({}, ...o.scenes); A.eq('direct.n', 2, s); A.eq('click.called', 1, s); A.eq('click.label', '거래기록 가져오기', s);
    A.eq('rrl.stop', 99.36, s); A.eq('rrl.target', 101.28, s); A.eq('second.n', 1, s); A.eq('rrs.rr', [['long', 100, 99.360436, 101.27913], ['short', 100, 100.63956, 98.720872]], s); } },
  /* v61 차트 사각형 그리기·크기·이동·삭제, 추세선 이동 (마지막 추세선 팝업 확인은 대상 요소가 앞 장면에서 지워져 건너뜀) */
  t61: { check(A, o) { const s = Object.assign({}, ...o.scenes); A.eq('prev', true, s); A.eq('mode', 'view', s); /* v103: 그린 뒤 보기 */ A.eq('popAfterDrag', false, s); A.eq('pop', ['삭제', '닫기'], s);
    A.eq('afterDel', [], s); A.eq('others', 3, s); A.ok('trend.after', s); } },
  /* v63 주간 리뷰(v91: 복기 탭으로 이동) · 거래 채점 · 셋업/확신/컨디션 저장 */
  t63: { check(A, o) { for (const i of [0, 5]) { const w = o.scenes[i]; A.eq('week.page', 'page-weekly', w); A.has('week.txt', '승률 33%', w); A.has('week.txt', '-4.86R', w); A.has('week.txt', '−338.88', w); }
    for (const i of [2, 7]) A.has('card', '90/100', o.scenes[i]); for (const i of [3, 8]) { A.eq('after.setup', '눌림', o.scenes[i]); A.eq('after.conf', 4, o.scenes[i]); A.eq('after.cond', '좋음', o.scenes[i]); A.eq('after.score', 100, o.scenes[i]); } } },
  /* v64 일 손실 한도 · 사용자 수정 유지 (스크립트가 스스로 시계를 고정) */
  t64: { env: { QA_REAL_CLOCK: '1' }, check(A) { for (const k of ['today', 'tomorrow']) { A.eq(k + '.limD', 2.5); A.eq(k + '.riskMax', 2.5); A.eq(k + '.flag', true); A.eq(k + '.afterUserEdit', 2); } } },
  /* v65 지그재그 그리기: 완료/취소/그만, 끌기 */
  t65: { check(A) { for (const w of W) { A.eq(w + '.pend', 4); A.eq(w + '.act', ['완료', '한 점 취소', '그만']); A.eq(w + '.afterUndo', 3); A.eq(w + '.saved', [4]); A.eq(w + '.dragChanged', true); A.eq(w + '.clickFinish', 2); A.eq(w + '.escMode', 'view'); A.eq(w + '.pop', ['변동폭 보이기', '삭제', '닫기']); } } },
  /* v66 수동 기준액 */
  t66: { check(A) { A.eq('before', { b: 10000, u: 10000 }); A.eq('after.b', 20000); A.has('after.tile', '20,000.00'); } },
  /* v67 전일 마감(현물 계산 중) */
  t67: { check(A) { A.eq('r.pending', true); A.eq('r.v1', 1000); A.has('r.text', '전일 마감 1,000.00 USDC'); A.eq('r.denom', 1000); } },
  /* v69 손익비 SL = HL 스탑 고정, TP 만 끌기, 다시 맞추기 */
  t69: { check(A) { for (const w of W) { A.eq(w + '.rr.0.sl', 99.5); A.eq(w + '.rr.0.tp', 101.9); A.eq(w + '.rr.0.lock', true); A.eq(w + '.handles', ['tp', 'w']); A.eq(w + '.lockTxt', true);
    A.eq(w + '.afterMove.0.sl', 99.5); A.eq(w + '.resync.0.sl', 99.8); const tp = A.ok(w + '.afterTp.0.tp'); } } },
  /* v69b 지그재그 오른쪽 클릭 끝내기 · 변동폭 라벨 */
  t69b: { check(A) { for (const w of W) { A.eq(w + '.pend3', 3); A.eq(w + '.afterRight', 0); A.eq(w + '.zz', [3]); A.eq(w + '.lb0', 0); A.eq(w + '.lb1', 2); A.eq(w + '.zz2', [3, 2]); A.eq(w + '.noop', true); } } },
  /* v71 거래 일지 카드 · 핵심 지표 */
  t71: { check(A) { for (const w of W) { A.eq(w + '.card', true); A.eq(w + '.rr', ['—', '-4R']); A.eq(w + '.saved.grade', 'B'); A.eq(w + '.saved.exit', '손절가 도달'); A.has(w + '.stats', '33.3%'); A.has(w + '.stats', '−112.96 USDC · -1.62R') /* v195: HL 금액 USDC */; } } },
  /* v73 최초 1R 서명·다중 진입 */
  t73: { check(A) { for (const w of W) { A.eq(w + '.t', [{ id: 'loss', m: 'HL', ne: 1, stop0: 90, stop: 90, ir: 100, R: -4.0024, sig: '90|10.00000000|100.0000000' }, { id: 'tg', m: 'HL', ne: 1, stop0: 98.5, stop: 99, ir: 0.15, R: -1.06666666667, sig: '98.5|0.1000000000|100.0000000' }]);
    A.eq(w + '.multi.f', 1); A.eq(w + '.px', [0.66374, 0.71315, 105235, 12.346]); } } },
  /* v81 HL 429 재시도 · 곡선 도구 */
  t81: { check(A) { for (const w of W) { A.eq(w + '.c429', 1); A.eq(w + '.btn', true); A.eq(w + '.preview', true); A.ok(w + '.after.0'); A.ok(w + '.path'); } } },
  /* v82 손실 한도 날짜 경계 (스크립트가 스스로 시계를 고정) */
  t82: { env: { QA_REAL_CLOCK: '1' }, check(A) { A.eq('today.flag', false); A.eq('today.limD', 2.5); A.eq('before9.flag', false); A.eq('tomorrow.flag', true); A.eq('tomorrow.limD', 2); A.eq('today.afterUserEdit', 1.5); } },
  /* v83 두 창 동시 편집 병합(모의 클라우드) */
  t83: { check(A) { A.eq('saveB', true); A.eq('B.ls', ['loss:A창 메모', 'big:', 'tg:B창 메모']); A.eq('B.limW', 5); A.eq('Amem.r', ['loss:A창 메모', 'big:', 'tg:B창 메모']); A.eq('saveA', true); A.eq('Bpull', 'A 두번째'); A.eq('saveB2', true); A.eq('errA', ''); A.eq('errB', ''); A.eq('errB2', ''); } },
  /* v85 감정 칩 저장 */
  t85: { check(A) { for (const w of W) { A.eq(w + '.uiNow', '조급,지루함,인내,불안,후회,옛값,C 아쉬움'); A.eq(w + '.saved', '{"pre":["지루함","조급"],"mid":["불안","인내"],"post":["옛값","후회"]} C'); A.eq(w + '.rows.length', 3); } } },
  /* v86 캘린더 계좌 대비 % */
  t86: { check(A) { for (const w of W) { A.eq(w + '.cells', ['-3.39%']); A.eq(w + '.week', ['0.00% · 0건', '0.00% · 0건', '0.00% · 0건', '0.00% · 0건', '-3.39% · 3건']) /* v195: 캘린더 한글 */; A.has(w + '.meta', '−338.88 · -3.39%'); } } },
  /* v87/v88 계좌잔액 상세: 현물 포함·현물/트레이딩 나누기 */
  t88: { check(A) { for (const w of W) { A.has(w + '.html', '계좌잔액30,447.01 USDC'); A.has(w + '.html', '−6,352.99 USDC (−17.26%)'); A.has(w + '.html', '종가 계좌잔액36,800.00 USDC'); } } },
  /* v89 미보유(전량 매도) 현물 페어 포함 · 500px 폭 */
  t89w: { check(A) { for (const w of W) { const r = w + '.res.'; A.eq(r + 'start', 56414); A.eq(r + 'parts', ['UBTC:0.8002@70000', 'HYPE:10@40']); A.eq(r + 'flow', 13550); A.eq(r + 'spotChg', 1036); A.eq(r + 'start0', 400);
    A.eq(r + 'tileText', ['전체 변동 +779.96 USDC · +1.53%', '현물 −13,950.00 USDC · −27.35% 트레이딩 +14,729.96 USDC · +28.88%', '매매/펀딩 −22.80 · −63.54 · 44건']); A.eq(r + 'calText', ['현물 −13,950.00 USDC · −45.89% 트레이딩 +14,329.96 USDC · +47.14%']); A.eq(r + 'tile', true); } } },
  /* v90 추매/피라미딩 기록·사유 칸 (HL·US × 1440·390) */
  t90: { check(A) { for (const k of ['HL1440', 'HL390', 'US1440', 'US390']) { A.eq(k + '.R1', 22.4); A.eq(k + '.adds.length', 2); A.eq(k + '.adds.0.tag', 'pyr'); A.eq(k + '.adds.0.avg1', 101.6); A.eq(k + '.adds.0.totRisk', 18.4);
    A.eq(k + '.adds.1.tag', 'avg'); A.eq(k + '.adds.1.totRisk', 16.4); A.eq(k + '.card', true); A.eq(k + '.notes', 2); A.eq(k + '.inJournal', true); A.eq(k + '.plainCard', false); A.eq(k + '.plainR', 50); A.eq(k + '.plainSame', true);
    A.has(k + '.reload.ta', '돌파 확인 후 1차 추매'); } A.eq('HL1440.chartMarks', ['추매1:v90-lab pyr', '추매2:v90-lab avg']); } },
  /* v93 HL 체결 실시간(모의 WebSocket): 스냅샷=병합만, 새 체결 즉시 반영, tid 중복 없음, 끊김→폴백·백오프 재연결, 탭 1개만 연결·넘겨받기, 헤더 넘침 없음 */
  t93: { check(A, o) { A.eq('before.ws', 0); A.eq('conn.ws', 1); A.eq('conn.url', 'wss://api.hyperliquid.xyz/ws'); A.eq('conn.sub', [{ type: 'userFills', user: '0x1111111111111111111111111111111111111111', aggregateByTime: false }]); A.eq('afterSnap.j.n', 0); A.eq('afterSnap.mem', 1);
    A.eq('afterFill.j.ids', ['5001', '5002', '5003']); A.eq('afterFill.j.open', [true]); A.has('afterFill.toast', '신규 체결 3건'); A.eq('dup.j.ids', ['5001', '5002', '5003']); A.eq('dup.j.uniq', 3); A.eq('dup.cacheN', 3); A.eq('dup.cacheUniq', 3); A.eq('dup.cursor', 3);
    A.eq('w1440.on', true); A.eq('w390.on', true); A.eq('w390.shown', false) /* v200 ⑨: 체결 실시간 칩 → 상태 점 */; A.eq('v89.calls', 0); A.eq('v89.ret', false); A.eq('down', { live: false, on: false, polled: true, timer: true }); A.eq('v89down.calls', 1); { const n = o.backoff && o.backoff.tries; if (!(n >= 2 && n <= 3)) A.fail('backoff.tries: ' + n + ' (6.4초 동안 1·2(·4)초 백오프 → 2~3번 기대)'); } A.eq('backoff.live', false);
    A.eq('fallback.ids', ['5001', '5002', '5003', '5004']); A.eq('fallback.open', [false]); A.eq('re.on', true); A.eq('re.open', 1); A.eq('re.j.uniq', 4);
    A.eq('tab2.ws', 0); A.eq('tab2.leader', false); A.eq('tab2.on', true); A.eq('tab2.mem', true); A.eq('tab2.j.uniq', 5); A.eq('tab2.j.n', 2); A.eq('tab1.uniq', 5); A.eq('tab2b', { ws: 1, leader: true });
    for (const k of ['connectMs', 'applyMs', 'reconnMs', 'tab1Ms', 'tab2Ms', 'takeoverMs']) { const v = o[k]; if (!(v >= 0 && v < 3000)) A.fail(k + ': ' + v + 'ms (3초 안 반영 기대)'); } } },
  /* v75~v79 + v91 거래 상세: 순서·HL 스탑 동기화·목표 수정·메모·포지션 %·계획 vs 실제(분석 탭 접힘 펼쳐서) */
  t91: { check(A) { for (const w of W) { A.eq(w + '.sync.stop', 1.2346); A.eq(w + '.sync.ir', 987.654); A.eq(w + '.order2', ['v76-sec v76-review', 'v76-sec v76-manage', 'v75-more', 'deleteTrade']); A.eq(w + '.lev', true);
    A.eq(w + '.v77stop.tg', 150); A.eq(w + '.v77stop.tile', '150'); A.eq(w + '.hold.saved', '보유 테스트');
    A.has(w + '.v91.txt', '포지션 +1.5% · 증거금(3×) +4.6%'); /* v105: 분모 = 진입 금액 4,012(전엔 진입 수량 40 → +153.8%) */ A.eq(w + '.v91.n', 1); A.has(w + '.v79.t', '계획의 12%'); A.has(w + '.v79.dx', '계획보다 일찍 익절'); A.has(w + '.v79.v', '12%만 실현'); } } },
  /* v91 복기·분석 구조 덤프 · 곡선 폭 · 넘침 0 */
  tdump: { check(A) { for (const w of W) { A.eq(w + '.open.open', true); A.eq(w + '.open.over', 0); A.ok(w + '.open.curveW'); A.has(w + '.dump.analysis', '핵심 지표'); A.has(w + '.v91.txt', '포지션 +1.5%'); A.has(w + '.v79.t', '계획의 12%'); } } },
  /* v94 첫 로딩: CSP 그대로 로딩, 첫 그리기 때 분석·새 기록 미리보기·캘린더 기준 달을 한가할 때로 미룸 → 결과는 일반 renderAll과 같음, 바로 화면 이동·새 기록 열기 시 먼저 처리 */
  /* v161: 안 보이는 분석은 v161 지연 그리기(화면 갈 때)로 바뀌어, v94 '한가할 때 분석 그리기' 검사는 &v161=0 으로 */
  t94: { check(A, o) { for (const k of ['hl', 'hl390', 'us']) { A.eq(k + '.n', 300); A.eq(k + '.at.pend', ['ana', 'cal']); /* v112: 닫힌 새 기록 창 미리보기는 renderAll 안에서 건너뜀(열 때 openNew가 계산 → imm.newTrade.qty) */ A.eq(k + '.at.dash', true); A.eq(k + '.at.v63', false);
    A.eq(k + '.after.flushed', 'idle'); A.eq(k + '.after.cal', '2026-09'); A.eq(k + '.after.latest', '2026-09'); A.eq(k + '.after.v63', true); A.eq(k + '.after.v71', true); A.eq(k + '.after.page', 'dashboard');
    A.eq(k + '.same.ana', true); A.eq(k + '.same.wk', true); A.eq(k + '.same.size', true); A.eq(k + '.csp', []); if (!(o[k] && o[k].flushWait >= 0)) A.fail(k + '.flushWait: 미룬 일이 5초 안에 처리되지 않음'); }
    for (const k of ['hl', 'us']) { A.eq(k + '.imm.analysis.act', { pend: false, flushed: 'setPage', v63: true, v71: true, page: 'analysis' }); A.eq(k + '.imm.weekly.act', { pend: false, flushed: 'setPage', v63: true, page: 'weekly' });
      A.eq(k + '.imm.calendar.act', { pend: false, flushed: 'setPage', cal: '2026-09', page: 'calendar' }); A.eq(k + '.imm.newTrade.act', { pend: false, flushed: 'openNew', open: true, qty: true });
      for (const nm of ['analysis', 'weekly', 'calendar', 'newTrade']) A.eq(k + '.imm.' + nm + '.at', ['ana', 'cal']); }
    A.eq('console', []); } },
  /* v95 투자 휴식 권고: 3거래일 연속 실현 손실 → 대시보드 맨 위 배너(무거래일 건너뜀·플러스/0원 끊김·4연속·× 닫기 유지·새 손실일 재표시), HL·US × 1440·390 */
  t95: { check(A) { for (const k of ['HL1440', 'HL390', 'US1440', 'US390']) { const T = k.startsWith('HL') ? '10/31' : '10/30', TD = '2026-10-31' /* v188: 미국도 UTC 날짜(토 12:00 KST = 10/31 UTC) */;
    A.eq(k + '.today', TD); A.eq(k + '.s1.vis', true); A.eq(k + '.s1.first', true); A.eq(k + '.s1.title', '투자 휴식 권고 (3거래일 연속 손실)'); A.eq(k + '.s1.days', ['10/27 −0.50%', '10/28 −1.00%', '10/29 −0.20%']);
    A.eq(k + '.gap.vis', true); A.eq(k + '.gap.days', ['10/26 −0.50%', '10/27 −0.50%', '10/29 −0.50%']); A.eq(k + '.plus.vis', false); A.eq(k + '.zero.vis', false);
    A.eq(k + '.four.title', '투자 휴식 권고 (4거래일 연속 손실)'); A.eq(k + '.four.days', ['10/26 −0.50%', '10/27 −0.50%', '10/28 −1.00%', '10/29 −0.20%']);
    A.eq(k + '.d0.vis', true); A.eq(k + '.d1.vis', false); A.eq(k + '.d1.dis', '2026-10-29'); A.eq(k + '.d2.vis', false); A.eq(k + '.d3.vis', false); A.eq(k + '.d3.dis', '2026-10-29');
    A.eq(k + '.d4.vis', true); A.eq(k + '.d4.first', true); A.eq(k + '.d4.last', k.startsWith('HL') ? '2026-10-31' : '2026-10-30' /* 미국 토요일 → 금요일 칸 */); A.eq(k + '.d4.title', '투자 휴식 권고 (4거래일 연속 손실)'); A.eq(k + '.d4.days', ['10/27 −0.50%', '10/28 −1.00%', '10/29 −0.20%', T + ' −0.40%']); } } },
  /* v96 트레이딩뷰식 차트: 십자선·OHLC 범례·축 끌기 배율·더블클릭 리셋·체결 마커·말풍선·거래량 토글·가로선 도구·터치 길게 누르기 */
  t96: { check(A) { for (const w of W) { A.eq(w + '.mk', { n: 4, buy: 2, sell: 2 }); A.eq(w + '.tags', ['entry', 'last', 'stop', 'target']); A.eq(w + '.ticks.p', true); A.has(w + '.tip', '매수'); A.has(w + '.tip', '수량 30');
    A.eq(w + '.xh', { lines: 2, px: true, tl: true }); A.eq(w + '.leg', { o: true, pct: true, col: true }); A.eq(w + '.yzoom', true); A.eq(w + '.ysame', true); A.eq(w + '.yreset', true);
    A.eq(w + '.xzoom', true); A.eq(w + '.xright', true); A.eq(w + '.xreset', true); A.eq(w + '.vol0', true); A.eq(w + '.vol1', 0); A.eq(w + '.volLs', '0'); A.eq(w + '.vol2', true); A.eq(w + '.hline', 1);
    A.eq(w + '.touch', { on: true, moved: true, kept: true, off: true, pop: false }); } } },
  /* v97 투자 휴식 권고 배너가 재렌더(v12 order:8)·HL 동기화 뒤에도 맨 위 유지, × 만으로 숨김, 실제 연속 손실이 끊기면 숨김, v95Debug */
  t97: { check(A) { for (const k of ['HL1440', 'HL390', 'US1440', 'US390']) { const top = { vis: true, n: 3, firstVisual: true, top: 0 };
    for (const s of ['load', 't2s', 'sync', 'back']) { for (const [f, v] of Object.entries(top)) A.eq(k + '.' + s + '.' + f, v); A.eq(k + '.' + s + '.dis', null); }
    A.eq(k + '.trades', k.startsWith('HL') ? 4 : 3); A.eq(k + '.dbg', { status: 'shown', run: 3, journal: k.startsWith('HL') ? 'hyperliquid' : 'us', days: 3, lastLoss: true, pct: -0.2, memo: false, first: 0 });
    A.eq(k + '.x.vis', false); A.eq(k + '.x.dis', '2026-10-29'); A.eq(k + '.x2.vis', false); A.eq(k + '.xdbg', 'dismissed');
    A.eq(k + '.flip.vis', false); A.eq(k + '.flip.dis', null); A.eq(k + '.fdbg', { status: 'no-streak', run: 0, lastPlus: true }); } } },
  /* v98 보유 비중 HL 전체 계좌(USDC 1,000 + 현물 500) 기준 · 현물 조각 · 청산 % 분모 · 현물 계산 중/실패면 USDC 기준 · US 그대로 */
  t98: { check(A) { for (const k of ['HL1440', 'HL390']) { const P = (s, f, v) => A.eq(k + '.' + s + '.' + f, v);
    P('ok', 'center', ['전체 계좌', '1,500.00', '현물 포함']); P('ok', 'rows', { 'p:ETH': ['13.3%', '200.00'], 'p:BTC': ['6.7%', '100.00'], spot: ['33.3%', '500.00'], free: ['46.7%', '700.00'] });
    A.has(k + '.ok.meta', '사용 증거금 ÷ 전체 계좌(현물 포함)'); P('ok', 'note', '전체 계좌 = USDC 1,000.00 + 현물 500.00'); P('ok', 'spotSub', '현물 평가액 · UBTC'); P('ok', 'freeSub', 'USDC − 사용 증거금 합');
    P('ok', 'liqTotal', '계좌 −38.00%'); P('ok', 'ethLiq', 32.67); A.has(k + '.ok.liqNote', '분모 전체 계좌(현물 포함) $1,500.00');
    P('notional', 'rows', { 'p:ETH': ['133.3%', '2,000.00'], 'p:BTC': ['66.7%', '1,000.00'], spot: ['33.3%', '500.00'] }); A.has(k + '.notional.meta', '포지션 규모 ÷ 전체 계좌(현물 포함)'); A.has(k + '.notional.expoSub', '÷ 전체 계좌 1,500.00');
    for (const s of ['pending', 'fail']) { P(s, 'center', ['BALANCE (USDC)', '1,000.00', '현물 계산 중']); P(s, 'rows', { 'p:ETH': ['20%', '200.00'], 'p:BTC': ['10%', '100.00'], free: ['70%', '700.00'] }); P(s, 'spotRow', false);
      A.has(k + '.' + s + '.meta', 'BALANCE(USDC) · 현물 계산 중'); A.has(k + '.' + s + '.note', '현물 계산 중'); P(s, 'ethLiq', 49); P(s, 'liqTotal', '계좌 −57.00%'); }
    A.eq(k + '.failErr', true); } A.eq('US', { card: true, v98: false, spotWord: false }); } },
  /* v99 복수매매 감지: 쿨다운(정확히 15분 포함·15분 1초 제외·UTC 날짜 넘김) · US 갈아타기(ET 날짜) · 3연패 후 진입 · 위험 키움(쿨다운 안 / 같은 날 다음 거래) · 이익 청산 뒤 미표시 · 월간 집계 · 칩 저장 · 설정 */
  t99: { check(A) {
    for (const k of ['HL1440', 'HL390']) { const P = (p, v) => A.eq(k + '.' + p, v);
      P('n', 12); P('dbg.S2', { gap: 5, f: ['revenge'] }); P('dbg.P2.f', []); P('dbg.F2.f', []); P('dbg.F3.f', []); P('dbg.G', { gap: 10, f: ['revenge'] }); P('dbg.A.f', []);
      P('dbg.B', { gap: 15, f: ['revenge', 'riskup'] }); P('dbg.C', { gap: 15.02, f: [] }); P('dbg.D', { gap: 60, f: ['maxloss', 'riskup'] });
      P('rec.B', { gap: '직전 손실 후 15분', b: ['복수매매 의심', '위험 키움!'], why: [] }); P('rec.C', { gap: '직전 손실 후 15분', b: [], why: [] }); P('rec.D.b', ['3연패 후 진입', '위험 키움!']);
      P('rec.G.b', ['복수매매 의심']); P('rec.A', undefined); P('rec.P2', undefined); P('rec.F3.gap', '직전 손실 후 10시간');
      P('link', { proc: '규칙 위반', procOk: '규칙 준수', tags: ['복수매매 의심', '위험 키움'], det: ['v99revenge', 'v99riskup'] });
      P('detail', { gap: '직전 손실 후 15분', b: ['복수매매 의심', '위험 키움'], why: 0, auto: ['복수매매 의심', '위험 키움'] });
      P('ana.cost', ['복수매매 의심', '위험 키움', '3연패 후 진입']); P('ana.pat', ['표시 없음:8', '복수매매 의심:3', '3연패 후 진입:1', '위험 키움:2']);
      P('m10', { open: true, month: '2026년 10월', flagged: '3건', total: '−90.00', without: '−120.00', meta: '10월 표시 3건 · 위반 3건',
        rows: { revenge: ['복수매매 의심', '2', '−50.00', '50%'], maxloss: ['3연패 후 진입', '1', '+80.00', '100%'], riskup: ['위험 키움', '2', '−20.00', '50%'], v111order: ['주문 실수', '0', '—', '—'] /* v111: HL 월간 표 '주문 실수' 줄 */ }, why: null, prev: false, next: true, empty: null });
      P('m9.month', '2026년 9월'); P('m9.flagged', '1건'); P('m9.total', '−60.00'); P('m9.without', '−50.00'); P('m9.rows.revenge', ['복수매매 의심', '1', '−10.00', '0%']); P('m9.prev', true); P('m9.next', false); P('mBack', '2026년 10월');
      P('set0', { cool: '', max: '', ph: '기본 15', vis: true });
      P('set1', { cool: 20, max: 2, dbg: { S2: ['revenge'], F3: ['maxloss'], G: ['revenge'], B: ['revenge', 'riskup'], C: ['revenge', 'maxloss'], D: ['maxloss', 'riskup'] } });
      P('setInvalid', 20); P('setClr', [false, 15]); }
    for (const k of ['US1440', 'US390']) { const P = (p, v) => A.eq(k + '.' + p, v);
      P('n', 6); P('et', [true, true]); P('dbg.U2', { gap: 15, f: ['revenge', 'switch(표시)'] }); P('dbg.U3.f', []); P('dbg.U4', { gap: 300, f: ['switch(표시)'] }); P('dbg.U8', { gap: 20, f: ['switch(표시)'] });
      P('rec.U2', { gap: '직전 손실 후 15분', b: ['복수매매 의심', '갈아타기~'], why: ['미리 정한 가격', '강해 보여서'] }); P('rec.U3', { gap: '직전 손실 후 3시간', b: [], why: [] }); P('rec.U8.b', ['갈아타기~']);
      P('link', { proc: '규칙 위반', procOk: '규칙 준수', tags: ['복수매매 의심'], det: ['v99revenge'] }); P('detail.b', ['복수매매 의심', '갈아타기']); P('detail.why', 2);
      P('ana.pat', ['표시 없음:3', '복수매매 의심:1', '갈아타기:3']);
      P('m10.flagged', '3건'); P('m10.total', '−$30.00'); P('m10.without', '−$70.00'); P('m10.meta', '10월 표시 3건 · 위반 1건'); P('m10.rows.switch', ['갈아타기', '3', '+$30.00', '67%']); P('m10.why', '강해 보여서 0 · 미리 정한 가격 0 · 미답 3');
      P('chipN', 1); P('chip0', { why: 'strong', dlg: false, b: ['갈아타기 · 강해 보여서'], on: ['강해 보여서'] }); P('chip1', { proc: '규칙 위반', saved: true }); P('chip2', { why: 'strong' });
      P('m10b.without', '−$50.00'); P('m10b.meta', '10월 표시 3건 · 위반 2건'); P('m10b.why', '강해 보여서 1 · 미리 정한 가격 0 · 미답 2'); P('chip3', { why: null, proc: '규칙 준수' });
      P('set1', { cool: 20, max: 2, dbg: { U2: ['revenge', 'switch(표시)'], U4: ['switch(표시)'], U8: ['revenge', 'switch(표시)'] } }); P('setInvalid', 20); P('setClr', [false, 15]); } } },
  /* v100 일지 칩 반응 속도: 칩 10종 같은 작업 안 반영 · 마우스 클릭→다음 프레임 <50ms · 클릭 뒤 350ms 안 80ms 넘는 long task 0 · 저장 중 5연타 모두 반영(다시 시도 알림 없음) · 잠금 중 타이핑 유지 · 저장본=state=화면 · 창 열린 동안 renderAll 0 · 새로고침 유지 · US v99 칩은 목록만 다시 그림 */
  t100: { check(A, o) { const want = '{"react":true,"tfIn":"1h","tfOut":"ltf","setup":"EP","conf":2,"cond":"좋음","grade":"B","emo":{"pre":["확신"],"mid":["인내"],"post":["만족"]},"stopNote":"직전 저점 아래 ABC"}';
    for (const w of W) { const P = (p, v) => A.eq(w + '.' + p, v);
      P('n', 320); P('detail', { chart: true, v92: true, v63: true, v71: true });
      P('sync', { pre: true, grade: true, react: true, tfIn: true, tfOut: true, setup: true, conf: true, cond: true, mid: true, post: true });
      P('frameOk', true); P('lt80', 0); P('busy', { react: true, uiReact: true, tfIn: '1h', toast: false }); P('typed', '직전 저점 아래 ABC');
      P('check.stopLi', true); P('check.n', '5/5'); P('check.want', '5/5'); A.ok(w + '.score.ui'); P('score.ui', o[w] && o[w].score && o[w].score.want);
      P('match', { savedState: true, uiState: true }); P('scroll', 0); P('renderWhileOpen', 0); P('renderAfterClose', { full: true, dirty: false, pending: 0 });
      P('savedFinal', true); P('reload', true); P('stateSum', want); }
    A.eq('US', { chip: true, saved: 'strong', proc: '규칙 위반', recordsOnly: true, badge: '갈아타기 · 강해 보여서' }); } },
  /* v101 일지 저장 유실: 칩 6종·텍스트칸 5종 × 입력 0.1초 뒤 (t101) 닫기 버튼·Esc·다른 거래 열기 (t101b) 새로고침·숨김/pagehide (t101d) 저장 못 끝낸 채 새로고침 → 다음 실행에서 11칸 되살림 (t101c) 다른 창 저장·원격 반영 → state·저장본(v83Read)·다시 연 화면 모두 값 유지.
     t101 추가: 입력 중 renderDetail·v63PaintDetail 뒤 값·포커스 유지, 저장 2번 실패 → 알림 + 재시도 3번째에 저장(값 안 되돌림) */
  t101: { check(A) { A.eq('n', 33); A.eq('okN', 33); A.eq('repaint', { val: '입력 중 다시 그리기 끝', focus: true }); A.eq('repaintSaved', '입력 중 다시 그리기 끝');
    A.eq('failRetry', { toast: true, state: true, saved: true, tries: 3 }); } },
  t101b: { check(A) { A.eq('n', 22); A.eq('okN', 22); } },
  t101d: { check(A) { A.eq('n', 11); A.eq('okN', 11); A.eq('rec_kill', 11); } },
  t101c: { check(A) { A.eq('n', 22); A.eq('okN', 22); } },
  /* v102 '복기 저장'이 일지 글을 지우던 버그: 글칸 5종 × (칸 밖 안 누름·누름) + 칩 5종 + 전부 + 복기 폼 자체 값 + 정정 칸↔왜 샀나 동기화 + 셋업 칩 뒤 선택 + 계획·기준값·스탑·추매 사유 저장 + state 교체 뒤 저장 + 다른 폼 저장 실패 → state·저장본·다시 연 화면·새로고침 모두 유지 */
  t102: { check(A) { A.eq('n', 26); A.eq('okN', 26); A.eq('reloadN', 26); A.eq('reloadOk', 26); A.eq('foldSynced', '왜 샀나 먼저'); A.eq('cardSynced', '정정 칸 나중'); A.eq('selSynced', 'EP');
    A.eq('swapPlan', { state: '교체 뒤 실패 조건', saved: '교체 뒤 실패 조건' }); } },
  /* v103 차트 그리기 도구: 하나 그리면·취소하면 '보기'(버튼 강조 포함), 그리는 도중 유지, 끌기 편집은 모드 그대로, 그린 것 저장 / 셋업 '빗각' 선택지·저장·새로고침·분석 */
  t103: { check(A) { const V = { mode: 'view', on: 'view', pend: false };
    for (const w of ['w1440', 'w390']) { A.eq(w + '.note', { ...V, added: 1 }); for (const k of ['noteEsc', 'noteEmpty', 'trendEsc']) A.eq(w + '.' + k, { ...V, added: 0 });
      A.eq(w + '.noteSwitch', { mode: 'trend', on: 'trend', pend: false, added: 0 }); A.eq(w + '.trendMid.mode', 'trend'); A.eq(w + '.trendMid.pend', true); A.eq(w + '.trend', { ...V, added: 1 });
      A.eq(w + '.dialogOpen', true); A.eq(w + '.overflow', false); }
    A.eq('w390.final', ['note', 'trend']); A.eq('w390.stored', ['note', 'trend']);
    const w = 'w1440'; for (const k of ['hline', 'rect', 'zz', 'zzEnter', 'cv', 'rrl', 'rrs']) A.eq(w + '.' + k, { ...V, added: 1 });
    for (const k of ['zzStop', 'cvEsc']) A.eq(w + '.' + k, { ...V, added: 0 });
    for (const [k, m] of [['hlineMid', 'hline'], ['rectMid', 'rect'], ['zzMid', 'zz'], ['zzUndo', 'zz'], ['cvMid', 'cv']]) { A.eq(w + '.' + k + '.mode', m); A.eq(w + '.' + k + '.pend', true); }
    const all = ['cv', 'hline', 'note', 'rect', 'rr', 'rr', 'trend', 'zz', 'zz']; A.eq(w + '.final', all); A.eq(w + '.stored', all);
    A.eq(w + '.dragNote', { found: true, moved: true, mode: 'note', n: 9 }); A.eq(w + '.dragZz', { found: true, moved: true, mode: 'view', n: 9 });
    A.eq('setup.options', ['미분류', '베이스 돌파', 'EP', '눌림', '평균회귀', '빗각', '기타']); for (const k of ['newSetup', 'filter', 'chip', 'select', 'analysis']) A.eq('setup.' + k, true);
    for (const k of ['before', 'after', 'stored']) A.eq('setup.' + k, ['loss', 'tg']); A.eq('setup.others', ['big:미분류']);
    /* 손익비 상자 → 최초 손절·목표·1R·계획 손익비(HL SL 없이 끝난 숏), 끌면 따라감, 손으로 고친 최초 손절·사용자 목표·HL 최초 손절은 그대로 */
    A.eq('rr.pre.stop0', null); A.eq('rr.pre.r1', null);
    A.eq('rr.open', { stop0: 2315.5, src: 'chart', stop: 2315.5, target: 2298.8, r1: 18.026, plan: 2.34, R: 2.289, planRR: 2.34, rrOk: true }); A.eq('rr.text', { noPlan: false, r1: true });
    A.eq('rr.drag.stop0', 2316.5); A.eq('rr.drag.stop', 2316.5); A.eq('rr.drag.r1', 21.6312); A.eq('rr.drag.plan', 2.34); /* v131: 계획 손익비는 첫 청산 때 고정 — 끝난 거래 상자를 끌어도 유지(예전 v103은 1.95로 따라감). 테스트 상자 id(b1)엔 만든 시각이 없어 청산 전 상자로 봄; 실제 상자 id는 만든 시각이 있어 청산 뒤 그린 상자면 따라감(t131 LATE) */
    A.eq('rr.manual.stop0', 2318); A.eq('rr.manual.src', null);
    A.eq('rr.user.stop0', 2320); A.eq('rr.user.target', 2290); A.eq('rr.user.src', null); A.eq('rr.hl.stop0', 2316); A.eq('rr.hl.src', null); A.eq('rr.hl.target', 2298.8);
    A.eq('rr.reload.es.stop0', 2318); A.eq('rr.reload.es.r1', 27.039); A.eq('rr.reload.eu.target', 2290); A.eq('rr.reload.eh.stop0', 2316); } },
  /* v104 HL 요청 한도: 탭 2개 분당 가중치(v103 실측 ≈632), 숨은 탭 0, 계속 429면 재시도 폭주 없음, 차트 첫 표시·IndexedDB 봉 캐시·429 중 이전 봉+안내 */
  t104: { check(A, o) { if (!(o.dash && o.dash.perMin <= 150)) A.fail('dash.perMin ' + (o.dash && o.dash.perMin) + ' > 150'); A.eq('hidden.n', 0);
    if (!(o.r429 && o.r429.n <= 12)) A.fail('r429.n ' + (o.r429 && o.r429.n) + ' > 12'); if (!(o.r429 && o.r429.cool >= 2)) A.fail('r429.cool < 2');
    for (const k of ['first', 'open']) if (!(o.chart && o.chart[k] >= 0 && o.chart[k] <= 1500)) A.fail('chart.' + k + ' ' + (o.chart && o.chart[k]) + 'ms');
    if (!(o.chart && o.chart.r429 >= 0 && o.chart.r429 <= 1500)) A.fail('chart.r429 ' + (o.chart && o.chart.r429)); A.has('chart.note', '속도 제한'); A.eq('chart.stillSvg', true);
    if (!(o.chart && o.chart.reload >= 0 && o.chart.reload <= 1500)) A.fail('chart.reload'); A.eq('chart.reloadReq', 0); } },
  /* v105 손익비 상자: 끈 뒤 10초 외부 갱신에도 좌표 불변·끄는 중 다시 그리기 무시·HL SL 유지, 라벨 호버/탭 때만, xyz 포지션 %, 타이핑 지연 */
  t105: { check(A, o) { const b = o.box || {}; A.eq('box.lab0', '0'); A.eq('box.lab1', '1'); A.eq('box.lab2', '0'); A.eq('box.tpMoved', 30); A.eq('box.slShift', 0); A.eq('box.enShift', 0);
    if (!(b.after10 <= 1)) A.fail('box.after10 ' + b.after10 + 'px'); if (!(Math.abs(b.slRelease) <= 2)) A.fail('box.slRelease ' + b.slRelease); if (!(b.slOthers <= 1)) A.fail('box.slOthers ' + b.slOthers);
    if (!(Math.abs(b.midDragDy) <= 2)) A.fail('box.midDragDy ' + b.midDragDy); A.eq('box.stopAfter', 2280);
    A.eq('touch.lab0', '0'); A.eq('touch.lab1', '1'); A.eq('touch.lab2', '0');
    A.near('xyz.p', 0.1332, 0.0005); A.eq('xyz.base', 111440); A.eq('xyz.base2', 55720); A.has('xyz.txt', '포지션 +0.13%');
    const t = o.type || {}; if (!(t.n >= 15 && t.avg < 16 && t.max < 50)) A.fail('type ' + JSON.stringify(t)); A.has('type.saved', '가격 반응 확인 후 진입 ABC def');
    /* v106 일지 빈 칸 */ A.eq('gaps.list', ['gB']); A.eq('gaps.rrBad.bad', true); A.eq('gaps.x', 1); A.eq('gaps.after', { shown: false, hide: true }); A.eq('gaps.saved', true); A.has('gaps.box', 'bad'); A.has('gaps.box', '미달'); } },
  /* v107 HL 계좌 총액: v104 캐시를 거쳐도 잔고 갱신 성공(통합 계정 USDC total), 미실현 변화 따라감, dex 이중 합산 없음, 갱신 실패 시 '⚠ N분 전 값', v107Debug 차이 0 */
  t107: { skipGeneric: ['err'], check(A, o) { A.eq('first.eq', 18000); A.eq('first.err', null); A.eq('first.mode', 'unifiedAccount'); A.eq('first.basis', 50700); A.has('first.tile', '50,700.00');
    A.eq('second.eq', 18250); A.eq('second.err', null); A.has('second.tile', '50,950.00'); A.eq('absNet', 1);
    A.eq('dbg.HL정의총액', 50950); A.eq('dbg.앱표시총액', 50950); A.eq('dbg.차이', 0); A.eq('dbg.스테이킹_참고', 800);
    A.eq('stale.err', 'HL 500'); A.has('stale.tile', '⚠ 거래계좌 10분 전 값'); A.eq('recovered.err', null); if (/⚠ 거래계좌/.test((o.recovered || {}).tile || '')) A.fail('recovered.tile still warns'); } },
  /* v108 일지 빈 칸: 1440·390 같은 판정, 카드에 '이 기기 일지 기준 · 앱 버전'(모바일에서도 보임), 클라우드 새 저장본 안내(revision만 조회), 설정 열기 */
  /* v132: 일지 빈 칸 새 기준(진입 코멘트·청산 코멘트) → gA도 '청산 코멘트 없음'(청산 쪽 옛 칸 없음)으로 목록에 들어옴. 예전 기준(['gB'])은 ?v132=0 */
  t108: { check(A) { for (const w of W) { A.eq(w + '.list', ['gA', 'gB']); A.eq(w + '.src.vis', false) /* v198 출처 줄 숨김 */; A.eq(w + '.src.hasVer', true); A.has(w + '.src.txt', '이 기기에 저장된 HL 일지 기준'); A.eq(w + '.cloud0', false);
    A.eq(w + '.cl.shown', true); A.has(w + '.cl.txt', '버전 7'); A.eq(w + '.cl.urls', ['select=revision,updated_at']); A.eq(w + '.cl.afterSame', false); A.eq(w + '.cl.again', true);
    A.eq(w + '.page', 'settings'); A.eq(w + '.dbg', { journal: 'HL', local: 5, cloud: 7, gaps: ['gA', 'gB'], hidden: ['gC'] }); } } },
  /* v110 PC·모바일 자동 동기화(모의 클라우드 · 두 컨텍스트 1440/390): 첫 병합 · 다른 칸 둘 다 · 같은 칸 최신 + 진 값 사본 '충돌 1건' → 진 값으로 바꾸기 양쪽 반영 · 그림 양쪽(V100 경로) ·
     입력 중 칸·포커스 유지(진 값 사본) · kPEPE 체결 지연·순서 뒤바뀜(POSITION_GAP 보류)에도 롱 메모·그림 유지 → 숏 '뒤집힘' 링크 · 예전 사본 1회 되살림 · v83 두 창 칸 병합 · 로컬 기록 되살리기 · 디바운스 자동 저장 · 포커스 자동 받기 */
  t110: { check(A) { A.eq('s0.mobTrades', ['gA', 'gB', 'gC']); A.eq('s0.cas0', [0, 1]);
    const both = ['PC 진입 근거', '모바일 스탑 이유']; A.eq('s1.pc', both); A.eq('s1.mob', both); A.eq('s1.saved', both); A.eq('s1.cloud', both);
    /* v119: 같은 칸 충돌은 PC 값(모바일이 더 최근이어도) */
    A.eq('s2.pc', 'PC 청산'); A.eq('s2.mob', 'PC 청산'); A.eq('s2.pcChip', { txt: '충돌 1건', vis: true }); A.eq('s2.mobChip', { txt: '충돌 1건', vis: true });
    A.eq('s2.conf', [{ tradeId: 'gB', field: 'exitNote', kept: 'PC 청산', lost: '모바일 청산' }]); A.eq('s2.pop.vis', true); A.has('s2.pop.txt', '모바일 청산'); A.has('s2.pop.txt', 'PC에서 고친 값을 남겼어요');
    A.eq('s2.useLocal', '모바일 청산'); A.eq('s2.pcLeft', 0); A.eq('s2.mobAfter', '모바일 청산'); A.eq('s2.mobLeft', 0);
    A.eq('s3.pcDraw', { v100: 1, saved: ['p1'] }); A.eq('s3.mobDraw', { v100: 1, saved: ['m1'] }); A.eq('s3.pc', ['m1', 'p1']); A.eq('s3.mob', ['m1', 'p1']); A.eq('s3.cloud', ['m1', 'p1']);
    const typed = 'PC 진입 근거 + 모바일 입력 중'; A.eq('s4.typing', { val: typed, focus: true, state: typed }); A.eq('s4.mob', typed + ' 끝'); A.eq('s4.pc', typed + ' 끝'); A.eq('s4.cloud', typed + ' 끝'); A.eq('s4.conf', ['PC 새 근거']);
    A.eq('s5.a.0.e', 20); A.eq('s5.b', [{ id: 'auto:hyperliquid:a8a32d43f025ad68:7000000:long', dir: 'long', st: 'OPEN', held: true, e: 20, f: 0, note: 'kPEPE 롱 근거', chart: ['k1'] }]);
    A.eq('s5.c', [{ id: 'auto:hyperliquid:a8a32d43f025ad68:7000000:long', dir: 'long', st: 'CLOSED', held: false, e: 20, f: 15, note: 'kPEPE 롱 근거', chart: ['k1'] }, { id: 'auto:hyperliquid:a8a32d43f025ad68:7000034:short', dir: 'short', st: 'CLOSED', held: false, e: 24, f: 21, note: '', chart: [] }]);
    A.eq('s5.gapSeen', 1); A.has('s5.flip.txt', '같은 주문으로 청산된 직전 롱'); A.eq('s5.flip.vis', true); A.eq('s5.opened', 'auto:hyperliquid:a8a32d43f025ad68:7000000:long'); A.has('s5.back', '숏으로 뒤집힘');
    A.eq('s5.tag', false); /* v111: 같은 주문 반전 거래는 '뒤집힘' 대신 '주문 실수' 배지(t111) */ A.eq('s5.tagLong', false); A.eq('s5.once', { n1: 2, n2: 0, entryNote: '예전 근거', stopNote: '지금 글', chart: ['o1'], flag: ['z1'] }); A.eq('s5.mob', { note: 'kPEPE 롱 근거', chart: ['k1'], st: 'CLOSED' });
    A.eq('s6.save2', true); A.eq('s6.stored', { hold: 'A창 글', fills: 2, sh: 11, chart: ['m1', 'p1'] }); A.eq('s6.typingBlur', false); A.eq('s6.pcMem', { hold: 'A창 글', fills: 2 });
    A.ok('s7.list'); A.eq('s7.opts', ['review']); A.eq('s7.after', '되살릴 사후 메모'); A.ok('s7.snaps'); A.eq('s7.box.replace', true); A.eq('s7.box.auto', true);
    A.eq('s8.pushed', true); A.eq('s8.cloud', '자동 저장 확인'); A.eq('s8.pc', '자동 저장 확인'); A.has('s8.headPc.txt', '동기화됨'); A.has('s8.headMob.txt', '동기화됨'); A.eq('s8.headMob.vis', false) /* v200 ⑨: 정상 '동기화됨'은 상태 점(초록)으로 — 실패 칩은 그대로 보임 */;
    A.eq('dbg.pc.ready', true); A.eq('dbg.pc.lastErr', ''); A.eq('dbg.mob.ready', true); A.eq('dbg.mob.lastErr', ''); A.eq('cas.bad', 0); } },
  /* v109 차트 그리기 자석(끔→약→강 순환·기기 저장, 강 = 가장 가까운 O·H·L·C·봉 가운데, 약 = 12px 안만, 끔 = 그대로, Ctrl 반전, 끌기 3종, 모바일 탭) · 위험 % 분모(현물 조회 전 보류·계산 중 지금 계좌·마감 현물 포함·상세 다시 그림) */
  t109: { check(A, o) { for (const w of W) { A.eq(w + '.btn0.txt', '자석 끔'); A.eq(w + '.cyc', ['weak', 'strong', 'off'].map((m, i) => ({ mode: m, eff: m, txt: '자석 ' + ['약', '강', '끔'][i], pressed: String(m !== 'off'), inTools: true, vis: true, store: m })));
    A.eq(w + '.strong', { a: true, b: true, aIsHigh: true, dpxA: 40, hint: true }); A.eq(w + '.weak', { farRaw: true, farNotSnap: true, nearSnap: true, nearDpx: true }); A.eq(w + '.off', { a: true, b: true, bNotSnap: true });
    A.eq(w + '.dragTrend', { found: true, snap: true }); A.eq(w + '.dragBox', { found: true, snap: true, slOnly: true }); A.eq(w + '.dragRect', { found: true, snap: true }); A.eq(w + '.store', 'strong'); }
    A.eq('w1440.ctrlBtn.txt', '자석 강 (Ctrl)'); A.eq('w1440.ctrl', { a: true, b: true, btnAfter: '자석 끔' }); A.eq('w1440.dot', true);
    A.eq('risk.oldWay', 2.95); A.eq('risk.pending', { basis: null, pct: null, risk: null, codes: [], spot: 'pending', fallback: false, hold: true, detail: null });
    A.eq('risk.dlg0.m', null); A.eq('risk.afterSpot.dlg', '포지션 위험 2.88%'); A.eq('risk.afterSpot.redo', 1); A.eq('risk.afterClose', { dlg: '포지션 위험 2.89%', redo: 2 });
    A.eq('risk.computing.basis', 52010.92); A.eq('risk.computing.pct', 1.03); A.eq('risk.computing.codes', []); A.eq('risk.computing.fallback', true);
    A.eq('risk.closed.basis', 51863); A.eq('risk.closed.pct', 1.04); A.eq('risk.closed.codes', []); A.eq('risk.closed.fallback', false);
    A.eq('risk.zero.basis', 18240); A.eq('risk.noAddr.basis', 18240);
    /* 자동 감지 오감지 · 무시 */
    for (const w of ['dis1440', 'dis390']) { A.eq(w + '.before.chips', ['risk', 'v99revenge', 'v99riskup']); A.eq(w + '.before.x', 3); A.eq(w + '.before.proc', '규칙 위반');
      A.eq(w + '.afterRisk.chips', ['v99revenge', 'v99riskup']); A.eq(w + '.afterRisk.hid', '숨긴 감지 1개'); A.eq(w + '.afterRisk.ds', ['risk']); A.eq(w + '.afterRisk.score', 70);
      A.eq(w + '.afterAll', { chips: [], x: 0, hid: '숨긴 감지 3개', ds: ['risk', 'v99revenge', 'v99riskup'], proc: '미평가', tags: [], v99: [], score: 70, det: [], pre: [], dlgOpen: true });
      A.eq(w + '.stored', ['risk', 'v99revenge', 'v99riskup']); A.eq(w + '.reload.hid', '숨긴 감지 3개'); A.eq(w + '.reload.proc', '미평가');
      A.eq(w + '.saved', { proc: '규칙 위반', tags: ['과도한 위험 배정'], ds: ['risk', 'v99revenge', 'v99riskup'] });
      A.eq(w + '.unFound', true); A.eq(w + '.restored.chips', ['risk', 'v99revenge', 'v99riskup']); A.eq(w + '.restored.ds', null); A.eq(w + '.restored.proc', '규칙 위반');
      A.eq(w + '.restored.pre', ['계획 외 진입', '과도한 위험 배정']); A.eq(w + '.stored2', 'none'); A.eq(w + '.dialogs', []); } } },
  /* v111: 주문 실수(kPEPE 10-30 22:05:13 KST 한 주문 반전 = 실제 11-03 22:05 건 · ETH 4분59초 창 · BTC 5분1초 아님 · 서버 flip_alerts 병합 · × 숨김/다시 보기 · 월간) · 타이핑 중 미룸 · 자동 높이 · 복기 필요 기준 */
  t111: { check(A, o) {
    A.eq('m.trades', [{ dir: 'long', st: 'CLOSED' }, { dir: 'short', st: 'CLOSED' }]);
    A.eq('m.model', [{ coin: 'ETH', dir: 'short', kind: 'window', src: 'app', gap: 299, prevSize: 2, newSize: 2, oid: '91003', tid: '21', time: '13:04:59' }, { coin: 'kPEPE', dir: 'short', kind: 'order', src: 'app', gap: 0, prevSize: 4456063, newSize: 10020607, oid: '880004', tid: '7000034', time: '13:05:13' }]);
    A.eq('m.tagShort', { mis: 1, flip: 0 }); A.eq('m.tagLong', { mis: 0, flip: 0 }); A.eq('m.tagE2', { mis: 1, flip: 0 }); A.eq('m.tagB2', { mis: 0, flip: 0 });
    A.eq('m.pull', true); A.eq('m.model2.0.src', 'app+server'); A.eq('m.flipReads', 1); A.eq('m.listMis', true); { const w = ((o && o.m && o.m.writes) || []).filter(x => !/journal_digest_put/.test(x)); if (w.length) A.fail('m.writes (v174 일지 요약 쓰기 제외) ' + JSON.stringify(w)); }
    A.eq('m.det', { mis: true, desc: '주문 실수한 주문으로 롱 4,456,063 청산 + 숏 10,020,607 진입 · 10/30 22:05:13 KST · reduce-only 아님', boxes: 1, hid: false, over: false });
    A.eq('m.afterX.det.mis', false); A.eq('m.afterX.det.hid', true); A.eq('m.afterX.dis', ['v111order']); A.eq('m.afterX.tag', { mis: 0, flip: 1 }); A.eq('m.saved', ['v111order']);
    A.eq('m.monthHidden.n', 1); A.eq('m.restored.det.mis', true); A.eq('m.restored.dis', null);
    A.eq('m.month', { row: ['주문 실수한 주문 반전 1 · 5분 안 1', '2', '−57.35', '50%'], n: 2, closed: 2, usd: -57.35, win: 50, meta: '10월 표시 3건 · 위반 3건 · 주문 실수 2건' }); A.eq('m.expectUsd', -57.35);
    A.eq('t.during', { same: true, focus: true, flush: 0, detail: 2, render: 1, sync: 1, syncRet: false, queued: ['flush', 'light:wB1', 'mirror', 'renderAll', 'renderDetail', 'sync'] });
    A.eq('t.after', { queued: [], redrawn: true, focus: true, val: '입력 중 다시 그리기 끝', saved: '입력 중 다시 그리기 끝', flushed: true });
    for (const w of ['a.pc', 'mob.auto']) for (const k of ['entry', 'review']) { A.eq(w + '.' + k + '.scroll', false); A.eq(w + '.' + k + '.tall', true); A.eq(w + '.' + k + '.auto', true); }
    A.eq('a.grow', { more: true, scroll: false }); A.eq('a.read', { len: 147, end: true });
    const no = { need: false, api: false, tg: false, v18: false };
    A.eq('r.r_none', { need: true, api: false, tg: false, v18: true }); A.eq('r.r_entryOnly', { need: true, api: false, tg: false, v18: true });
    for (const k of ['process', 'grade', 'emo', 'exitNote', 'postEval', 'review', 'open']) A.eq('r.r_' + k, no);
    A.eq('r.r_quick', { need: false, api: false, tg: true, v18: false }); A.eq('r.pendingIds', ['r_entryOnly', 'r_none']);
    A.eq('mob.det', { mis: true, over: false, doc: false }); A.eq('mob.afterTap', { dis: ['v111order'], hid: true }); A.eq('dialogs', 0); } },
  t112: { check(A) {
    A.eq('m.daily', { keys: ['2026-11-01', '2026-11-02', '2026-11-03'], conf: 0 });
    A.eq('m.nested', { d1: ['PC 잘한 점', '폰 실수', 3000], d2: '폰 11-02', wFocus: ['손절', 'PC 집중', '폰 집중'], w45: 'PC W45', conf: 0 });
    A.eq('m.sameField', { memo: '폰 메모', conf: [['dailyReviews.hl.2026-11-01.memo', '폰 메모', 'PC 메모', '__top']], label: '일간 복기 11-01 · 메모' });
    A.eq('m.execEdit', { price: 101.5, note: '폰 메모', conf: 0 }); A.eq('m.execEditRev', { price: 101.5, note: '폰 메모' }); A.eq('m.execDelete', { n: 1, review: '폰 복기' });
    A.eq('m.execBoth', { price: 102, conf: [['entries', 101]] }); A.eq('m.fillReview', { n: 2, comp: 'followed' });
    A.eq('m.arrays', { dis: ['limit', 'risk', 'v111order'], vio: ['물타기', '손절 미준수'], pre: ['FOMO', '조급', '차분'], conf: 0 }); A.eq('m.arraysNoBase', ['a', 'b']);
    A.eq('m.goals', ['2026-W44', '2026-W45', '2026-W46']); A.eq('m.delCache', ['a']); A.eq('m.canon', true); A.eq('m.strip', true);
    A.eq('i.first', 'pushed'); A.eq('i.detail.ta', true); A.eq('i.detail.card', true); A.eq('i.detail.mfe', true); A.eq('i.detail.v63x', true);
    A.eq('i.edit', 'same'); A.eq('i.poll', 'same'); A.eq('i.after.cas', 0); A.eq('i.after.rev', 0); A.eq('i.after.heads', 1); A.eq('i.after.fulls', 0); A.eq('i.after.fast', true); A.eq('i.after.clean', true); A.ok('i.after.cached');
    A.eq('i.real', { r: 'pushed', cas: 1, cloud: '실제 편집', v63x: false });
    A.eq('d.set', true); A.eq('d.ret', false); A.eq('d.after.baseReview', ''); A.eq('d.after.local', '안 올린 이 기기 글');
    A.eq('e.a', 'pushed'); A.eq('e.b', 'pushed'); A.eq('e.cloud', { a: 'A탭 글', b: 'B탭 글' }); A.eq('e.tabBase', true);
    A.eq('s.hold.day', true); A.eq('s.hold.hit', false); A.eq('s.hold.pct', null); A.eq('s.hold.mode', 'close'); A.eq('s.hold.why', 'spot'); A.has('s.hold.txt', '현물 계산 중');
    A.eq('s.panel', { hold: true, reached: false }); A.eq('s.pre', ['하루·이번 주·이번 달 손실 한도: HL 현물 계산 중이라 판정 보류 — 받으면 다시 계산해요.']);
    A.eq('s.limitOverrideHidden', true); A.eq('s.widget', { badge: '한도 계산 중', day: false }); A.eq('s.spot', { items: 1, st: 'held' });
    A.eq('s.after.hold', false); A.eq('s.after.hit', false); A.eq('s.after.pct', -1.5); A.eq('s.after.spot', 1000); A.eq('s.after.value', 2000); A.eq('s.after.panelHold', false); A.eq('s.after.txt', '전일 마감 2,000.00 USDC (현물 포함)'); } },
  /* v113 거래 기록 목록 경량화(화면 폭에 맞는 목록 하나 · 처음 표 100/카드 50 · 끝 근처 자동/더 보기, 건수는 전체) + 동기화·HL 요청 멈춤 방지(시간 제한·실패 칩 재시도) */
  t113: { check(A) {
    const row = (rows, cards, more, count) => ({ rows, cards, visRows: rows, visCards: cards, more, count });
    A.eq('L.n', 300); A.eq('L.first', row(100, 0, true, '300건')); A.eq('L.order', true); A.eq('L.countAll', true); A.eq('L.same0', []); A.eq('L.same1', []);
    A.eq('L.more1', row(200, 0, true, '300건')); A.eq('L.v99.ok', true); A.ok('L.v99.want'); A.eq('L.keep', row(200, 0, true, '300건')); A.eq('L.del', row(200, 0, true, '299건'));
    A.eq('L.scroll', row(299, 0, false, '299건')); A.eq('L.auto', true); A.eq('L.search', row(74, 0, false, '74건')); A.eq('L.btcAll', 74); A.eq('L.clear', row(100, 0, true, '299건'));
    A.eq('L.toMob', row(0, 100, true, '299건')); A.eq('L.toPc', row(100, 0, true, '299건'));
    A.eq('M.first', row(0, 50, true, '300건')); A.eq('M.more', row(0, 100, true, '300건')); A.eq('M.v99', true); A.eq('M.toPc', row(100, 0, true, '300건')); A.eq('M.back', row(0, 100, true, '300건'));
    A.eq('N.first', 'pushed'); A.eq('N.ok0', true); A.has('N.busyChip', '받는 중 '); A.eq('N.failChip', '받기 실패 · 다시 시도'); A.eq('N.failBusy', false); A.has('N.err1', '시간 초과');
    A.eq('N.page', 'dashboard'); A.eq('N.retryChip', true); A.eq('N.retryTap', 1);
    A.eq('N.dead', { r: false, busy: false, st: 'fail', wd: 1 }); A.eq('N.deadChip', '받기 실패 · 다시 시도');
    A.eq('N.lock', { r: 'same', skip: 1, fast: true }); A.eq('N.q', { r: 'same', to: 1 });
    A.eq('N.offChip', '오프라인'); A.eq('N.offSync', false); A.eq('N.onChip', true);
    A.eq('N.vis0.busy', true); A.eq('N.vis.busy', false); A.eq('N.vis.visAbort', 1); A.eq('N.vis.ok', true);
    A.has('N.slowChip', '받는 중 '); A.eq('N.slow.ok', true); A.eq('N.slow.other', true);
    A.eq('H.to', true); A.eq('H.spotBusy', false); A.eq('H.inflight', 0); A.eq('H.queue', 0); A.eq('H.next', true); A.eq('H.spotOk', true);
    A.eq('H.v62busy0', true); A.eq('H.v62busy', false); A.eq('H.v62ms', true); A.eq('H.pend0', true); A.eq('H.stale', true); A.eq('H.reset', true); } },
  t114: { check(A, L) {
    if (!(L.F && L.F.ms < 600)) A.fail('F.ms 펀딩 검토 600ms 넘음: ' + (L.F && L.F.ms));
    A.eq('F.rows', 200); A.eq('F.errors', []); A.eq('F.status', 'MATCH'); A.eq('F.cand', 180); A.eq('F.frN', true);
    A.eq('D.open', { vis: true, page: 'dashboard', over: false, docScroll: false }); A.eq('D.has', []);
    A.eq('D.copy.secret', false); A.eq('D.copy.addr', false); A.eq('D.copy.warn', true); A.eq('D.copy.hidden', true); A.eq('D.closed', true); A.eq('D.ver', true); A.eq('D.btn', true);
    A.has('D.busyChip', '받는 중 '); A.eq('D.busyPanel.vis', true); A.eq('D.busyPanel.page', 'dashboard'); A.eq('D.busyPanel.stage', true); A.eq('D.busyPanel.busy', true);
    A.eq('D.released', { busy: false, chip: '받기 실패 · 다시 시도', fix: true });
    A.eq('W.busy0', true); A.eq('W.sync', { busy: false, st: 'fail', fix: true });
    A.eq('W.hl', { pend: 1, busy0: true, busy: false, left: 0, done: true }); A.eq('W.leak.got', true); A.eq('W.leak.inflight', 0);
    A.eq('W.spot', { busy: false, balKick: 1, stale: true }); A.eq('W.lead', { leader: true, steal: 1 }); A.eq('W.warn', { secret: false, hidden: true });
    A.eq('B', { prev: true, closed: true, hasVer: true, boot: true, row: true }); } },
  t117: { check(A) {
    A.eq('W', { on: true, worker: true, dbg: true });
    A.eq('P', { w1: true, same: true, all: true, co: true, wput: true });
    A.eq('S', { pushed: true, canon: 0, text: true, v63x: true, ident: true, n: true, base: true, same: true, run: true });
    A.eq('M', { both: true, pushed: true, cloud: true, pull: true, adopt: true });
    A.eq('L.hit', true); A.eq('L.hit2', true); A.eq('L.changed', true);
    A.eq('G', { area: true, def: true, ran: true, empty: true, text: true });
    A.eq('K.hFocus', true); A.eq('K.hOk', true); A.eq('K.wsOk', true); A.eq('K.pOk', true); A.eq('K.pLive', true); A.eq('K.pFocus', true); A.eq('K.busyAfterMove', true); A.eq('K.userAct', false); A.eq('K.deferred', true);
    A.eq('R.canon0', true); A.eq('R.runs', true); A.eq('R.persist', true); A.eq('R.sliceOk', true); A.eq('R.ltOk', true); A.eq('R.text', true);
    A.eq('F', { on: false, ok: true, r: 'pushed', cloud: true, cas: true }); } },
  t116: { check(A) {
    A.eq('T', { delay: true, st: 'ok', hlcBusy: false, addr: true, hlb: true, leader: true, hlTO: true, hung: 1, rescued: true, abort: true, diag: { sec: true, lag: true, secret: false }, chip: true, sec: true });
    A.eq('L.found', true); A.eq('L.loopOk', true); A.eq('L.still', true); A.eq('L.auto', true); A.eq('L.closed', true); A.eq('L.user', true);
    A.eq('S', { burst: true, mid: true, skip: true, last: true }); } },
  t115: { check(A) {
    A.eq('G', { st: 'ok', hlcBusy: false, addr: true, hlb: true, hlN: true, leader: true, steal: true, tokenTO: true, syncTO: true, warn: true, bar: true, fresh: true, diag: { sec: true, lock: true, rev: true, secret: false }, over: false, sec: true, tok: true });
    A.eq('H', { leader: false, steal: 0, peer: true, pLeader: true });
    A.eq('I', { ok: true, ms: true, save: true, hang: true, co: true, busy: false, after: { qa: 2, hang: false, save: true } });
    A.eq('S', { safe: true, bar: true, hl: 0, sync: false, over: false, diag: true, url: 'ok', cloud: 0 });
    A.eq('R', { n1: 1, v1: '왜 샀나 QA', n2: 0, v2: '', skip: true }); A.eq('C', { box: true, st: true, toastTop: true, over: false }); A.eq('A', { bar: true, btn: true, hid: true }); } },
  /* v118 HL 이체·입출금: 원장 쪽 넘김·중복 제거·증분, 전체 변동(대시보드·캘린더)에서 자금 이동 빼기, 날짜 상세 '이체·입출금' 줄, 상세 열림 중 다시 그리기 미룸 */
  t118: { check(A) { for (const w of W) {
    A.eq(w + '.load.calls1.0', 0); A.eq(w + '.load.events', 6); A.eq(w + '.load.moves', 5); A.eq(w + '.load.subs', { '0x2222222222222222222222222222222222222222': 'Scalping' });
    A.eq(w + '.inc.calls', 1); A.eq(w + '.inc.positive', true); A.eq(w + '.inc.events', 6);
    A.eq(w + '.flow.d29', { net: 20, usdc: 0, tok: 20, n: 1 }); A.eq(w + '.flow.d30', { net: 500, usdc: 500, tok: 0, n: 2 }); A.eq(w + '.flow.today', { net: -250, usdc: -250, tok: 0, n: 2 }); A.eq(w + '.flow.beforeCov', null);
    A.eq(w + '.dash.change', -750); A.eq(w + '.dash.pct', -2.5); A.eq(w + '.dash.raw', -1000);
    A.has(w + '.dash.text', '−750.00 USDC · −2.50%'); A.has(w + '.dash.text', '이체·입출금−250.00 USDC 뺌'); A.has(w + '.dash.title', '= −1,000.00 USDC'); A.has(w + '.dash.title', "하위계정 'Scalping'으로 보냄 −200.00 USDC");
    A.has(w + '.dash.aria', '전체 변동 −2.50%'); A.has(w + '.dash.limTip', '마감 뒤 이체·입출금 −250.00 USDC(2건)'); A.has(w + '.dash.limTip', '10/30 UTC 마감 30,000.00 USDC');
    A.eq(w + '.cal.has', true); A.eq(w + '.cal.after', true);
    A.eq(w + '.cal.rows', [['05:00', "하위계정 'Scalping'으로 보냄", '−500.00 USDC', 'out'], ['06:00', '입금', '+1,000.00 USDC', 'in'], ['07:00', '계좌 안 이동 (현물 → 무기한)', '300.00 USDC', 'int']]);
    A.has(w + '.cal.text', '+500.00 USDC2건 · 계좌 안 이동 1건'); A.has(w + '.cal.bal', '전일 대비 +500.00 USDC (+1.72%) · 이체 +500.00 뺌'); A.has(w + '.cal.bal', '트레이딩+500.00 USDC · +1.72%'); A.eq(w + '.cal.diffAttr', '500.00');
    A.eq(w + '.calToday.n', '2'); A.eq(w + '.calToday.net', '-250.00'); A.has(w + '.calToday.bal', '전일 대비 −750.00 USDC (−2.5%) · 이체 −250.00 뺌');
    A.eq(w + '.calNone.has', false); A.has(w + '.calTok', '다른 주소에서 받음+100 PURR ≈ +20.00');
    A.eq(w + '.defer', { opened: true, during: 0, pend: true, after: 1 }); A.eq(w + '.off', -1000); } } },
  /* v119 동기화 충돌 PC 우선: PC vs 모바일 → PC 값, 같은 종류·기기 모름·'최신 수정' 설정 → 최신, 입력 중 칸은 이 기기, 자동 칸(appliedAt·HL 스탑·자동 1R) 충돌 없음, 쌓인 자동 칸 충돌 숨김(데이터 유지), 안내·우선 기기 설정 */
  t119: { check(A) {
    A.eq('dev', { pc: 'pc', mob: 'mobile' });
    A.eq('A.pcWins', { v: 'PC 값', c: [['exitNote', 'PC 값', '폰 값', 'pc', 'pc', 'mobile']], e: { exitNote: 'pc' } });
    A.eq('A.sameKind', { v: 'PC2 값', c: [['exitNote', 'PC2 값', 'PC 값', 'latest', 'pc', 'pc']] }); A.eq('A.unknown', { v: '옛 값', rule: 'latest' }); A.eq('A.latestPref', { v: '폰 값', rule: 'latest' });
    A.eq('A.onMobile', { v: 'PC 값', c: [['exitNote', 'PC 값', '폰 값', 'pc', 'pc', 'mobile']], e: { exitNote: 'pc' } });
    A.eq('A.typing', { v: '폰 입력 중', c: [['exitNote', '폰 입력 중', 'PC 값', 'typing', 'mobile', 'pc']] });
    A.eq('A.auto', { n: 0, applied: 30, stop: 98.5, auto: [true, true, true] }); A.eq('A.manualR', { v: 33, c: [['initialRisk', 33, 15, 'pc', 'pc', 'mobile']] });
    A.eq('A.stamp', { n: 1, e: { exitNote: 'pc' }, needPersist: true }); A.eq('A.noBase', { v: 'PC 값', rule: 'pc' }); A.eq('A.tab', '창2');
    A.eq('B.open', ['x3']); A.eq('B.data', 4); A.eq('B.chip', '충돌 1건');
    A.eq('B.pop.vis', true); A.eq('B.pop.help', 'PC에서 고친 값을 남겼어요. 진 값은 여기 보관돼요.'); A.eq('B.pop.items', 1); A.eq('B.pop.pressed', ['true', 'false']); A.eq('B.pop.over', false);
    A.has('B.pop.txt', '남긴 값(PC · 이 기기)'); A.has('B.pop.txt', '진 값(모바일 · 다른 기기)'); A.has('B.pop.txt', 'PC 우선');
    A.eq('B.toLatest', { pref: 'latest', help: '최근에 고친 쪽 값을 남겼어요. 진 값은 여기 보관돼요.', pressed: ['false', 'true'] });
    A.eq('B.afterOk', { open: 0, data: ['x1', 'x2', 'x4'] });
    A.eq('B.settings.dev', '이 기기: PC'); A.eq('B.toPc.pref', 'pc'); A.eq('B.toPc.pressed', ['true', 'false']); A.has('B.toPc.box', 'PC에서 고친 값을 남기고'); A.eq('B.toPc.over', false); A.eq('B.dialogs', []);
    A.eq('C.r', ['pushed', 'pushed', 'same']); A.eq('C.pc', 'PC 청산'); A.eq('C.mob', 'PC 청산'); A.eq('C.cloud', 'PC 청산'); A.eq('C.stamp', { exitNote: 'pc' });
    A.eq('C.conf', [{ field: 'exitNote', kept: 'PC 청산', lost: '모바일 청산', rule: 'pc', keptDev: 'pc', lostDev: 'mobile' }]);
    A.eq('C.confMob', [{ field: 'exitNote', kept: 'PC 청산', keptSide: 'other', keptDev: 'pc' }]); A.eq('C.raw', 0); A.eq('C.rawPc', 0); A.eq('C.chipMob', '충돌 1건');
    A.eq('C.gA', { pc: 98.7, mob: 98.7, pcApplied: 222, mobApplied: 222 });
    A.eq('C.popMob.help', 'PC에서 고친 값을 남겼어요. 진 값은 여기 보관돼요.'); A.has('C.popMob.txt', '남긴 값(PC · 다른 기기)'); A.eq('C.popMob.over', false); } },
  /* v120 상세(복기) 닫으면 열기 직전 목록 위치: 거래 기록(더 보기 펼친 뒤·PC 표 상자/모바일 창)·Esc·늦은 렌더·사용자 스크롤은 그대로·같은 조건 다시 그리기 표 상자 유지·
     카드 상세 목록 다시 열기·복기 탭·캘린더 날짜 상세·상세 안에서 탭 옮기면 복원 안 함 (PC 1440 · 모바일 390) */
  t120: { check(A) { const ALL = { page: true, win: true, inner: true, top: true };
    for (const w of W) { for (const k of ['R', 'E', 'L', 'W', 'C']) { A.eq(w + '.' + k + '.opened', true); A.eq(w + '.' + k + '.same', ALL); }
      A.eq(w + '.R.flash', true); A.eq(w + '.R.rowsKept', true); A.eq(w + '.R.scrolled', true); A.eq(w + '.E.flash', true);
      A.eq(w + '.U.kept', true); A.eq(w + '.U.stop', 'user');
      A.eq(w + '.D.mid', { trade: true, drill: false }); A.eq(w + '.D.reopen', true); A.eq(w + '.D.drillSame', true); A.eq(w + '.D.topSame', true);
      A.eq(w + '.W.scrolled', true); A.eq(w + '.C.scrolled', true); A.eq(w + '.C.dayKept', true);
      A.eq(w + '.G.page', 'settings'); A.eq(w + '.G.skip', 1); }
    A.eq('w1440.S', { keep: true, search: 0 }); } },
  /* v121 단타 분리: 보유 30분 미만 종료 거래 = 단타 → 일지 빈 칸·복기 필요 제외(29분 S29·20분 L1), 31분 L31은 남음, 단타라도 −1R 넘긴 손실(SBIG)·복수매매(REV)는 남음,
     복기 '오늘'·캘린더 단타 세션 집계(4건·50%·−9.00·17분·복수매매 1건·예외 2건)·세션 메모 저장·입력 중 다시 그리기 유지·새로고침 유지·지우면 키 삭제,
     목록·상세 배지, 분석 단타/스윙 접힘(핵심 지표 그대로), 기준 20·35분·잘못된 값 거부·빈칸 기본, 동기화 병합·충돌 라벨·v119 표시·가져오기 (PC 1440 · 모바일 390) */
  t121: { check(A) {
    for (const w of W) {
      A.eq(w + '.base', { min: 30, scalps: ['L1', 'REV', 'S29', 'SBIG'], skipped: ['L1', 'S29'], exc: { S29: [], SBIG: ['−1R 넘긴 손실 (-1.5R)'], L1: [], REV: ['복수매매 의심'] /* v124: L31 손·S29 이익·SBIG 손·L1 손 → 연속 2 = 연패 아님(예전 횟수 3) */ }, hold: { S29: 29, SBIG: 10, L1: 20, REV: 10 }, rev: ['REV'], gaps: ['L31', 'REV', 'SBIG'], need: ['L31', 'REV', 'SBIG'] });
      A.eq(w + '.dash.vis', true); A.eq(w + '.dash.head', '일지 빈 칸 3건'); A.has(w + '.dash.skip', '단타 2건은 빼고'); A.eq(w + '.dash.badged', ['REV', 'SBIG']); A.eq(w + '.dash.ver', true);
      A.eq(w + '.today', { has: true, vis: true, beforeDaily: true, n: '4건', win: '50%', net: '−9.00', hold: '17분', rev: '1건', exc: ['REV', 'SBIG'], excHead: '빈 칸 목록에 남은 단타 2건', memo: true, gapsRev: true });
      A.eq(w + '.memo.saved', '첫 30분만 · 손절 뒤 재진입 1번'); A.eq(w + '.memo.st', '저장됨'); A.eq(w + '.memo.focus', 'v121MemoToday');
      A.eq(w + '.typing', { same: true, val: '첫 30분만 · 손절 뒤 재진입 1번!', focus: true }); A.eq(w + '.memo2', '첫 30분만 · 손절 뒤 재진입 1번!');
      A.eq(w + '.cal', { has: true, inDetail: true, n: '4건', net: '−9.00', memo: '첫 30분만 · 손절 뒤 재진입 1번!', exc: ['REV', 'SBIG'] }); A.eq(w + '.calNone', false);
      A.eq(w + '.rec', ['L1', 'REV', 'S29', 'SBIG']); A.eq(w + '.detail', { s29: '단타 · 29분', l31: false, sbigExc: true });
      A.eq(w + '.ana.same', true); A.eq(w + '.ana.gone', true); A.eq(w + '.ana.closed', true); A.eq(w + '.ana.after', true);
      A.eq(w + '.ana.rows.단타', ['4', '50%', '−9.00', '-0.22R', '0.47', '17분']); A.eq(w + '.ana.rows.스윙', ['1', '0%', '−1.00', '-0.1R', '0', '31분']);
      A.eq(w + '.set.has', true); A.eq(w + '.m20.scalps', ['REV', 'SBIG']); A.eq(w + '.m20.gaps', ['L1', 'L31', 'REV', 'S29', 'SBIG']);
      A.eq(w + '.m35.skipped', ['L1', 'L31', 'S29']); A.eq(w + '.m35.gaps', ['REV', 'SBIG']); A.eq(w + '.mBad', { min: 35, val: '35' });
      A.eq(w + '.mDef.min', 30); A.eq(w + '.mDef.gaps', ['L31', 'REV', 'SBIG']); A.eq(w + '.setSaved', false); A.eq(w + '.today35', '5건');
      A.eq(w + '.reload', { saved: '첫 30분만 · 손절 뒤 재진입 1번!', input: '첫 30분만 · 손절 뒤 재진입 1번!', min: 30, trades: 5 }); A.eq(w + '.clear', 'gone'); }
    A.eq('w1440.merge', { both: { hl: { '2026-10-30': { memo: 'O', updatedAt: 6 }, '2026-10-31': { memo: 'M', updatedAt: 5 } } }, conf1: 0, conf2: [{ field: 'v121Scalp.hl.2026-10-31.memo', kept: 'O1', lost: 'M1' }], label: '단타 세션 메모 10-31' });
    A.eq('w1440.stamp', { n: 1, dev: 'pc', T: 'pc' });
    A.eq('w1440.imp', { cv: { hl: { '2026-10-29': { memo: '가져온 메모', updatedAt: 3 } } }, mg: { hl: { '2026-10-31': { memo: '지금', updatedAt: 9 }, '2026-10-29': { memo: '가져온 메모', updatedAt: 3 } } } }); } },
  /* v122 단타 판정 수정: 앱 수집 경로(HLCloud.buildSnapshot)로 만든 실데이터 형태 거래 + 수동 여러 왕복·시각 없는 거래, 캘린더 카드·v118 늦은 상자·되살림, v121Debug 이유 */
  t122: { check(A) {
    for (const w of W) {
      A.eq(w + '.seed', { q: 0, n: 10 });
      A.eq(w + '.dbg.ver', true); A.eq(w + '.dbg.dataV', true); A.eq(w + '.dbg.day', '2026-10-31'); A.eq(w + '.dbg.hasTrades', true);
      A.eq(w + '.dbg.scalps', ['GOOGL@01:50', 'GOOGL@01:58', 'M2', 'SOXL@02:10', 'SOXL@02:20S', 'SPCX@00:10', 'SPCX@00:20']);
      A.eq(w + '.dbg.skip', ['GOOGL@01:50', 'M2', 'SOXL@02:20S', 'SPCX@00:10', 'SPCX@00:20']);
      A.eq(w + '.dbg.hold', { 'SPCX@00:10': 2.13, 'SPCX@00:20': 10.48, 'TSLA@00:40': 60, 'GOOGL@01:50': 6.72, 'GOOGL@01:58': 7, 'SOXL@02:10': 10, 'SOXL@02:20S': 8, M2: 20, M40: 40, MNT: null });
      A.eq(w + '.dbg.segs', { M2: 2, M40: 2 }); A.eq(w + '.dbg.span', { M2: 110, M40: 65 });
      A.eq(w + '.dbg.why', { 'TSLA@00:40': '보유 60분 ≥ 기준 30분 → 스윙', 'GOOGL@01:58': '보유 7분 < 기준 30분 → 단타 (예외로 빈 칸에 남음: 복수매매 의심)', M2: '왕복 2번 중 가장 긴 20분 < 기준 30분 → 단타', M40: '왕복 2번 중 가장 긴 40분 ≥ 기준 30분 → 스윙', MNT: '체결 시각 없음(날짜만) → 단타 판정 안 함(스윙 취급)' });
      A.eq(w + '.dbg.days', 7); A.eq(w + '.dbg.legacy', ['GOOGL@01:50', 'GOOGL@01:58', 'M2', 'SOXL@02:10', 'SOXL@02:20S', 'SPCX@00:10', 'SPCX@00:20']);
      A.eq(w + '.cal', { has: true, inDetail: true, n: '7건', net: '+54.50', exc: 2, order: ['v17Bal', 'v121Cal'] });
      A.eq(w + '.cal118', { has: true, inDetail: true, n: '7건', net: '+54.50', exc: 2, order: ['v17Bal', 'v118Day', 'v121Cal'] });
      A.eq(w + '.calFix', { has: true, inDetail: true, n: '7건', net: '+54.50', exc: 2, order: ['v17Bal', 'v118Day', 'v121Cal'] }); A.eq(w + '.calFixN', true);
      A.eq(w + '.calChk', { docScroll: false, bad: [] });
      A.has(w + '.badge', '왕복 2번 · 가장 긴 왕복 20분'); } } },
  /* v123 HL 하위계정 탄창: subAccounts 발견·탄창 체결/펀딩 직접 수집 → 스냅샷 합침(주계정 거래 ID 그대로, 같은 tid·같은 펀딩 키 충돌 없음), 분모 = 주계정 + 탄창 마감(portfolio 기록점),
     주↔탄창 이체 내부 이동(합산 계산에서만, 캘린더는 예전대로), 오늘 탄창 카드(잔고·목표·사용률·상태·오늘 실현·장중 재충전·금고에서 거래), 배지, 1R > 탄창 잔고 칩,
     설정(탄창/안 씀/제외·% 저장·잘못된 값 거부), 미설정 안내, 끄기, 웹소켓 추가 구독·탄창 체결(중복 없음) (PC 1440 · 모바일 390) */
  t123: { check(A, o) {
    for (const w of W) {
      A.eq(w + '.seed.listed', true); A.eq(w + '.seed.pulled', 4); A.eq(w + '.seed.list', ['Scalping', '1R-1', '1R-2']);
      A.eq(w + '.seed.mainIds', ['auto:hyperliquid:a8a32d43f025ad68:770001:long', 'auto:hyperliquid:a8a32d43f025ad68:777:long']); A.eq(w + '.seed.mainIds', o[w] && o[w].seed && o[w].seed.plainIds); /* 주계정 거래 ID = 탄창 없이 만든 것과 같음 */
      A.eq(w + '.seed.subTrades', ['BTC:OPEN', 'xyz:SPCX:CLOSED']); A.eq(w + '.seed.keys', ['777', 'sub44444444:777']);
      A.eq(w + '.seed.fundKeys', 2); A.eq(w + '.seed.assigned', 2); A.eq(w + '.seed.q', 0); A.eq(w + '.seed.unassigned', 0); A.eq(w + '.seed.n', 4); A.eq(w + '.seed.close', 180); A.eq(w + '.seed.bal', 180);
      A.eq(w + '.denom.value', 10180); A.eq(w + '.denom.mode', 'close'); A.eq(w + '.denom.v123', 180); A.eq(w + '.denom.basis', 10180); A.eq(w + '.denom.limAcct', 10180);
      A.has(w + '.denom.text', '10,180.00 USDC (탄창 포함)'); A.has(w + '.denom.tip', '+ 탄창(거래용 하위계정) 마감 180.00 USDC'); A.has(w + '.denom.tip', '마감 뒤 이체·입출금 +1,000.00 USDC(1건)');
      A.eq(w + '.dash', { denom: 10180, from: 10180, change: -1000, pct: -9.8232, v123: true });
      A.eq(w + '.flow.out', { net: 850, n: 3 }); A.eq(w + '.flow.comb', { net: 1000, n: 1 }); A.eq(w + '.flow.kinds', ["탄창 '1R-1'으로 보냄", "탄창 '1R-1'으로 보냄"]);
      A.eq(w + '.card', { has: true, beforeLimits: true, bal: '180.00 USDC', target: '203.60 USDC', used: '11.6%', state: '사용 중', pnl: '−21.10', refill: '장중 재충전 1건', vault: '금고에서 거래 1건', setup: false, head: '1R-1', bar: '11.6' });
      A.eq(w + '.dbg.on', true); A.eq(w + '.dbg.sel', ['0x4444444444444444444444444444444444444444']); A.eq(w + '.dbg.ex', ['0x5ca1000000000000000000000000000000005ca1']); A.eq(w + '.dbg.pct', 2); A.eq(w + '.dbg.trades', 2);
      A.eq(w + '.dbg.cardState', 'use'); A.eq(w + '.dbg.refill', 1); A.eq(w + '.dbg.vault', 1);
      A.eq(w + '.badge', { 'ETH@main@2026-10-30': '', 'BTC@main@2026-10-31': '금고', 'xyz:SPCX@sub@2026-10-31': '1R-1', 'BTC@sub@2026-10-31': '1R-1' });
      A.eq(w + '.detect.label', '1R > 탄창 잔고'); A.has(w + '.detect.detail', '초기 1R 250.00 > 탄창 잔고 180.00'); A.ok(w + '.detect.codes'); if (!(o[w] && o[w].detect && o[w].detect.codes.includes('v123mag') && !o[w].detect.small.includes('v123mag'))) A.fail(w + '.detect: 1R 250은 v123mag, 1R 100은 없음 기대');
      A.eq(w + '.set', { has: true, inAccount: true, rows: [['Scalping', 'ex'], ['1R-1', 'use'], ['1R-2', 'none']], help: true });
      A.eq(w + '.modes.ex', { subs: '0x4444444444444444444444444444444444444444', ex: '0x5ca1000000000000000000000000000000005ca1,0x5555555555555555555555555555555555555555' });
      A.eq(w + '.modes.use', { subs: '0x4444444444444444444444444444444444444444,0x5555555555555555555555555555555555555555', ex: '0x5ca1000000000000000000000000000000005ca1' });
      A.eq(w + '.modes.none', { subs: '0x4444444444444444444444444444444444444444', ex: '0x5ca1000000000000000000000000000000005ca1' });
      A.eq(w + '.modes.scalpNone', { subs: '0x4444444444444444444444444444444444444444', ex: '' }); A.eq(w + '.modes.scalpEx', { subs: '0x4444444444444444444444444444444444444444', ex: '0x5ca1000000000000000000000000000000005ca1' });
      A.eq(w + '.modes.pct', 1.5); A.eq(w + '.modes.pctModel', { target: 152.7, state: 'full', over: 27.3 }); A.eq(w + '.modes.pctCleared', false); A.eq(w + '.modes.pctBack', 2); A.eq(w + '.modes.pctBad', false);
      A.eq(w + '.unset.setup', true); A.has(w + '.unset.text', '고를 수 있는 하위계정 2개'); A.eq(w + '.unset.denom', 10000); A.eq(w + '.unset.basis', 10000);
      A.eq(w + '.off', { denom: 10000, basis: 10000, change: -850, badge: false, card: false }); }
    A.eq('w1440.ws', { subs: ['0x1111111111111111111111111111111111111111', '0x4444444444444444444444444444444444444444'], ws: ['0x4444444444444444444444444444444444444444'], added: 1, dup: true, mainMem: false }); } },
  /* v124 'N연패 후 진입' = 같은 날 연속 손실(이익 청산 0, 0원 유지): 손-이-손-손 표시 없음 · 손-손-손 표시 · 이익 뒤 리셋 · 손-0-손-손 표시 · UTC/ET 날짜 경계,
     v124Debug 연속 값, 배지·processOf·v37Detect·월간 줄·문구, 설정(칸 이름·토글·도움말·새로고침 유지·다시 켜기·연속 2회), ?v124=0 예전 횟수 (HL·US × 1440·390) */
  t124: { check(A) {
    const OLD_HL = { A5: ['maxloss'], B4: ['maxloss'], B5: ['maxloss'], C5: ['maxloss'], D4: ['maxloss'] }, NEW_HL = { B4: ['maxloss'], C5: ['maxloss'], D4: ['maxloss'] };
    for (const W of [1440, 390]) {
      { const k = 'HL' + W, P = (p, v) => A.eq(k + '.' + p, v);
        P('n', 20); P('on', true); P('flags', NEW_HL); P('detail', '같은 날 연속 손실 청산 3회 뒤 진입 (설정 연속 3회)');
        P('dbg.2026-10-20', { mode: 'streak', closes: ['A1:손실:1', 'A2:이익:0', 'A3:손실:1', 'A4:손실:2', 'A5:이익:0'], entries: ['A1:0/0', 'A2:1/1', 'A3:0/1', 'A4:1/2', 'A5:2/3'] });
        P('dbg.2026-10-21.entries', ['B1:0/0', 'B2:1/1', 'B3:2/2', 'B4:3/3!', 'B5:0/3']);
        P('dbg.2026-10-22', { mode: 'streak', closes: ['C1:손실:1', 'C2:0:1', 'C3:손실:2', 'C4:손실:3', 'C5:이익:0'], entries: ['C1:0/0', 'C2:1/1', 'C3:1/1', 'C4:2/2', 'C5:3/3!'] });
        P('dbg.2026-10-23.entries', ['D1:0/0', 'D2:1/1', 'D3:2/2', 'D4:3/3!']); P('dbg.2026-10-24.entries', ['D5:0/0']);
        P('dbgVer', { v: 'v124', j: 'hyperliquid', max: 3, day: true });
        P('rec', { B4: ['3연패 후 진입'], C5: ['3연패 후 진입'], D4: ['3연패 후 진입'] });
        P('link', { A5: { proc: '규칙 준수', det: [] }, B4: { proc: '규칙 위반', det: ['v99maxloss'] }, B5: { proc: '규칙 준수', det: [] }, C5: { proc: '규칙 위반', det: ['v99maxloss'] }, D4: { proc: '규칙 위반', det: ['v99maxloss'] }, D5: { proc: '규칙 준수', det: [] } });
        P('month.row', ['3연패 후 진입', '3']); P('month.hint', '같은 날 연속 손실 3회 뒤 진입'); A.has(k + '.month.note', '쿨다운 15분 · 같은 날 연속 손실 3회');
        P('set0.lab', '같은 날 연속 손실 · 회'); P('set0.cb', { checked: true, dis: false, vis: true }); A.has(k + '.set0.help', '같은 날 연속 손실 3회(이익 청산하면 0부터) 뒤 진입하면 ‘3연패 후 진입’'); P('set0.count', null);
        P('off', { on: false, flags: OLD_HL }); P('set1.lab', '하루 손실 청산 횟수 · 회'); P('set1.cb.checked', false); P('set1.count', true); A.has(k + '.set1.help', '같은 날 손실 청산 3회 뒤');
        P('offReload', { on: false, count: true }); P('back', { on: true, has: false, flags: NEW_HL });
        P('max2.max', 2); P('max2.flags', { A5: ['maxloss'], B3: ['maxloss'], B4: ['maxloss'], C4: ['maxloss'], C5: ['maxloss'], D3: ['maxloss'], D4: ['maxloss'] }); A.has(k + '.max2.help', '같은 날 연속 손실 2회');
        P('url0', { on: false, flags: OLD_HL }); P('url0set.cb', { checked: false, dis: true, vis: true }); P('url0set.lab', '하루 손실 청산 횟수 · 회'); }
      { const k = 'US' + W, P = (p, v) => A.eq(k + '.' + p, v);
        P('n', 5); P('on', true); P('flags', { U4: ['maxloss'] }); P('detail', '같은 날 연속 손실 청산 3회 뒤 진입 (설정 연속 3회)');
        P('dbg.2026-10-27', { mode: 'streak', closes: ['U1:손실:1', 'U2:손실:2', 'U3:손실:3', 'U4:이익:0'], entries: ['U1:0/0', 'U2:1/1', 'U3:2/2', 'U4:3/3!'] }); P('dbg.2026-10-28.entries', ['U5:0/0']);
        P('dbgVer', { v: 'v124', j: 'us', max: 3, day: true }); P('rec', { U4: ['3연패 후 진입'] });
        P('link', { U4: { proc: '규칙 위반', det: ['v99maxloss'] }, U5: { proc: '규칙 준수', det: [] } }); P('month.row', ['3연패 후 진입', '1']);
        P('set0.cb', { checked: true, dis: false, vis: true }); P('off.on', false); P('back.on', true); P('max2.flags', { U3: ['maxloss'], U4: ['maxloss'] }); P('url0.on', false); P('url0set.cb.dis', true); } } } },
  /* v125 차트 불러오기 속도: 끝난 거래 첫 열기 봉 요청이 openTrade 안에서 시작(?v125=0은 끝난 뒤) · 다시 열기·새로고침 뒤 봉 요청 0 · 다시 열기가 더 빠름 ·
     같은 거래 SVG가 ?v125=0과 동일 · 닫힌 대화상자 renderDetail 뒤 차트 다시 그리기 0(예전 매 프레임) · PC 마우스 pointerdown 미리 받기 합류(요청 1) · 터치는 미리 받지 않음 · v125Debug (1440·390) */
  t125: { check(A, o) {
    for (const W of [1440, 390]) {
      const k = 'w' + W, f = 'off' + W, P = (p, v) => A.eq(k + '.' + p, v);
      P('first.req', 1); P('first.inOpen', true); P('again.req', 0); P('reload.req', 0); P('svgReload', true); P('closedLoop', 0); P('bars', 57);
      const a = o[k] || {};
      if (!(a.first && a.first.ms > 0)) A.fail(k + '.first.ms 차트 안 그려짐 ' + JSON.stringify(a.first));
      if (!(a.again && a.again.ms >= 0 && a.first && a.again.ms < a.first.ms)) A.fail(k + ': 다시 열기(' + (a.again && a.again.ms) + 'ms)가 첫 열기(' + (a.first && a.first.ms) + 'ms)보다 빠르지 않음');
      if (!(a.reload && a.reload.ms >= 0)) A.fail(k + '.reload 차트 안 그려짐');
      P('press', W === 1440 ? { el: true, mouse: true, atDown: 1, total: 1, open: true, trade: 'three' } : { el: true, mouse: false, atDown: 0, total: 1, open: true, trade: 'three' });
      P('dbgOn', true); P('dbgPress', W === 1440 ? 1 : 0); if (!(a.dbgJoin >= 1)) A.fail(k + '.dbgJoin ' + a.dbgJoin);
      if (!(Array.isArray(a.dbgSrc) && a.dbgSrc[0] === '네트워크' && a.dbgSrc[1] === '메모리')) A.fail(k + '.dbgSrc ' + JSON.stringify(a.dbgSrc));
      A.eq(f + '.first.req', 1); A.eq(f + '.first.inOpen', false); A.eq(f + '.again.req', 0); A.eq(f + '.reload.req', 0); A.eq(f + '.dbgOn', false); A.eq(f + '.press.atDown', 0); A.eq(f + '.bars', 57);
      A.eq('same' + W, true);
    } } },
  t126: { check(A, o) {
    A.eq('seed', ['BTC', 'ETH', 'SOL']); A.eq('seedMeta.auto', true); A.eq('mob0.act', ['BTC', 'ETH', 'SOL']);
    /* (0) 보관 실패 → 무변경 */
    A.eq('fail.ok', false); A.eq('fail.n', 3); A.eq('fail.same', true); A.eq('fail.cfg', false); A.eq('fail.arc', false); A.eq('fail.bad', true); A.has('fail.msg', '아무것도 바꾸지 않았'); A.eq('dl0', 0);
    /* (1) 새 출발 */
    A.eq('confirm', { vis: true, carry: ['SOL'], txt: true, tab: true });
    A.eq('start.act', ['SOL*']); A.eq('start.arc', ['BTC', 'ETH', 'SOL*']); A.eq('start.on', true); A.eq('start.graves', 2); A.eq('start.dr', 0); A.eq('start.sc', 0); A.eq('start.arcEth', 'ETH 처음 복기'); A.eq('start.lim', [2.5, 6, 10]);
    A.eq('startMore.cut', true); A.eq('startMore.eq', 1100); A.eq('startMore.carry', 1); A.eq('startMore.preLedger', 0); A.eq('startMore.dayBasis', true); A.eq('startMore.dayVal', 1100); A.eq('startMore.weekBasis', true);
    A.eq('startMore.local', 1); A.eq('startMore.localN', 3); A.eq('startMore.badge', ['이월']); A.eq('startMore.dbg.on', true); A.eq('startMore.dbg.arc', 3); A.eq('startMore.dbg.carry', 1); A.eq('startMore.dbg.pre', 0);
    if (!(Array.isArray(o.dl) && o.dl.length === 1 && /^trade-journal-hyperliquid-before-fresh-\d{8}-\d{4}\.json$/.test(o.dl[0].file))) A.fail('JSON 백업 파일 내려받기 없음 ' + JSON.stringify(o.dl));
    A.eq('push1', 'pushed'); A.eq('cloud1', { act: ['SOL'], arc: 3, cfg: true }); A.eq('pushFlag', null);
    /* (2) 옛 세대 기기 · 새 기기 · 예전 앱 되살림 */
    A.eq('mobCard', true); A.eq('mobSync', 'pushed'); A.eq('mob1.act', ['SOL*']); A.eq('mob1.arc', ['BTC', 'ETH', 'SOL*']); A.eq('mob1.arcEth', 'ETH 폰에서 고침'); A.eq('mob1.arcConf', 1); A.eq('mobBlock', false);
    A.eq('cloud2', { act: ['SOL'], arcEth: 'ETH 폰에서 고침' }); A.eq('pc2.act', ['SOL*']); A.eq('pc2.arcEth', 'ETH 폰에서 고침');
    A.eq('mobCard2', { active: true, carry: ['SOL'] });
    A.eq('new1.act', ['SOL*']); A.eq('new1.arc', ['BTC', 'ETH', 'SOL*']);
    A.eq('old1.act', ['SOL*']); A.eq('old1.arc', ['BTC', 'ETH', 'SOL*']); A.eq('old1.arcConf', 1); A.eq('oldCloud', ['SOL']);
    /* (3) 새 출발 뒤 체결 */
    A.eq('after', ['DOGE', 'SOL']); A.eq('afterMore', { solCarry: true, solDone: true, solRisk: 10, solNote: 'SOL 근거', drop: true, ledgerDays: ['2026-10-31'] });
    /* (4) 보관함 */
    A.eq('chip', { vis: true, txt: '지난 기록' });
    A.eq('arcView.mode', 'arc'); A.eq('arcView.names', ['BTC', 'ETH', 'SOL']); A.eq('arcView.bar', true); A.eq('arcView.badge', ['이월됨']); A.eq('arcView.sync', false); A.eq('arcView.nav', 3);
    A.eq('arcEdit', { ok: true, stash: true, realAct: ['DOGE', 'SOL'] });
    A.eq('arcClosed.act', ['DOGE', 'SOL*']); A.eq('arcClosed.arcEth', '보관함에서 쓴 복기'); A.eq('arcClosedMore', { stash: false, bar: false });
    A.eq('push3', 'pushed'); A.eq('mob3.act', ['DOGE', 'SOL*']); A.eq('mob3.arcEth', '보관함에서 쓴 복기');
    /* (5) ?v126=0 · 미국 주식 */
    A.eq('v0.mode', 'all'); A.eq('v0.names', ['BTC', 'DOGE', 'ETH', 'SOL']); A.eq('v0.persist', true); A.eq('v0.sync', false); A.eq('v0.bar', true);
    A.eq('afterV0.act', ['DOGE', 'SOL*']); A.eq('afterV0.arcEth', '보관함에서 쓴 복기');
    A.eq('us0', { x: true, n: 2 }); A.eq('usConfirm', { carry: ['MSFT'] }); A.eq('us1', { sameCut: true, act: ['MSFT*'], arc: ['AAPL', 'MSFT'], eq: 5000, day: '2026-10-31' /* v188 UTC 날짜 */ });
    /* (6) 취소 */
    A.eq('undoBox', true); A.eq('undo.act', ['BTC', 'DOGE', 'ETH', 'SOL']); A.eq('undo.arc', null); A.eq('undo.on', false); A.eq('undo.graves', 0); A.eq('undo.dr', 1); A.eq('undo.sc', 1);
    A.eq('undoMore', { undone: true, eth: '보관함에서 쓴 복기', dr: '옛 일간 메모', sc: '옛 단타 메모', chip: false });
    A.eq('push4', 'pushed'); A.eq('mob4.act', ['BTC', 'DOGE', 'ETH', 'SOL']); A.eq('mob4.arc', null); A.eq('cloud4', ['BTC', 'DOGE', 'ETH', 'SOL']); A.eq('casBad', 0);
  } },
  t127: { check(A, o) {
    A.eq('seed', ['BTC', 'ETH']);
    /* 새 출발 전: 옛 중단 그대로(기존 동작) */
    A.eq('pre.stop', true); A.eq('pre.act', ['HL:monthr:2026-10', 'HL:weekr:2026-10-26', 'HL:streakr:2026-10-30']); A.eq('pre.viol', 2);
    A.eq('fresh', { ok: true, day: '2026-10-30', eq: 1100, mark: true }); A.eq('after', ['DOGE']);
    /* (A) 옛 서버 중단·옛 앱 판정·옛 위반 숨김 */
    A.eq('A.stop', false); A.eq('A.vis', false); A.eq('A.act', []); A.eq('A.up', []); A.eq('A.viol', 0); A.eq('A.dogeViol', false); A.eq('A.badge', null); A.eq('A.half', false);
    if (o.A && o.A.dogeProc === '규칙 위반') A.fail('A.dogeProc 규칙 위반');
    A.eq('A.lim', [-20, -20, -20]); A.eq('A.dbg', { on: true, hl: ['HL:monthr:2026-10:before', 'HL:weekr:2026-10-26:before', 'HL:streakr:2026-10-30:mixed'], fresh: true, aware: false, violHidden: 2 });
    A.has('note', '서버 중단 3건'); A.has('note', '위반 진입 2건'); A.has('note', '서버 기록은 그대로');
    /* (B) 새 출발 뒤 새 위반은 표시 */
    A.eq('B.stop', true); A.eq('B.act', ['HL:dayr:2026-10-31']); A.eq('B.viol', 1); A.eq('B.dogeViol', true); A.eq('B.dogeProc', '규칙 위반'); A.eq('B.badge', 'stop'); A.has('B.stopTxt', '위반 진입 1건');
    if (o.B && /81\.17|16\.42/.test(o.B.stopTxt)) A.fail('B: 옛 중단 문구가 섞임');
    /* (C) 섞인 기간: 앱 판정(분모 새 출발 시점) 미달 → 숨김, 도달 → 보임 */
    A.eq('C1.stop', false); A.eq('C1.act', []); A.eq('afterX', ['DOGE', 'XRP']);
    A.eq('C2.stop', true); A.eq('C2.act', ['HL:weekr-intraday:2026-10-31']); A.has('C2.stopTxt', '앱 판정'); A.has('C2.stopTxt', '−7.27%'); A.eq('C2.lim', { sum: -80, acct: 1100, hit: true, v126: true });
    /* (D) 미국주식 줄 */
    A.eq('D1.other', true); A.eq('D1.hint', true); A.eq('D1.stop', false); A.eq('D2.other', false); A.eq('D3.other', false);
    /* (E) 서버 2.17.0 같은 새 출발 */
    A.eq('E.stop', true);
    if (!(o.E && o.E.act && o.E.act.length === 1 && /^HL:streakr:2026-10-30@e/.test(o.E.act[0]))) A.fail('E.act ' + JSON.stringify(o.E && o.E.act));
    /* (F) ?v127=0 */
    A.eq('F.on', false); A.eq('F.stop', true); A.eq('F.act', ['HL:monthr:2026-10', 'HL:weekr:2026-10-26', 'HL:streakr:2026-10-30']); A.eq('F.viol', 2);
    /* 모바일 */
    A.eq('M.stop', true); A.eq('M.act', ['HL:dayr:2026-10-31']); A.eq('M.other', true); A.eq('M.hint', true); A.eq('Mbad', []); A.eq('Bbad', []);
  } },
  /* v128: 사용자가 연 차트 봉 요청 — 바쁜 대기열에서도 먼저, 시간 제한은 네트워크부터(대기 제외), 1회 재시도, [다시 시도], ?v128=0 예전, 모바일 390 */
  t128: { check(A, o) {
    for (const k of ['w1440', 'w390']) {
      const a = o[k] || {}, P = (p, v) => A.eq(k + '.' + p, v), F = m => A.fail(k + ': ' + m);
      P('dbgOn', true);
      /* (Q) 바쁜 대기열: 배경 봉 12개보다 먼저(이미 진행 중이던 것만 앞), 배경 우선순위 2·0 그대로, 모자란 구간 요청도 빨리 */
      P('Q.ok', true); const q = a.Q || {};
      if (!(q.ms > 0 && q.ms < 1500)) F('Q.ms 바쁜 대기열 차트 ' + q.ms + 'ms (기대 < 1500)');
      if (!(q.bgBefore <= 4)) F('Q.bgBefore 차트보다 먼저 나간 배경 봉 ' + q.bgBefore + ' (기대 ≤ 4)');
      if (!(Array.isArray(q.qPri) && q.qPri.includes(2) && q.qPri.includes(0) && !q.qPri.includes(3))) F('Q.qPri 배경 우선순위 ' + JSON.stringify(q.qPri));
      if (!(q.extra && q.extra.ok && q.extra.ms < 1500)) F('Q.extra 모자란 구간 ' + JSON.stringify(q.extra));
      /* (W) 예산 대기 3초 > 시간 제한 1.5초 → 시간 초과 없이 성공 */
      P('W.ok', true); P('W.req', 1); P('Wdbg.retry', false); P('Wdbg.tries', 1); P('Wdbg.netTo', 0);
      if (!(a.Wdbg && a.Wdbg.wait >= 2500)) F('Wdbg.wait ' + JSON.stringify(a.Wdbg));
      /* (R) 1회 자동 재시도 */
      P('R.ok', true); P('R.req', 2); P('Rdbg.retry', true); P('Rdbg.tries', 2);
      /* (F) 두 번 실패 → 문구 + [다시 시도] → 누른 자리에서 그림 */
      P('F.ok', false); P('F.btn', true); P('F.req', 2); A.has(k + '.F.msg', '차트를 불러오지 못했습니다'); A.has(k + '.F.msg', '시간 초과');
      P('Fbox.txt', '다시 시도'); P('Fbox.inView', true); P('Ftap.ok', true); P('Ftap.req', 1); P('Ftap.tap', 1); P('Ftap.open', true);
      /* (T) 429는 v104 처리(재시도 횟수 그대로 = R·F 의 2) */
      P('T.ok', true); P('Tdbg.retry', 2); if (!(a.Tdbg && a.Tdbg.r429 >= 1)) F('Tdbg.r429 ' + JSON.stringify(a.Tdbg));
      /* (I) 새로고침 뒤 끝난 구간 = IndexedDB, 요청 0 */
      P('I.ok', true); P('I.req', 0);
      P('docScroll', false);
    }
    /* ?v128=0 예전 동작 */
    A.eq('off1440.dbgOn', false); A.eq('off1440.Q.ok', true);
    if (!(o.off1440 && o.off1440.Q && o.off1440.Q.bgBefore >= 8 && o.off1440.Q.netStart > 1500)) A.fail('off1440.Q 예전엔 배경 봉 뒤에 서야 함 ' + JSON.stringify(o.off1440 && o.off1440.Q));
    A.eq('off1440.B.ok', false); A.has('off1440.B.msg', 'signal timed out'); A.eq('off1440.B.btn', false);
  } },
  /* v129: 일간 복기 작성 카드 — 점수 그대로 + 큰 글상자 하나(text), 옛 칸 합쳐 보이기·보존, 바뀐 칸만 저장, 미저장 글 되살림, 동기화 병합(PC 우선), 보관함, ?v129=0, 390 넘침 없음, 한글 IME 누락 없음 */
  t129: { check(A, o) {
    const OLD_TXT = '감정·컨디션: 잠 부족, 손실 뒤 조급함\n\n잘한 점:\n손절 지킴\n분할 익절\n\n내일 집중할 것: 손실 청산 뒤 15분 쉬기\n\n메모: CPI 발표';
    for (const k of ['w1440', 'w390']) {
      const a = o[k] || {}, P = (p, v) => A.eq(k + '.' + p, v), F = m => A.fail(k + ': ' + m);
      /* (A) 빈 날 */
      P('sel', '2026-10-31'); A.has(k + '.A.title', '일간 복기 작성'); P('A.ta', 1); P('A.inputs', 0); P('A.rows', 12); P('A.ph', '오늘 매매를 자유롭게.'); P('A.val', ''); P('A.scores', 5);
      A.has(k + '.A.note', '날짜별로 이 기기에 저장되며 JSON 백업·클라우드 저장에 포함됩니다'); P('A.oldHidden', true); P('A.wFull', true); P('A.badge', '미작성'); P('A.dbg', true);
      if (!(a.A && a.A.minLines >= 12)) F('A.minLines ' + JSON.stringify(a.A && a.A.minLines) + ' (기대 ≥ 12줄)');
      /* (B) 한글 IME·Enter·잠금 중 입력 누락 없음 → 칸 벗어나면 text 저장 */
      P('B.val', a.Bexp); P('B.same', true); P('B.dirty', true); P('B.draft', a.Bexp); P('Block', true);
      if (!(a.Bbusy && a.Bbusy.lock >= 1 && a.Bbusy.enter >= 1)) F('Bbusy 잠금 예외 ' + JSON.stringify(a.Bbusy));
      P('Bsaved.text', a.Bexp); P('Bsaved.mood', ''); P('Bafter.draft', null); P('Bafter.dirty', false); P('Bafter.tab', 'v21d-dot'); P('Bafter.badge', '작성 중'); A.has(k + '.Bafter.state', '저장됨');
      P('Bgrow.inner', false); if (!(a.Bgrow && a.A && a.Bgrow.h > 500)) F('Bgrow 높이 늘어남 ' + JSON.stringify(a.Bgrow));
      P('Blong', a.BlongExp);
      /* (C) 옛 칸 데이터 */
      P('C.val', OLD_TXT); P('C.oldVis', true); P('C.score', '3'); P('C.ta', 1);
      P('Cscore.score', 4); P('Cscore.text', undefined); P('Cscore.mood', '잠 부족, 손실 뒤 조급함'); P('Cscore.good', '손절 지킴\n분할 익절'); P('Cscore.tomorrow', '손실 청산 뒤 15분 쉬기'); P('Cscore.memo', 'CPI 발표');
      P('Ctext.text', OLD_TXT + '\n추가 메모'); P('Ctext.memo', '원격 메모'); P('Ctext.mood', '잠 부족, 손실 뒤 조급함'); P('Ctext.good', '손절 지킴\n분할 익절'); P('Ctext.score', 4);
      P('Creopen.val', OLD_TXT + '\n추가 메모'); P('Creopen.oldVis', false);
      /* (D) 미저장 글 되살림 */
      P('D.val', '저장 전 글'); A.has(k + '.D.note', '저장 안 된 글을 되살렸어요'); P('D.rec', false); P('D.dirty', true); P('Dsaved.text', '저장 전 글'); P('Dsaved.draft', null);
      P('Dkeep.t31', a.BlongExp); P('Dkeep.mood30', '잠 부족, 손실 뒤 조급함'); P('Dkeep.memo30', '원격 메모');
      /* (E) 병합·백업 */
      P('E.pcWins.text', 'PC 글'); P('E.pcWins.mood', '기분'); P('E.pcWins.conf', ['dailyReviews.hl.2026-10-20.text']); A.has(k + '.E.pcWins.label', '복기 글'); P('E.pcWins.rule', 'pc');
      P('E.mineWins.text', 'PC 글'); P('E.both.text', '고친 글'); P('E.both.score', 5); P('E.both.conf', 0);
      P('E.add.text', '새 글'); P('E.add.mood', '기분'); P('E.add.good', '잘함'); P('E.add.conf', 0); P('E.noBase.text', '새 글'); P('E.noBase.mood', '기분');
      P('E.clean', '처음 글'); P('E.merge', '가져온 글'); A.has(k + '.E.badShape', '일간 복기 기록 오류'); P('E.okShape', 'ok'); P('E.exportHas', true);
      A.has(k + '.E.summary', '· 토 10/31 · 오늘은 손절을 잘 지켰다.'); A.has(k + '.E.summary', '· 금 10/30 · 4/5 · 감정·컨디션: 잠 부족, 손실 뒤 조급함 · 작성 중');
      /* (F) 보관함 */
      P('F.okOpen', true); P('F.val', '보관함 글'); P('F.inView', '보관함 글 · 보관함에서 고침'); P('F.arc', '보관함 글 · 보관함에서 고침'); P('F.active', false);
      /* (G) ?v129=0 */
      P('G.on', false); P('G.ta', 4); P('G.big', 0); P('G.inputs', 1); P('G.mood', '잠 부족, 손실 뒤 조급함'); P('Gsaved.mood', '예전 폼에서 고침'); P('Gsaved.text', OLD_TXT + '\n추가 메모'); P('Gsaved.memo', '원격 메모');
    }
  } },
  /* v130: 차트 중간 끊김 — 코인|봉 받은 구간 목록·보이는 범위 빈 구간 받기·실패 구간 다음 이동 때 재시도·[다시 시도], 확대 안 한 차트 빈 칸 채우기, ?v130=0 예전(재현) */
  t130: { check(A, o) {
    for (const k of ['w1440', 'w390']) {
      const a = o[k] || {}, P = (p, v) => A.eq(k + '.' + p, v), F = m => A.fail(k + ': ' + m);
      P('dbgOn', true); P('Gb.ok', true); P('Ga.ok', true); P('Ga.iv', '15m'); P('Gsets', true);
      /* (G) 사용자 사례: 두 BTC 거래 사이 빈 봉 0, 빈 구간만 받음 */
      P('G.miss', 0); if (!(a.G && a.G.tot > 250 && a.G.drawn >= a.G.tot)) F('G 봉 ' + JSON.stringify(a.G));
      if (!(a.G && a.G.req >= 1 && a.G.req <= 4 && a.G.reqBars < 700)) F('G 요청(빈 구간만) ' + JSON.stringify(a.G && { req: a.G.req, reqBars: a.G.reqBars }));
      P('Gdbg.segs', 1); P('Gdbg.fails', 0); P('Gdbg.fail', 0);
      /* (F) 실패 → 다시 그리기로는 안 받음 → 다음 이동 때 재시도 → [다시 시도] → 채움 */
      P('F1.btn', false); P('F1.miss', true); if (!(a.F1 && a.F1.req >= 1)) F('F1.req ' + JSON.stringify(a.F1));
      P('Fmount.req', 0); P('Fmount.skipFail', true);
      if (!(a.F2 && a.F2.req >= 1 && a.F2.retry >= 1)) F('F2 재시도 ' + JSON.stringify(a.F2));
      P('F2.btn.txt', '다시 시도'); P('F2.btn.inView', true); A.has(k + '.F2.note', '일부 구간을 불러오지 못했습니다');
      P('Ftap.btn', true); P('Ftap.miss', 0); P('Ftap.gone', true); P('Ftap.tap', 1); if (!(a.Ftap && a.Ftap.req >= 1)) F('Ftap.req ' + JSON.stringify(a.Ftap));
      P('P.same', true); P('P.hit', true);
      /* (V) 확대 안 한 차트 빈 칸 채움 */
      P('V.open', true); P('V.miss', 0); P('V.view', false); if (!(a.V && a.V.drawn >= a.V.tot)) F('V 그린 봉 ' + JSON.stringify(a.V));
      P('docScroll', false); P('docScrollF', false);
    }
    /* ?v130=0 예전: 사이 구간 통째로 빔(재현), 확대 안 한 차트 빈 칸 그대로 */
    A.eq('off1440.dbgOn', false); A.eq('off1440.Ga.ok', true);
    if (!(o.off1440 && o.off1440.G && o.off1440.G.miss > 100 && o.off1440.G.gapH >= 24)) A.fail('off1440.G 예전엔 사이 구간이 비어야 함(재현) ' + JSON.stringify(o.off1440 && o.off1440.G));
    if (!(o.off1440 && o.off1440.V && o.off1440.V.miss > 0)) A.fail('off1440.V 예전엔 빈 칸 그대로 ' + JSON.stringify(o.off1440 && o.off1440.V));
  } },
  /* v131: 계획 손익비 = 차트 손익비 상자(진입·SL·TP), 첫 청산 때 고정 유지·'고정됨', 예전 고정값 한 번 상자 값으로, 손으로 고정·상자 없는 거래 그대로, 청산 뒤 그린 상자는 따라감, 1R 그대로, ?v131=0 예전 */
  t131: { check(A, o) {
    for (const k of ['w1440', 'w390']) {
      const a = o[k] || {}, P = (p, v) => A.eq(k + '.' + p, v);
      P('dbgOn', true);
      for (const s of ['A', 'B', 'C']) {
        P(s + '.OPEN.pr', 1.5); P(s + '.OPEN.p0', null); P(s + '.OPEN.chk.bad', true); P(s + '.OPEN.chk.ok', false);
        P(s + '.LOCK.pr', 2.2); P(s + '.LOCK.p0', { rr: 2.2, src: 'box', v131: true, late: false, manual: false, prev: null });
        P(s + '.MIG.pr', 2.2); P(s + '.MIG.p0', { rr: 2.2, src: 'box', v131: true, late: false, manual: false, prev: 8.37 });
        P(s + '.MAN.pr', 3); P(s + '.MAN.p0.manual', true); P(s + '.NOBOX.pr', 6);
        P(s + '.LATE.pr', s === 'A' ? 2 : 3); P(s + '.LATE.p0.late', true);
        for (const id of ['OPEN', 'LOCK', 'MIG', 'MAN', 'LATE', 'NOBOX']) { P(s + '.' + id + '.stop0', 99); P(s + '.' + id + '.ir', 1); }
      }
      A.has(k + '.cardOpen', '1 : 1.5'); A.has(k + '.cardOpen', '차트 손익비 상자 기준'); A.has(k + '.cardMig', '상자 진입 100 · 손절 95 · 목표 111'); A.has(k + '.cardMig', '지금 값으로 다시 고정');
      P('lock.before', 2.2); P('lock.after', 2.2); P('lock.boxTp', 107); P('lock.pr', 2.2); A.has(k + '.lock.label', '고정됨 1:2.2');
      P('late.before', 2); P('late.after', 3); P('late.label', false);
      P('again.same', true); P('again.noMore', true); P('docScroll', false);
    }
    /* ?v131=0 예전 식 */
    A.eq('off1440.dbgOn', false); A.eq('off1440.A.OPEN.pr', 7.5); A.eq('off1440.A.OPEN.chk.ok', true); A.eq('off1440.A.MIG.pr', 8.37); A.eq('off1440.A.LOCK.pr', 11); A.eq('off1440.lock.label', null);
  } },
  /* v132: 거래 상세 매매일지 간략화(마틴 루크) — 진입·청산 코멘트 + 피할 수 있던 실수, 나머지 일지 칸 화면에서만 숨김(값 유지), 옛 글칸 미리 채움·안 고치면 저장 안 함, 일지 빈 칸 새 기준, 통계 한 줄, ?v132=0 예전 */
  t132: { check(A, o) {
    for (const k of ['w1440', 'w390']) {
      const P = (p, v) => A.eq(k + '.' + p, v);
      P('dbgOn', true); P('H.card', true); P('H.eOld', true); P('H.xOld', true); P('H.avBtns', 2);
      A.has(k + '.H.eVal', '진입 근거: 인사이드데이 돌파'); A.has(k + '.H.eVal', '스탑 이유: 전일 저가 아래'); A.has(k + '.H.xVal', '청산 이유:\n목표 도달\n둘째 줄'); A.has(k + '.H.xVal', '사후 메모: 반복');
      for (const h of ['v92', 'oldArea', 'stopArea', 'emo', 'grade', 'setup', 'review', 'fold']) P('H.' + h, false);
      for (const s of ['rr', 'score', 'process', 'viol']) P('H.' + s, true);
      P('noEdit.has', false); P('noEdit.hasX', false); P('noEdit.skip', true);
      P('edit.ec', '진입 근거: 인사이드데이 돌파\n\n스탑 이유: 전일 저가 아래 추격 아님'); P('edit.en', '인사이드데이 돌파'); P('edit.sn', '전일 저가 아래'); P('edit.xc', false); P('edit.oldHidden', true);
      P('newPre', { e: '', old: false });
      P('av1', { v: true, on: ['1'] }); P('av2', { v: null, on: [] }); P('av3', { v: false, on: ['0'] }); P('av4', { v: true, on: ['1'] });
      P('newSaved', { xc: '두 번째 갭업 연장에서 매도\n잘함', av: true }); P('h390.inside', true);
      P('S.gaps', [{ id: 'NEW', miss: ['진입 코멘트 없음'] }, { id: 'OPEN', miss: ['진입 코멘트 없음'] }]);
      P('S.stats', true); P('S.statsDone', true); P('S.week', true); P('S.weekSetupSig', false);
      P('S.kept', { setup: 'EP', conf: 4, tfIn: '1h', react: true, grade: 'A', emo: '차분', review: '반복', postEval: '좋음', exitNote: '목표 도달\n둘째 줄' });
      P('S.reviewed', true); P('S.user', true); P('S.shape', true); P('docScroll', false);
      P('C', { oldEc: '진입 근거: 인사이드데이 돌파\n\n스탑 이유: 전일 저가 아래 추격 아님', oldEn: '인사이드데이 돌파', newXc: '두 번째 갭업 연장에서 매도\n잘함', newAv: true, savedAv: true });
    }
    /* ?v132=0 예전 화면 · 새 칸 값 유지 · 예전 빈 칸 기준 */
    A.eq('off1440.dbgOn', false); A.eq('off1440.H', { card: false, v92: true, oldArea: true, review: true, setup: true });
    A.eq('off1440.S', { ec: '추격 매수', xc: '손절 늦음', av: true, gapNew: false, gapOld: true });
  } },
  /* v133: 차트 겹층(가로선·그림·축 라벨·마커)과 봉·평균 진입/스탑 점선이 같은 세로 범위(각 프레임), 세로 확대·이동이 다시 그린 뒤에도 유지, 예산 소진 때 사용자 차트 즉시 + '불러오는 중', ?v133=0 예전 재현 */
  t133: { check(A, o) {
    for (const k of ['w1440', 'w390']) {
      const a = o[k] || {}, P = (p, v) => A.eq(k + '.' + p, v), F = m => A.fail(k + ': ' + m);
      P('dbgOn', true);
      if (!(a.frames >= 20)) F('frames ' + a.frames);
      for (const m of ['maxEntry', 'maxWick', 'maxHline']) if (!(a[m] <= 0.6)) F(m + ' 어긋남 ' + a[m] + 'px (기대 ≤ 0.6) ' + JSON.stringify(a.worst));
      if (!(a.drift !== null && a.drift <= 0.6)) F('v133Debug drift ' + a.drift);
      if (!(a.zoom >= 1.3)) F('세로 확대 안 됨 zoom ' + a.zoom);
      P('zoomKept', 1); P('zoomRangeSame', true); P('panMoved', true); P('panZoomKept', 1); P('panKept', true);
      if (k === 'w1440' && !(a.wheelY >= 1.2)) F('가격축 휠 세로 배율 ' + a.wheelY);
      const b = a.B || {};
      if (!(b.netStart !== null && b.netStart >= 0 && b.netStart < 600)) F('B.netStart 예산 소진 때 차트 요청 ' + b.netStart + 'ms (기대 < 600)');
      P('B.req', 1); P('B.ld', true); P('B.ldGone', true); P('B.part.ld', true); P('B.ldBox.txt', '· 불러오는 중…'); P('B.ldBox.inView', true);
      if (!(b.lane >= 1)) F('B.lane ' + b.lane);
      if (!(b.full && b.full.ms < 2500)) F('B.full ' + JSON.stringify(b.full));
      P('Bshot', true); P('docScroll', false); P('docScroll2', false);
    }
    const f = o.off1440 || {};
    A.eq('off1440.dbgOn', false);
    if (!(f.zoom < 1.1 || f.maxEntry > 3 || f.maxHline > 3)) A.fail('off1440 예전 어긋남·확대 취소가 재현돼야 함 ' + JSON.stringify({ zoom: f.zoom, e: f.maxEntry, h: f.maxHline }));
    if (!(f.B && f.B.netStart >= 3000)) A.fail('off1440.B 예전엔 예산 대기 ' + JSON.stringify(f.B));
    A.eq('off1440.B.ld', false);
  } },
  /* v134: 거래 상세 간소화 — 거래 채점 제목·점수·항목, 계획 준수 폼(자동 감지·텔레그램 줄 포함), 진입 당시 관리 계획, 타임라인 미평가 배지 숨김(MFE·MAE 줄·매매일지·초기 위험 기준·포지션 운영은 남김),
     주간 리뷰 과정 점수·복기 안 한 거래·가장 점검할 거래·점수 열 숨김, 거래 기록 '과정' 열 미평가 → —, 데이터 그대로, ?v134=0 예전 */
  t134: { check(A, o) {
    for (const k of ['w1440', 'w390']) {
      const P = (p, v) => A.eq(k + '.' + p, v);
      P('dbgOn', true);
      for (const h of ['head', 'items', 'score', 'form', 'auto', 'save', 'tg', 'eval', 'plan', 'planTitle', 'planFold']) P('H.' + h, false);
      for (const s of ['card', 'exc', 'mfe', 'basis', 'journal', 'j132', 'chart', 'summary', 'manage', 'timeline', 'del', 'autoExists']) P('H.' + s, true);
      P('H.mt', 'MFE · MAE'); P('H.tlPill', []); P('H.tlNote', ['수수료 0.1', '수수료 0.1']); P('dlgScroll', []);
      P('D', { same: true, score: true, pending: true });
      P('W', { has: true, trades: true, procScore: false, unrev: false, worst: false, scoreCol: false, scoreCell: false, meta: '셋업 · MFE/MAE · 목표' });
      P('docScroll', false);
    }
    A.eq('w1440.Rec', { n: 3, proc: ['—', '—', '—'] });
    /* ?v134=0 예전 화면 */
    A.eq('off1440.dbgOn', false);
    for (const s of ['head', 'items', 'score', 'form', 'auto', 'save', 'tg', 'eval', 'plan', 'planTitle', 'planFold', 'exc', 'mfe', 'basis']) A.eq('off1440.H.' + s, true);
    A.eq('off1440.H.mt', null); A.eq('off1440.H.tlPill', ['미평가']);
    A.eq('off1440.W', { has: true, trades: true, procScore: true, unrev: true, worst: true, scoreCol: true, scoreCell: true, meta: '셋업 · 과정 점수 · MFE/MAE · 목표' });
    A.eq('off1440.Rec', { n: 3, proc: ['미평가', '미평가', '미평가'] });
  } },
  t135: { check(A, o) {
    const W = 'w1440.', K = 'w390.', F = 'off1440.';
    A.eq(W + 'dbg.on', true); A.eq(W + 'dbg.field', 'oneLine');
    A.eq(W + 'T', { th: ['종목 / 셋업', '한줄평가', '진입일', '진입 방식', '상태', '실현 R', '순손익', '과정', '차트'], n: 3, cells: 3, ph: '한줄평가 쓰기', phFaded: true, a: 'A 기존 평가', bEll: true, bTitle: true, wide: true, status: 3 });
    A.eq(W + 'C1', { dlg: false, ed: true, v: '좋은 진입, 계획대로', cell: '좋은 진입, 계획대로', edGone: true, dlg2: false });
    A.eq(W + 'Esc', { v: 'A 기존 평가', cell: 'A 기존 평가', edGone: true, dlg: false });
    A.eq(W + 'Blur', { v: 'A 기존 평가 (아웃)', edGone: true });
    A.eq(W + 'Re', { conn: true, val: '좋은 진입, 계획대로 abcdef', v: '좋은 진입, 계획대로 abcdef', st: { d: true, f: true }, cell: '좋은 진입, 계획대로 abcdef' });
    A.eq(W + 'Ime', { comp: true, stillOpen: true, v: '한줄 평가', n: true });
    A.eq(W + 'Row', { dlg: true, field: { v: '좋은 진입, 계획대로 abcdef', vis: true, inJ: true, afterHead: true } });
    A.eq(W + 'Det', { v: '상세에서 고친 평가', dlg: true, nl: false, escV: '상세에서 고친 평가', escDlg: true, cell: '상세에서 고친 평가' });
    A.eq(W + 'Csv', { h3: ['종목', '한줄평가'], hasVal: true });
    A.eq(W + 'Reload', { A: 'A 기존 평가 (아웃)', B: '한줄 평가', OPEN: '상세에서 고친 평가', cell: '상세에서 고친 평가' });
    A.eq(W + 'Draft', { A: '엔터 안 누름', cell: '엔터 안 누름' });
    A.eq(K + 'K', { n: 3, vis: true, ph: '한줄평가 쓰기', bEll: true, over: false, ed: { focus: true, overlap: true, inView: true }, dlg: false, v: '모바일 평가', cell: '모바일 평가', dlg2: false, open: true, field: { v: '모바일 평가', vis: true, fit: true }, dlgOver: [] });
    A.eq(F + 'dbg.on', false);
    A.eq(F + 'T.th', ['종목 / 셋업', '진입일', '진입 방식', '상태', '실현 R', '순손익', '과정', '차트']);
    A.eq(F + 'Off', { cells: 0, A: 'A 기존 평가', detail: false, csv: false });
  } },
  /* v136: 한줄평가 여러 줄 전체 표시 — 표·카드 말줄임 없음·줄바꿈 표시, 그 자리 편집 textarea(Shift+Enter 줄바꿈·Enter 저장·Esc 취소·잠금 중에도),
     줄바꿈 보존·500자, 상세 칸 같은 방식, CSV 줄바꿈 값 한 칸, 새로고침 유지, ?v136=0 v135 동작 */
  t136: { check(A, o) {
    const W = 'w1440.', K = 'w390.', F = 'off1440.';
    const FULL = (lines) => ({ full: true, clip: false, ws: 'pre-wrap', ell: false, lines });
    A.eq(W + 'dbg', { on: true, v135: true, max: 500, multiLine: 1, clipped: 0 });
    A.eq(W + 'T.A', FULL(3)); A.eq(W + 'T.B.full', true); A.eq(W + 'T.B.clip', false); A.eq(W + 'T.B.ell', false);
    if (!(o.w1440.T.B.lines >= 3)) A.fail('w1440 긴 글이 여러 줄로 줄바꿈돼야 함 ' + JSON.stringify(o.w1440.T.B));
    if (!(o.w1440.T.rowB >= 100)) A.fail('w1440 긴 글 행 높이가 늘어나야 함 ' + o.w1440.T.rowB);
    A.eq(W + 'T.th', ['종목 / 셋업', '한줄평가', '진입일', '진입 방식', '상태', '실현 R', '순손익', '과정', '차트']);
    A.eq(W + 'C1', { dlg: false, tag: 'TEXTAREA', focus: true, inTd: true, max: 500, val: '첫 줄\n둘째 줄\n셋째 줄', grew: true, noScroll: true, open: true, v: '첫 줄\n둘째 줄\n셋째 줄', edGone: true, dlg2: false, cell: FULL(3) });
    A.eq(W + 'Esc', { v: true, edGone: true, dlg: false });
    A.eq(W + 'Blur', { v: true, edGone: true, lines: 4 });
    A.eq(W + 'Lock', { busy: true, val: '첫 줄\n둘째 줄\n셋째 줄\n잠금 중' });
    A.eq(W + 'Re', { conn: true, v: '첫 줄\n둘째 줄\n셋째 줄\n잠금 중 abcdef', cell: FULL(4) });
    A.eq(W + 'Ime', { comp: true, stillOpen: true, v: '한줄 평가' });
    A.eq(W + 'Max.len', 500); A.eq(W + 'Max.nl', true); A.eq(W + 'Max.cell.full', true); A.eq(W + 'Max.cell.clip', false);
    A.eq(W + 'Det', { dlg: true, f: { same: true, vis: true, full: true, max: 500, old: false }, mid: '상세 첫 줄\n상세 둘째 줄', v: '상세 첫 줄\n상세 둘째 줄', dlg2: true, full2: true, escV: '상세 첫 줄\n상세 둘째 줄', escDlg: true, cell: FULL(2) });
    A.eq(W + 'Csv', { col: 3, rows: 4, same: true, A: true, quoted: true });
    A.eq(W + 'Reload.A', '상세 첫 줄\n상세 둘째 줄'); A.eq(W + 'Reload.OPEN', '첫 줄\n둘째 줄\n셋째 줄\n잠금 중 abcdef'); A.eq(W + 'Reload.Blen', 500);
    A.eq(W + 'Reload.cellA', FULL(2)); A.eq(W + 'Reload.cellB.clip', false);
    A.eq(W + 'dbg2', { multiLine: 3, clipped: 0, max: 500 });
    A.eq(W + 'docScroll', false);
    A.eq(K + 'K.A', FULL(3)); A.eq(K + 'K.B.full', true); A.eq(K + 'K.B.clip', false); A.eq(K + 'K.over', false);
    A.eq(K + 'K.ed', { tag: 'TEXTAREA', focus: true, overlap: true, inView: true });
    A.eq(K + 'K.dlg', false); A.eq(K + 'K.v', '모바일 첫 줄\n모바일 둘째 줄'); A.eq(K + 'K.cell', FULL(2)); A.eq(K + 'K.dlg2', false); A.eq(K + 'K.over2', false);
    A.eq(K + 'K.open', true); A.eq(K + 'K.field', { same: true, vis: true, fit: true, full: true }); A.eq(K + 'K.dlgOver', []); A.eq(K + 'docScroll', false);
    /* ?v136=0: v135 동작(한 줄·말줄임·input 80자), 저장된 여러 줄 글 그대로 */
    A.eq(F + 'dbg.on', false); A.eq(F + 'T.A.ws', 'nowrap'); A.eq(F + 'T.B.ell', true); A.eq(F + 'T.B.clip', true);
    A.eq(F + 'Off', { ed: 'INPUT', max: 80, A: true, detail: { v135: true, v136: false } });
    A.eq(F + 'docScroll', false);
  } },
  /* v137: '아침 전망' 페이지 시험판 — 메뉴·2열/1열·그 자리 입력 자동 저장·양식 넣기(덮어쓰기 없음)·전날 글 복사·바이어스·확신도·무효 조건·채점·어제 채점 줄·IME·잠금·
     이미지(붙여넣기·파일·축소 webp·라벨·순서·삭제 확인·라이트박스)·TradingView(링크 카드/미리보기)·Storage 대기→올림·다른 기기 signed URL·payload base64 없음·병합·?v137=0 */
  t137: { check(A, o) {
    const W = 'w1440.', K = 'w390.', F = 'off1440.';
    for (const P of [W, K]) { A.eq(P + 'Nav', { after: 'weekly', label: '아침 전망', active: true, n: 7, vis: true, clip: false, inView: true, title: '아침 전망' }); A.eq(P + 'Yd.row', { d: '2026-10-30', vis: true, chips: 3 }); A.eq(P + 'docScroll', false); }
    A.eq(W + 'Lay', { side: true, below: false, sticky: 'sticky', fs: 17, date: '2026-10-31' });
    A.eq(W + 'Yd.grade', 'hit'); A.eq(W + 'Yd.done', true); A.eq(W + 'Yd.text', true);
    A.eq(W + 'Typ.mid', '입력 중…'); A.eq(W + 'Typ.line', 'Long bias 유지'); A.eq(W + 'Typ.bias', 'long'); A.eq(W + 'Typ.text', '기존 메모 첫 줄\nSPX 6850'); A.has(W + 'Typ.st', '저장됨'); A.eq(W + 'Typ.grew', true);
    A.eq(W + 'Tpl', { keep: true, has: true, sep: true, focus: true });
    A.eq(W + 'More', { conf: 4, inval: 'NDX 25000 회복', sum: '확신 4 · 무효 조건 있음', blur: 'BODY' });
    A.eq(W + 'Grade', { g: 'miss', why: '갭 상승' });
    A.eq(W + 'Ime', { comp: true, focus: 'line', saved: 'Long bias 유지', comp2: false, v: 'Long bias 유지숏', blur: 'BODY', n: 1 });
    A.eq(W + 'Lock', { busy: true, has: true }); A.eq(W + 'Re', { focus: true, end: true, saved: true });
    A.eq(W + 'Img.p1', { prevented: true, same: null }); A.eq(W + 'Img.p2', { prevented: true, same: true }); A.eq(W + 'Img.txt', false);
    A.eq(W + 'Img.n', 3); A.eq(W + 'Img.kinds', 'img,img,img');
    A.eq(W + 'Img.idb', [{ w: 2000, h: 1000, type: 'image/webp', up: 0 }, { w: 2000, h: 1000, type: 'image/webp', up: 0 }, { w: 800, h: 500, type: 'image/webp', up: 0 }]);
    A.eq(W + 'Img.thumbs', 3); A.eq(W + 'Img.wait', ['클라우드 대기', '클라우드 대기', '클라우드 대기']); A.has(W + 'Img.cloudLine', '클라우드 대기 3장'); A.has(W + 'Img.cloudLine', '이 기기에는 저장됨');
    A.eq(W + 'Img.cerr', '저장소 버킷 없음(SQL 실행 전)'); A.eq(W + 'Img.noB64', true); A.eq(W + 'Img.paths', '');
    if (!(o.w1440.Img.chars < 3000)) A.fail('w1440 전망 payload 가 작아야 함(경로만): ' + o.w1440.Img.chars);
    A.eq(W + 'Lab', 'NDX 일봉'); A.eq(W + 'Ord', 1); A.eq(W + 'OrdDom', 1);
    A.eq(W + 'Del', { ask: true, keep: 3, n: 2, gone: true, idb: 2 });
    A.eq(W + 'Tv', { tv: 'https://www.tradingview.com/x/AbCdEf12/', card: { href: 'https://www.tradingview.com/x/AbCdEf12/', vis: true }, st: 'TradingView', input: '', ok: { nw: 320, src: 'https://s3.tradingview.com/snapshots/z/Zx9yW8vU.png' }, s3: 'https://s3.tradingview.com/snapshots/z/Zx9yW8vU.png' });
    A.eq(W + 'Lb', { a: { txt: '2 / 3 · NDX 일봉', blob: true, nw: 2000, fit: true }, b: { txt: '3 / 3 · TradingView', blob: false, nw: 320, fit: true }, c: { txt: '2 / 3 · NDX 일봉', blob: true, nw: 2000, fit: true }, closed: true });
    A.eq(W + 'Up.rls', '저장소 권한 없음(SQL 정책 확인)'); A.eq(W + 'Up.res', 'ok:2'); A.eq(W + 'Up.cloud', [1, 1]); A.eq(W + 'Up.path', true);
    A.eq(W + 'Up.mock', [{ type: 'image/webp', upsert: 'true', auth: 'Bearer tok', big: true }, { type: 'image/webp', upsert: 'true', auth: 'Bearer tok', big: true }]);
    A.eq(W + 'Up.st', ['클라우드 ✓', '클라우드 ✓', 'TradingView', 'TradingView']); A.eq(W + 'Up.line', '클라우드 ✓ 모두 올라감'); A.eq(W + 'Up.idb', [1, 1]);
    A.eq(W + 'Dl', { sign: 1, get: 1, shown: true, idb: { remote: true, up: 1 } });
    A.eq(W + 'Chk', { ok: true, b64: true, bad: true, vp: '백업 형식 오류 · 아침 전망 이미지 경로' });
    A.eq(W + 'Merge', { text: 'T-pc', line: 'L-mobile', label: 'PC 라벨', bGone: true, nd: true, at: 6 });
    A.eq(W + 'Fresh', { maps: true, label: '아침 전망', user: true });
    A.eq(W + 'Copy', { date: '2026-11-01', en: true, yd: false, same: true, noGrade: true, ui: true, dis: true });
    A.eq(W + 'Days', ['2026-11-01', '2026-10-31', '2026-10-30', '2026-10-29']); A.eq(W + 'Days2', { date: '2026-10-30', line: '숏 우세, 반등 실패', grade: 'hit' });
    A.eq(W + 'Reload', { line: 'Long bias 유지숏', bias: 'long', conf: 4, inval: 'NDX 25000 회복', grade: 'miss', why: '갭 상승', draft: true, imgs: 4, lab: 'NDX 일봉', ui: true, thumbs: 2, y30: 'hit' });
    A.eq(W + 'dbg', { on: true, page: 'v137', written: 4, b64: false, imgs: { total: 4, img: 2, tv: 2, cloud: 2, waiting: 0 }, logged: true });
    A.eq(K + 'Lay', { side: false, below: true, sticky: 'static', fs: 16, date: '2026-10-31' });
    A.eq(K + 'Lay2', []); A.eq(K + 'Lay2b', []); A.eq(K + 'Typ', { line: '모바일 한줄', bias: 'short', text: '모바일 글' });
    A.eq(K + 'Img', { n: 1, fit: { in: true, below: true }, wait: '클라우드 대기 · 클라우드 로그인 전' }); A.eq(K + 'Lb', { fit: true, close: true, closed: true });
    A.eq(F + 'Off', { nav: false, page: false, on: false, title: '대시보드', kept: true, weekly: true }); A.eq(F + 'docScroll', false);
  } },
  /* v138 아침 전망 하나로 합치기(HL·US 같은 글, v137 → v138 이전·멱등·원본 보관) + 서식(B·U·크기·단축키·sanitize·평문 붙여넣기·IME·양식·전날 복사) · ?v138=0 */
  t138: { check(A, o) { const W = 'w1440.', K = 'w390.', F = 'off1440.';
    A.eq(W + 'Mig.dates', ['2026-10-28', '2026-10-29', '2026-10-30']);
    A.eq(W + 'Mig.sel', { scope: 'US', sel: 'revision,o:payload->v138Outlook,s7:payload->v137Outlook,t:payload->v119T' });
    A.eq(W + 'Mig.d30', { line: 'US 한줄', bias: 'long', conf: 3, grade: 'hit', text: 'US 10/30 글\n\n— (HL 일지에서 합침)\n한줄평: HL 한줄\n바이어스: 숏 우세\nHL 10/30 글', imgs: ['aaaa-1', 'uuuu-1'] });
    A.eq(W + 'Mig.d28', '10/28 US 글'); A.eq(W + 'Mig.d29', 'HL만'); A.eq(W + 'Mig.kept', true); A.has(W + 'Mig.foot', '어느 일지'); A.eq(W + 'Mig.again', ['same', 'same']); A.eq(W + 'Mig.idem', true); A.eq(W + 'Mig.appendOnce', 1);
    A.eq(W + 'Show', { ed: true, line: 'US 한줄', thumbs: 2 });
    A.eq(W + 'Us', { same: true, ed: true, dates: ['2026-10-28', '2026-10-29', '2026-10-30'], line: 'US 한줄', foot: false, sel: 'HL' });
    A.eq(W + 'Back', { line: 'US에서 고친 한줄', img: ['uuuu-1'], gone: ['aaaa-1'], ui: 'US에서 고친 한줄', bc: true, noRes: true });
    A.eq(W + 'Fmt', { empty: true, fs: 17, menu: true, menuClosed: true, focus: true, tbB: { b: 'true', u: 'false', sz: '보통' }, tbL: { b: 'false', u: 'false', sz: '크게' }, tbN: { b: 'false', u: 'false', sz: '보통' },
      saved: { b: true, u: true, l: true, cont: true, text: '기본 굵게 밑줄 크게 이어서 보통', noFont: true }, undo: true });
    A.eq(W + 'Paste', { prevented: true, red: false, img: false, has: true, saved: true });
    A.eq(W + 'San', { fn: '<b>a</b><span data-size="xl">b</span><span data-size="l">c</span>de<div>f</div><b>g</b>', saved: '<div>위험<b>굵</b></div>', recv: '<div>남의<u>밑줄</u></div>', dom: '<div>남의<u>밑줄</u></div>', xss: 0 });
    A.eq(W + 'Ime', { comp: true, block: true, noSave: true, b: 'false', done: true, focus: true });
    A.eq(W + 'Tpl', { keep: true, sep: true, end: true, bold: true, fmtKept: true, undo: true, empty: { text: true, bold: 5 } });
    A.eq(W + 'Copy', { en: true, same: true, ui: true }); A.eq(W + 'Reload', { b: true, u: true, l: true, txt: true });
    A.eq(W + 'Merge', { html: '<div><b>T-pc</b></div>', text: 'T-pc', line: 'L-mobile', bGone: true, gone: { b: 1 }, conf: 0 });
    A.eq(W + 'Cross', { pcKeep: '내 글', pcConf: [['text', 'pc', 'mine', '남 글']], bump: true, otherPc: '남 글', otherConf: [['pc', 'other', '내 글']], seq: '남 글', seqConf: 0 });
    A.eq(W + 'Res', { now1: '다른 일지 값', conf: { kept: '다른 일지 값', lost: '이 기기 값', rule: 'pc', label: '아침 전망 2026-10-25 · 한줄평' }, after: '이 기기 값', atBump: true });
    A.eq(W + 'Chk', { ok: true, b64: true, html: true, dataWord: true });
    A.eq(W + 'dbg', { on: true, journal: 'HL', other: 'US', v137Kept: true, b64: false, logged: true }); A.eq(W + 'Lay', []);
    A.eq(K + 'Bar', { vis: true, in: true, h: 38, btn: true, hint: false }); A.eq(K + 'Lay', []); A.eq(K + 'Lay2', []); A.eq(K + 'Menu', { open: true, in: true });
    A.eq(K + 'Typ.text', '모바일 굵게큰'); A.eq(K + 'Typ.b', true); A.eq(K + 'Typ.xl', true);
    A.eq(F + 'Off', { on: false, ta: true, ed: false, foot: true, line: 'v137 원본', kept: '<div><b>공용</b> 글</div>' });
  } },
  /* v139 아침 전망 자동 양식(빈 날 미리 채움·저장 안 된 보기·글 있으면 안 건드림) + 등락률(CNBC 모의: 현물 quote·24시간 5분봉 16:00 ET·금 일봉 대체·캐시·[등락률 채우기] 자리만·바이어스 줄) · 실패 표시 · ?v139=0 */
  t139: { check(A, o) { const W = 'w1440.', K = 'w390.', F = 'off1440.';
    A.eq(W + 'AsOf', { sat: '2026-10-30', mon: '2026-10-30', tue: '2026-10-26', thx: '2026-11-25', ny: '2025-12-31', ready: true, notYet: false, et: new Date(Date.UTC(2026, 10, 20, 21)).toISOString(), etS: new Date(Date.UTC(2026, 6, 1, 20)).toISOString() });
    A.eq(W + 'Pre', { pristine: true, spx: true, hdr: 5, move: true, lines: ['1. 지수', '- SPX(-3.70%) :', '- NDX(-5.61%) :'], wti: true, gold: true, us10y: true, btc: true, silver: true, dxy: true, vix: true, soxx: true, mm: true, plan: true, bias: true, empty: false });
    A.eq(W + 'Chg', { asOf: '2026-10-30', src: 'cnbc', spx: -3.7, n: 13, move: false, noText: true, written: ['2026-10-29', '2026-10-28'], m: { SPX: 'q', WTI: 'i', GOLD: 'i', BTC: 'i', US10Y: 'i', SILVER: 'i', DXY: 'd', move: '기준일 일봉 아직 없음' }, stat: '등락률: 10/30(금) 미국 종가 기준 · CNBC · 못 받음: MOVE', hdr: 0 });
    A.eq(W + 'Net', { first: { q: 1, c: 8 }, again: { q: 1, c: 8 } });
    A.eq(W + 'Bias', { pre: true, still: true, noText: true, bias: 'short' });
    A.eq(W + 'Typ', { line: '- SPX(-3.70%) : 반등 실패', bold: true, biasLine: true, pristine: false, head: '1. 지수', plan: true });
    A.eq(W + 'Bias2', { text: true, keep: true });
    A.eq(W + 'Exist', { same: true, pristine: false, chg: '2026-10-28', dom: true });
    A.eq(W + 'Fill.text', '- SPX(+1.25%) : 내 코멘트\n- NDX(+0.90%) : 둘째\n- MOVE(+2.50%) : 무브\n- 바이어스 :\n기존 글 끝');
    A.eq(W + 'Fill.html', '<div>- <b>SPX(+1.25%)</b> : 내 코멘트</div><div>- NDX(+0.90%) : 둘째</div><div>- MOVE(+2.50%) : 무브</div><div>- 바이어스 :</div><div>기존 글 끝</div>');
    A.eq(W + 'Fill.caret', { node: '기존 글 끝', off: 2, focus: true }); A.eq(W + 'Fill.chg', { asOf: '2026-10-28', SPX: 1.25, NDX: 0.9, MOVE: 2.5 }); A.eq(W + 'Fill.stat', '등락률: 10/28(수) 미국 종가 기준 · CNBC');
    A.eq(W + 'Bias3', '<div>- 바이어스 : 내 생각</div>');
    A.eq(W + 'Tpl', { pre: true, spx: true, saved: true, bold: 24, first: ['1. 지수', '- SPX(-0.40%) :', '- NDX(+0.10%) :'], once: 1, last: ['5. 매매계획 및 총평', '- 바이어스 :', '- '], append: true });
    A.eq(W + 'Old', { net: 0, ph: 14, pre: true, stat: '등락률: 10/19(월) 미국 종가 기준 · [등락률 채우기]로 받기', rec: null });
    A.eq(W + 'Ime', { comp: true, defer: true, done: true });
    A.eq(W + 'Fn', { rep: { html: '<div>- <b>SPX(-3.70%)</b> : a (SPX 6800)</div><div>NDX(+1.23%) b · RUT(-1.00%) c · XSPX(…)</div>', n: 2, miss: [] }, bias: { html: '<div>- <b>바이어스</b> : 롱 우세</div><div>- 바이어스 : 내 말</div>', n: 1 }, fmt: ['0.00%', '+1.50%', '0.00%'], chk: { ok: true, bad: true, bad2: true } });
    A.eq(W + 'dbg', { on: true, syms: 14, hosts: ['https://quote.cnbc.com', 'https://ts-api.cnbc.com'] }); A.eq(W + 'Lay', []);
    A.eq(W + 'Reload', { net: 0, today: true, chg: -3.7, stat: '등락률: 10/30(금) 미국 종가 기준 · CNBC · 못 받음: MOVE' });
    A.eq(K + 'Fail', { pre: true, ph: 14, miss: '· 못 받음 14종목', saved: null, net: true });
    A.eq(K + 'Lay', []); A.eq(K + 'Tools', { in: true, btn: true }); A.eq(K + 'Typ', { start: true, end: true });
    A.eq(F + 'Off', { on: false, v138: true, empty: true, btn: false, chgLine: false, net: 0, tpl: true, kept: -1.5 });
  } },
  /* v140 아침 전망 등락률 = 전일 종가(정산가) 기준: 선물 정산가(같은 월물)·DXY/US10Y 종가·BTC UTC 일봉(Binance, 실패 시 CNBC 5분봉 00:00 UTC)·정산 전/마감 전 → 자동 다시 확인(16:00 ET 대체 없음)·예전 chg 보존·?v140=0 */
  t140: { check(A, o) { const W = 'w1440.', K = 'w390.', M = 'am1440.', F = 'off1440.';
    A.eq(W + 'Fn', { kind: ['c', 's', 's', 's', 'x', 'x', 'u', 'c', 'c'], sess: ['2026-11-20', '2026-11-23', '2026-10-30', '2026-11-20', null],
      ready: [new Date(Date.UTC(2026, 10, 20, 21, 15)).toISOString(), new Date(Date.UTC(2026, 10, 20, 22, 5)).toISOString(), new Date(Date.UTC(2026, 10, 21, 0, 2)).toISOString()], nextT: ['2026-11-27', '2026-11-02'] });
    const L = { SPX: '-3.70%', WTI: '+1.00%', GOLD: '±x.xx%', SILVER: '-2.00%', DXY: '+0.96%', US10Y: '-2.02%', BTC: '-2.00%', MOVE: '±x.xx%' };
    A.eq(W + 'Pre.lines', L); A.eq(W + 'Pre.pristine', true);
    A.eq(W + 'Pre.stat', '등락률: 10/30(금) 전일 종가(정산) 기준 · BTC UTC 일봉 · CNBC · 아직: MOVE(종가 전), GOLD(정산 전)');
    A.eq(W + 'Pre.m', { SPX: 'q', NDX: 'q', DJI: 'q', RUT: 'q', SOXX: 'q', MAGS: 'q', VIX: 'q', US10Y: 'q', BTC: 'b', WTI: 's', DXY: 'qb', SILVER: 'sb' });
    A.eq(W + 'Pre.pend', { MOVE: '종가 전', GOLD: '정산 전' }); A.eq(W + 'Pre.why', {}); A.eq(W + 'Pre.px.BTC', [68600, 70000]);
    A.eq(W + 'Chg', { src: 'cnbc-settle', asOf: '2026-10-30', WTI: 1, GOLD: false, BTC: -2, DXY: 0.96, US10Y: -2.02, SILVER: -2, noText: true, v140key: true, v139key: false });
    A.eq(W + 'Net', { q: 1, b: 1, c: 5, charts: ['1M.json?symbol=.DXY', '1M.json?symbol=.MOVE', '1M.json?symbol=CLZ26', '1M.json?symbol=GCZ26', '1M.json?symbol=SIZ26'], five: false, hdr: 0 });
    A.eq(W + 'Settle', { lines: Object.assign({}, L, { GOLD: '-2.50%' }), stat: '등락률: 10/30(금) 전일 종가(정산) 기준 · BTC UTC 일봉 · CNBC · 아직: MOVE(종가 전)', gold: -2.5, retry: true, q: 2, m: 's' });
    const OLDH = '<div>- <b>SPX(+1.00%)</b> : 내 코멘트</div><div>- WTI(±x.xx%) : 유가</div><div>- GOLD(-9.99%) : 예전 숫자</div>';
    A.eq(W + 'Old', { chg: { src: 'cnbc', SPX: 1, WTI: 0.5 }, html: OLDH, stat: '등락률: 10/28(수) 전일 종가(정산) 기준 · BTC UTC 일봉 · CNBC · 저장값은 예전 기준', skip: true, recOld: true });
    A.eq(W + 'Fill', { html: OLDH.replace('WTI(±x.xx%)', 'WTI(+0.60%)'), chg: { src: 'cnbc-settle', asOf: '2026-10-28', SPX: 1.25, WTI: 0.6, GOLD: 0.4 }, stat: '등락률: 10/28(수) 전일 종가(정산) 기준 · BTC UTC 일봉 · CNBC' });
    A.eq(W + 'Empty', { src: 'cnbc-settle', asOf: '2026-10-26', WTI: 1, noText: true, bias: 'long', lines: { SPX: '-0.40%', WTI: '+1.00%', GOLD: '+1.00%', SILVER: '+1.00%', DXY: '+0.10%', US10Y: '+0.50%', BTC: '+2.00%', MOVE: '+1.00%' } });
    A.eq(W + 'Lay', []); A.eq(W + 'dbg.on', true); A.eq(W + 'dbg.hosts', ['https://quote.cnbc.com', 'https://ts-api.cnbc.com', 'https://data-api.binance.vision']);
    A.eq(W + 'Reload', { net: 0, gold: '-2.50%', stat: '등락률: 10/30(금) 전일 종가(정산) 기준 · BTC UTC 일봉 · CNBC · 아직: MOVE(종가 전)' });
    A.eq(M + 'Am.lines', Object.assign({}, L, { BTC: '±x.xx%' })); A.eq(M + 'Am.bn', 0); A.eq(M + 'Am.pend', { MOVE: '종가 전', BTC: 'UTC 일봉 마감 전(09:02 KST~)', GOLD: '정산 전' });
    A.eq(M + 'Am.stat', '등락률: 10/30(금) 전일 종가(정산) 기준 · BTC UTC 일봉 · CNBC · 아직: MOVE(종가 전), BTC(UTC 일봉 마감 전), GOLD(정산 전)'); A.eq(M + 'Am.retry', '07:10');
    A.eq(M + 'Am2', { lines: L, stat: '등락률: 10/30(금) 전일 종가(정산) 기준 · BTC UTC 일봉 · CNBC · 아직: MOVE(종가 전), GOLD(정산 전)', bn: 1, retry: true, m: 'b', chg: -2 });
    A.eq(K + 'Mob', { lines: Object.assign({}, L, { BTC: '-3.00%' }), m: 'u5', fb: 1, stat: '등락률: 10/30(금) 전일 종가(정산) 기준 · BTC UTC 일봉 · CNBC · 아직: MOVE(종가 전), GOLD(정산 전)' }); A.eq(K + 'Lay', []);
    A.eq(F + 'Off', { on: false, v139: true, stat: '등락률: 10/30(금) 미국 종가 기준 · CNBC · 못 받음: DXY, MOVE', bn: 0, v139key: true, v140key: false, src: 'cnbc', five: true });
  } },
  /* v141 아침 전망 등락률 = 트레이딩뷰(TVC) 종가 기준: scanner 일봉 종가 ÷ 전 일봉(새 세션이면 전 봉끼리)·WTI CNBC 근월물 17:00 ET·BTC UTC 일봉·종가 전 → 자동 다시 확인·지난 날짜/실패 시 CNBC 대체(GOLD·SILVER 제외)·예전 chg 보존·?v141=0 */
  t141: { check(A, o) { const W = 'w1440.', K = 'w390.', M = 'am1440.', F = 'off1440.';
    const T = (d, h, m) => new Date(Date.UTC(2026, 10, d, h, m)).toISOString();
    A.eq(W + 'Fn', { kind: ['t', 'w', 't', 't', 't', 't', 'u', 't', 't', 't'], sess: ['2026-11-20', '2026-11-20', '2026-11-23', '2026-11-20', null],
      ready: [T(20, 21, 20), T(20, 21, 20), T(20, 22, 5), T(20, 22, 5), T(20, 22, 5), T(21, 0, 2)],
      times: ['지수·VIX 06:20 · 금·은·DXY·10년물·MOVE·WTI 07:05 · BTC 09:02 KST부터', '지수·VIX 05:20 · 금·은·DXY·10년물·MOVE·WTI 06:05 · BTC 09:02 KST부터'] });
    const L = { SPX: '-3.70%', VIX: '+26.28%', WTI: '+0.46%', GOLD: '-2.41%', SILVER: '-3.84%', DXY: '±x.xx%', US10Y: '-1.98%', BTC: '-2.00%', MOVE: '+10.69%' };
    A.eq(W + 'Pre.lines', L); A.eq(W + 'Pre.pristine', true); A.eq(W + 'Pre.stat', '등락률: 10/30(금) 트레이딩뷰(TVC) 종가 기준 · 아직: DXY');
    A.eq(W + 'Pre.m', { SPX: 't', NDX: 't', DJI: 't', RUT: 't', SOXX: 't', MAGS: 't', VIX: 't', MOVE: 't', US10Y: 't', GOLD: 't', SILVER: 't1', BTC: 'b', WTI: 'w' });
    A.eq(W + 'Pre.pend', { DXY: '종가 전' }); A.eq(W + 'Pre.why', {}); A.eq(W + 'Pre.fb', []);
    A.eq(W + 'Pre.px.GOLD', [3537.83, 3625.18]); A.eq(W + 'Pre.px.SILVER', [41.222, 42.8697]); A.eq(W + 'Pre.px.WTI', [84.828, 84.437]);
    A.eq(W + 'Chg', { src: 'tv-close', asOf: '2026-10-30', WTI: 0.46, GOLD: -2.41, SILVER: -3.84, DXY: false, US10Y: -1.98, VIX: 26.28, MOVE: 10.69, SOXX: -10.55, BTC: -2, noText: true, v141key: true, v140key: false });
    A.eq(W + 'Net', { tv: 1, tvReq: [{ m: 'POST', ct: 'text/plain;charset=UTF-8', n: 12, cols: 'time,close,close[1],close[2],time[1],time[2],update_mode', cred: 'omit' }], q: 1, qs: ['@CL.1'], b: 1, charts: ['5D.json?symbol=CLZ26'] });
    A.eq(W + 'Fresh', { lines: Object.assign({}, L, { DXY: '-0.08%' }), stat: '등락률: 10/30(금) 트레이딩뷰(TVC) 종가 기준', dxy: -0.08, tv: 2, m: 't', retry: true });
    const OLDH = '<div>- <b>SPX(+1.00%)</b> : 내 코멘트</div><div>- WTI(±x.xx%) : 유가</div><div>- GOLD(-9.99%) : 예전 숫자</div>';
    const FB = ' · 대체(CNBC): SPX, NDX, DJI, RUT, SOXX, MAGS, DXY, VIX, MOVE, US10Y · 못 받음: GOLD, SILVER';
    A.eq(W + 'Old.chg', { src: 'cnbc-settle', SPX: 1, WTI: 0.5 }); A.eq(W + 'Old.html', OLDH); A.eq(W + 'Old.skip', true); A.eq(W + 'Old.recOld', true);
    A.eq(W + 'Old.stat', '등락률: 10/28(수) 트레이딩뷰(TVC) 종가 기준' + FB + ' · 저장값은 예전 기준');
    A.eq(W + 'Old.why', { GOLD: '지난 날짜(트레이딩뷰는 최근 2봉까지만)', SILVER: '지난 날짜(트레이딩뷰는 최근 2봉까지만)' });
    A.eq(W + 'Fill', { html: OLDH.replace('WTI(±x.xx%)', 'WTI(+1.00%)'), chg: { src: 'tv-close', asOf: '2026-10-28', SPX: 1.25, WTI: 1, GOLD: false, DXY: 0.12 }, stat: '등락률: 10/28(수) 트레이딩뷰(TVC) 종가 기준' + FB });
    A.eq(W + 'Empty', { src: 'tv-close', asOf: '2026-10-26', WTI: 1.23, noText: true, bias: 'long', lines: { SPX: '-0.40%', VIX: '+3.00%', WTI: '+1.23%', GOLD: '±x.xx%', SILVER: '±x.xx%', DXY: '+0.10%', US10Y: '+0.50%', BTC: '+2.00%', MOVE: '+1.00%' } });
    A.eq(W + 'Lay', []); A.eq(W + 'dbg.on', true); A.eq(W + 'dbg.ver', 'v141-tvbasis');
    A.eq(W + 'dbg.hosts', ['https://scanner.tradingview.com', 'https://quote.cnbc.com', 'https://ts-api.cnbc.com', 'https://data-api.binance.vision']);
    A.eq(W + 'Reload', { net: 0, gold: '-2.41%', stat: '등락률: 10/30(금) 트레이딩뷰(TVC) 종가 기준' });
    const P0 = { SPX: '±x.xx%', VIX: '±x.xx%', WTI: '±x.xx%', GOLD: '±x.xx%', SILVER: '±x.xx%', DXY: '±x.xx%', US10Y: '±x.xx%', BTC: '±x.xx%', MOVE: '±x.xx%' };
    A.eq(M + 'Early', { stat: '등락률: 10/30(금) 종가는 지수·VIX 05:20 · 금·은·DXY·10년물·MOVE·WTI 06:05 · BTC 09:02 KST부터', tv: 0, lines: P0 });
    A.eq(M + 'Am.lines', Object.assign({}, P0, { SPX: '-3.70%', VIX: '+26.28%' }));
    A.eq(M + 'Am.stat', '등락률: 10/30(금) 트레이딩뷰(TVC) 종가 기준 · 아직: WTI(06:05~), DXY(06:05~), MOVE(06:05~), US10Y(06:05~), BTC(09:02~), GOLD(06:05~), SILVER(06:05~)');
    A.eq(M + 'Am.retry', '05:40'); A.eq(M + 'Am.tv', 1); A.eq(M + 'Am.q', 0); A.eq(M + 'Am.b', 0);
    A.eq(M + 'Am2', { lines: Object.assign({}, L, { BTC: '±x.xx%' }), stat: '등락률: 10/30(금) 트레이딩뷰(TVC) 종가 기준 · 아직: DXY, BTC(09:02~)', pend: { DXY: '종가 전', BTC: 'UTC 일봉 마감 전(09:02 KST~)' }, b: 0, chg: { GOLD: -2.41, WTI: 0.46, SPX: -3.7, BTC: false } });
    A.eq(K + 'Mob.lines', { SPX: '-3.70%', VIX: '+26.20%', WTI: '+0.46%', GOLD: '±x.xx%', SILVER: '±x.xx%', DXY: '-0.05%', US10Y: '-2.02%', BTC: '-2.00%', MOVE: '+10.70%' });
    A.eq(K + 'Mob.fb', ['SPX', 'NDX', 'DJI', 'RUT', 'SOXX', 'MAGS', 'DXY', 'VIX', 'MOVE', 'US10Y']);
    A.eq(K + 'Mob.why', { GOLD: '트레이딩뷰 응답 없음(HTTP 500)', SILVER: '트레이딩뷰 응답 없음(HTTP 500)' });
    A.eq(K + 'Mob.stat', '등락률: 10/30(금) 트레이딩뷰(TVC) 종가 기준' + FB); A.eq(K + 'Mob.qs', ['@CL.1|.SPX|.NDX|.DJI|.RUT|SOXX|MAGS|.DXY|.VIX|.MOVE|US10Y']);
    A.eq(K + 'Lay', []); A.eq(K + 'docScroll', false);
    A.eq(F + 'Off', { on: false, v140: true, stat: '등락률: 10/30(금) 전일 종가(정산) 기준 · BTC UTC 일봉 · CNBC', tv: 0, v140key: true, v141key: false, src: 'cnbc-settle' });
  } },
  /* v142: 손실 유형(lossType A~F) — 손실로 끝난 거래만 칩(표 '순손익' 다음 열·모바일 카드·상세 '피할 수 있던 실수' 다음), 단일 선택·다시 누르면 해제·누른 자리 반영(상세 안 열림),
     E 제안(v99 복수매매 의심·연패 후 진입) 표시만, 주간 복기 표(유형별 횟수·R 합·미분류·쓸데없는 R 비율·다음 주 과제 후보), CSV 칸, 새로고침 유지, 형식 검사, 일지 빈 칸·복기 필요 불변, ?v142=0 = v141 */
  t142: { check(A, o) {
    const W = 'w1440.', K = 'w390.', F = 'off1440.';
    const TY = ['A 계획된 손실', 'B 역추세', 'C 선진입', 'D 셋업 밖', 'E 복구 매매', 'F 실행 실수'];
    A.eq(W + 'dbg', { on: true, field: 'lossType', types: TY, losses: 4, lossUnclassified: 4, suggestE: ['L2'] });
    A.eq(W + 'T', { th: ['종목 / 셋업', '한줄평가', '진입일', '진입 방식', '상태', '실현 R', '순손익', '손실 유형', '과정', '차트'], rows: 6, cells: ['L1', 'L2', 'L3', 'L4'], titleA: true, over: false });
    A.eq(W + 'L2a', { on: [], sug: ['E'], n: 6, st: 'E 제안 미분류' }); A.eq(W + 'L2v', 'undef');
    A.eq(W + 'P1', { dlg: false, v: 'C', box: { on: ['C'], sug: [], n: 6, st: 'C 선진입' } });
    A.eq(W + 'P2', { v: null, box: { on: [], sug: [], n: 6, st: '미분류' } });
    A.eq(W + 'P3', { L1: 'B', L2: 'E', L2box: { on: ['E'], sug: [], n: 6, st: 'E 복구 매매' }, dlg: false });
    A.eq(W + 'D', { vis: true, afterAv: true, inJ: true, n: 6, labels: TY, hint: true, crit: true, cols: 2, efLast: true, fit: true, v1: 'D', on1: ['D'], dlg: true, v2: null, v3: 'F', cell: { on: ['F'], sug: [], n: 6, st: 'F 실행 실수' } });
    A.eq(W + 'Wd', false);
    A.eq(W + 'All', { L1: 'B', L2: 'E', L3: 'F', L4: 'A', W: 'undef', OPEN: 'undef' });
    A.eq(W + 'Gaps', true);
    A.eq(W + 'Wk', { vis: true, rows: [['A 계획된 손실', '1', '-4.2R'], ['B 역추세', '1', '-2.2R'], ['C 선진입', '0', '—'], ['D 셋업 밖', '0', '—'], ['E 복구 매매', '1', '-1.2R'], ['F 실행 실수 다음 주 과제 후보', '1', '-3.2R'], ['미분류', '0', '—']],
      top: ['F 실행 실수 다음 주 과제 후보'], ratio: '61%', task: '다음 주 과제 후보: F 실행 실수 -3.2R', over: false });
    A.eq(W + 'WkDbg.top', 'F'); A.eq(W + 'WkDbg.uncls', 0); A.near(W + 'WkDbg.ratio', 6.6 / 10.8, 1e-6);
    A.eq(W + 'Csv', { after: '한줄평가', i: true, vals: ['A', 'B', 'E', 'F'] });
    A.eq(W + 'Shape', ['err', 'err', 'ok', 'ok']);
    A.eq(W + 'Reload', { L1: 'B', L2: 'E', L3: 'F', L4: 'A', L1box: { on: ['B'], sug: [], n: 6, st: 'B 역추세' } });
    A.eq(K + 'K', { ids: ['L1', 'L2', 'L3', 'L4'], vis: true, over: false, chipOut: false, sug: ['E'], v: 'F', dlg: false, box: { on: ['F'], sug: [], n: 6, st: 'F 실행 실수' }, v2: null,
      d: { vis: true, cols: 1, fit: true, sugLine: true, bad: [] }, dv: 'E', wk: { vis: true, rows: 2, over: false } });
    A.eq(F + 'dbg.on', false);
    A.eq(F + 'Off', { th: false, cells: 0, L1: 'B', detail: false, csv: false, week: false });
  } },
  /* v143: 펀딩비 목록 접기(기본 접힘·N건·[펼치기]/[접기]·기기 기억·촘촘한 한 줄·수정/삭제 유지) + 진입 방식(t.trigger) 화면에서 숨김(표 열·카드·정정 폼(폼 안 숨김·값 보존)·새 거래 폼·방식별 성과 옵션), 저장값·CSV 그대로, ?v143=0 v142 */
  t143: { check(A, o) {
    const W = 'w1440.', K = 'w390.', F = 'off1440.';
    const CLOSED = { sum: '누적 −0.98', count: '24건', btn: '펼치기', exp: 'false', rows: 24, shown: 0, maxH: 0, oneLine: false, bad: [] };
    const OPEN = { sum: '누적 −0.98', count: '24건', btn: '접기', exp: 'true', rows: 24, shown: 24 };
    for (const k of [W, K]) {
      A.eq(k + 'dbg', { on: true, tableCol: false, compare: [], newFormVisible: false });
      A.eq(k + 'F0', CLOSED); A.eq(k + 'sub', false);
      for (const p of ['F1', 'F2']) { for (const [x, v] of Object.entries(OPEN)) A.eq(k + p + '.' + x, v); A.eq(k + p + '.oneLine', true);
        if (!(o[k.slice(0, -1)][p].maxH <= 34)) A.fail(k + p + ' 펼친 줄이 촘촘해야 함(≤34px) ' + o[k.slice(0, -1)][p].maxH); }
      A.eq(k + 'F1.dlg', true); A.eq(k + 'F1.ls', '1'); A.eq(k + 'Edit', { open: true, amt: true }); A.eq(k + 'docScroll', false);
    }
    A.eq(W + 'T.th', ['종목 / 셋업', '한줄평가', '진입일', '상태', '실현 R', '순손익', '손실 유형', '과정', '차트']); A.eq(W + 'T.tds', 9); A.eq(W + 'T.trigText', false);
    if (!(o.w1440.T.onePct > o.off1440.T.onePct)) A.fail('한줄평가 열이 넓어져야 함 ' + o.w1440.T.onePct + ' vs ' + o.off1440.T.onePct);
    for (const [x, v] of Object.entries(OPEN)) A.eq(W + 'R1.' + x, v);
    A.eq(W + 'R2', { ...CLOSED, ls: '0' });
    A.eq(W + 'Z', { sum: '누적 0.00', count: null, btn: null, exp: null, rows: 0, shown: 0, maxH: 0, oneLine: false, bad: [] });
    A.eq(W + 'Fix', { inForm: true, vis: false, val: '돌파 순간', setupVis: false, label: false, after: { trigger: '돌파 순간', setup: 'EP' } });
    A.eq(W + 'New', { exists: true, vis: false, val: '미분류', setupVis: true });
    A.eq(W + 'Cmp', { opts: [], val: 'setup', setup: true });
    A.eq(W + 'Csv', { h: true, val: true });
    A.eq(W + 'Stored', 'F1:5분봉 마감,F2:1분봉 마감,W:돌파 순간');
    A.eq(K + 'K', { n: 3, trig: false, over: false });
    for (const [x, v] of Object.entries(OPEN)) A.eq(K + 'F3.' + x, v);
    /* ?v143=0: v142 그대로 */
    A.eq(F + 'dbg.on', false); A.eq(F + 'dbg.tableCol', true); A.eq(F + 'dbg.compare', ['trigger', 'setupTrigger']);
    A.eq(F + 'T.th', ['종목 / 셋업', '한줄평가', '진입일', '진입 방식', '상태', '실현 R', '순손익', '손실 유형', '과정', '차트']); A.eq(F + 'T.trigText', true);
    A.eq(F + 'F0.count', null); A.eq(F + 'F0.btn', null); A.eq(F + 'F0.rows', 24); A.eq(F + 'F0.shown', 24);
    A.eq(F + 'Off.opts', ['trigger', 'setupTrigger']); A.eq(F + 'docScroll', false);
  } },
  /* v144: Bybit 일지(?journal=bybit) — 저장소 격리(HL 거래 안 보임·HL 로 안 섞임)·HL 계정 요청 0·Bybit 수집 반영(0→0·펀딩·보류)·계좌 = USDT equity·하루 분모 = bybit_days·기본 원칙·클라우드 BYBIT 표식·HL 범위 쓰기 거부·화면 글자, ?v144=0 = v143 */
  t144: { check(A, o) {
    const T = [{ n: 'BTC', d: 'long', done: true, pnl: 27.9925, fund: 0, e: 2, f: 1 }, { n: 'ETH', d: 'short', done: true, pnl: 70.8413, fund: -0.9, e: 1, f: 2 }, { n: 'SOL', d: 'long', done: false, pnl: -1.2402, fund: 0, e: 2, f: 0 }];
    for (const k of ['w1440.', 'w390.']) {
      A.eq(k + 'hlSwitch', ['all:false', 'hyperliquid:true', 'us:false', 'namuh:false'] /* v173·v174: 전체·국내 주식 버튼 */ /* v151: Bybit 자리 → Lighter · v161: 위쪽은 HL·미국 주식 두 개만(Lighter·Bybit 는 설정·더보기 '다른 일지', t161) */);
      A.eq(k + 'dbg0', { on: true, off: false, journal: 'bybit', scope: 'BYBIT' }); A.eq(k + 'scope', 'BYBIT');
      A.eq(k + 'iso.trades', []); A.eq(k + 'iso.seesHL', 'none');
      A.eq(k + 'sync.T', T); A.eq(k + 'sync.acct', 'abcdef0123456789'); A.eq(k + 'sync.col', 'bybit'); A.eq(k + 'sync.q', ['MISSING_OPENING_HISTORY:XRP']); A.eq(k + 'sync.basis', 10000.5); A.has(k + 'sync.say', '새 거래 3건');
      A.eq(k + 'init', { limD: 2, limW: 6, limM: 10, riskMax: 2.5, init: true });
      A.eq(k + 'denom', { mode: 'close', value: 10000 });
      A.eq(k + 'cas.hl', 'blocked'); A.has(k + 'cas.bytes', '"p_payload":{"v144j":"bybit","format":"x"}'); A.eq(k + 'cas.blob', { strict: true, inj: true });
      const log = o[k.slice(0, -1)].cas.log || []; if (!log.length || !log.every(x => x.startsWith('{"p_scope":"BYBIT"') && x.includes('"p_payload":{"v144j":"bybit",'))) A.fail(k + 'cas.log 모두 BYBIT·표식이어야 함 ' + JSON.stringify(log).slice(0, 200));
      A.eq(k + 'guard.hlUser', 0); A.eq(k + 'guard.acct', 0); A.eq(k + 'guard.days', true); A.eq(k + 'guard.hlRest', []);
      A.eq(k + 'ui.sw', ['all:false', 'hyperliquid:false', 'us:false', 'namuh:false', 'bybit:true']); A.eq(k + 'ui.usdc', false); A.eq(k + 'ui.hyper', false); A.eq(k + 'ui.hlText', false); A.has(k + 'ui.scope', 'Bybit');
      if (!(o[k.slice(0, -1)].rec.n >= 3)) A.fail(k + 'rec.n ≥ 3 ' + o[k.slice(0, -1)].rec.n);
      A.eq(k + 'panel.vis', true); A.eq(k + 'panel.hasEq', true); A.eq(k + 'panel.hlc', false); if (!(o[k.slice(0, -1)].panel.info >= 4)) A.fail(k + 'panel.info ≥ 4');
      A.eq(k + 'back', { trades: ['HLONLY'], limD: 1.5, scope: 'HL', acct: 5000 });
      A.eq(k + 'us', { ok: true, scope: 'US', sw: ['all:false', 'hyperliquid:false', 'us:true', 'namuh:false'] /* v161: 위쪽 두 개만 */ });
      A.eq(k + 'docScroll', false);
    }
    A.eq('off1440.hlSwitch', ['all:false', 'hyperliquid:true', 'us:false', 'namuh:false'] /* v151: ?v144=0 이어도 Lighter 버튼 → v161: 위쪽 두 개만 */);
    A.eq('off1440.dbg0', { on: false, off: true, journal: 'hyperliquid', scope: 'HL' }); A.eq('off1440.scope', 'HL');
    A.eq('off1440.offState.trades', ['HLONLY']); A.eq('off1440.offState.bybitBtn', false); A.eq('off1440.offState.v144b', false);
  } },
  /* v145: [롱 손익비] 무반응(HL 본절 SL) 수정 — 본절이면 고정 없는 상자(현재 스탑 HL 값 유지)·토스트가 상세 창(모달) 위에 보임·예전 HL SL 고정·v60 자동 상자 그대로·무변화면 이유 토스트, ?v145=0 = 예전(상자 없음·토스트 가려짐) */
  t145: { check(A) {
    for (const k of ['be', 'be390']) { A.eq(k + '.n', 1); A.eq(k + '.lock', [false]); A.eq(k + '.below', [true]); A.eq(k + '.gap', [true]); A.eq(k + '.px', [0.044785]); A.eq(k + '.dom', 1); A.eq(k + '.stop', 0.044785); A.eq(k + '.mode', 'view');
      A.has(k + '.toasts.0', '본절·이익 고정'); A.eq(k + '.tv.0', 'tradeDialog:true:true'); A.eq(k + '.docScroll', false); }
    A.eq('be.zoomed', true);
    A.eq('lock.n', 1); A.eq('lock.lock', [true]); A.eq('lock.stop', 0.044); A.has('lock.toasts.0', 'HL 스탑 0.044 기준'); A.eq('lock.tv.0', 'tradeDialog:true:true');
    A.eq('none.zoomed', true); A.eq('none.n', 1); A.eq('none.lock', [false]); A.eq('none.below', [true]); A.has('none.toasts.0', '포지션 운영에 반영'); A.eq('none.tv', ['tradeDialog:true:true']);
    A.eq('app.n', 1); A.eq('app.lock', [false]); A.eq('app.gap', [true]); A.eq('app.stop', 0.04479); A.has('app.toasts.0', '본절'); A.eq('app.tv', ['tradeDialog:true:true']);
    A.eq('silent.n', 0); A.has('silent.toasts.0', '손익비 상자를 그리지 못했어요'); A.eq('silent.tv', ['tradeDialog:true:true']);
    A.eq('off.n', 0); A.eq('off.dbg.on', false); A.eq('be.dbg.on', true); A.eq('be.dbg.freeHL', 1); A.eq('app.dbg.freeApp', 1); A.has('off.toasts.0', '본절 위'); A.eq('off.tv.0', 'BODY:false:true');
  } },
  /* v146: 새 출발 동기화 — PC 두 번째 새 출발이 폰에 반영(기준 사본 있음·없음 모두), 지난 세대 충돌은 보관함 v146Conf 로(지우지 않음), 일지 빈 칸·복기 필요 cutoff 이전 제외, 취소 따라옴, ?v146=0 = v145(옛 세대가 이김) */
  t146: { check(A, o) {
    A.eq('s1', true); A.eq('s2', true); A.eq('push2', 'pushed'); A.ok('ep1');
    A.eq('before.m.act', ['DOGE', 'ETH', 'SOL', 'XRP']); A.eq('before.m.open', 0) /* v150: PC 이긴 충돌은 배지에서 숨김(기록 conf 는 그대로) */; A.eq('before.m.gaps', 4);
    A.eq('cloud2.act', ['XRP']); A.eq('cloud2.conf', 0);
    const ep2 = o.cloud2 && o.cloud2.ep; if (!ep2 || ep2 === o.ep1) A.fail('2차 새 출발 세대 없음');
    for (const k of ['m', 'p', 'q', 'p5']) { A.eq(k + '.ep', ep2); A.eq(k + '.arcEp', ep2); A.eq(k + '.act', ['XRP*']); A.eq(k + '.arc', ['DOGE', 'ETH', 'SOL', 'XRP']); A.eq(k + '.open', 0); A.eq(k + '.conf', 0); A.eq(k + '.kept', 2); A.eq(k + '.gaps', 1); A.eq(k + '.leftover', 0); A.eq(k + '.block', false); A.eq(k + '.solRev', '폰 복기'); }
    A.eq('cloudM.ep', ep2); A.eq('cloudM.conf', 0); A.eq('cloudQ', ep2);
    A.eq('qPrep', false); A.eq('qDbg.on', true); /* v184f: 폰이 동기화 전에 새 출발을 먼저 받으면 v146 고르기는 안 돎 */ if (o.qDbg && o.qDbg.last !== null) A.eq('qDbg.last', { side: 'cloud', noBase: true });
    A.eq('inj', { gaps: 1, need: false, pre: 1 }); A.eq('inj2.act', ['XRP*']); A.eq('inj2.arcEp', ep2);
    A.eq('dash.chips', []); A.eq('dash.docScroll', false); A.has('info', '새 출발 10/31');
    A.eq('q2Off.on', false); A.eq('q2.ep', o.ep1); A.eq('q2.open', 0) /* v150 */; A.eq('q2Cloud', o.ep1);
    A.eq('undo.ok', true); A.eq('undo.ep', o.ep1); A.eq('undo.gen', true);
    for (const k of ['um', 'up']) { A.eq(k + '.ep', o.ep1); A.eq(k + '.act', ['DOGE', 'ETH', 'SOL', 'XRP']); A.eq(k + '.arc', ['BTC']); }
  } },
  /* v147: 2차 새 출발이 폰에서 v110 차단으로 막히던 것 — 재묶기·삭제된 거래도 보관함 체인·tradeKey·체결 키로 찾음, 더 새 새 출발이면 합치고 못 찾은 것은 v147Kept 보관, 옛 세대 저장본이 이기지 않음, 새 출발 없는 대량 삭제는 그대로 멈춤(원인 문구), ?v147=0 = v146(차단 재현) */
  t147: { skipGeneric: ['err', 'msg'], check(A, o) {
    A.eq('a.s1', true); A.eq('a.s2', true); A.eq('a.push2', 'pushed'); A.eq('a.mutSync', 'pushed'); A.eq('a.cloud2', { act: ['XRP'], arcN: 13 });
    const ep2 = o.a && o.a.ep2; if (!ep2 || ep2 === o.a.ep1) A.fail('A 2차 세대 없음');
    A.eq('a.oOn', false); A.eq('a.oSync', 'blocked'); A.eq('a.o.ep', o.a && o.a.ep1); A.eq('a.o.block', true); A.eq('a.o.conf', 3); A.has('a.o.msg', '빠져요');
    A.eq('a.hide.n0', 0); A.eq('a.hide.n1', 0); A.eq('a.hide.n2', 0); /* v150: PC 이긴 충돌 숨김 — v147 숨김 수는 hc 로 확인 */ A.eq('a.hide.hc', 6);
    /* v184f: 폰이 동기화 전에 클라우드 새 출발을 먼저 받으면 'same' */ if (!o.a || !['pushed', 'same'].includes(o.a.mSync)) A.eq('a.mSync', 'pushed|same'); A.eq('a.dbg', { on: true, newer: true, found: { archive: 6, prev: 0, carry: 0, active: 0, leftover: 0, kept: 0, regroup: 6 }, lost: 0, allow: 1 });
    for (const k of ['a.m', 'a.p', 'a.ms']) { A.eq(k + '.ep', ep2); A.eq(k + '.arcEp', ep2); A.eq(k + '.act', ['XRP*']); A.eq(k + '.arcN', 13); A.eq(k + '.conf', 0); A.eq(k + '.open', 0); A.eq(k + '.block', false); A.eq(k + '.kept', []); }
    A.eq('a.mSync2', 'same'); A.eq('a.cloudM', { ep: ep2, act: ['XRP'] }); A.eq('a.stale.ep', o.a && o.a.ep1); A.eq('a.cloudS', ep2); A.eq('a.pick', 1); A.eq('a.overM', false);
    const bp2 = o.b && o.b.ep2; if (!bp2 || bp2 === o.b.ep1) A.fail('B 2차 세대 없음');
    A.eq('b.mSync', 'pushed'); A.eq('b.dbg', { lost: 6, kept: 6 }); A.eq('b.cloudKept', [6]); A.eq('b.where.kept', true); A.eq('b.where.act', false);
    for (const k of ['b.m', 'b.p']) { A.eq(k + '.ep', bp2); A.eq(k + '.act', ['XRP*']); A.eq(k + '.arcN', 7); A.eq(k + '.kept', [6]); A.eq(k + '.conf', 0); A.eq(k + '.block', false); }
    A.eq('c.mSync', 'blocked'); A.eq('c.m.ep', o.c && o.c.ep1); A.eq('c.m.block', true); A.has('c.m.msg', '어디에도 없음 6'); A.eq('c.cloudEp', o.c && o.c.ep1);
  } },
  /* v148: 청산 HL 거래 [롱/숏 손익비] = HL 주문 이력(historicalOrders) 최초 손절로 'HL 최초 SL 고정' 상자 — 옮긴 횟수 토스트·현재 스탑/최초 손절/1R 안 덮음·캐시, 본절만 → v145 임시 상자, 못 찾음(없음·2000건 밖·조회 실패·Scalping) → v60 + 이유 토스트, 탄창 하위계정 주소로 조회, xyz 숏, ?v148=0 = v147 */
  t148: { check(A) {
    for (const k of ['hist', 'hist390']) { A.eq(k + '.n', 1); A.eq(k + '.lock', [true]); A.eq(k + '.hist', [true]); A.eq(k + '.sl', [0.044]); A.eq(k + '.px', [0.04479]); A.eq(k + '.lab', ['HL 최초 SL 고정']); A.eq(k + '.dom', 1); A.eq(k + '.mode', 'view');
      A.has(k + '.toasts.1', '최초 HL 스탑 0.044 (이후 1번 옮김, 마지막 0.0446)'); A.eq(k + '.tv.1', 'tradeDialog'); A.eq(k + '.ho', ['0x1111111111111111111111111111111111111111']);
      A.eq(k + '.post.stop', 0.0446); A.eq(k + '.post.stop0', 0.0442); A.eq(k + '.post.ir', 17.7); A.eq(k + '.pre.ir', 17.7); A.eq(k + '.docScroll', false); }
    A.eq('hist.again.n', 1); A.eq('hist.again.ho', ['0x1111111111111111111111111111111111111111']); A.eq('hist.again.dbg.net', 1); A.eq('hist.again.dbg.hit', 1);
    A.eq('be.n', 1); A.eq('be.lock', [false]); A.has('be.toasts.1', '본절·이익 고정'); A.eq('be.dbg.be', 1);
    for (const k of ['none', 'out', 'err', 'scalp']) { A.eq(k + '.n', 1); A.eq(k + '.lock', [false]); A.eq(k + '.sl', [0.0446]); A.eq(k + '.post.stop', 0.0446); }
    A.has('none.toasts.2', '걸었던 HL 손절 주문이 없어요'); A.has('out.toasts.2', '최근 2000건'); A.has('err.toasts.2', '조회 실패'); A.eq('err.dbg.fail', 1);
    A.has('scalp.toasts.1', '제외한 하위계정'); A.eq('scalp.ho', []);
    A.eq('sub.n', 1); A.eq('sub.lock', [true]); A.eq('sub.sl', [0.044]); A.eq('sub.ho', ['0x2222222222222222222222222222222222222222']); A.has('sub.toasts.1', '탄창 계정'); A.eq('sub.post.stop0', 0.044); A.eq('sub.post.stop', 0.0446);
    A.eq('sub.tagAddr', ['0x3333333333333333333333333333333333333333', 'sub', '', 'subUnknown']);
    A.eq('xyz.n', 1); A.eq('xyz.lock', [true]); A.eq('xyz.sl', [25600]); A.eq('xyz.px', [25000]); A.has('xyz.toasts.1', '최초 HL 스탑 25,600');
    A.eq('off.dbg.on', false); A.eq('off.ho', []); A.eq('off.n', 1); A.eq('off.lock', [false]);
  } },
  /* v149 '같은 날 연속 손실 3회' → '그날 신규 거래 실현손실 −1% 신규 진입 중지' (이월 제외·도달·기준 변경·끔·?v149=0·390폭) */
  t149: { check(A) {
    for (const mk of ['HL', 'US']) for (const W of [1440, 390]) { const k = mk + W, P = (p, v) => A.eq(k + '.' + p, v), H = (p, v) => A.has(k + '.' + p, v);
      const sw = mk === 'US' ? ['switch(표시)'] : [], fl = x => mk === 'US' ? { N1: sw, N2: sw, N3: [...sw, ...x] } : (x.length ? { N3: x } : {});
      P('n', 4); P('today', '2026-10-31');
      P('d0.s', { n: 3, closed: 2, sum: -110, pct: -1.1, th: 1, account: 10000, hit: true, hold: false }); P('d0.flags', fl(['newloss']));
      P('d0.row', '오늘 신규 거래−1.10% / 한도 −1%'); P('d0.rowIdx', 1); P('d0.bar', '100%'); H('d0.warn', '−1.10% — 한도 −1% 도달 · 오늘은 신규 진입 중지');
      P('dbg', { ver: 'v149', on: true, j: mk === 'HL' ? 'hyperliquid' : 'us', trades: ['N1:-40', 'N2:-70', 'N3:0'], flagged: ['N3'] });
      P('link', { N2: { proc: '규칙 준수', det: [] }, N3: { proc: '규칙 위반', det: ['v99newloss'] } });
      P('preW.open', true); P('preW.afterTop', true); H('preW.warn', '오늘 신규 거래 손실 −1.10%'); P('newW.open', true); P('newW.first', true); H('newW.warn', '한도 −1% 도달');
      A.eq(k + '.v46.length', 1); P('month', { row: ['신규 −1% 뒤 진입', '1'], old: false, note: true });
      P('set0.maxLab', false); P('set0.tog', false); P('set0.pct', ''); P('set0.help', true); P('set0.saved', null);
      P('set2.pct', '2'); P('set2.saved', 2); P('d2.s.hit', false); P('d2.s.th', 2); P('d2.flags', fl([])); P('d2.row', '오늘 신규 거래−1.10% / 한도 −2%'); P('d2.bar', '55%'); P('d2.warn', null);
      P('reload2', { saved: 2, th: 2 }); P('d0off.row', '오늘 신규 거래끔'); P('d0off.s.hit', false); P('d0off.flags', fl([]));
      P('setBlank.saved', null); P('dBack.s.hit', true); P('dBack.flags', fl(['newloss']));
      P('url0.s', null); P('url0.row', null); P('url0.warn', null); P('url0.flags', fl(['maxloss'])); P('url0new', false); P('url0set.maxLab', true); P('url0set.tog', true); P('url0set.pct', null);
      for (const b of ['limL', 'preL', 'newL', 'setL']) P(b + '.bad', []); P('docScroll', false); }
  } },
  t150: { skipGeneric: ['err'], check(A, o) {
    A.eq('first', 'pushed'); A.eq('s1', true); A.eq('pPush', 'pushed'); A.ok('ep'); A.eq('before.gaps', 8);
    A.eq('o.st', 'fail'); A.eq('o.ep', null); A.eq('o.gaps', 8);
    A.eq('m.st', 'fail'); A.eq('m.ep', o.ep); A.eq('m.act', ['BTC', 'SOL']); A.eq('m.gaps', 1); A.eq('m.pcNote', 'PC 진입 코멘트'); A.eq('m.conf', 0); A.eq('m.dbg.softPush', 1);
    A.eq('m2.ep', o.ep); A.eq('m2.conf', 0); A.eq('m2.gaps', 1); A.has('failLine', '응답 시간 초과'); A.has('failLine', '다시 시도');
    A.eq('nBefore', 8); A.eq('nRead.gaps', 2); A.eq('nRead.newer', true); A.eq('nRead.ep', null); A.has('nRead.info', '더 최근 새 출발'); A.ok('sel');
    A.eq('dup', 1); A.eq('pc.open0', ['qa-mobwin', 'qa-dup2']); A.eq('pc.n', 1); A.eq('pc.open1', ['qa-dup2']); A.eq('pc.val', 'PC 청산'); A.eq('pc.kept', true); A.eq('pc.stored', true); A.eq('pc.keptRec', '폰 청산');
    A.eq('fold.li0', 1); A.eq('fold.li1', 0); A.eq('fold.head', '일지 빈 칸 1건'); A.eq('fold.btn', '펼치기'); A.eq('fold.ls', '1'); A.eq('fold.fail', true);
    A.eq('fold2', { li: 0, btn: '펼치기', head: '일지 빈 칸 1건' });
    for (const k of ['m390', 'm360', 'p1440']) { A.eq(k + '.sw', k === 'p1440' ? ['전체:1', 'Hyperliquid:1', '미국 주식:1', '국내 주식:1', 'Lighter:0'] : ['전체:0', 'Hyperliquid:0', '미국 주식:0', '국내 주식:0', 'Lighter:0']) /* v201 ③: 폰 위쪽 일지 줄 → 하단 탭 */; /* v173·v174 전체·국내 주식 */ /* v151 · v161: HL 일지에선 Lighter 버튼 숨김(0줄, 설정·더보기 '다른 일지') */ A.eq(k + '.title', 1); A.eq(k + '.bad', []); A.eq(k + '.over', false); }
    A.eq('oOff', { on: false, attr: true });
  } },
  t151: { check(A, o) {
    A.eq('btn', ['all:전체', 'hyperliquid:Hyperliquid', 'us:미국 주식', 'namuh:국내 주식', 'lighter:Lighter*'] /* v173·v174 */); A.eq('scope', 'LIGHTER');
    A.has('s1.say', '새 거래 3건'); A.eq('s1.tr', [{ n: 'BTC', d: 'short', done: true, pnl: 10.3404, fee: 0.1596, fund: 0.5 }, { n: 'ETH', d: 'long', done: true, pnl: -102.268, fee: 2.268, fund: 0 }, { n: 'XAG', d: 'long', done: false, pnl: -0.326, fee: 0.126, fund: -0.2 }]);
    A.eq('s1.basis', 560.6); A.eq('s1.pos', 1); A.eq('s1.idx', 776739); A.eq('s1.collector', 'lighter'); A.eq('s1.q', 0); A.eq('s1.gaps', 3); A.eq('s1.title', 'Lighter · 트레이딩 저널');
    A.eq('pages1', 2); A.eq('s2.n', 3); A.eq('s2.xagDone', true); A.eq('pages2', 1); A.has('s2.say', '신규 체결 1건');
    A.eq('candle.s', 'XAG'); A.eq('candle.i', '15m'); A.eq('candle.step', 900000); A.eq('candle.step3', 180000); A.eq('candle.o', '45'); A.ok('candle.n'); A.ok('candle.n3');
    A.eq('hlUser', 'blocked'); A.eq('cloud', 'pushed'); A.eq('cas', [{ scope: 'LIGHTER', mark: 'lighter', n: 3 }]); A.eq('idb', ['tj-lt-collector-v1']);
    A.eq('panel.vis', true); A.eq('panel.addr', '0x1e6e000000000000000000000000000000001e6e'); A.has('panel.info', '계정 #776739'); A.has('panel.info', '560.6');
    A.eq('save', { set: '776739', idx: 776739 }); A.eq('bad', '776739');
    A.eq('mob.btn', ['all:전체', 'hyperliquid:Hyperliquid', 'us:미국 주식', 'namuh:국내 주식', 'lighter:Lighter*']); A.eq('mob.n', 3);
    A.eq('hl', { btn: ['all:전체', 'hyperliquid:Hyperliquid*', 'us:미국 주식', 'namuh:국내 주식', 'lighter:Lighter'], scope: 'HL', panel: false, lt: false });
    A.eq('bybit.btn', ['all:전체', 'hyperliquid:Hyperliquid', 'us:미국 주식', 'namuh:국내 주식', 'bybit:Bybit*']); A.eq('bybit.scope', 'BYBIT'); A.eq('bybit.lt', false);
    A.eq('off', { btn: ['all:전체', 'hyperliquid:Hyperliquid*', 'us:미국 주식', 'namuh:국내 주식', 'bybit:Bybit'], on: false }); A.eq('go', '?journal=lighter&v181=0');
  } },
  t152: { check(A, o) {
    const C = (c, m) => { if (!c) A.eq(m + ' 조건', true); };
    for (const k of ['c390', 'c412', 'jlighter', 'jus']) {
      A.has(k + '.soxl.res', '보유 중'); A.has(k + '.soxl.res', '실현'); A.has(k + '.soxl.res', '0.11'); A.eq(k + '.soxl.cls', 'negative'); A.eq(k + '.soxl.old', null); A.eq(k + '.soxl.small', ''); A.eq(k + '.soxl.pill', []);
      A.has(k + '.part.res', '보유 중'); A.has(k + '.part.res', 'R'); A.eq(k + '.part.small', '눌림');
      A.has(k + '.win.res', '+'); A.has(k + '.win.res', '0.18'); A.has(k + '.win.res', '+0.9R'); A.eq(k + '.win.cls', 'positive'); A.eq(k + '.win.small', '');
      A.eq(k + '.loss.small', '베이스 돌파'); A.eq(k + '.miss', 0);
    }
    A.has('c390.loss.res', '−1.12'); A.eq('c390.loss.cls', 'negative');
    A.eq('c1440.i', 5); A.has('c1440.cell', '0.11'); A.eq('c1440.small', '');
    for (const k of ['d390', 'd412']) {
      A.eq(k + '.T', 34); A.eq(k + '.H', 372); A.eq(k + '.Rr', 54); A.eq(k + '.tailBars', 3); A.eq(k + '.legOverlap', false); A.eq(k + '.docOver', false);
      for (const r of ['iv', 'tools']) { A.eq(k + '.' + r + '.lines', 1); A.eq(k + '.' + r + '.wrap', 'nowrap'); A.eq(k + '.' + r + '.scroll', true); C(o[k][r].minH >= 36, k + '.' + r + '.minH >= 36'); C(o[k][r].left < 40, k + '.' + r + '.left'); }
      C(o[k].entryDy < 0.6, k + '.entryDy');
    }
    A.eq('d1440.T', 24); A.eq('d1440.Rr', 54); A.eq('d1440.tailBars', 3); A.eq('d1440.legOverlap', false); C(o.d1440.entryDy < 0.6, 'd1440.entryDy');
    A.eq('off.soxl.res', null); A.eq('off.soxl.old', '—'); A.eq('off.soxl.small', '미분류'); A.eq('off.miss', 3); A.eq('offD', { T: 10, Rr: 90, H: 352 }); A.eq('offOn', false);
  } },
  t153: { check(A, o) {
    const C = (c, m) => { if (!c) A.eq(m + ' 조건', true); };
    for (const W of ['w390', 'w412', 'w1440']) {
      A.eq(W + '.f0.vis', ['search', 'v153Filt']); A.eq(W + '.f0.btn', '필터'); A.eq(W + '.f0.exp', 'false'); C(o[W].f0.h >= 36, W + '.f0.h');
      A.eq(W + '.f1.exp', 'true'); A.eq(W + '.f1.ls', '1'); A.eq(W + '.f1.vis', ['search', 'v153Filt', 'recordStatus', 'recordSetup', 'v15-range', 'recordSort', 'resetFilters']);
      A.eq(W + '.f2.btn', '필터2'); A.eq(W + '.f3.vis', ['search', 'v153Filt']); A.eq(W + '.f3.btn', '필터2'); A.eq(W + '.f3.ls', '0'); A.eq(W + '.f4.btn', '필터');
      A.has(W + '.w0.w', '경고'); A.eq(W + '.w0.open', false); A.eq(W + '.w0.list', []); A.eq(W + '.w0.v99', false); A.eq(W + '.w0.bad', false); A.eq(W + '.w1.open', true); A.eq(W + '.dlg1', false); A.eq(W + '.w2.open', false);
      for (const x of ['직전 손실 후 1분 미만', '복수매매 의심']) C(o[W].w1.list.includes(x), W + '.w1.list ' + x);
      A.eq(W + '.sub', '2026-10-31 · SHORT'); A.eq(W + '.sum', ['수수료 0.11', '평균단가 35.03']); A.has(W + '.sumWin', '초기 1R 0.2');
      A.eq(W + '.t0', ['보기', ...(W === 'w1440' ? [] : ['편집']) /* v201 ⑦ 폰 [편집] */, '가로선', '추세선', '롱 손익비', '숏 손익비', '자석 끔', '도구 더보기 ▾']);
      A.eq(W + '.t1', ['보기', ...(W === 'w1440' ? [] : ['편집']) /* v201 ⑦ 폰 [편집] */, '메모', '가로선', '추세선', '직사각형', '지그재그', '곡선', '롱 손익비', '숏 손익비', '자석 끔', '도구 접기 ▴']); A.eq(W + '.tls', '1');
      A.eq(W + '.t2', ['보기', ...(W === 'w1440' ? [] : ['편집']) /* v201 ⑦ 폰 [편집] */, '가로선', '추세선', '직사각형', '롱 손익비', '숏 손익비', '자석 끔', '도구 더보기 ▾']); A.eq(W + '.mode', 'rect');
    }
    for (const W of ['w390', 'w412']) {
      A.eq(W + '.w0.w', '⚠ 경고 4'); A.has(W + '.w1.list', '규칙 위반'); C(o[W].w0.h >= 32, W + '.w0.h');
      A.eq(W + '.nav', ['대시보드:47', '거래 기록*:47', '월간 캘린더:47', '더보기:47']); A.eq(W + '.sheet', ['분석:46', '아침 전망:46', '설정:46'] /* v195: Bybit 버튼 숨김 → '다른 일지' 줄도 숨김 */ /* v161: 더보기 시트 아래 '다른 일지' 줄 · v181: Lighter 기본 숨김 */);
      A.eq(W + '.afterGo', { page: true, nav: ['대시보드:47', '거래 기록:47', '월간 캘린더:47', '더보기*:47'] /* v201 ③: 화면 줄은 위로, 복기는 하단 탭 */, sheet: true });
    }
    A.eq('w1440.w0.w', '⚠ 경고 3'); A.eq('w1440.nav', ['대시보드:47', '거래 기록*:47', '월간 캘린더:47', '분석:47', '복기:47', '아침 전망:47', '설정:47']);
    A.has('jlighter.w.w', '경고'); A.eq('jlighter.f.vis', ['search', 'v153Filt']); A.eq('jlighter.nav', ['대시보드:47', '거래 기록*:47', '월간 캘린더:47', '더보기:47']);
    A.eq('jus.w.w', '⚠ 경고 1'); A.eq('jus.f.vis', ['search', 'v153Filt']); A.eq('jus.nav', ['대시보드:47', '거래 기록*:47', '월간 캘린더:47', '더보기:47']);
    A.eq('off', { btn: false, nav: 6 /* v201 ③: 폰 화면 줄의 복기는 하단 탭으로 */, w: { w: null, list: ['직전 손실 후 1분 미만', '복수매매 의심', '위험 키움'], open: true, v99: true, bad: true, h: 0, others: ['soxl:undefined', 'part:undefined', 'win:undefined', 'loss:undefined'] }, on: false });
  } },
  /* v154: 새 출발 뒤 올리기 안전장치가 보관함으로 옮긴 옛 거래를 '빠짐'으로 세던 것(858 대 11 멈춤) — 보관함·무덤에 있는 새 출발 이전 거래는 뺌, 이후 거래 대량 삭제는 여전히 멈춤, 어디에도 없는 새 출발 이전 클라우드 거래는 보관함 v147Kept 에 보존, ?v154=0 = v153 */
  t154: { skipGeneric: ['err', 'msg'], check(A, o) {
    A.eq('a.n0', 858); A.eq('a.s1', 'pushed'); A.eq('a.cloudAfterStart', { act: 12, arcN: 846 }); A.eq('a.reup', 858); A.eq('a.mut.left', 11); A.eq('a.noBase', false);
    A.eq('a.flag', [false, true, 0, 'function(R,M,opt,ctx){if(!V154.on)return b.apply(this,arguments);V154.st.call++;']);
    A.eq('a.oSync', 'blocked'); A.eq('a.o.block', true); A.has('a.o.msg', '클라우드(858)보다 크게 적어');
    A.eq('a.nSync', 'pushed'); A.eq('a.n.block', false); A.eq('a.n.st', 'ok'); A.eq('a.n.act', 12); A.eq('a.n.arcN', 846);
    A.eq('a.n.d.last.aEff', 12); A.eq('a.n.d.last.gone', 0); A.eq('a.n.d.last.found', 846); A.eq('a.n.d.last.orphan', 0);
    A.eq('a.cloud.act', 12); A.eq('a.cloud.arcN', 846); if (!o.a || o.a.cloud.ep !== o.a.cloud.epLocal || !o.a.cloud.ep) A.fail('A 클라우드 새 출발 세대 다름');
    A.eq('a.missing', 0); A.eq('a.lostBack', true); A.eq('a.baseOk', true); A.eq('a.again', 'same');
    A.eq('a.unit', { r1: true, r2: false, kept: ['qa-orph-0', 'qa-orph-1', 'qa-orph-2'], why: 'v154: 클라우드에 남은 새 출발 이전 거래(보관함 보존)', stash: 1, chip: 'ok' });
    A.eq('b.mut.left', 4); A.eq('b.sync', 'blocked'); A.eq('b.m.block', true); A.has('b.m.msg', '이후 거래 12개 중 8개'); A.eq('b.cloudSame', true); A.eq('b.cloudAct', 32);
    A.eq('c.sync', 'blocked'); A.eq('c.m.block', true); A.eq('c.m.d.on', false); A.eq('c.m.msg', '이 기기 일지 거래 수(12)가 클라우드(42)보다 크게 적어 자동 저장을 멈췄어요. 설정에서 확인해 주세요.');
  } },
  /* v155: 폰 차트 터치 — 두 손가락 핀치(포인터 위치·touchstart 기본 동작 막기, 중심 시각 고정)·축 터치 스크롤 없음·수동 세로 배율이면 touch-action none + 한 손가락 상하좌우·빈 곳 두 번 탭 = 처음 화면·터치 안내 문구, 1440 마우스 그대로, ?v155=0 = v154 */
  t155: { check(A, o) {
    const HINT = '두 손가락 = 확대·축소 · 가격축 끌기 = 세로 배율 · 두 번 탭 = 원래대로';
    const C = (c, m) => { if (!c) A.eq(m + ' 조건', true); };
    for (const W of ['w390', 'w412']) { const w = o[W] || {};
      A.eq(W + '.g0.hint', HINT); A.eq(W + '.g0.man', false); A.eq(W + '.g0.ta', 'pan-y'); A.eq(W + '.g0.on', true);
      A.near(W + '.pinchOut.ratio', 0.4, 0.02); A.near(W + '.pinchOut.anchorErr', 0, 0.01); A.eq(W + '.pinchOut.dsc', 0); A.eq(W + '.pinchOut.wsc', 0); A.eq(W + '.pinchOut.vv', 1); A.eq(W + '.pinchOut.pinch', 1); C(w.pinchOut && w.pinchOut.entryDy < 0.6, W + '.pinchOut.entryDy');
      A.near(W + '.pinchIn.ratio', 1.98, 0.05); A.eq(W + '.pinchIn.dsc', 0); A.eq(W + '.pinchIn.vv', 1); C(w.pinchIn && w.pinchIn.entryDy < 0.6, W + '.pinchIn.entryDy');
      C(w.pan && w.pan.moved > 0.15, W + '.pan.moved'); A.eq(W + '.pan.same', true); A.eq(W + '.pan.dsc', 0);
      C(w.vswipe && w.vswipe.dsc > 100, W + '.vswipe.dsc'); A.eq(W + '.vswipe.view', true); A.eq(W + '.vswipe.yz', 1); A.eq(W + '.vswipe.yoff', 0);
      C(w.axis && w.axis.yz < 0.8, W + '.axis.yz'); A.eq(W + '.axis.dsc', 0); A.eq(W + '.axis.man', true); A.eq(W + '.axis.ta', 'none'); A.eq(W + '.axis.hint', HINT + ' · 수동 배율: 한 손가락 = 상하좌우 이동'); C(w.axis && w.axis.entryDy < 0.6, W + '.axis.entryDy');
      C(w.man && w.man.yoff > 0.1, W + '.man.yoff'); A.eq(W + '.man.x', true); A.eq(W + '.man.dsc', 0); C(w.man && w.man.entryDy < 0.6, W + '.man.entryDy');
      A.eq(W + '.axisDtap', { yz: 1, yoff: 0 }); A.eq(W + '.dtap', { span: true, yz: 1, yoff: 0, man: false, ta: 'pan-y', dt: 1 }); A.eq(W + '.xh', { lock: true, xh: true }); A.eq(W + '.over', false);
    }
    A.has('w1440.hint', '휠 = 확대·축소'); A.eq('w1440.on', true); C(o.w1440 && o.w1440.wheel < 0.9, 'w1440.wheel'); C(o.w1440 && o.w1440.axis < 0.95, 'w1440.axis'); A.eq('w1440.man', true); A.eq('w1440.entryDy', 0); A.eq('w1440.over', false);
    A.eq('off.on', false); A.has('off.hint', '휠 = 확대·축소'); A.eq('off.ta', 'pan-y');
  } },
  /* v156: 거래 기록·상세 제목 줄 '⚠ 경고 N'·단타 칩·펼침 숨김, PC 표 손실 유형 '미분류' 글자 숨김(분류 이름·A~F 칩 그대로), 계산 그대로(DOM 존재), ?v156=0 = v155 */
  t156: { check(A, o) {
    for (const W of ['w390', 'w1440']) {
      A.eq(W + '.on', true); A.eq(W + '.list.warnV', 0); A.eq(W + '.list.wlV', 0); A.eq(W + '.list.v99V', 0); A.eq(W + '.list.scalpV', 0); A.eq(W + '.list.badV', 0); A.eq(W + '.list.vtagV', 0);
      A.eq(W + '.list.warnD', 6); A.eq(W + '.list.scalpD', 1); A.eq(W + '.list.scalpInfo', true); A.eq(W + '.list.cards', 6);
      A.eq(W + '.det.scalpV', 0); A.eq(W + '.det.scalpD', 1); A.eq(W + '.over', false);
    }
    A.eq('w390.list.unD', 0); A.eq('w1440.list.unV', 0); A.eq('w1440.list.unD', 3); A.eq('w1440.list.chipsV', 18); A.eq('w1440.list.stTxt', []);
    A.eq('w1440.afterB.stTxt', ['B 역추세']); A.eq('w1440.afterB.chipsV', 18);
    for (const W of ['off390', 'off1440']) { A.eq(W + '.on', false); A.eq(W + '.list.warnV', 3); A.eq(W + '.list.scalpV', 1); A.eq(W + '.det.scalpV', 1); A.eq(W + '.over', false); }
    A.eq('off1440.list.stTxt', ['미분류', 'E 제안 미분류', '미분류']); A.eq('off1440.afterB.stTxt', ['미분류', 'E 제안 미분류', 'B 역추세']);
  } },
  /* v157: 모바일 카드·종목 상세 손실 유형 '미분류' 글자 숨김(A~F 칩·분류 이름 그대로, 저장값 그대로, DOM 존재), ?v157=0 = v156 */
  t157: { check(A, o) {
    A.eq('w390.on', true); A.eq('w390.card.vis', []); A.eq('w390.card.dom', 3); A.eq('w390.card.chips', 18); A.eq('w390.card.areas', 3);
    A.eq('w390.cardB.vis', []); A.eq('w390.cardB.names', ['B 역추세']); A.eq('w390.lossTypeB', 'B'); A.eq('w390.lossTypeClr', null); A.eq('w390.cardClr.vis', []); A.eq('w390.cardClr.dom', 3);
    for (const W of ['w390', 'w1440', 'off390']) { A.eq(W + '.det.vis', []); A.eq(W + '.det.chips', 6); A.eq(W + '.over', false); }
    A.eq('w390.dbg.cardMibunVisible', false); A.eq('w390.dbg.detailMibunVisible', false); A.eq('w1440.on', true);
    A.eq('off390.on', false); A.eq('off390.card.names', ['미분류', 'E 제안 미분류', '미분류']); A.eq('off390.card.vis', ['v142-st:미분류', 'v142-st:미분류', 'v142-st:미분류']);
    A.eq('off390.cardB.names', ['미분류', 'E 제안 미분류', 'B 역추세']); A.eq('off390.dbg.cardMibunVisible', true);
  } },
  /* v158: 폰 24MiB 초과에도 PC 새 출발 반영(Performance 이후만), 20MiB 넘는 올리기 보관함 gzip 압축·받을 때 풀기, 먼저 올리기 생략, 큰 저장본 시간 제한, 크기 내역, 충돌 PC 우선, ?v158=0 = v157 */
  t158: { check(A, o) {
    A.eq('on', { M: true, O: false }); A.eq('first.r', 'pushed'); A.eq('preN', 6);
    A.eq('mBig.st', 'fail'); A.eq('mBig.big', true); A.eq('oBig.big', true);
    A.eq('mSizes.sz', true); A.has('mSizes.txt', '24MiB'); A.has('mSizes.txt', '사진 25.2MiB'); A.eq('mSizes.limits', { remote: 180000, push: 180000, all: 420000 }); A.eq('mSizes.skip', true);
    A.eq('oLimits', { all: 150000, remote: 60000 }); A.eq('s1', true); A.eq('pPush.r', 'pushed');
    A.eq('m0.ep', null); A.eq('m0.net', '−58.00');
    A.eq('kick.kick', 1); A.eq('kick.st', 'ok');
    for (const k of ['m1', 'p1', 'o1', 'm2']) { A.eq(k + '.ep', o.cloudEp); A.eq(k + '.act', 'BTC,SOL'); A.eq(k + '.arc', 6); A.eq(k + '.arcImg', 4); A.eq(k + '.net', '+2.00'); A.eq(k + '.gaps', 2); A.eq(k + '.open', 0); }
    A.eq('casM.ok', true); A.eq('casM.n', 2); A.eq('cloud', { z: true, under: true, trades: 2, ep: o.cloudEp }); A.eq('cr', { n: 6, img: 4 });
    A.eq('oSync.big', true); A.eq('mSync2.r', 'pushed');
    A.eq('pc', { o0: 1, n: 1, open: 0, val: 'PC 청산' }); A.eq('over', false);
  } },
  /* v159: 저장·동기화 중 전역 잠금 풀기 — 기기 저장 중 하단 탭·거래 열기·글·칩·문서 단계 폼이 먹고 토스트 없음, 저장 중 입력이 state·기기 저장본·다음 올리기에 남음,
     저장 대기열로 이어 저장, 단단한 구간 보기 통과·데이터 클릭 재실행, 합치기 반영 중 폰 입력 보존·같은 칸 충돌 기록, ?v159=0 = 예전 잠금 */
  t159: { check(A, o) {
    A.eq('on', { M: true, O: false }); A.eq('first', 'pushed'); A.eq('n', 5);
    A.eq('g1', { pb: 1, ib: false }); A.eq('m1.page', 'records'); A.eq('m1.toast', ''); A.eq('m1.dlg', true); A.eq('m1.busy.ib', false); A.eq('m1.toast2', '');
    const v = { ec: '폰 저장중 입력', av: true, lt: null, lev: 5 };
    A.eq('m1.after', v); A.eq('m1.reload', v); A.eq('m1.sync', 'pushed'); A.eq('m1.cloud', v);
    A.eq('g1o', { pb: 1, ib: true }); A.eq('o1.page', 'dashboard'); A.has('o1.toast', '저장 또는 동기화가 끝난 뒤');
    A.eq('g2', { pb: 1, ib: false }); A.eq('m2', { ib: false, pend: true, dev: '저장 중 편집', sync: 'pushed', cloud: '저장 중 편집' });
    A.eq('h', { hard: true, levWhile: 5, q: 1, levAfter: 3, replay: 1, navPage: 'calendar', toast: '' });
    A.eq('p4s', 'pushed'); A.eq('m4in.ib', false);
    const m = { xrp: '합치기 중 폰 입력', btcLev: 7, sol: 'PC 리뷰', doge: 'PC 청산', cf: [['PC 청산', '폰 청산']] };
    for (const k of Object.keys(m)) { A.eq('m4.' + k, m[k]); A.eq('m4.cloud.' + k, m[k]); }
    A.eq('m4.cfN', 1); A.eq('p4b', { xrp: '합치기 중 폰 입력', btcLev: 7, doge: 'PC 청산' });
    A.eq('dbg.drop', 0); A.eq('dbg.noRollback', 0); A.eq('over', false);
  } },
  /* v160: 사진 저장본 밖으로 — 버킷 없으면 인라인 그대로·기기 캐시만, 버킷 있으면 기기 IndexedDB + Storage(해시 이름·같은 사진 1번) 확인 뒤 참조(거래·지운 거래·보관함),
     클라우드 저장본 작아짐, 인라인 폰이 메모 고친 채 받아도 참조 + 메모·사진 충돌 0, 폰도 올리기 없이 맞춤, 표시는 기기 캐시/표시 때만 내려받기, JSON 백업 사진 다시 붙임,
     ?v160=0(구버전 흉내) 참조·사진 객체 보존·형식 검사 통과, 새로고침 뒤 참조 */
  /* v161: 일지 전환 HL·미국 주식 두 개 + 설정·더보기 '다른 일지'(Lighter·Bybit, 주소 그대로), Lighter 수집은 Lighter 일지에서만,
     안 보이는 화면 지연 그리기(켜짐/꺼짐 화면 글 동일), 상세 숨은 자동 감지 상자 나중, 설명 글 숨김(화면만), ?v161=0 = v160 */
  t161: { check(A, o) {
    for (const W of ['w1440', 'w390']) {
      A.eq(W + '.on', true); A.eq(W + '.sw', ['all', 'hyperliquid', 'us', 'namuh'].map((j, i) => ({ j, h: o[W].sw[i] && o[W].sw[i].h, p: j === 'hyperliquid' ? 'true' : 'false' }))); /* v173·v174: 전체·국내 주식 버튼 */
      for (const b of o[W].sw) if (!(b.h >= 36)) A.fail(W + ' 일지 버튼 높이 ' + b.h);
      A.eq(W + '.hide.note', false); A.eq(W + '.hide.scope', false); A.eq(W + '.hide.markedVis', 0); A.ok(W + '.hide.marked');
      A.eq(W + '.dirty', ['renderAnalysis', 'renderCalendar', 'renderRecords', 'renderSettings']); A.eq(W + '.newLine', true);
      A.ok(W + '.drawn') /* v161: 밀린 화면은 화면 갈 때 그림(원래 setPage 직접 그리기면 v161Flush 안 함 — 두 번 안 그림) */; A.eq(W + '.mk', { same: true, d: [true, false, true, false, false, false] });
      A.eq(W + '.det.open', true); A.eq(W + '.det.chart', true); A.eq(W + '.det.auto', true); A.ok(W + '.det.d37');
      A.eq(W + '.other.vis', true); A.eq(W + '.other.btn', [{ j: 'lighter', h: o[W].other.btn[0].h, dis: false }, { j: 'bybit', h: o[W].other.btn[1].h, dis: false }]);
      for (const b of o[W].other.btn) if (b.j !== 'bybit' && !(b.h >= 36)) A.fail(W + ' 다른 일지 버튼 높이 ' + b.h); A.eq(W + '.other.btn.1.h', 0) /* v195: Bybit 숨김 */;
      A.eq(W + '.dbg', { lighterTimer: false, lighterOn: false, bybitOn: false }); A.eq(W + '.zk', 0); A.eq(W + '.over', false);
    }
    A.eq('w1440.hide.hint', false);
    A.eq('w390.sheet.length', 1) /* v195: Bybit 숨김 */; for (const b of o.w390.sheet || []) if (!(b.h >= 36)) A.fail('시트 버튼 높이 ' + b.h);
    A.eq('w1440.lt.journal', 'lighter'); A.eq('w1440.lt.sw', ['all', 'hyperliquid', 'us', 'namuh', 'lighter'].map((j, i) => ({ j, h: o.w1440.lt.sw[i] && o.w1440.lt.sw[i].h, p: j === 'lighter' ? 'true' : 'false' })));
    A.eq('w1440.lt.bg.lighterOn', true); A.eq('w1440.lt.bg.lighterTimer', true); A.eq('w1440.lt.other', ['lighter:cur', 'bybit']);
    A.eq('w1440.us.journal', 'us'); A.eq('w1440.us.bg.lighterTimer', false); A.eq('w1440.us.sw.length', 4); A.eq('w1440.us.zk', 0);
    A.eq('w1440.bb.journal', 'bybit'); A.eq('w1440.bb.sw.length', 5);
    for (const W of ['off1440', 'off390']) { A.eq(W + '.on', false); A.eq(W + '.hide.note', false) /* v198 각주 숨김 */; A.eq(W + '.dirty', []); A.eq(W + '.newLine', true); A.eq(W + '.sw.length', W === 'off390' ? 4 : 5) /* v201 ③: 폰은 하단 탭(전체·HL·미국·국내 + 지금 일지) */; A.eq(W + '.det.auto', true); A.eq(W + '.over', false); }
    A.eq('off1440.hide.hint', true); A.eq('off1440.hide.scope', true);
    for (const W of ['1440', '390']) A.eq('same' + W, { records: true, calendar: true, analysis: true, weekly: true, settings: true });
  } },
  /* v162: 미국 주식 새 출발 이월 = 정말 열린 거래만(키움 '현재 잔고'+잔고 수량, 손 기록 잔량 > 오차·키움 잔고에 종목 있음),
     이미 따라온 잘못된 이월분은 삭제 없이 지금 세대 보관함으로(무덤 v162 표시·carry 목록에서 뺌·토스트·두 번 안 옮김), HL 은 그대로, ?v162=0 = v161 */
  /* v163: 화면 간소화 추가(화면만) — 헤더 위젯 띄우기·거래기록 가져오기, 대시보드 진입 전 수량 계산·Performance 블록·보유 비중·최근 거래,
     거래 기록 과정·차트 열(PC)·모바일 카드 과정 알약·사진 N장 숨김. 유지 항목 보임, 분석 Performance 그대로, CSV 켜짐/꺼짐 같음, ?v163=0 = v162 */
  /* v164: 미국 주식(키움) 거래 상세 캔들 차트 — Supabase kw_bars(모의) 봉을 HL 과 같은 차트 부품으로. 주문 시각 해석은 1분봉에 맞는 쪽(KST 다음날),
     마크 2개·평균 진입선·봉 버튼(1분 활성)·5분 전환·휠 확대·롱 손익비 상자, 보유 = 지금까지, 직접 쓴 거래 = 미국 동부 시각, KW: 요청은 HL 로 안 나감,
     봉 없으면 '차트 준비 중(…)' 한 줄 + 수집기 요청 → 완료 뒤 다시 그림, SQL 미설치·로그인 전 문구, ?v164=0 = 미국 차트 없음, HL 일지 그대로, 390·1440 넘침 없음 */
  /* v170: 미국 차트 정규장만(기본 켬) — 분봉·60분봉 봉이 모두 09:30–16:00 ET 안(실제 시각), 60분봉 09:00 봉 → 09:30 자리, 일봉 그대로, 장외 체결 마크 2개 숨기지 않음·'장외' 글자·풍선 실제 시각,
     스위치 36px↑·끄면 프리·애프터 봉 보임·기기 기억(새로고침 유지)·다시 켜기, 차트 메모 실제 시각 그대로, 360/390/412/1440 넘침 없음, ?v170=0 = 스위치 없음·배운 칸 전체, HL 영향 없음 */
  t170: { env: { QA_NOW: '2026-12-02T03:00:00Z' }, check(A, o) {
    A.eq('errors', []);
    const W = o.w1440 || {}, rng = (m, lo, hi) => !!(m && m.min && m.min.length && m.min.every(x => x >= lo && x < hi));
    const btnOk = b => !!(b && b.vis && b.h >= 36 && b.w >= 36 && b.txt === '정규장만');
    if (!btnOk(W.btn) || W.btn.on !== 'true') A.fail('1440 스위치 ' + JSON.stringify(W.btn));
    A.eq('w1440.dbg.mask', '0'.repeat(27) + '1'.repeat(13) + '0'.repeat(8)); A.eq('w1440.dbg.base', '0'.repeat(16) + '1'.repeat(32));
    for (const k of ['am', 'h', 'preM', 'onM']) { if (!rng(W[k], 570, 960)) A.fail('정규장 밖 봉 ' + k); A.eq('w1440.' + k + '.mode', 'i'); }
    if (!(W.h && W.h.min.includes(570))) A.fail('60분봉 09:00 봉이 09:30 자리에 없음'); A.eq('w1440.h.iv', '1h'); A.eq('w1440.d.mode', 'd'); A.ok('w1440.d.n');
    A.eq('w1440.pre', { mk: 2, off: 2, lab: ['장외', '장외'], tip: [true, true], bodies: W.pre && W.pre.bodies }); A.ok('w1440.pre.bodies');
    A.eq('w1440.tapOff', true); A.eq('w1440.offBtn.on', 'false'); A.eq('w1440.offLs', '0'); A.eq('w1440.offLab', 0);
    if (rng(W.offM, 570, 960)) A.fail('끈 뒤에도 정규장 봉만'); A.eq('w1440.reloadBtn.on', 'false'); if (rng(W.reloadM, 570, 960)) A.fail('새로고침 뒤 기억 안 됨');
    A.eq('w1440.tapOn', true); A.eq('w1440.onBtn.on', 'true'); A.eq('w1440.note', [['m1', Date.UTC(2026, 10, 20, 13, 5)]]);
    A.eq('w1440.over', false); A.eq('w1440.dlgOver', false);
    for (const k of ['w360', 'w390', 'w412']) { const x = o[k] || {}; if (!btnOk(x.btn)) A.fail(k + ' 스위치 ' + JSON.stringify(x.btn)); if (!rng(x.m, 570, 960)) A.fail(k + ' 정규장 밖 봉'); A.eq(k + '.over', false); A.eq(k + '.dlgOver', false); }
    A.eq('w390.tapOff', true); A.eq('w390.offBtn.on', 'false'); A.eq('w390.overOff', false);
    A.eq('off.btn', null); A.eq('off.lab', 0); A.eq('off.mask', '0'.repeat(16) + '1'.repeat(32)); if (rng(o.off && o.off.m, 570, 960)) A.fail('?v170=0 에서 정규장만');
    A.eq('hl.on', false);
  } },
  /* v169: 미국 주식 키움 STOP(수집기 1.4.0 stopPrice) → 최초 손절 비었을 때만 첫 손실 쪽 STOP 으로 채움(진입 앞·평균 위·거부 STOP 무시, 정정·취소돼도 최초),
     보유는 다음 날 STOP, 직접 넣은 손절 유지, STOP 없으면 빈 칸, 상세 '키움 스탑' 표시, v119 자동 칸, 지우면 다시 안 채움, 새로고침 유지, ?v169=0 채우기 없음, HL 영향 없음 */
  t169: { check(A, o) {
    A.eq('errors', []);
    const filled = { NV: { stop0: 98, stop: 98, src: 'kiwoom', kw: [98, '000000105', '2026-10-29'] }, AP: { stop0: 47.25, stop: 47.25, src: 'kiwoom', kw: [47.25, '000000301', '2026-10-31'] }, man: { stop0: 97, stop: 97, src: null, kw: null }, AM: { stop0: null, stop: null, src: null, kw: null } };
    for (const k of ['w1440', 'w390', 'w360', 'w412']) {
      A.eq(k + '.a', filled); A.eq(k + '.auto', true); A.eq(k + '.det', { chip: '키움 스탑 $98', dlgOver: false, manChip: false }); A.eq(k + '.over', false);
      A.eq(k + '.clear', { stop0: null, chip: false }); A.eq(k + '.reload.NV.stop0', null); A.eq(k + '.reload.AP', filled.AP); A.eq(k + '.reload.man', filled.man); A.eq(k + '.dbg.trade.src', 'kiwoom');
    }
    A.eq('off.a', { NV: filled.AM, AP: filled.AM, man: filled.man, AM: filled.AM }); A.eq('off.det.chip', null);
    A.eq('hl.find', null); A.eq('hl.scan', 0);
  } },
  /* v168: 단타 세션 묶음 없애기 — 캘린더·복기 오늘 세션 카드·배지·'단타 n건은 빼고'·분석 단타/스윙·설정 단타 카드 없음, 30분 미만도 빈 칸·복기 필요에 그대로(5건),
     세션 메모·v121Min 저장값 그대로(새로고침 뒤도), HL·미국 주식, 360/390/412/1440 넘침 없음, ?v168=0 = v167(카드 있음, S29·L1 빠짐) */
  t168: { check(A, o) {
    A.eq('errors', []);
    const all = ['L1', 'L31', 'REV', 'S29', 'SBIG'];
    for (const k of ['hl1440', 'hl390', 'us390', 'hl360', 'us412']) {
      const mk = k.startsWith('us') ? 'us' : 'hl', memo = JSON.stringify({ [mk]: { '2026-10-30': { memo: '옛 단타 메모', updatedAt: 5 } } });
      A.eq(k + '.s', { gaps: all, need: all, memo, min: 30, v121on: false }); A.eq(k + '.reload', { gaps: all, need: all, memo, min: 30, v121on: false });
      A.eq(k + '.dash', { skip: false, badges: 0, over: false }); A.eq(k + '.today', { card: false, memoInput: false, skip: 0, over: false });
      A.eq(k + '.cal', { card: false, txt: false, detail: true, over: false }); A.eq(k + '.rec', { badges: 0, infoS29: false, over: false });
      A.eq(k + '.ana.split', false); A.eq(k + '.set', { card: false, input: false, over: false }); A.eq(k + '.dbg.on', true); A.eq(k + '.dbg.under30', 4);
    }
    A.eq('off.s.gaps', ['L31', 'REV', 'SBIG']); A.eq('off.s.v121on', true); A.eq('off.cal.card', true); A.eq('off.cal.txt', true); A.eq('off.dash.skip', true); A.eq('off.ana.split', true); A.eq('off.set.card', true); A.eq('off.dbg.on', false);
  } },
  /* v171: 미국 주식 같은 종목·같은 날 '$0.00 · 보관 · 통계 제외' 키움 자동기록 줄 — KJ.apply 두 번(보유 중 조회 → 같은 날 전량 매도 뒤 조회)으로
     잔고에서 사라진 LLY '현재 잔고' 거래가 '보관(retired)' 손익 0 으로 남는 것 재현(?v171=0 = 두 줄), 켜면 빈 보관 줄 숨김·메모 있는 보관(AAPL) 그대로,
     목록 위 '보관 자동기록 1건 숨김 [보기]'(36px↑) → 보임·[숨기기] → 다시 숨김, '보유 중' 필터는 줄 없음, 데이터·새로고침 같음, HL 줄 없음, 360/390/412/1440 넘침 없음 */
  t171: { env: { QA_NOW: '2026-12-28T15:20:00Z' }, check(A, o) {
    A.eq('errors', []);
    const seen = ['AAPL:retired', 'LLY:day', 'NVDA:holding'], all = ['AAPL:retired', 'LLY:day', 'LLY:retired', 'NVDA:holding'];
    for (const k of ['us360', 'us390', 'us412', 'us1440', 'off']) {
      A.eq(k + '.seed.after2', [['AAPL', 'retired', '2026-12-28', 0], ['LLY', 'day', '2026-12-28', 18.41], ['LLY', 'retired', '2026-12-28', 0], ['NVDA', 'holding', '2026-12-28', 0]]);
      A.eq(k + '.same', true); A.eq(k + '.open.listed', ['NVDA:holding']); A.eq(k + '.open.bar', null);
    }
    for (const k of ['us360', 'us390', 'us412', 'us1440']) {
      const x = o[k] || {};
      A.eq(k + '.a.listed', seen); A.has(k + '.a.bar.txt', '1건 숨김'); A.eq(k + '.a.bar.btn', '보기');
      A.eq(k + '.b.listed', all); A.eq(k + '.b.bar.btn', '숨기기'); A.eq(k + '.c.listed', seen); A.eq(k + '.c.bar.btn', '보기');
      A.eq(k + '.reload.listed', seen); A.eq(k + '.a.over', false); A.eq(k + '.b.over', false);
      for (const s of ['a', 'b']) if (!(x[s] && x[s].bar && x[s].bar.h >= 36 && x[s].bar.w >= 36)) A.fail(k + ' 보기 버튼 36px 미만 ' + JSON.stringify(x[s] && x[s].bar));
      A.eq(k + '.dbg.hiddenInList', 1); A.eq(k + '.dbg.junk', 1);
    }
    A.eq('off.a.listed', all); A.eq('off.a.bar', null); A.eq('off.reload.listed', all);
    A.eq('hl.a.bar', null); A.eq('hl.a.over', false); A.eq('hl.dbg.journal', 'hl');
  } },
  /* v172: 미국 주식 키움 자동기록 1R·R(키움 보고 수량×(매입평균−최초 손절), 손 1R 유지·KJ.apply 다시 해도 유지), 키움 STOP 시작일 = 포지션 첫 매수일(QNT 12-24 첫 STOP 95),
     미국 일지 오늘 = 미국 동부 날짜(12-29 00:50 KST = 12-28 장중), ?v172=0 = 예전(R 없음·QNT 97·오늘 12-29), HL 1R·R·오늘 그대로, 넘침 없음 */
  t172: { env: { QA_NOW: '2026-12-28T15:50:00Z' }, check(A, o) {
    A.eq('errors', []);
    const on = { LLY: [100, 0.1841, 990], QNT: [50, -0.61, 95], NVDA: [100, null, 170], AAPL: [25, null, 245], MSFT: [30, 0.4, 380] };
    for (const k of ['us360', 'us390', 'us1440']) for (const s of ['a', 'b', 'reload']) {
      for (const [nm, [ir, R, s0]] of Object.entries(on)) { A.eq(k + '.' + s + '.' + nm + '.ir', ir); A.eq(k + '.' + s + '.' + nm + '.R', R); A.eq(k + '.' + s + '.' + nm + '.stop0', s0); }
      A.eq(k + '.' + s + '.QNT.kw', '2026-12-24'); A.eq(k + '.' + s + '.today', '2026-12-28'); A.eq(k + '.' + s + '.hero1229', false);
    }
    for (const k of ['us360', 'us390', 'us1440']) { A.eq(k + '.a.over', false); A.eq(k + '.det.over', false); A.has(k + '.det.sum', '1R $100.00'); A.has(k + '.det.rr', '+0.18R'); A.eq(k + '.a.hero1228', true);
      if (!(o[k] && o[k].a && Math.abs(o[k].a.limDay.sum - (-0.0874)) < 1e-6)) A.fail(k + ' 오늘 실현(LLY+QNT+MSFT) ' + JSON.stringify(o[k] && o[k].a && o[k].a.limDay)); }
    A.eq('off.a.LLY.R', null); A.eq('off.a.LLY.ir', null); A.eq('off.a.QNT.stop0', 97); A.eq('off.a.today', '2026-12-29'); A.eq('off.b.MSFT.ir', null); A.has('off.det.sum', '1R 미확정');
    A.eq('hl', { ir: 100, R: 0.498, today: '2026-12-28', over: false }); A.eq('hlOff', { ir: 100, R: 0.498, today: '2026-12-28', over: false });
  } },
  /* v167: 새 출발 뒤 거래 기록 깜빡임 — 늦게 온 수집 반영으로 새 출발 전 거래가 활성 목록에 다시 들어온 뒤 거래 기록 탭을 눌러도 첫 프레임부터 OLD* 안 보임(MutationObserver),
     데이터 그대로(활성 3건·보관함 3건, v146Tidy 뒤 옮겨짐), 새로고침 첫 그림도 안 보임, 상태에 새 출발 칸 없으면 기억한 세대로 거름, 취소(on 아님)면 다 보임,
     HL 도 같은 결과, 390·1440 넘침 없음, ?v167=0 = 깜빡임 재현(v166) */
  t167: { check(A, o) {
    A.eq('errors', []);
    const keep = ['c1', 'n1', 'n2'], all = ['c1', 'n1', 'n2', 'o1', 'o2', 'o3'];
    for (const k of ['us390', 'us1440', 'hl390']) {
      A.eq(k + '.a.page', 'records'); A.eq(k + '.a.listed', keep); A.eq(k + '.a.seen', 0); A.eq(k + '.a.inState', 3); A.eq(k + '.a.arc', 3); A.eq(k + '.a.over', false);
      A.eq(k + '.a.dbg.on', true); A.eq(k + '.a.dbg.preCutInState', 3);
      A.eq(k + '.b', { listed: keep, inState: 0, seenVis: 0 });
      A.eq(k + '.c.page', 'records'); A.eq(k + '.c.listed', keep); A.eq(k + '.c.seenVis', 0); A.ok(k + '.c.muts');
      A.eq(k + '.d', { injected: 3, mem: keep, memSrc: 'mem', undone: all, back: keep });
    }
    A.eq('off.a.listed', all); A.ok('off.a.seenVis'); A.eq('off.a.dbg.on', false); A.eq('off.b.listed', keep);
  } },
  /* v166: 복수매매 의심 거래별 끄기 — 상세 매매일지 줄 배지 옆 [복수매매 아님](36px↑) → 그 거래만 꺼짐(배지·E 제안·규칙 위반·위반 비용·자동 감지·월간 카드·'복수매매 빼면'),
     '복수매매 아님 · 직접 끔' + [다시 켜기](v99 줄·손실 유형 자리 둘 다), 저장 t.v109Dismiss 'v99revenge'·새로고침 유지, 다른 거래 그대로, HL·미국 주식, 360/390/412/1440 넘침 없음,
     복기 오늘 위험 신호(v21d)는 끈 거래 빠짐(Y 는 안 끔 → 1건 유지), ?v166=0 = 버튼 없음(v165), 이미 끈 거래는 v109 규칙대로 빠짐 */
  t166: { check(A, o) {
    A.eq('errors', []);
    for (const k of ['hl390', 'hl1440', 'us390']) {
      const x = o[k] || {}, us = k === 'us390';
      A.eq(k + '.a.badge', true); A.eq(k + '.a.X.proc', '규칙 위반'); A.eq(k + '.a.X.sug', true); A.eq(k + '.a.sug', true); A.has(k + '.a.X.det', 'v99revenge');
      if (!(x.a && x.a.offBtn && x.a.offBtn.h >= 36 && x.a.offBtn.w >= 36)) A.fail(k + ' 끄기 버튼 36px 미만 ' + JSON.stringify(x.a && x.a.offBtn));
      if (!(x.a && x.a.sglOff && x.a.sglOff.h >= 36)) A.fail(k + ' 손실 유형 자리 끄기 버튼 없음');
      A.eq(k + '.a.month.rev', 2); A.eq(k + '.a.v21', { n: 1, ids: ['Y'] });
      A.eq(k + '.tapOff', true); A.eq(k + '.b.badge', false); A.eq(k + '.b.offChip', true); A.eq(k + '.b.sug', false);
      if (!(x.b && x.b.onBtn && x.b.onBtn.h >= 36 && x.b.sglOn && x.b.sglOn.h >= 36)) A.fail(k + ' 다시 켜기 버튼 없음/작음');
      A.eq(k + '.b.X.proc', '미평가'); A.eq(k + '.b.X.tags', []); A.eq(k + '.b.X.det', ['nostop']); A.eq(k + '.b.X.sug', false); A.eq(k + '.b.X.ds', ['v99revenge']);
      A.eq(k + '.b.month.rev', 1); A.eq(k + '.b.month.viol', 1); A.eq(k + '.b.month.without', -15.4); A.eq(k + '.b.month.total', -12.6);
      A.eq(k + '.b.Y.proc', '규칙 위반'); A.eq(k + '.b.Y.ds', null); A.eq(k + '.bStored', { X: ['v99revenge'], Y: 'none' });
      A.eq(k + '.y.badge', true); A.eq(k + '.c.offChip', true); A.eq(k + '.c.X.ds', ['v99revenge']); A.eq(k + '.c.badge', false);
      A.eq(k + '.tapOn', true); A.eq(k + '.d.badge', true); A.eq(k + '.d.X.proc', '규칙 위반'); A.eq(k + '.d.month.rev', 2); A.eq(k + '.dStored', { X: 'none', Y: 'none' });
      A.eq(k + '.tapOff2', true); A.eq(k + '.e.offChip', true); A.eq(k + '.e.X.ds', ['v99revenge']);
      A.eq(k + '.tapOn2', true); A.eq(k + '.f.badge', true); A.eq(k + '.fStored', { X: 'none', Y: 'none' });
      for (const s of ['a', 'b', 'c', 'd', 'e', 'f']) { A.eq(k + '.' + s + '.over', false); A.eq(k + '.' + s + '.dlgOver', false); }
      if (!us) A.eq(k + '.b.month.flagged', 1);
    }
    for (const w of ['w360', 'w412']) { A.eq(w + '.over', false); A.eq(w + '.dlgOver', false); A.ok(w + '.offBtn'); }
    A.eq('off.on', false); A.eq('off.btns', 0); A.eq('off.badge', true); A.eq('off.prior', { proc: '미평가', sug: false });
  } },
  /* v165: 미국 주식 차트 거래 시간 축 — 주말·NYSE 휴장일(추수감사절)·장 없는 시간(모의 20:00~04:00 ET) 빼고 봉 이어 붙임(봉 간격 최대/보통 ≤ 1.6),
     마크 실제 시각 그대로·마크 자리 봉 안, 30분 칸 배움, 시간 눈금(v165-ax), 십자선 = 실제 시각, 손익비 상자 저장 = 실제 진입 시각, 일봉 가짜 봉(거래량 0) 뺌·눈금 날짜 거래일만,
     보유 중 오른쪽 끝 = 지금, 1분봉 버튼 사용 가능(v164 는 실제 시간이 길어 비활성), 봉 없는 종목 요청 → 완료 뒤 6초 안에 다시 그림(v164 = 15초 간격 확인),
     속도: 15분봉 처음 열기 요청 수 v164 이하·왼쪽 끌기 요청 v164 보다 적음, 봉 버튼 1시간·일봉 전환 즉시(일봉 요청 0), 새로고침 뒤 다시 열기 차트 봉 요청 0(IndexedDB),
     ?v165=0 = v164 그대로(주말 빈 칸 = 신고 재현), HL 일지 그대로, 390·1440 넘침 없음 */
  t165: { env: { QA_NOW: '2026-12-02T03:00:00Z' }, check(A, o) {
    A.eq('errors', []);
    const U = o.us1440 || {}, s = U.seed || {};
    A.eq('us1440.on.v164', true); A.eq('us1440.on.v165', true) /* 버전 문자열은 보지 않음(check.cjs 규칙) */;
    A.eq('us1440.a.svg', true); A.ok('us1440.a.bodies'); if (!(U.a && U.a.gapRatio <= 1.6)) A.fail('주말 빈 칸 남음 gapRatio ' + JSON.stringify(U.a && U.a.gapRatio));
    A.eq('us1440.aDbg.mode', 'i'); A.eq('us1440.aDbg.marks', [['entry', s.inT], ['exit', s.outT]]); A.eq('us1440.aDbg.inBar', [true, true]); A.eq('us1440.aDbg.inView', true); A.eq('us1440.aDbg.kst', [true, true]);
    A.eq('us1440.aDbg.mask', '0'.repeat(16) + '1'.repeat(32)); A.eq('us1440.a.mk', 2);
    if (!(U.a && U.a.v165ax.length >= 3)) A.fail('시간 눈금 없음'); A.eq('us1440.xh.has', true); A.eq('us1440.xh.realOpen', true);
    A.eq('us1440.rr', { has: true, tsReal: true, visV: true, box: true }); A.eq('us1440.rr2', true);
    if (!(U.wheel > 0 && U.wheel < 0.95)) A.fail('휠 확대 안 됨 ' + U.wheel);
    A.eq('us1440.over', false); A.eq('us1440.dlgOver', false);
    A.eq('us1440.d.svg', true); A.eq('us1440.d.ivOn', '1d'); if (!(U.d && U.d.gapRatio <= 1.3)) A.fail('일봉 빈 칸 ' + JSON.stringify(U.d && U.d.gapRatio));
    A.eq('us1440.dDbg.mode', 'd'); A.ok('us1440.dDbg.n'); A.eq('us1440.dDbg.bad', []); A.eq('us1440.dDbg.fake', true); A.eq('us1440.dDbg.labOk', true);
    A.eq('us1440.amd.svg', true); if (!(U.amd && U.amd.gapRatio <= 1.6)) A.fail('보유 차트 빈 칸 ' + JSON.stringify(U.amd && U.amd.gapRatio)); A.eq('us1440.amdDbg.open', true); A.eq('us1440.amdDbg.endNow', true);
    A.ok('us1440.metaReq'); A.eq('us1440.meta.svg', true); if (!(U.metaWait < 6500)) A.fail('요청 완료 뒤 다시 그리기 느림 ' + U.metaWait + 'ms');
    A.eq('us390.g.svg', true); A.eq('us390.over', false); A.eq('us390.dlgOver', false); A.eq('us390.d.svg', true); A.eq('us390.overD', false);
    if (!((o.us390.g || {}).gapRatio <= 1.6)) A.fail('390 빈 칸 ' + JSON.stringify((o.us390.g || {}).gapRatio));
    /* 속도·캐시 */
    const F = o.speedOff || {}, N = o.speedOn || {}, F15 = o.speed15Off || {}, N15 = o.speed15On || {};
    A.eq('speedOn.cold.req', N.cold && N.cold.req); A.eq('speedOn.d1.req', 0); A.eq('speedOn.again.req', 0); A.eq('speedOn.m1dis', false); A.eq('speedOff.m1dis', true);
    if (!(N.reload && N.reload.q && N.reload.q.length <= 1 && N.reload.q.every(x => x.startsWith('TSLA|1d|')))) A.fail('새로고침 뒤 차트 봉을 다시 읽음 ' + JSON.stringify(N.reload && N.reload.q)) /* 차트 봉은 IndexedDB, 일봉 최근 36시간만 다시 확인 */; A.eq('speedOn.g.svg', true);
    if (!(F.reload && F.reload.req >= 1)) A.fail('v164 새로고침 뒤 요청 없음?');
    if (!(N15.m15 && F15.m15 && N15.m15.ms <= F15.m15.ms + 250)) A.fail('15분봉 처음 열기 느려짐 ' + JSON.stringify([N15.m15 && N15.m15.ms, F15.m15 && F15.m15.ms]));
    if (!(N15.pan && F15.pan && N15.pan.req < F15.pan.req)) A.fail('끌기 요청 안 줄어듦 ' + JSON.stringify([N15.pan && N15.pan.req, F15.pan && F15.pan.req]));
    if (!(N15.m15g && N15.m15g.gapRatio <= 1.6)) A.fail('15분봉 빈 칸');
    /* v164 그대로 */
    A.eq('off.on', { v164: true, v165: false }); A.eq('off.g.svg', true); A.eq('off.g.v165ax', []); A.eq('off.marks', [['entry', s.inT], ['exit', s.outT]]);
    if (!(o.off && o.off.g && o.off.g.gapRatio > 5)) A.fail('v165=0 인데 주말 빈 칸이 없음(재현 안 됨)');
    A.eq('hl', { on: false, svg: true, v165ax: 0, ax: true, bars: 0 });
  } },
  t164: { check(A, o) {
    A.eq('errors', []);
    const U = o.us1440 || {}, s = U.seed || {};
    A.eq('us1440.on', true); A.eq('us1440.seed.n', 4);
    A.eq('us1440.nv.svg', true); A.ok('us1440.nv.bodies'); A.eq('us1440.nv.buy', 1); A.eq('us1440.nv.sell', 1); A.eq('us1440.nv.entryName', true); A.eq('us1440.nv.dis1m', false);
    A.eq('us1440.dbg.way', 'kstR'); A.eq('us1440.dbg.coin', 'KW:NVDA'); A.eq('us1440.dbg.iv', '1m'); A.eq('us1440.dbg.open', false);
    A.eq('us1440.dbg.marks', [['entry', s.buyTs], ['exit', s.sellTs]]); A.ok('us1440.dbg.st.remap');
    A.eq('us1440.nvOver', false); A.eq('us1440.nvDlgOver', false);
    A.eq('us1440.iv5.iv', '5m'); A.ok('us1440.iv5.g');
    A.eq('us1440.rr.has', true); A.eq('us1440.rr.side', 'long'); A.eq('us1440.rr.px', s.bp); A.eq('us1440.rr.box', true);
    if (!(U.wheel > 0 && U.wheel < 0.95)) A.fail('휠 확대 안 됨 ' + U.wheel);
    A.eq('us1440.aapl.svg', true); A.eq('us1440.aaplDbg', { open: true, marks: 1 }); A.has('us1440.aapl.head', '보유 중');
    A.eq('us1440.man.svg', true); A.eq('us1440.manDbg', [['entry', Date.UTC(2026, 9, 29, 14, 5)], ['exit', Date.UTC(2026, 9, 29, 15, 20)]]);
    A.eq('us1440.amd0', { svg: false, hidden: false, msg: '차트 준비 중(수집기가 봉을 받는 중)' });
    A.has('us1440.amdReq', '["AMD","1m",true]');
    A.eq('us1440.amd1.svg', true); A.eq('us1440.amd1.buy', 1); A.eq('us1440.amd1.sell', 1); A.ok('us1440.amdSt.poll'); A.ok('us1440.amdSt.inval');
    A.eq('us1440.kw', { hlKW: 0, bars: true, status: true });
    A.eq('us390.nv.svg', true); A.eq('us390.nv.buy', 1); A.eq('us390.nv.sell', 1); A.eq('us390.over', false); A.eq('us390.dlgOver', false);
    A.eq('us390.amd.msg', '차트 준비 중(수집기가 봉을 받는 중)'); A.eq('us390.overAmd', false);
    A.eq('nosql', { g: { svg: false, hidden: false, msg: '차트 준비 중(수집기 설치 필요)' }, req: 0 });
    A.eq('nologin', { g: { svg: false, hidden: false, msg: '차트 준비 중(클라우드 로그인 필요)' }, bars: 0 });
    A.eq('off', { on: false, g: { svg: false, hidden: true, msg: null }, kw: { bars: 0, hlKW: 0 }, over: false });
    A.eq('hl.on', false); A.eq('hl.g.svg', true); A.eq('hl.g.buy', 1); A.eq('hl.g.sell', 1); A.eq('hl.kw', { hlCandle: true, hlKW: 0, bars: 0 });
  } },
  t163: { check(A, o) {
    A.eq('errors', []);
    const H0 = { widget: false, pull: false, calc: false, perfHead: false, perfCards: false, alloc: false, recent: false };
    const K = { rest: true, acct: true, hero: true, hold: true, limits: true, review: true, mag: false /* v184m: 오늘 탄창 카드 제거 */, newBtn: true };
    for (const W of ['w1440', 'w390', 'us1440']) {
      A.eq(W + '.on', true); A.eq(W + '.dash.hide', H0); A.eq(W + '.dash.heroTxt', true); A.eq(W + '.dash.live', true);
      A.eq(W + '.ana', { metrics: false /* v184a: 01 Edge 기본 숨김 */, n: 5 }); A.eq(W + '.rec.td.proc', 0); A.eq(W + '.rec.td.chart', 0); A.eq(W + '.rec.cardPh', 0); A.eq(W + '.rec.cardPill', 0);
      A.eq(W + '.det.open', true); A.eq(W + '.det.chart', true); A.eq(W + '.set.page', true); A.eq(W + '.set.importFile', true);
      A.eq(W + '.overDash', false); A.eq(W + '.overRec', false); A.eq(W + '.overSet', false);
    }
    A.eq('w1440.dash.keep', K); A.eq('w390.dash.keep', { ...K, newBtn: false }) /* v204: 폰 하단 '＋' 제거(PC 버튼·기능 유지) */; A.eq('us1440.dash.keep', { ...K, rest: false, mag: false }) /* US 모의: 휴식 배너·탄창은 HL 만 */;
    A.eq('w1440.dash.liveDisp', 'none'); A.eq('w390.dash.liveDisp', 'none') /* v200 ⑨: 체결 실시간 칩 → 상단 상태 점(t205) */;
    for (const W of ['w1440', 'us1440']) { A.eq(W + '.rec.th', ['종목 / 셋업', '한줄평가', '진입일', '상태', '실현 R', '순손익', '손실 유형']); A.eq(W + '.rec.td.one', 46); A.eq(W + '.rec.td.lt', 46); }
    A.eq('w390.rec.cards', 46); A.eq('w390.rec.cardOne', 46); A.eq('w390.rec.phDom', 46); A.eq('w390.rec.rev', { pnl: true, lt: true, bottom: '2026-10-28 청산 완료' });
    A.eq('off1440.on', false); A.eq('off390.on', false);
    A.eq('off1440.dash.hide', { widget: true, pull: true, calc: true, perfHead: true, perfCards: true, alloc: true, recent: true });
    A.eq('off390.dash.hide', { widget: false /* 터치 기기는 원래 숨김(v36) */, pull: true, calc: true, perfHead: true, perfCards: true, alloc: true, recent: true });
    A.eq('off1440.dash.keep', K); A.eq('off390.dash.keep', { ...K, newBtn: false }) /* v204 */;
    A.eq('off1440.rec.th', ['종목 / 셋업', '한줄평가', '진입일', '상태', '실현 R', '순손익', '손실 유형', '과정', '차트']); A.eq('off1440.rec.td.proc', 46); A.eq('off1440.rec.td.chart', 46);
    A.eq('off390.rec.cardPh', 46); A.eq('off390.rec.cardPill', 1); A.eq('off390.rec.rev.bottom', '2026-10-28 청산 완료 · 사진 1장');
    for (const W of ['off1440', 'off390']) { A.eq(W + '.overDash', false); A.eq(W + '.overRec', false); }
    A.eq('csvSame', true); A.eq('csvHasProc', true); A.eq('detSame', true);
  } },
  t162: { check(A, o) {
    A.eq('errors', []); A.eq('n', 8); A.eq('offOn', false); A.eq('on', true);
    A.eq('offCarry', ['amd', 'kj:QA:holding::AAPL#r', 'kj:QA:holding::NVDA', 'kj:QA:holding::TSLA', 'meta', 'tsla']);
    A.eq('onCarry', ['kj:QA:holding::TSLA', 'tsla']);
    A.eq('startOff.ok', true); A.eq('startOff.carry', ['amd', 'kj:QA:holding::AAPL#r', 'kj:QA:holding::NVDA', 'kj:QA:holding::TSLA', 'meta', 'tsla']);
    for (const K of ['fix', 'again']) {
      A.eq(K + '.active', ['kj:QA:holding::TSLA', 'post', 'tsla']); A.eq(K + '.carry', ['kj:QA:holding::TSLA', 'tsla']); A.eq(K + '.cfgCarry', ['kj:QA:holding::TSLA', 'tsla']);
      A.eq(K + '.graves', ['amd', 'kj:QA:holding::AAPL#r', 'kj:QA:holding::NVDA', 'meta']); A.eq(K + '.all7', true); A.eq(K + '.arcN', 7); A.eq(K + '.v162Log', 4);
      A.eq(K + '.memo', ['메모 AAPL', '메모 NVDA', '손 AMD', '손 META']);
    }
    A.eq('fix.st', 4); A.has('fix.toast', '보관함'); A.has('fix.toast', '삭제 아님'); A.eq('again.st', 0);
    A.eq('next', { ok: true, carry: ['kj:QA:holding::TSLA', 'tsla'] }); A.eq('hl', { on: true, wrapped: false });
  } },
  t160: { check(A, o) {
    A.eq('on', { P: true, O: false }); A.eq('first', 'pushed'); A.eq('c0.inl', 5); A.eq('mc0.inl', 5);
    A.eq('down.c', { inl: 5, ref: 0, ph: 0, n: 5 }); A.eq('down.obj', 0); A.has('down.why', '버킷'); A.eq('downDbg.cache', 5);
    A.eq('up.r', 'converted'); A.eq('up.c', { inl: 0, ref: 5, ph: 5, n: 5 }); A.eq('up.obj', 4); A.eq('up.st.up', 4); A.eq('hashOk', true); A.eq('again', 'none'); A.eq('sameRef', true);
    A.eq('p1', 'pushed'); A.eq('c1.ref', 5); if (!(o.c1 && o.c1.bytes < o.c0.bytes / 3)) A.fail('c1.bytes 줄지 않음 ' + JSON.stringify(o.c1));
    A.eq('m.cap', '폰 메모'); A.eq('m.ref', true); A.eq('m.imgConf', 0); A.ok('m.mergeUp'); A.eq('mCloud', { cap: '폰 메모', ref: true });
    A.eq('mConv.r', 'converted'); A.eq('mConv.c.inl', 0); A.eq('mConv.st.up', 0); A.eq('c3.inl', 0); A.eq('obj3', 4); if (!(o.c3 && o.c3.bytes < o.c0.bytes / 10)) A.fail('c3.bytes ' + JSON.stringify(o.c3));
    A.eq('mShow', { blob: true, w: 900, dl: 0 }); A.has('mStat', '클라우드 3장'); A.eq('nShow', { blob: true, w: 900, dl: 1 });
    A.eq('backup.ref', 0); A.ok('backup.inl'); A.eq('backup.bytesOk', true);
    A.eq('o.pump', 'skip'); A.eq('o2', 'pushed'); A.eq('oCloud.tr', [true, true, true]); A.eq('oCloud.rev', '구버전 편집'); A.eq('oValid', true);
    A.eq('pr.blob', true); A.eq('pr.dl', 0); A.eq('pr.c.inl', 0); A.eq('objEnd', 4); A.eq('over', false);
  } },
  t173: { check(A, o) {
    for (const k of ['w1440', 'w390']) {
      A.eq(k + '.hlSw', k === 'w390' ? [] : ['all:false', 'hyperliquid:true', 'us:false', 'namuh:false']) /* v201 ③ 폰 하단 탭 */; A.eq(k + '.scope', 'NAMUH'); A.eq(k + '.hl', false);
      A.eq(k + '.iso.trades', []); A.eq(k + '.iso.limD', null);
      A.eq(k + '.sync.T', [{ n: '005930', k: 'day', d: '2026-10-30', pnl: 8439, qty: 0, fees: 1561 }, { n: '035720', k: 'holding', d: '2026-10-31', pnl: 0, qty: 5, fees: null }]);
      A.eq(k + '.sync.basis', 1213369); A.has(k + '.sync.state', '반영 완료');
      A.eq(k + '.sync.dbg.today', '2026-10-31'); A.eq(k + '.sync.dbg.money', '−₩1,235'); A.eq(k + '.sync.dbg.journal', 'namuh'); A.eq(k + '.sync.dbg.names', 2); A.eq(k + '.sync.dbg.n.convErr', 0);
      A.eq(k + '.sync.dbg.charts', { v164: true, v170: false }) /* v189: 국내 일지도 v164·v165 차트 켬(v170 정규장 스위치는 미국만) */; A.eq(k + '.sync.dbg.kw', { total: 1213369, sec: 205000, cash: 1008369 });
      A.eq(k + '.ui', { title: '국내 주식 · 트레이딩 저널', scope: '국내 주식 · KRW · 한국 시간(KRX·NXT) · AUTO SYNC', kiwoom: false, usd: false, dollar: false, won: true, usText: false, clock: 'KST' } /* 머리 시계 KST(예전 ET 고정 글자) */);
      A.eq(k + '.sw', k === 'w390' ? [] : ['all:false', 'hyperliquid:false', 'us:false', 'namuh:true']);
      A.eq(k + '.rec', { samsung: true, kakao: true, code: false });
      A.eq(k + '.panel.vis', true); A.eq(k + '.panel.h3', '나무증권 클라우드 수집 · PC 없이'); A.eq(k + '.panel.namuhSql', true); A.eq(k + '.panel.over', false); A.has(k + '.panel.env', 'NH_COLLECTOR_TOKEN=kwc_X');
      A.eq(k + '.cas.us', 'blocked'); A.eq(k + '.cas.kw', 0); A.eq(k + '.cas.nh', true); A.eq(k + '.cas.reg', 1);
      const log = (o[k].cas && o[k].cas.log) || []; if (!log.length || !log.every(x => x.startsWith('{"p_scope":"NAMUH"') && x.includes('"p_payload":{"v144j":"namuh",'))) A.fail(k + ' cas.log 모두 NAMUH·표식 ' + JSON.stringify(log).slice(0, 200));
      A.eq(k + '.us', { scope: 'US', trades: 0, money: '−$1,234.50', today: '2026-10-30', title: 'TRADE JOURNAL v4 · AUTO SYNC', clock: ' ET' });
      A.eq(k + '.usSw', k === 'w390' ? [] : ['all:false', 'hyperliquid:false', 'us:true', 'namuh:false']); A.eq(k + '.back', { trades: ['HLONLY'], scope: 'HL' });
    }
    A.eq('off1440.scope', 'HL'); A.eq('off1440.hl', true); A.eq('off1440.offState', { trades: ['HLONLY'], namuhBtn: false, v173n: false });
    A.eq('off1440.hlSw', ['all:false', 'hyperliquid:true', 'us:false']);
  } },
  t174: { check(A, o) {
    A.eq('hlSw', ['all', 'hyperliquid', 'us', 'namuh']);
    A.eq('hlD', { scope: 'HL', cur: 'USDC', tz: 'UTC', today: '2026-10-31', acct: 10000, day: -50, openN: 1, lim0: o.hlD && o.hlD.lim0, recent: 1, bytes: o.hlD && o.hlD.bytes });
    { const l = o.hlD && o.hlD.lim0; if (!(l && l.sum === -50 && l.limit > 0 && Math.abs(l.budget - 10000 * l.limit / 100) < 1e-6)) A.fail('hlD.lim0 ' + JSON.stringify(l)); /* 한도 % 는 원칙 타이머(v64·v82)가 2→2.5 로 바꿀 수 있음 */ }
    if (!(o.hlD && o.hlD.bytes < 4000)) A.fail('요약 크기 ' + (o.hlD && o.hlD.bytes));
    A.eq('usD', { scope: 'US', cur: 'USD', tz: 'UTC', today: '2026-10-31', acct: 5000, d1030: 100, openN: 0 }); /* v188: 미국 요약 UTC 날짜(토 12:00 KST = 10/31) · 키움 10/30 행은 10/30 그대로 */
    A.eq('nhD', { scope: 'NAMUH', cur: 'KRW', tz: 'Asia/Seoul', today: '2026-10-31', acct: 1213369, d1030: 8439, keys: ['tj-v174-sum:HL', 'tj-v174-sum:NAMUH', 'tj-v174-sum:US'] });
    A.eq('poolNoFx', { use: false, reason: '환율 없음 — 일지별 분모 사용', risk: 1213369 }); A.eq('fxLoad', 1400);
    A.eq('pool', { use: true, value: 22213369, krw: 22213369, parts: ['HL:10000', 'US:5000', 'NAMUH:1213369'], stale: false, risk: 22213369, basis: 1213369 });
    A.eq('box.has', true); A.has('box.txt', '1R 기준 = 합산 ₩22,213,369');
    A.eq('poolOff', { use: false, risk: 1213369 }); A.eq('stale', { use: true, stale: true });
    A.eq('hlPool', { use: true, value: 15866.69, risk: 15866.69, basis: 10000 }); A.eq('off175', { risk: 10000, basis: 10000 }); A.eq('v23', { qty: '3.1733', stop: '계좌 −1.59%', note: true }); A.eq('v23off', { qty: '2.0000', stop: '계좌 −1.00%', note: false }); /* v175 역산 계산기 합산 1R · ?v175=0 = 예전 */ A.eq('off174', { all: false });
    for (const W of ['home1440', 'home390']) {
      A.eq(W + '.cards', ['HL:-50:10000', 'US:0:5000', 'NAMUH:0:1213369']); /* v188: 미국 오늘 = UTC 10/31(토) → 키움 10/30 행은 오늘 아님 */ /* v181: Lighter 기본 숨김 */ A.eq(W + '.local', ['HL', 'US', 'NAMUH']); A.eq(W + '.fx', 1400); A.eq(W + '.n', 3);
      A.has(W + '.total', '오늘 −₩70,000'); A.has(W + '.total', '합산 자산 ₩22,213,369'); A.has(W + '.total', '합산 하루 손실 한도 ₩70,000 / ₩');
      A.eq(W + '.title', '전체 · 트레이딩 저널'); A.eq(W + '.nav', ['전체', 'Hyperliquid', '미국 주식', '국내 주식']); A.eq(W + '.over', 0);
    }
    A.eq('clicked', { j: 'namuh', scope: 'NAMUH' });
  } },
  t176: { check(A, o) {
    for (const W of ['w1440', 'w390']) {
      A.eq(W + '.n', 4); A.eq(W + '.calc', { amount: 367.75, pct: 2.024, rows: 4 });
      A.eq(W + '.dbg.applied', true); A.eq(W + '.dbg.big', '2.02% / 6%'); A.eq(W + '.dbg.amt', '합산 위험 $367.75'); A.eq(W + '.dbg.tick', '주의선 5%');
      A.eq(W + '.dbg.rows', ['AKAM', 'GDXU', 'TXG', 'LSCC']); A.eq(W + '.dbg.small', 2); A.eq(W + '.dbg.bars', 4); A.eq(W + '.dbg.st.err', '');
      A.eq(W + '.vis', { old: false, dupe: false, big: true, over: false, doc: false, tbl: false });
    }
    A.eq('off.calc', { amount: 367.75, pct: 2.024, rows: 4 }); A.eq('off.dbg.applied', false); A.eq('off.vis.old', true); A.eq('off.vis.big', false);
  } },
  t177: { check(A, o) {
    const ON = ['최대 일손실', '거래일 평균 실현손익'], ALL = ['가장 좋았던 셋업', '가장 부진한 셋업', ...ON];
    for (const j of ['hl', 'us', 'namuh', 'lighter']) for (const W of ['1440', '390']) {
      const k = j + W, f = j + 'Off' + W;
      A.eq(k + '.d.on', true); A.eq(k + '.d.rows', ALL); A.eq(k + '.d.shown', ON); A.eq(k + '.d.hidden', 2); A.eq(k + '.d.st.err', ''); A.eq(k + '.over', false);
      A.eq(f + '.d.on', false); A.eq(f + '.d.shown', ALL); A.eq(f + '.d.hidden', 0); A.eq(f + '.over', false);
      A.eq(k + '.calc', ['돌파:0.6', '키움 자동기록:-0.2']); A.eq(f + '.calc', ['돌파:0.6', '키움 자동기록:-0.2']);
      A.eq(k + '.vals.length', 2); A.eq(k + '.vals', (o[f] || {}).vals);
    }
  } },
  t178: { check(A, o) {
    const ON = ['123456=56', 'KODEX 200=KO', 'SK하이닉스=SK', '삼성 직접=삼성', '삼성전자=삼성', '카카오=카카'];
    const OFF = ['123456=12', 'KODEX 200=06', 'SK하이닉스=00', '삼성 직접=삼성', '삼성전자=00', '카카오=03'];
    A.eq('errors', []);
    for (const k of ['namuh1440', 'namuh390']) { A.eq(k + '.rec', ON); A.eq(k + '.cal', ON); A.eq(k + '.dbg.on', true); A.eq(k + '.dbg.st.err', ''); A.eq(k + '.over', false); A.eq(k + '.calOver', false); A.eq(k + '.ver', ['v210', 'v210-slim']); }
    A.eq('namuhOff1440.rec', OFF); A.eq('namuhOff1440.cal', OFF); A.eq('namuhOff1440.dbg.on', false); A.eq('namuhOff1440.dbg.kr', 0);
    for (const k of ['hl1440', 'hl390', 'lighter390']) { A.eq(k + '.rec', ['BTC=BT', 'ETH=ET', 'hype=HY']); A.eq(k + '.cal', ['BTC=BT', 'ETH=ET', 'hype=HY']); A.eq(k + '.dbg.on', false); A.eq(k + '.dbg.kr', 0); A.eq(k + '.over', false); }
    A.eq('us1440.rec', ['AAPL=AA', 'NVDA=NV']); A.eq('us1440.cal', ['AAPL=AA', 'NVDA=NV']); A.eq('us1440.dbg.on', false); A.eq('us1440.dbg.kr', 0);
    } },
  t179: { check(A, o) {
    A.eq('errors', []); A.eq('ver', ['v210', 'v210-slim']);
    A.eq('hl.scope', 'HL'); A.eq('hl.acct', 10000); A.eq('hl.r1.on', true); A.eq('hl.r1.lighter', false); A.eq('hl.r1.fx.rate', 1450.25);
    A.eq('hlPut.scope', 'HL'); A.eq('hlPut.r1.on', true); A.eq('hlPut.r1.fx.rate', 1450.25);
    A.eq('hl.keys', o.off.keys.filter(k => k !== 'r1'));
    A.eq('box', true);
    A.eq('clickOff.local.on', false); A.eq('clickOff.put.on', false); A.eq('clickOff.save', 1);
    A.eq('clickOn.local.on', true); A.eq('clickOn.put.on', true); A.eq('clickOn.save', 2);
    A.eq('clickLighter.local.lighter', true); A.eq('clickLighter.put.lighter', true); A.eq('clickLighter.local.on', true);
    A.eq('dbg.on', true); A.eq('dbg.err', ''); A.eq('dbg.add', true); A.eq('hlOver', false);
    A.eq('namuh.scope', 'NAMUH'); A.eq('namuh.r1.on', true); A.eq('namuh.r1.fx', null); A.eq('namuhPut.scope', 'NAMUH'); A.eq('namuhPut.r1.on', true);
    A.eq('off.r1', 'none'); A.eq('offDbg.on', false); A.eq('offDbg.save', 0); A.eq('offDbg.local', false);
  } },
  t180: { check(A, o) {
    A.eq('errors', []); A.eq('full.ver', ['v210', 'v210-slim']);
    A.eq('full.acct', 1213369); A.eq('full.on', true); A.has('full.tile', '₩1,213,369'); A.eq('full.digest', 1213369);
    for (const k of ['close', 'close390']) { A.eq(k + '.acct', 500000); A.has(k + '.tile', '₩500,000'); A.has(k + '.tile', '나무 장 마감') /* v198 '10/30 장 마감 잔액' 출처 줄 숨김 */; A.eq(k + '.digest', 500000); A.eq(k + '.dbg.used.nhClose', '2026-10-30'); A.eq(k + '.over', false); }
    A.eq('nodays.acct', 0); A.has('nodays.tile', '미설정'); A.eq('nodaysManual.acct', 4000000);
    A.eq('off.on', false); A.has('off.tile', '미설정');
    A.eq('us.on', false); A.eq('us.acct', 5000);
  } },
  t181: { check(A, o) {
    A.eq('errors', []); A.eq('a1440.ver', ['v210', 'v210-slim']);
    for (const W of ['1440', '390']) { const a = 'a' + W, b = 'b' + W;
      A.eq(a + '.other', ['bybit']); A.eq(a + '.chk', false); A.eq(a + '.poolLighterRow', false); A.eq(a + '.pool.lighter', false); A.eq(a + '.r1.lighter', false); A.eq(a + '.key', null); A.eq(a + '.over', false);
      A.eq(b + '.other', ['lighter', 'bybit']); A.eq(b + '.chk', true); A.eq(b + '.poolLighterRow', true); A.eq(b + '.pool.lighter', true); A.eq(b + '.key', '1'); A.eq(b + '.over', false); }
    A.eq('c.url', '?journal=hyperliquid'); A.eq('c.lt', false);
    A.eq('d.url', '?journal=lighter'); A.eq('d.lt', true); A.eq('d.s.chk', true); A.eq('d.after', '?journal=hyperliquid'); A.eq('d.afterLt', false);
    for (const k of ['home', 'home390']) { A.eq(k + '.nav', ['전체', 'Hyperliquid', '미국 주식', '국내 주식']); A.eq(k + '.cards', ['hyperliquid', 'us', 'namuh']); A.eq(k + '.dbg', false); A.has(k + '.total', '−₩70,000'); A.eq(k + '.over', false); }
    for (const k of ['homeShow', 'homeOff']) { A.eq(k + '.nav', ['전체', 'Hyperliquid', '미국 주식', '국내 주식', 'Lighter']); A.eq(k + '.cards', ['hyperliquid', 'us', 'namuh', 'lighter']); A.eq(k + '.dbg', true); A.has(k + '.total', '−₩210,000'); }
    A.eq('f.other', ['lighter', 'bybit']); A.eq('f.chk', null); A.eq('f.poolLighterRow', true); A.eq('f.pool.lighter', true);
  } },
  t183: { check(A, o) {
    A.eq('errors', []); A.eq('w1440.ver', ['v210', 'v210-slim']);
    for (const W of ['w1440', 'w390']) {
      A.eq(W + '.acct', 10000); A.eq(W + '.d.shown', true); A.eq(W + '.d.den', 16000); A.eq(W + '.d.amount', 350); A.eq(W + '.d.used', 2.188); A.eq(W + '.d.hlOnly', 2); A.eq(W + '.d.excl', 1);
      A.eq(W + '.d.accts', ['HL:200:2:hl', 'US:100:1:digest', 'NAMUH:70000:1:open']); A.eq(W + '.d.rows', ['HL:BTC:200', 'HL:ETH:x', '미국:AAPL:100', '국내:삼성전자:50']) /* v194: HL→미국→국내, 그룹 안 위험 큰 순·스탑 없음 뒤 */;
      A.eq(W + '.d.big', '2.19% / 6%'); A.eq(W + '.d.amt', '합산 위험(USDC 환산) 350.00 USDC') /* v188: 계좌 원래 통화(USDC) · 원화 계좌가 섞여 환산 표시 */; A.has(W + '.d.hl', 'HL만: 2.00%'); A.eq(W + '.d.tick', '주의선 5%'); A.eq(W + '.d.badges', ['HL', 'HL', '미국', '국내']); A.eq(W + '.d.st.err', '');
      A.has(W + '.basis', '1R 합산 기준과 같은 HL + 미국 + 국내 계좌 합 16,000.00 USDC (₩22,400,000) = Hyperliquid 10,000.00 USDC + 미국 주식 $5,000.00'); A.has(W + '.basis', '환율 1400.00원'); A.has(W + '.basis', '전부 스탑 시 6% 이내(주의선 5%)');
      A.eq(W + '.old', false); A.eq(W + '.vis', true); A.eq(W + '.open', { used: 2.188, combined: true, excl: 1 });
      A.eq(W + '.heat', { mode: 'hl', amount: 200, excl: 1, n: 2, rows: ['ETH:null:none', 'BTC:200:hl'] }); A.eq(W + '.over', false); A.eq(W + '.doc', false);
    }
    for (const k of ['off', 'pooloff', 'nodigest']) { A.eq(k + '.d.shown', false); A.eq(k + '.old', true); A.eq(k + '.oldBasis', true); A.eq(k + '.open', { used: 2, combined: false, excl: 1 }); A.eq(k + '.over', false); }
    A.eq('off.d.on', false); A.eq('off.heat', null); A.eq('pooloff.d.reason', 'off'); A.eq('nodigest.heat.amount', 200);
    for (const k of ['us', 'us390']) { A.eq(k + '.d.shown', true); A.eq(k + '.vis', true); A.eq(k + '.d.den', 16000); A.eq(k + '.d.amount', 250); A.eq(k + '.d.big', '1.56% / 6%'); A.eq(k + '.d.accts', ['HL:200:2:digest', 'US:0:0:journal', 'NAMUH:70000:1:open']);
      A.eq(k + '.d.rows', ['HL:BTC:200', 'HL:ETH:x', '국내:삼성전자:50']); A.has(k + '.d.hl', 'HL만: 2.00%'); A.eq(k + '.open.combined', true); A.eq(k + '.over', false); A.eq(k + '.doc', false); }
  } },
  t184: { check(A, o) {
    A.eq('errors', []);
    for (const k of ['app', 'cloud', 'server']) { A.eq(k + '.stop', false); A.eq(k + '.viol', null); A.eq(k + '.proc', { A: '미평가', B: '미평가' }); }
    A.eq('app.src', 'app'); A.eq('cloud.src', 'cloud'); A.eq('server.src', 'app'); // v184: 서버가 아는 새 출발을 이 기기 설정으로 받아들임
    for (const k of ['none', 'none390', 'cloudOff', 'bare', 'old']) { A.eq(k + '.stop', true); A.eq(k + '.month', true); A.eq(k + '.viol', '2'); A.eq(k + '.proc', { A: '규칙 위반', B: '규칙 위반' }); A.eq(k + '.over', false); }
    A.has('none.hint', '이 기기 일지엔 새 출발 기록 없음'); A.has('none.hint', '서버 기준 새 출발'); A.has('none390.hint', '이 기기 일지엔 새 출발 기록 없음');
    A.has('bare.hint', '어디에도 새 출발 기록이 없어요'); A.has('bare.hint', '서버는 새 출발 모름'); A.has('old.hint', '(이 기기) 이후에 시작한 중단만 표시'); A.eq('cloudOff.hint', null);
  } },
  t182: { check(A, o) {
    A.eq('errors', []);
    A.eq('old.proc.A', '미평가'); A.eq('old.stopBanner', false);
    A.eq('off.proc.A', '규칙 위반'); A.eq('off.stopBanner', true);
    A.eq('nofresh.proc', { A: '규칙 위반', B: '규칙 위반', N: '미평가' }); A.eq('nofresh.stopBanner', true);
  } },
  t185: { check(A, o) {
    A.eq('errors', []);
    for (const k of ['digest', 'digest390', 'server', 'cloud']) {
      A.eq(k + '.stop', false); A.eq(k + '.ep', 'ep2bbb'); A.eq(k + '.carry', ['C']); A.eq(k + '.active', ['C', 'E', 'R']); A.eq(k + '.arc', ['A', 'B']);
      A.eq(k + '.review', 1); A.eq(k + '.queue', '복기를 기다리는 거래 1건'); A.eq(k + '.dgReview', 1); A.eq(k + '.dgMonth', 10); A.eq(k + '.head', 'Performance · 새 출발 이후'); A.eq(k + '.over', false);
      if (!(o[k].ledgerMin >= o[k].cut)) A.eq(k + '.ledgerMin', '≥ cut'); A.has(k + '.note', '받아 이 기기에 반영');
      A.eq(k + '.sweep', { rec: ['C', 'E', 'R'], cal: { usd: 10, ids: ['E'] }, ana: { trades: ['E'], ledger: 10 }, lim: [0, 10, 10], v99: ['C', 'E', 'R'] }) /* 전수 점검: 거래 기록·캘린더·분석·손실 한도(하루/주/월)·연속 손실(v99) = 새 출발 이후 */;
    }
    A.eq('digest.adopt', 'digest'); A.eq('server.adopt', 'server'); A.eq('cloud.adopt', 'cloud');
    for (const k of ['none', 'off', 'offF']) A.eq(k + '.sweep', { rec: ['A', 'B', 'C', 'E', 'R'], cal: { usd: 0, ids: ['A', 'B', 'E'] }, ana: { trades: ['A', 'B', 'E'], ledger: 0 }, lim: [0, 0, 0], v99: ['A', 'B', 'C', 'E', 'R'] });
    for (const k of ['none', 'off', 'offF']) { A.eq(k + '.stop', true); A.eq(k + '.ep', null); A.eq(k + '.review', 3); A.eq(k + '.arc', []); A.eq(k + '.head', 'Performance · 전체 기간'); }
    A.eq('merge', { r1: 'ep1aaa', r2: 'ep1aaa', r3: 'ep2bbb', r4: ['C'], r4a: false, dfresh: 'ep2bbb' });
    A.eq('mobile.comment', 'PC 글'); A.eq('mobile.limD', 2.5); A.eq('pc.comment', '모바일 글'); A.eq('pc.limD', 3);
    for (const k of ['mobile', 'pc']) { A.eq(k + '.newConf', 0); A.eq(k + '.lostKinds', ['field', 'setting']); A.eq(k + '.open', 0); A.eq(k + '.after', 0); A.eq(k + '.restored', 'PC 값'); A.eq(k + '.backup', 2); A.has(k + '.badge', '충돌 0건'); }
    for (const k of ['pos', 'pos390']) {
      A.eq(k + '.tileN', '2건'); A.has(k + '.tileSmall', 'HL 실제 포지션'); A.has(k + '.tileSmall', '일지에만 열림 1건'); A.eq(k + '.count', '2'); A.eq(k + '.mrnaHidden', true);
      A.has(k + '.note', 'HL에만 있는 포지션 1'); A.has(k + '.note', 'xyz:MRNA'); A.eq(k + '.src', 'hl'); A.eq(k + '.stale', ['C']); A.eq(k + '.hlOnly', ['xyz:SNDK']);
      A.eq(k + '.dgN', 2); A.eq(k + '.dgOpen', ['xyz:SNDK', 'xyz:RKLB']); A.eq(k + '.dgSrc', 'hl'); A.eq(k + '.dex', ['io', 'xyz']);
      A.eq(k + '.v123Card', false); A.eq(k + '.set', { v123Set: false, v184Set: true, role: true }); A.eq(k + '.mag', false); A.eq(k + '.over', false);
      A.eq(k + '.view.a', { hist: false, compare: false, stats: true, cost: true, curve: true }); A.eq(k + '.view.w', { v63: true, grp: false, brk: false, pnl: true, write: true, calc: true }); A.eq(k + '.view.back', true);
    }
    A.eq('posOff.src', 'journal'); A.eq('posOff.dgOpen', ['xyz:MRNA', 'xyz:RKLB']); A.eq('posOff.v123Card', true); A.eq('posOff.view.a.hist', true); A.eq('posOff.view.w.v63', true); A.eq('posOff.view.w.grp', true);
  } },
  /* v184: 전체 화면·요약이 새 출발 이후만 — HL 카드 이번 달·원화 합계 이번 달, 옛 새 출발 요약 안 고름, 앱은 받지 않은 새 출발 이름으로 옛 숫자 안 올림 */
  t186: { check(A, o) {
    A.eq('errors', []);
    for (const k of ['home', 'home390', 'pick']) { A.eq(k + '.m', -120); A.eq(k + '.w', -20); A.eq(k + '.t', -20); A.has(k + '.meta', '새 출발 10/20 이후'); A.has(k + '.monthCell', '−12.00%') /* v195-home: 음수 % '−' */; A.eq(k + '.totMonth', '−₩168,000'); A.eq(k + '.over', false); }
    A.eq('off.m', -3120); A.eq('off.totMonth', '−₩4,368,000');
    A.eq('pick.pick', { old: { src: '이 기기', m: -120 }, same: { src: '클라우드', m: -127 } });
    A.eq('app', { had: false, r1: 'v184wait', n1: 0, adopted: 'eNewQA', r2: 'put', putFresh: 'eNewQA', hold: 1 });
  } },
  /* v184 성능 예산(느슨): 거래 850건 폰 화면 renderAll 중앙값 < 3000ms · 거래 기록 탭 < 4000ms */
  t187: { check(A, o) {
    A.eq('errors', []);
    for (const k of ['on', 'off']) { A.eq(k + '.n', 850); if (!(o[k] && o[k].render < 3000)) A.eq(k + '.render', '< 3000ms'); if (!(o[k] && o[k].tab < 4000)) A.eq(k + '.tab', '< 4000ms'); }
  } },
  /* v185: 국내 주식 '수집 계좌 바꾸기' — 옛 계좌 2일 + 새 계좌 → 버튼 → 새 계좌만 계산 · 메모 보존 · 옛 기기 state 와 병합해도 안 막힘 · 미국 일지 불변 */
  t188: { check(A, o) {
    A.eq('errors', []);
    for (const W of ['w1440', 'w390']) {
      A.eq(W + '.ver', ['v210', 'v210-slim']); A.eq(W + '.on', true); A.has(W + '.s1', '반영 완료');
      A.eq(W + '.old.acct', 'aaaaaaaaaaaaaaaa'); A.eq(W + '.old.pnl', 3000); A.eq(W + '.old.active', ['a:005930:day', 'a:005930:day']);
      A.has(W + '.s2', '다른 나무증권 계좌'); A.eq(W + '.need', true);
      A.eq(W + '.box1.box', true); A.eq(W + '.box1.btn', true); A.eq(W + '.box1.inPanel', true); A.has(W + '.box1.text', '보관함'); A.has(W + '.box1.text', '메모'); A.eq(W + '.box1.over', false);
      A.eq(W + '.after.acct', 'bbbbbbbbbbbbbbbb'); A.eq(W + '.after.kw', null); A.eq(W + '.after.gen.gen', 1); A.eq(W + '.after.gen.from', 'aaaaaaaaaaaaaaaa'); A.eq(W + '.after.gen.account', 'bbbbbbbbbbbbbbbb');
      A.eq(W + '.after.active', ['b:000660:day', 'b:035720:holding']); A.eq(W + '.after.retiredA', 2); A.eq(W + '.after.rebound', 2);
      A.eq(W + '.after.memo', 'retired'); A.eq(W + '.after.memoReb', true); A.eq(W + '.after.pnl', 5000); A.eq(W + '.after.pnlCalc', 5000); A.eq(W + '.after.days', ['2026-10-30']);
      A.eq(W + '.last.moved', 2); A.eq(W + '.last.result', '새 계좌로 가져왔어요'); A.has(W + '.s3', '반영 완료'); A.eq(W + '.box2.btn', false); A.eq(W + '.box2.over', false);
    }
    for (const k of ['ms_new_old', 'ms_old_new', 'v110_m_old', 'v110_m_new', 'v110_base']) for (const x of ['', '.apply']) {
      const p = 'w1440.merge.' + k + x; A.eq(p + '.acct', 'bbbbbbbbbbbbbbbb'); A.eq(p + '.activeA', 0); A.eq(p + '.activeB', 2); A.eq(p + '.memo', true); A.eq(p + '.gen', 1); A.eq(p + '.gacct', 'bbbbbbbbbbbbbbbb'); A.eq(p + '.kw', null); }
    A.eq('w1440.merge.noGen', 'blocked');
    A.has('w1440.s4', '최신 상태'); A.eq('w1440.again.pnl', 5000); A.eq('w1440.again.rebound', 2); A.eq('w1440.dbg.st.err', '');
    A.eq('off.on', false); A.has('off.s2', '다른 나무증권 계좌'); A.eq('off.box.box', false); A.eq('off.st.acct', 'aaaaaaaaaaaaaaaa'); A.eq('off.st.pnl', 3000);
    A.eq('us.on', false); A.eq('us.kj.acct', 'cccccccccccccccc'); A.has('us.kj.apply', '다른 키움 계좌'); A.has('us.kj.merge', '병합할 수 없'); A.eq('us.kj.box', false);
  } },
  /* v186: HL 클라우드 저장 '저장 중' 고착 — 새 출발+보관 1013건 업로드 · 단계 상한 해제 · [지금 올리기] 피드백·고착 끊고 다시 · v114 가 V186 실행 안 자름 · CSP 인라인 onsubmit 없음 */
  t189: { skipGeneric: ['err'], check(A) {
    A.eq('errors', []); A.eq('csp', []); A.eq('ver.app', 'v210'); A.eq('ver.v186', true);
    A.eq('s0.r', 'pushed'); A.eq('c0.n', 1040); A.eq('fresh.ok', true); A.eq('fresh.n', 27); A.eq('fresh.arc', 1013);
    A.eq('A.r', 'pushed'); A.eq('A.busy', false); A.eq('A.cloud.n', 27); A.eq('A.cloud.arc', 1013); A.eq('A.pushEp', null);
    A.eq('B.res.r', false); A.has('B.res.err', '클라우드에 올리기'); A.has('B.res.err', '응답 없음'); A.ok('B.res.timeout');
    A.ok('B.res.free'); A.has('B.res.v110err', '응답 없음');
    A.eq('B2.busy0', true); A.eq('B2.stage', '클라우드에 올리기'); A.eq('B2.busy1', false); A.eq('B2.r', false); A.has('B2.killed', '멈춘 동기화'); A.eq('B2.big', 215000);
    A.eq('C.r1', 'busy'); A.has('C.msg1', '초째'); A.has('C.toast1', '저장 중'); A.has('C.msg1b', '올리지 못했어요'); A.eq('C.busyAfter', false);
    A.eq('C.stuck.before.btn', true); A.ok('C.stuck.before.pend'); A.eq('C.stuck.r', 'pushed'); A.has('C.stuck.msg', '올렸어요'); A.eq('C.stuck.kind', 'ok'); A.has('C.stuck.toast', '올렸어요');
    A.eq('C.stuck.busy', false); A.eq('C.stuck.pushEp', null); A.eq('C.stuck.kill', 1);
    A.eq('O.on', false); A.eq('O.busy', true); A.eq('O.st', 'saving');
    A.eq('D.has', true); A.eq('D.inline', false); A.eq('D.sameUrl', true);
  } },
  /* v187: 화면 복귀 감시가 진행 중 올리기를 안 끊음 · 새 출발 보관함을 Storage(PNG)로 분리하고 본 저장본엔 참조 · 폰 받기·지난 기록·새 출발 취소·구버전 병합 안전 */
  /* v188: 미국 주식 일지 하루 = UTC 날짜(KST 09:00 경계) — 오늘·원장·한도·캘린더·복기 문구·중단 해제 09:00 KST·요약 tz·전체 탭 새 출발 KST 날짜 · ?v188=0 예전 */
  t191: { env: { QA_NOW: '2026-12-30T13:40:00+09:00' }, check(A) {
    A.eq('errors', []);
    A.eq('us.ver', ['v210', 'v210-slim']); A.eq('us.today', '2026-12-30'); A.eq('us.v12', '2026-12-30'); A.eq('us.on', true);
    A.eq('us.fills', { REG: { date: '2026-12-29', d0: null }, B859: { date: '2026-12-29', d0: null }, B900: { date: '2026-12-30', d0: '2026-12-29' }, AH: { date: '2026-12-30', d0: '2026-12-29' }, DAY: { date: '2026-12-30', d0: '2026-12-29' } });
    A.eq('us.cal', { '2026-12-29': 15, '2026-12-30': -9 }); A.eq('us.limDay', -9); A.eq('us.limWeek', 6);
    A.eq('us.scope', 'UTC 날짜 · 한국시간 12/29 09:00 ~ 12/30 09:00'); A.eq('us.digest', { tz: 'UTC', today: '2026-12-30', days: { '2026-12-29': 15, '2026-12-30': -9 } }); A.eq('us.stopsK', '2026-12-30');
    A.eq('us.stop', { until: 1798675200000 /* 12/31 00:00 UTC = 09:00 KST */, srv: 1798664400000 /* 12/30 21:00 UTC = 16:00 ET */, text: '12/31(목) 09:00 KST' }); A.has('us.banner', '~ 12/31(목) 09:00 KST까지'); A.eq('us.dbg', { ver: 'v210', on: true, today: '2026-12-30', et: '2026-12-29' });
    A.eq('us390.today', '2026-12-30'); A.has('us390.banner', '12/31(목) 09:00 KST');
    A.eq('off.today', '2026-12-29'); A.eq('off.on', false); A.eq('off.cal', { '2026-12-29': 6 }); A.eq('off.limDay', 6); A.eq('off.fills.AH', { date: '2026-12-29', d0: null }); A.eq('off.fills.DAY', { date: '2026-12-29', d0: null });
    A.eq('off.stop', { until: 1798664400000, srv: null, text: '12/31(목) 06:00 KST · 미국 12/30 16:00 ET' }); A.has('off.banner', '06:00 KST'); A.eq('off.digest.tz', 'America/New_York'); A.eq('off.digest.today', '2026-12-29');
    A.eq('hl.today', '2026-12-30'); A.eq('hl.on', false); A.has('hl.other', '12/31(목) 09:00 KST');
    A.has('home.hl', '새 출발 12/22 이후'); A.has('home.us', '오늘 12-30'); A.eq('home.ver', 'v195-home');
  } },
  t194: { env: { QA_NOW: '2026-12-30T15:10:00+09:00' }, check(A) {
    A.eq('errors', []); A.eq('csp', []);
    A.eq('A.filled', true); A.eq('A.ver', ['v210', 'v210-slim']); A.has('A.kwc', '반영 완료'); A.eq('A.stop0', 77200); A.eq('A.src', 'kiwoom'); A.eq('A.ir', 50000);
    A.eq('A.v169', { px: 77200, orderId: '0000000010', healed: false }); A.eq('A.dbg.stops', [['123450', '매도', '0000000010', '77200', '미체결', '100']]);
    A.eq('A.dbg.hold.state', '채워짐'); A.eq('A.dbg.hold.cands', [['0000000010', true, 'OK']]); A.has('A.dbg.day.state', '스톱 후보 없음');
    A.eq('A.heal', true); A.eq('A.after.stop0', 77200); A.eq('A.after.v169.healed', true); A.eq('A.after.dbg.heal.heal', 1);
    A.eq('A.user.stop0', null); A.has('A.user.dbg.hold.state', '사용자가 바꿈'); A.eq('A.user.dbg.heal.heal', 1);
    A.eq('A.manual.stop0', 76000); A.eq('A.manual.src', 'manual'); A.has('A.manual.dbg.hold.state', '안 덮음');
    A.eq('B188.filled', false); A.eq('B188.stop0', null); A.has('B188.dbg.hold.state', '주문번호 규칙');
    A.eq('B190.filled', true); A.eq('B190.stop0', 77200); A.eq('B190.v169.orderId', '0000000003'); A.eq('B190.ir', 50000); A.ok('B190.dbg.heal.relax');
    A.eq('D.first', true); A.eq('D.s1.stop0', null); A.eq('D.s1.dbg.stops', []); A.eq('D.filled', true); A.eq('D.stop0', 77200); A.eq('D.v169.orderId', '0000000010');
  } },
  t192: { env: { QA_NOW: '2026-12-30T14:05:00+09:00' }, check(A) {
    A.eq('errors', []);
    for (const k of ['nh1440', 'nh390']) { A.eq(k + '.ver', ['v210', 'v210-slim']); A.eq(k + '.kind', 'holding'); A.eq(k + '.stop0', 77200); A.eq(k + '.stop', 77200); A.eq(k + '.ir', 50000); A.eq(k + '.src', 'kiwoom');
      A.eq(k + '.v169', { px: 77200, orderId: '0000001002' }); A.eq(k + '.heat', [{ n: '삼현', stop: 77200, loss: 50000, excl: false }]);
      A.eq(k + '.digest0', { amount: 50000, stop: 77200 }) /* 손절 채운 즉시 요약 저장(30초 제한 무관) */; A.eq(k + '.digestHeat', { amount: 50000, stop: 77200 }); }
    A.eq('before.stop0', null); A.eq('before.find', null); A.eq('manual.r', { stop0: 76000, src: 'manual' });
    A.eq('card.on', true); A.eq('card.mm.n', 3); A.eq('card.over', false);
    A.has('card.akam', '스탑 $116.2'); A.has('card.akam', '−$114.00') /* v200 ②④: 계좌 % 크게 + 원래 통화 작게 */;
    A.has('card.sndk', '스탑 88.25 USDC'); A.has('card.sndk', '0.00 USDC'); A.has('card.own', '스탑 ₩77,200') ; A.has('card.own', '−₩50,000');
    A.has('card.hl', 'HL 계좌 10,279.50 USDC'); A.eq('card.accts', 'HL 0.00% 0.00 USDC 1개 미국 −0.39% −$114.00 1개 국내 −0.12% −₩50,000 1개') /* v200 ④ R(계좌 %) 크게 · ⑨ 'HH:MM 기준' → 상태 점 */; A.eq('card.amt', '합산 위험(원화 환산) ₩209,600');
    A.has('card.basis', 'Hyperliquid 10,279.50 USDC'); A.has('card.basis', '미국 주식 $5,000.00');
  } },
  t190: { skipGeneric: ['err'], check(A) {
    A.eq('errors', []); A.eq('csp', []); A.eq('ver.app', 'v210'); A.eq('ver.on', true); A.eq('bad', []);
    A.eq('s0.r', 'pushed'); A.eq('c0.n', 1040); A.eq('o1.n', 1040); A.eq('fresh.ok', true); A.eq('fresh.n', 27); A.eq('fresh.arc', 1013);
    A.eq('before.r', 'pushed'); A.eq('before.cas.arc', 1013); A.eq('before.cas.ref', null); A.eq('o2.n', 27); A.eq('o2.arc', 1013);
    A.eq('after.r', 'pushed'); A.eq('after.cas.n', 27); A.eq('after.cas.arc', null); A.eq('after.cas.ref.n', 1013); A.eq('after.post', 1); A.eq('after.small', true); A.eq('after.faster', true);
    A.eq('after.cloud.arc', null); A.eq('after.dbg.lastPush.slim', true); A.eq('after.dbg.size.confirmed', true); A.ok('after.dbg.v186.prep.up');
    A.eq('png.ct', 'image/png'); A.eq('png.ok', true); A.eq('png.arcN', 1013); A.eq('png.ep', true); A.eq('png.sha', true); A.has('png.key', 'UID/archive/');
    A.eq('o3.arc', 1013); A.eq('o4.r', 'pushed'); A.eq('o4.arc', 1013); A.eq('o4.cloud.arc', 1013);
    A.eq('p7.arc', 1013); A.eq('p8.r', 'pushed'); A.eq('p8.cloud.arc', null); A.eq('p8.cloud.ref.n', 1013); A.eq('p8.post', 0); A.eq('p8.prep.have', true);
    A.eq('m1.n', 27); A.eq('m1.arc', 1013); A.eq('m1.err', ''); A.eq('m1.w.lastIn.src', 'storage');
    A.eq('view.ok', true); A.eq('view.mode', 'arc'); A.eq('view.n', 1013); A.eq('view.after', 27); A.eq('view.arc', 1013);
    A.eq('q1.n', 27); A.eq('q1.cloud.ref.n', 1013); A.eq('q2.arc', 1013); A.eq('q2.heal.last.got', true); A.eq('q2.heal.key', false); A.eq('q2.cloud.ref.n', 1013);
    A.eq('f1.r', 'pushed'); A.eq('f1.cloud.arc', 1013); A.has('f1.err', '400'); A.eq('f2.r', 'pushed'); A.eq('f2.cloud.arc', null); A.eq('f2.cloud.ref.n', 1013);
    A.eq('m2.arc', 1013); A.eq('m2.get', 1); A.eq('m2.qa', 1);
    A.eq('vis.r', 'pushed'); A.eq('vis.stage', '클라우드에 올리기'); A.eq('vis.visAbort', 0); A.ok('vis.keep');
    A.eq('visOff.r', false); A.eq('visOff.visAbort', 1); A.has('visOff.err', '화면 복귀'); A.eq('visOff.stuckKeep', false); A.eq('visOff.upKeep', true); A.eq('visOff.headKeep', false);
    A.eq('undo.ok', true); A.eq('undo.n', 1040); A.eq('u1.r', 'pushed'); A.eq('u1.cloud.n', 1040); A.eq('u1.cloud.arc', null); A.eq('u1.cloud.ref', null); A.eq('u2.n', 1040); A.eq('u2.arc', null);
  } },
  /* v189: 국내(나무) 거래 상세 차트 — chart-viewer Worker 1차 · CNBC 백업(코스피·20분 지연, −20분 보정) · 코스닥 소스 없음 · 유량(직렬·1.1초·상세당 3건·60초·IndexedDB) */
  t193: { env: { QA_NOW: '2026-12-30T14:00:00+09:00' }, check(A, o) {
    A.eq('errors', []);
    for (const W of ['ok1440', 'ok390']) {
      A.eq(W + '.ver', ['v210', 'v210-slim']); A.eq(W + '.on', { v164: true, v165: true, v189: true }); A.has(W + '.pull', '반영 완료');
      A.eq(W + '.d1.w', 1); A.eq(W + '.d1.u', ['/api/kr/bars?code=005930&tf=1m&src=journal']); A.eq(W + '.d1.cred', ['include']); A.eq(W + '.d1.c', 0);
      A.eq(W + '.d1.g.svg', true); A.has(W + '.d1.g.src', '실시간'); A.has(W + '.d1.g.src', '추정'); A.eq(W + '.d1.g.mk', 2); A.ok(W + '.d1.g.bodies');
      if (o[W].d1.g.gapRatio > 1.5) A.fail(W + ' 봉 사이 빈 칸 ' + o[W].d1.g.gapRatio);
      A.eq(W + '.dbg.src', 'worker'); A.eq(W + '.dbg.mask', '000000000000000000111111111111100000000000000000'); A.eq(W + '.dbg.mode', 'i');
      A.eq(W + '.dbg.marks', [['entry', '12-29T10:30', 70900, 'bar'], ['exit', '12-29T13:15', 72550, 'bar']]); A.eq(W + '.dbg.inBar', [true, true]); A.eq(W + '.dbg.xh', [true, true]); A.eq(W + '.dbg.kw', 0);
      A.eq(W + '.csp', []); A.eq(W + '.over', false);
    }
    A.eq('ok390.dlgOver', false);
    A.eq('ok1440.again', { w: 0, c: 0, svg: true });
    /* 여러 날(사용자 승인 15:17): 1시간봉 7거래일 빈칸 없음 · 5분봉 12/24 13:00 → 12/29 11:00(성탄 휴장·주말 끼움) 봉 간격 모두 5분 */
    A.eq('ok1440.multi.h1', { svg: true, gap: true, days: true, mode: 'i', date: true, g: 1, n: 7 }); A.eq('ok1440.multi.m5', { n: 133, gaps: 0, days: ['2026-12-24', '2026-12-28', '2026-12-29'] });
    A.eq('ok1440.hy.w', 1); A.eq('ok1440.hy.u', ['/api/kr/bars?code=000660&tf=15m&src=journal']); A.eq('ok1440.hy.minIv', 900000); A.eq('ok1440.hy.iv', '15m'); A.eq('ok1440.hy.g.dis', ['1m', '5m']); A.eq('ok1440.hy.g.svg', true);
    A.eq('ok1440.flow.w', 3); A.eq('ok1440.flow.max', 1); A.eq('ok1440.flow.budget', true); if (!(o.ok1440.flow.minGap >= 1100)) A.fail('flow.minGap ' + o.ok1440.flow.minGap + ' < 1100');
    A.eq('ok1440.today', [{ w: 0, n: 60 }, { w: 0, n: 60 }, { w: 1, n: 60 }]);
    A.eq('ok1440.reload', { w: 0, c: 0, svg: true, idb: true });
    A.eq('cors.ss.w', 1); A.eq('cors.ss.c', ['005930-KR/1M']); A.eq('cors.ss.g.svg', true); A.has('cors.ss.g.src', '20분 지연 · 코스피만'); A.has('cors.ss.g.src', '차트 뷰어에 한 번 로그인하면 실시간 차트');
    A.eq('cors.ss.g.link', 'https://chart-viewer.stopfirst-cv.workers.dev/');
    A.eq('cors.shift', { tf: '1m', n: 295, at0900: true, pre: 0 }); A.eq('cors.dbg.src', 'cnbc'); A.eq('cors.dbg.wOff', true); A.eq('cors.dbg.marks', ['bar', 'bar']);
    A.eq('cors.ec.w', 0); A.eq('cors.ec.c', 0); A.eq('cors.ec.why', 'kosdaq'); A.eq('cors.ec.g.svg', false); A.has('cors.ec.g.src', '차트 소스 없음'); A.has('cors.ec.g.msg', '차트 소스 없음');
    A.eq('cors.al.w', 0); A.eq('cors.al.c', 1); A.eq('cors.al.why', 'nosym'); A.has('cors.al.g.src', '차트 소스 없음'); A.eq('cors.csp', []);
    for (const m of ['302', '403', '429', '500']) A.eq('modes.' + m, { w: 1, cred: ['include/manual'], c: 1, src: 'cnbc', svg: true, wOff: true });
    A.eq('off', { on: { v164: false, v189: false }, w: 0, c: 0, box: false, ver: 'v210' });
    A.eq('us.v164', true); A.eq('us.v189', false);
  } },
  /* v191 전체 탭 열린 포지션 줄: 단위 · 현재 스탑(원래 통화) · '+N개 더' · 하위호환 · 390px 한 줄 */
  /* v192: 국내 스톱 보존 — 낮 회차 스톱 → 장후 회차 사라짐 · 최초 손절 유지 · 현재 스탑은 살아 있는 스톱만('스탑 없음(만료)') · 1.1.5 만료 행 · 번호 작음 · ?v192=0 · 자동 스냅샷 복구 · 20:05 · 손 값 · 다음 날 */
  t196: { env: { QA_NOW: '2026-12-30T14:03:00+09:00' }, check(A) {
    A.eq('errors', []); A.eq('csp', []);
    A.eq('fix.day', [['0000000010', '미체결', '100', true]]); A.eq('fix.gone', 0); A.eq('fix.kept', [['0000000010', '취소', '0', false, true]]);
    A.eq('A.filled', true); A.eq('A.d.ver', ['v210', 'v210-slim']); A.eq('A.d.stop0', 77200); A.eq('A.d.stop', 77200); A.eq('A.d.ir', 50000); A.eq('A.d.stops', [['0000000010', '미체결', '100', true, false, null]]);
    A.eq('A.d.row', { stop: 77200, src: 'journal', excl: false, exp: false, chip: '일지 손절' }); A.eq('A.d.open', { st: 77200, sx: 0 });
    A.eq('A.cleared', true); A.eq('A.e.stop0', 77200); A.eq('A.e.src', 'kiwoom'); A.eq('A.e.ir', 50000); A.eq('A.e.stop', null); A.eq('A.e.lastStop', 'v192-exp'); A.eq('A.e.exp', { px: 77200, orderId: '0000000010' });
    A.eq('A.e.stops', [['0000000010', '만료', '0', false, true, 'sync']]); A.eq('A.e.n.carry', 1); A.eq('A.e.n.exp', 1);
    A.eq('A.e.row', { stop: null, src: 'none', excl: true, exp: true, chip: '스탑 없음(만료) · 합계 제외' }); A.eq('A.e.heat', [{ n: '삼현', stop: null, excl: true, exp: true }]); A.eq('A.e.open', { st: null, sx: 1 });
    A.eq('A.merge', [['0000000010', '만료']]);
    for (const h of ['home1440', 'home390']) { A.eq(h + '.ver', 'v195-home'); A.eq(h + '.rows', ['삼현 · 롱 100주스탑 없음(만료)']); A.eq(h + '.no', ['스탑 없음(만료)']); A.eq(h + '.over', false); }
    A.eq('B.filled', true); A.eq('B.e.stop0', 77200); A.eq('B.e.ir', 50000); A.eq('B.e.stop', null); A.eq('B.e.exp', { px: 77200, orderId: '0000000010' }); A.eq('B.e.stops', [['0000000010', '취소', '0', false, true, null]]); A.eq('B.e.open', { st: null, sx: 1 });
    A.eq('C.filled', true); A.eq('C.e.stop0', 77200); A.eq('C.e.v169', '0000000003'); A.eq('C.e.ir', 50000); A.ok('C.e.n.relax'); A.eq('C.e.stop', null);
    A.eq('D.filled', true); A.eq('D.e', { on: false, stop0: 77200, stop: 77200, stops: 0 }) /* 예전(v191): 스톱 행 사라짐 · 현재 스탑 그대로 */;
    A.eq('E.filled', true); A.eq('E.snap', 1); A.eq('E.lost', 0); A.eq('E.got', 1); A.eq('E.filled2', true); A.eq('E.e.stop0', 77200); A.eq('E.e.stop', null); A.eq('E.e.stops', [['0000000010', '만료', '0', false, true, 'snap']]); A.eq('E.e.rec', { found: 1, err: null });
    A.eq('F.filled', true); A.eq('F.late', true); A.eq('F.lateE.stop', null); A.eq('F.lateE.lastStop', 'v192-exp'); A.eq('F.lateE.stops', [['0000000010', '미체결', '100', false, false, null]]);
    A.eq('F.manual.stop', 76500); A.eq('F.manual.lastStop', 'manual'); A.eq('F.manual.row.excl', false);
    A.eq('F.next', true); A.eq('F.nextE.stop0', 77200); A.eq('F.nextE.stop', 77500); A.eq('F.nextE.lastStop', 'v192-live'); A.eq('F.nextE.exp', null); A.eq('F.nextE.open', { st: 77500, sx: 0 });
    A.eq('F.nextE.stops', [['0000000010', '만료', '0', false, true, 'sync'], ['0000000021', '미체결', '100', true, false, null]]);
  } },
  /* v193: 국내 체결 시각(수집기 1.1.6 관측 창 > 추정, 직접 고치기) · 손익비 상자 시작 = 진입 마크 · 상자 호가 단위(KRX 2023 · 미국 $0.01 · HL 그대로) */
  t197: { env: { QA_NOW: '2026-12-30T16:00:00+09:00' }, check(A, o) {
    A.eq('errors', []); A.eq('csp', []);
    A.eq('fix', [['2026-12-30T10:40:37+09:00', '2026-12-30T10:41:38+09:00', '2026-12-30T10:41:38+09:00', 'collector_poll']]);
    for (const W of ['A1440', 'A390']) {
      A.eq(W + '.d.ver', ['v210', 'v210-slim']); A.eq(W + '.d.marks', [['entry', '2026-12-30 10:41', 72700, 'seen', '1분 이내 관측']]); A.eq(W + '.inBar', ['10:41', true]);
      A.has(W + '.cap.tm', '진입 ₩72,700×100 10:41'); if (String((o[W].cap || {}).tm || '').includes('1분 이내 관측')) A.fail(W + ' v198: ok 관측 표시는 숨김'); if (/추정/.test(o[W].cap.src || '')) A.fail(W + ' 소스 줄에 추정 문구 남음'); A.eq(W + '.over', false);
    }
    A.eq('B.d0.marks', [['entry', '2026-12-30 10:14', 72700, 'bar', '추정']]); A.has('B.cap0.tm', '10:14 추정'); A.has('B.cap0.tm', '눌러서 고칠 수 있어요');
    A.eq('B.box0', [['rrA', '09:46', '10:14', true], ['rrFar', '09:46', '09:46', false], ['rrFree', '09:46', '09:46', false]]);
    for (const g of ['geo0', 'geo1']) { const G = o.B[g]; if (!G || !G.boxes.length || Math.abs(G.boxes[0].x - G.markX) > 0.6) A.fail('B.' + g + ' 상자 시작 x ≠ 진입 마크 x ' + JSON.stringify(G)); if (G && G.boxes.slice(1).some(b => Math.abs(b.x - G.markX) < 3)) A.fail('B.' + g + ' 먼·끈 상자도 옮겨짐'); }
    A.eq('B.d1.marks', [['entry', '2026-12-30 10:41', 72700, 'manual', '직접 입력']]); A.has('B.cap1.tm', '10:41 직접 입력'); A.eq('B.saved', [['2026-12-30:123450:0000000005', '10:41']]);
    A.eq('B.box1', [['rrA', '10:41', true], ['rrFar', '09:46', false], ['rrFree', '09:46', false]]);
    A.eq('B.handle', true); A.eq('B.after.int', true); A.eq('B.mid.sl', o.B.after.sl); A.eq('B.mid.label', o.B.after.label);
    if (!(o.B.after.sl < 72300 && o.B.after.sl % 100 === 0)) A.fail('B.after.sl 100원 단위 아님/안 움직임 ' + o.B.after.sl);
    if (!String(o.B.after.label).startsWith('손절 ' + Number(o.B.after.sl).toLocaleString('en-US') + ' ')) A.fail('B.after.label ≠ 저장값 ' + o.B.after.label);
    A.eq('B.after.px', 72700); A.eq('B.after.tp', 73500);
    A.eq('B.snap.o', [['tp', 70100, 69800, 70800], ['en', 70100, 69800, 70800], ['move', 70200, 69900, 70900], ['sl', 70100, 70200, 69500]]);
    A.eq('B.snap.tbl', [[1999.4, 1, 1999], [2003, 5, 2005], [4997, 5, 4995], [19996, 10, 20000], [49980, 50, 50000], [77278.9, 100, 77300], [199960, 100, 200000], [234567, 500, 234500], [777777, 1000, 778000], [12345, 5, 12345], [1234.4, 1, 1234]]);
    A.eq('B.save', [70100, 69900, 70800]); A.eq('B.cloud', { strip: true, user: true, label: '체결 시각(직접 입력)' });
    A.eq('B.auto.marks', [['entry', '2026-12-30 10:14', 72700, 'bar', '추정']]); A.has('B.capAuto.tm', '10:14 추정'); A.eq('B.esc.marks', [['entry', '2026-12-30 10:14', 72700, 'bar', '추정']]); A.eq('B.escInput', false);
    A.eq('US', { tick: 0.01, tickSub: 0.0001, v: [123.46, 120, 130.33] }); A.eq('HL', { tick: null, tickSub: null, v: [123.4567, 120.0049, 130.333333] });
    A.eq('F.ver', 'v210'); A.eq('F.on', false); A.eq('F.how', 'bar'); A.eq('F.kst', '10:14'); A.eq('F.tm', false); A.has('F.src', '추정'); A.eq('F.save', [70133.7, 69871.2, 70777.7]);
  } },
  /* v193us: 미국 주식 상세 차트 정규장만 강제(끔 기억 무시·스위치 없음) · '장외 체결' · 조기 폐장 13:00 · ?v193us=0 = v170 */
  t198: { env: { QA_NOW: '2026-12-02T12:00:00+09:00' }, check(A, o) {
    A.eq('errors', []);
    for (const W of ['w1440', 'w390']) { const O = o[W] || {};
      A.eq(W + '.ls', '0'); A.eq(W + '.dbg.on', true); A.eq(W + '.dbg.active', true); A.eq(W + '.dbg.mask', '0'.repeat(27) + '1'.repeat(13) + '0'.repeat(8)); A.eq(W + '.btn', null);
      for (const k of ['m', 'em']) { const m = O[k]; if (!(m && m.mode === 'i' && m.min && m.min.length && m.min.every(x => x >= 570 && x < 960))) A.fail(W + '.' + k + ' 정규장 밖 봉'); }
      A.eq(W + '.pre', { mk: 2, off: 2, lab: ['장외 체결', '장외 체결'], tip: [true, true] });
      A.eq(W + '.early', { mk: 2, off: 1, lab: ['장외 체결'], tip: [true] }); A.eq(W + '.emk', [['entry', '2026-11-27', 600], ['exit', '2026-11-27', 779]]); A.eq(W + '.late', 0);
      A.eq(W + '.over', false); A.eq(W + '.dlgOver', false); }
    A.eq('off.btn.on', 'false'); A.eq('off.dbg.on', false); A.eq('off.lab', []); if (!(o.off && o.off.m && o.off.m.min.some(x => x < 570 || x >= 960))) A.fail('?v193us=0 에서 끔 기억이 안 살아남');
    A.eq('hl', { on: false, v170: false }); A.eq('kr', { on: false });
  } },
  t195: { check(A, o) {
    A.eq('errors', []); A.eq('csp', []);
    A.eq('app.ver', ['v210', 'v210-slim']); A.eq('app.openN', 4); A.eq('app.v191', 1); A.eq('app.dbg', true);
    A.eq('app.open', [['AKAM', 57, 90], ['LSCC', 12, null], ['TXG', 40, 20.5], ['ZZZ', 3, 5]]);
    A.eq('appOff.v191', 0); A.eq('appOff.dbg', false); A.eq('appOff.open', [['AKAM', 57, 'none'], ['LSCC', 12, 'none'], ['TXG', 40, 'none'], ['ZZZ', 3, 'none']]);
    for (const k of ['h1440', 'h390']) {
      A.eq(k + '.ver', 'v195-home'); A.eq(k + '.v191', true); A.eq(k + '.over', false);
      A.eq(k + '.us', ['AKAM · 롱 57주스탑 $90 · 위험 $570.00', 'LSCC · 롱 12주스탑 없음', 'TXG · 롱 40주스탑 $20.5 · 위험 $20.00', '+1개 더 일지에서 보기']);
      A.eq(k + '.nh', ['삼현 · 롱 100주 · 위험 ₩50,000']);
      A.eq(k + '.hl', ['BTC · 롱 0.25 BTC스탑 95,123.5 USDC · 위험 12,345.67 USDC', 'xyz:NVDA · 숏 1.5 NVDA스탑 없음', 'kPEPEPEPE · 롱 1,000개스탑 0.009 USDC · 위험 1.00 USDC']);
      A.eq(k + '.noColor', ['rgb(181, 69, 47)']);
      for (const j of ['us', 'nh', 'hl']) { const L = (o[k] && o[k].lay && o[k].lay[j]) || []; if (!L.length) A.fail(k + '.lay.' + j + ' 비어 있음');
        L.forEach((x, i) => { if (!(x.one && x.inside && x.qty && (x.more || x.left >= 40))) A.fail(k + '.lay.' + j + '[' + i + '] ' + JSON.stringify(x)); }); }
    }
    A.eq('hoff.v191', false); A.eq('hoff.us', ['AKAM · 롱 57 · 위험 $570.00', 'LSCC · 롱 12', 'TXG · 롱 40 · 위험 $20.00']); A.eq('hoff.nh', ['삼현 · 롱 100 · 위험 ₩50,000']); A.eq('hoff.over', false);
  } },
  t199: { env: { QA_NOW: '2026-12-30T10:00:00+09:00' }, check(A, o) {
    A.eq('errors', []);
    const SEED = ['AAPL:retired', 'GDXU:day', 'GDXU:retired', 'MSFT:holding', 'NVDA:holding', 'QNT:retired', 'TXG:holding'];
    for (const k of ['rec1440', 'rec390']) {
      A.eq(k + '.seed', SEED); A.eq(k + '.kinds', SEED) /* 데이터 그대로 */;
      A.eq(k + '.a.listed', ['AAPL:retired', 'GDXU:day', 'MSFT:holding', 'NVDA:holding']); A.has(k + '.a.bar', '3건 숨김'); A.eq(k + '.a.over', false);
      A.eq(k + '.open', ['MSFT:holding', 'NVDA:holding']); A.eq(k + '.dbg', { on: true, us: true, junk: ['GDXU:retired', 'QNT:retired', 'TXG:holding'], err: null });
      const tx = ((o[k] || {}).a || {}).txt || {}, ap = tx['AAPL:retired'] || '';
      if (/보유 중|0주 보유/.test(ap)) A.fail(k + ' AAPL 보관 카드에 보유 표시: ' + ap); A.has(k + '.a.txt.AAPL:retired', '보관');
    }
    A.has('rec390.a.txt.AAPL:retired', '보관 · 사진');
    for (const k of ['recOff', 'recOff390']) { A.eq(k + '.a.listed', SEED); A.eq(k + '.open', ['MSFT:holding', 'NVDA:holding', 'TXG:holding']); A.eq(k + '.dbg.on', false); }
    A.has('recOff390.a.txt.QNT:retired', '0주 보유');
    for (const k of ['dash1440', 'dash390']) {
      A.eq(k + '.a', { v182: true, rows: ['HL:BTC:go', 'HL:ETH:go', '미국:NVDA:open', '미국:MSFT:open', '국내:삼현:go'], holdVis: false, kw: true, tap: true, over: false });
      A.eq(k + '.click', { open: true, name: 'NVDA', title: 'NVDA' }); A.eq(k + '.go', '/?journal=hyperliquid&v194open=BTC&v194s=long'); A.eq(k + '.req', '/?journal=hyperliquid') /* v205: 주소 인자 없이 */;
      A.eq(k + '.arrive', { open: true, name: 'NVDA', url: '?journal=us', n: 1 });
    }
    A.eq('dashOff.a', { v182: true, rows: ['HL:BTC', '미국:NVDA', '국내:삼현', 'HL:ETH', '미국:MSFT'], holdVis: true, kw: false, tap: false, over: false });
    A.eq('kr.S1', { stop: 77300, stop0: 77300, box: [78000, 77300, 80100], snap: true, hist: 2, last: 77300 });
    A.eq('kr.S2.stop', 77200); A.eq('kr.S2.stop0', 77200); A.eq('kr.S2.hist', 1); A.eq('kr.dbg', { kr: true, todo: 0, snap: 2, err: null });
    A.eq('krOff.S1', { stop: 77279, stop0: 77279, box: [78000, 77279, 80123], snap: false, hist: 1, last: 77279 }); A.eq('krOff.dbg.kr', false);
  } },
  t200: { env: { QA_NOW: '2026-12-31T02:00:00+09:00' }, check(A, o) {
    A.eq('errors', []);
    A.eq('pc.dash.full', true); A.eq('pc.dash.cards', 2); A.eq('pc.dash.sameTop', false) /* v202 ⑧: 1280px↑ 오른쪽 칸에 세로로 */; A.eq('pc.dash.leftAt', 0); A.eq('pc.dash.wide', true) /* ① 손실 한도·다음 복기 전체 폭 */;
    A.eq('pc.dash.tileN', 5); A.eq('pc.dash.rows', 5); A.eq('pc.dash.tileSub', 'HL 2 · 미국 2 · 국내 1'); A.eq('pc.dash.drill', 'open') /* ⑧ */;
    for (const g of ((o.pc || {}).dash || {}).gap || [null]) if (!(g >= 0)) A.fail('④ 오늘 실현손익 이름·값 겹침: ' + g);
    if (!/^하루−?\d[\d.,]*% \/ 한도 −2%$/.test((((o.pc || {}).dash || {}).lim || [])[0] || '')) A.fail('⑯ 손실 한도 표기: ' + JSON.stringify((((o.pc || {}).dash || {}).lim || [])[0]));
    A.eq('pc.rec', { coin: true, ju: false, stopsUsd: false, stopsUsdc: true, neg: false }) /* ⑤⑥⑮ */;
    A.eq('pc.pill.t', '체결 확인 필요'); A.has('pc.pill.title', '계산 보류 · 펀딩비') /* ㉙ */;
    A.eq('pc.det.pill', 'KST'); A.eq('pc.det.kst', true); A.has('pc.det.unit', ' BTC @'); A.has('pc.det.sum', '0 BTC'); A.eq('pc.det.fund', 0) /* v198 펀딩비 안내 숨김 */; A.eq('pc.det.why', true);
    if (/보유 중\(지금까지\)/.test((((o.pc || {}).det) || {}).head || '')) A.fail('㉙ 체결 확인 거래 차트 머리 보유 중');
    A.eq('pc.cal.eng', false); A.eq('pc.cal.heads', '월,화,수,목,금,토,일,주간 합계'); A.eq('pc.cal.month', ((o.pc || {}).cal || {}).want || 'x'); A.has('pc.cal.sel', 'ETH 눌림') /* ⑬⑭⑰ */;
    A.eq('pc.set', { bybit: false, lighter: false, fileBtn: '파일 선택', fileName: '선택한 파일 없음', each: false, html: false, dup: [false, false], now: '지금 동기화 (올리기 + 받기)', picked: 'qa-backup.json' });
    A.eq('pc.pre', ['Hyperliquid:true', '미국 주식:false', '국내 주식:false']) /* ⑨ */; A.eq('pc.dbg', { on: true, err: null });
    A.eq('off', { full: false, on: false, eng: true });
    A.eq('m.edit', true); A.eq('m.locked.moved', false); A.eq('m.editOn', true) /* v201 ⑦: 잠긴 채 끌기 = 그대로, [편집] 켠 뒤 끌기 저장 */; A.eq('m.slMoved', true); A.eq('m.moved', true); A.eq('m.outside', { boxSame: true, scrolled: true }); A.eq('m.n.on', true) /* ② 손잡이·몸통 끌기 저장, 상자 밖 스크롤 그대로 */;
    if (!(Math.abs((o.m || {}).scroll || 0) < 5)) A.fail('② 손잡이 끄는 동안 화면이 스크롤됨: ' + (o.m || {}).scroll);
    A.eq('m.fab.cls', true); A.eq('m.fab.w', null) /* v201 ③: 폰은 떠 있는 '새 매매' 없음(하단 탭 가운데) */; A.eq('m.fab.after.cls', false); A.eq('m.toast', true); A.eq('m.sheetBybit', false); A.eq('m.recM', { unit: false, coin: true, chk: true }) /* ⑤㉙ 폰 카드 */;
    A.eq('mOff.n.on', false);
    for (const k of ['home1440', 'home390']) {
      A.eq(k + '.heat', true); A.eq(k + '.rows', ['HL:ETH', 'HL:BTC', '미국:NVDA', '미국:MSFT', '국내:삼현']); A.eq(k + '.href', './?journal=hyperliquid') /* v205 */;
      A.has(k + '.big', '% 전부 스탑 시 · 합산 위험 −₩'); A.eq(k + '.hl.0', 'R 없음 · +11.19%'); A.eq(k + '.us.0', '−1.07R · −1.39%'); A.eq(k + '.oneLine', true);
      A.eq(k + '.go', '/?journal=hyperliquid&v194open=ETH&v194s=short'); A.eq(k + '.req', '/?journal=hyperliquid') /* v205 */; }
    A.eq('homeOff.heat', false); A.eq('homeOff.hl.0', '0R · 11.19%');
  } },
  t201: { env: { QA_NOW: '2026-12-30T10:00:00+09:00' }, check(A, o) {
    A.eq('errors', []);
    for (const k of ['us1440', 'us390']) {
      A.eq(k + '.dash.rows', 5); A.eq(k + '.dash.nvda', '') /* v200 ②: '스탑 시 손익' 꼬리 대신 오른쪽 작은 글(t205) */; A.has(k + '.dash.basisShort', '분모 $16,000.00 (₩22,400,000) = Hyperliquid 10,000.00 USDC'); A.eq(k + '.dash.basisDet', true) /* ㉕ */;
      A.has(k + '.nvda.risk', '−$50.00'); A.has(k + '.nvda.tgt', '차트 없음'); if (/키움/.test(String(o[k].nvda.tgt))) A.fail(k + ' v198: 차트 없음 이유 꼬리 숨김'); A.eq(k + '.nvda.stale', false) /* ③⑳ */;
      A.eq(k + '.aapl.qty', '보유 수량 잔고 없음'); A.has(k + '.aapl.sum', '마지막 조회 수량 3 지금 잔고 없음 · 보관'); A.eq(k + '.aapl.stale', false) /* ㉓ */; A.eq(k + '.badge', true) /* ㉘ */; }
    A.eq('us1440.dash.day', '일지 날짜 12/30') /* ⑪ */;
    A.has('usOff.nvda.risk', '—'); A.eq('usOff.nvda.stale', true); A.eq('usOff.dash.nvda', '');
    A.eq('nh', ['Hyperliquid:false', '미국 주식:false', '국내 주식:true']) /* ⑨ */;
  } },
  t202: { env: { QA_NOW: '2026-12-31T08:50:00+09:00' }, check(A, o) {
    A.eq('errors', []);
    const SEED = ['AAPL:retired', 'AKAM:day', 'AKAM:holding', 'ANF:day', 'LSCC:day', 'LSCC:holding', 'NAVN#1:day', 'NAVN#2:day', 'NAVN:retired', 'TXG:holding'];
    const ST = { led: 5, sum: 326.91, scope: 5, ssum: 326.91, mN: 0, cN: 0, trades: 10, kinds: 'AAPL:retired,AKAM:day,AKAM:holding,ANF:day,LSCC:day,LSCC:holding,NAVN:day,NAVN:day,NAVN:retired,TXG:holding' };
    for (const k of ['us1440', 'us390']) {
      A.eq(k + '.seed', SEED); A.eq(k + '.stats', ST) /* 통계·데이터 = ?v196=0 과 같음 */;
      A.eq(k + '.a.list', ['NAVN#2:day', 'AAPL:retired', 'NAVN#1:day', 'ANF:day', 'AKAM:holding', 'TXG:holding', 'LSCC:holding']) /* ① NAVN 보관 숨김 ② AKAM·LSCC 청산 합침 ③ 진입 최신순 */;
      A.has(k + '.a.bar', '1건 숨김'); A.has(k + '.a.count', '7건'); A.eq(k + '.a.over', false);
      A.has(k + '.a.txt.AKAM:holding', '현재 잔고 · 진입 12-29'); A.has(k + '.a.txt.AKAM:holding', '부분 청산 1건 · +$419.34'); A.has(k + '.a.txt.LSCC:holding', '+$88.62');
      A.has(k + '.a.txt.TXG:holding', '진입 12-29'); A.has(k + '.a.txt.AAPL:retired', '메모 AAPL');
      A.eq(k + '.togN', 1); A.eq(k + '.tog', { exp: 'true', shown: true, rows: ['12-30 · 8주 매도+$419.34'], dlg: false });
      A.eq(k + '.row.open', true); A.eq(k + '.row.name', 'AKAM'); A.eq(k + '.row.kind', 'day'); A.has(k + '.row.det', '보유 기록 열기');
      A.eq(k + '.hold.kind', 'holding'); A.eq(k + '.hold.rows', 1); A.has(k + '.hold.det', '부분 청산 기록1건 · +$419.34진입 2026-12-29 23:00 KST');
      A.eq(k + '.old', ['LSCC:holding', 'TXG:holding', 'AKAM:holding', 'ANF:day', 'NAVN#1:day', 'AAPL:retired', 'NAVN#2:day']);
      A.eq(k + '.show', ['NAVN#2:day', 'AAPL:retired', 'NAVN#1:day', 'ANF:day', 'AKAM:holding', 'TXG:holding', 'LSCC:holding', 'NAVN:retired']) /* v197: 펼친 보관은 목록 맨 아래 */;
      A.eq(k + '.dbg.err', null); A.eq(k + '.dbg.arch.0.now', []); A.eq(k + '.dbg.arch.0.hidden', true);
    }
    A.has('us390.a.txt.AKAM:holding', '실현+$419.34');
    for (const k of ['usOff', 'usOff390']) { A.eq(k + '.stats', ST); A.eq(k + '.a.list', ['AKAM:holding', 'LSCC:holding', 'TXG:holding', 'AAPL:retired', 'AKAM:day', 'ANF:day', 'LSCC:day', 'NAVN#1:day', 'NAVN#2:day']) /* v197 은 켜져 있어 NAVN 보관 숨김 */; A.eq(k + '.dbg.on', false); }
    for (const k of ['nh1440', 'nh390']) { A.eq(k + '.a.list', ['005930:holding']); A.has(k + '.a.txt.005930:holding', '부분 청산 1건 · +₩40,000'); A.has(k + '.a.txt.005930:holding', '진입 12-29');
      A.eq(k + '.stats', { led: 1, sum: 40000, scope: 1, ssum: 40000, mN: 0, cN: 0, trades: 2, kinds: '005930:day,005930:holding' }); }
    A.eq('nhOff.a.list', ['005930:day', '005930:holding']); A.eq('nhOff.stats.sum', 40000);
    for (const k of ['hl1440', 'hl390']) A.eq(k, ['BBB:manual', 'AAA:manual', 'CCC:manual']); A.eq('hlOff', ['AAA:manual', 'BBB:manual', 'CCC:manual']);
  } },
  t203: { env: { QA_NOW: 'Thu 2026-12-31 10:00 AM KST (UTC+09:00)' }, check(A) {
    A.eq('errors', []);
    const MAIN = ['NAVN#2:day', 'AAPL:retired', 'NAVN~h:retired', 'NAVN~i:retired', 'ZZZ~z:retired', 'NAVN#1:day', 'ANF:day', 'AKAM:holding', 'TXG:holding', 'LSCC:holding'];
    const ARCH = ['NAVN:retired', 'NAVN~a:retired', 'NAVN~b:retired', 'NAVN~c:retired', 'NAVN~d:retired', 'NAVN~e:retired', 'NAVN~f:retired', 'NAVN~g:retired', 'YYY~y:retired'];
    for (const k of ['us1440', 'us390']) {
      A.eq(k + '.sort0', { v: 'recent', l: '최근 진입순', mig: '1', st: 'recent' });
      A.eq(k + '.a.main', MAIN) /* NAVN 재현 a~g·빈 YYY 숨김, 글(h)·사진(i)·일별 청산 없는 종목 손실 유형(z) 보임 */; A.eq(k + '.a.arch', []);
      A.has(k + '.a.bar', '9건 숨김'); A.eq(k + '.a.inList', true); A.eq(k + '.a.endLast', true); A.eq(k + '.a.barAfterCards', true); A.eq(k + '.a.prevSib', false);
      A.eq(k + '.a.ver', '앱 v210'); A.has(k + '.a.count', '10건'); A.eq(k + '.a.labels', ['최근 진입순', '오래된 진입순']); A.eq(k + '.a.over', false);
      A.eq(k + '.btnN', 1); A.eq(k + '.show.main', MAIN); A.eq(k + '.show.arch', ARCH); A.eq(k + '.show.archAfterBar', true); A.eq(k + '.show.barAfterCards', true); A.has(k + '.show.bar', '9건 표시 중');
      A.eq(k + '.openArch', { open: true, kind: 'retired' }); A.eq(k + '.hide.arch', []); A.has(k + '.hide.bar', '9건 숨김');
      A.eq(k + '.dbg.err', null); A.eq(k + '.dbg.arch.0.now', []); A.eq(k + '.dbg.arch.0.hidden', true);
    }
    A.eq('us390.fab', { overlapFab: false, overlapNav: false, visible: true });
    for (const k of ['usOff', 'usOff390']) { A.eq(k + '.a.prevSib', true); A.eq(k + '.a.ver', null); A.eq(k + '.a.labels', ['최근 기록일순', '오래된 기록일순']); A.eq(k + '.dbg.on', false); A.has(k + '.a.bar', '3건 숨김'); }
    for (const k of ['nh1440', 'nh390']) { A.eq(k + '.a.main', ['005930:holding']); A.has(k + '.a.bar', '2건 숨김'); A.eq(k + '.a.endLast', true); A.eq(k + '.a.barAfterCards', true);
      A.eq(k + '.show.arch', ['005930:retired', '005930:retired']); A.eq(k + '.a.labels', ['최근 진입순', '오래된 진입순']); A.eq(k + '.openArch', { open: true, kind: 'retired' }); }
    A.eq('nh390.fab', { overlapFab: false, overlapNav: false, visible: true });
    for (const k of ['sNew', 'sOld']) A.eq(k, { first: { v: 'recent', l: '최근 진입순', st: 'recent', mig: '1' }, picked: { v: 'oldest', l: '오래된 진입순', st: 'oldest', mig: '1' }, reload: { v: 'oldest', l: '오래된 진입순', st: 'oldest', mig: '1' }, reset: { v: 'recent', l: '최근 진입순', st: 'recent', mig: '1' } });
    A.eq('sTick.first', { v: 'ticker', l: '종목명순', st: 'ticker', mig: '1' }); A.eq('sTick.reload.v', 'oldest');
    A.eq('hl.bar', null); A.eq('hl.ver', '앱 v210'); A.eq('hl.labels', ['최근 진입순', '오래된 진입순']);
  } },
  t204: { check(A, o) {
    A.eq('errors', []);
    for (const k of ['pc', 'ph', 'on198']) {
      A.eq(k + '.ver', ['v210', 'v210-slim']); A.eq(k + '.names', ['xyz:SILVER', 'ZETA', 'APP', '삼현']); A.eq(k + '.sameH', true); A.eq(k + '.over', false); A.eq(k + '.dbg.dup', []);
      for (let i = 0; i < 4; i++) { A.eq(k + '.rows.' + i + '.stops', 1); A.eq(k + '.rows.' + i + '.oneLine', true); }
      /* v200 ②④: 한 줄 = 종목·스탑·계좌 % 크게 + 원래 통화 작게 */
      A.eq(k + '.rows.1.text', '스탑 $35.81'); A.eq(k + '.rows.1.val', '−0.19%'); A.eq(k + '.rows.1.sm', '−$107.50');
      A.eq(k + '.rows.2.text', '스탑 $481.49'); A.eq(k + '.rows.2.sm', '−$83.12');
      A.eq(k + '.rows.3.text', '스탑 ₩77,300') /* KRX 호가 표시만 · 손익 그대로 */; A.eq(k + '.rows.3.sm', '−₩42,108'); }
    for (const k of ['off', 'off198']) { A.eq(k + '.dbg.dup', ['ZETA']) /* 예전 재현 · v198 무관 */; A.eq(k + '.sameH', false); A.eq(k + '.rows.3.text', '스탑 ₩77,279 · 스탑 시 손익 −₩42,108'); }
    for (const k of ['home1440', 'home390']) { A.eq(k + '.ver', 'v206-home'); A.has(k + '.heat.1', '스탑 ₩77,300'); A.has(k + '.heat.1', '−₩42,108') /* v200 ④: 계좌 % 크게 + 원래 통화 작게 */; A.has(k + '.open.0', '스탑 ₩77,300 · 위험 ₩42,108'); A.eq(k + '.over', false); }
    A.has('homeOff.heat.1', '스탑 ₩77,279');
  } },
  t205: { check(A, o) {
    A.eq('errors', []);
    for (const k of ['pc', 'ph']) {
      A.eq(k + '.now', ['0.67% 총 위험 / 6%', '2 스탑 없음', '2 복기 미작성']) /* ① 맨 위 세 가지 */; A.eq(k + '.nowTop', true);
      A.eq(k + '.rows.0', { n: 'ETH', big: '−0.28%', sm: '−160.00 USDC', h: o[k].rows[0].h, bar: true, no: 0 }) /* ④ 계좌 % 크게 · 원래 통화 작게 */;
      A.eq(k + '.rows.2.sm', '−$107.50'); A.eq(k + '.rows.5.sm', '−₩42,108'); A.eq(k + '.rows.1.no', 1); A.eq(k + '.rows.4.no', 1) /* 예외만 색: 스탑 없음 */;
      A.eq(k + '.src', 0) /* ② '일지 손절'·'HL 스탑'·'0.5% 미만' 배지 없음 */; A.eq(k + '.accts', 'HL −0.28% −160.00 USDC 2개 미국 −0.33% −$190.62 3개 국내 −0.05% −₩42,108 1개') /* ⑨ 'HH:MM 기준' 없음 */;
      A.eq(k + '.dot', { vis: true, cls: 'v200-dot ok' }); A.eq(k + '.syncOk', false); A.eq(k + '.popClosed', true);
      A.has(k + '.pop', '수집기 최근 2026-10-30 09:30 KST'); A.has(k + '.pop', '요약 · HL 11:59 기준');
      A.eq(k + '.rv', { page: 'records', chip: '복기 미작성 2건\n×', ids: ['m0', 'm1'], allNeed: true }); A.eq(k + '.rvClear', { chip: false, n: 5 });
      A.eq(k + '.nsFlash', ['BTC', 'TXG']); A.eq(k + '.ucard', '합산 표시 R 금액'); A.eq(k + '.afterAmt.st', 'amt'); A.eq(k + '.afterAmt.rows.0', '−$160.00');
      for (const r of o[k].rows) if (k === 'pc' && r.h > 50) A.fail(k + ' 줄 높이 ' + r.n + ' ' + r.h + ' > 50 (한 줄)'); }
    A.eq('amt.rows.0.big', '−$160.00'); A.eq('amt.rows.0.sm', '−0.28%'); A.eq('amt.accts', 'HL −160.00 USDC 2개 미국 −$190.62 3개 국내 −₩42,108 1개');
    for (const k of ['off', 'offPh']) { A.eq(k + '.now', null); A.eq(k + '.dot', null); A.ok(k + '.src'); A.has(k + '.accts', '11:59 기준'); A.eq(k + '.rows.2.big', '−$107.50'); }
    for (const k of ['hl1440', 'hl390', 'nh1440', 'nh390']) { A.eq(k + '.now', ['— 총 위험 / 6%', '0 스탑 없음', '0 복기 미작성']); A.eq(k + '.nowTop', true); A.eq(k + '.dot.vis', true); A.eq(k + '.live', false); }
    A.eq('hlOff.now', null); A.eq('hlOff.dot', null); A.eq('hlOff.live', true);
    for (const k of ['home1440', 'home390']) { A.eq(k + '.now', ['0.95% 총 위험', '1 스탑 없음', '4 복기 미작성']); A.eq(k + '.heat', ['−0.80% −160.00 USDC', '—', '−0.15% −₩42,108']);
      A.eq(k + '.cell', '오늘 10-31 0R 0.00 USDC'); A.eq(k + '.meta', 'USDC · 계좌 10,000.00 USDC'); A.eq(k + '.dot', 'dot ok'); A.eq(k + '.pop', 4); A.eq(k + '.popClosed', true); A.eq(k + '.go', 'journal=hyperliquid&v200go=review'); A.eq(k + '.req', '/?journal=hyperliquid') /* v205 */; }
    A.eq('homeOff.now', null); A.eq('homeOff.dot', null); A.eq('homeOff.heat.0', '−160.00 USDC ≈ −₩224,000'); A.has('homeOff.meta', '이 기기');
  } },
  t206: { check(A, o) {
    A.eq('errors', []);
    A.eq('ph.tab', { labels: ['전체', 'HL', '미국', '국내', '복기'], bottom: false, on: ['미국'], jbar: 'none', fab: 'none', navTop: 'bottom' }) /* v204: 시장 탭 위 · 페이지 줄 하단 · '＋' 없음 */ /* ③ 하단 탭 · 떠 있는 새 매매 없음 · 화면 줄은 위 */;
    A.eq('ph.cover', true) /* 마지막 카드가 탭에 안 가림 */;
    A.eq('ph.vert', 0); A.eq('ph.vertSheet', null); A.eq('ph.vertDetail', true) /* ⑤ 세로 끌기 = 스크롤(스와이프 아님) */;
    A.ok('ph.left'); A.eq('ph.sheet0', { name: 'TSLA', chips: 0, detail: false }); A.eq('ph.saved0', { one: '빠른 복기 메모', open: false, card: '빠른 복기 메모' });
    A.eq('ph.chips1', 6); A.eq('ph.saved1', 'C') /* 손실 거래만 손실 유형 */;
    A.ok('ph.right'); A.eq('ph.stop', { title: '스탑 변경', val: '170' }); A.eq('ph.stopKj', { action: false, detail: true, at: 'pos' }); A.eq('ph.stopClosed', false);
    A.eq('ph.plus', null) /* v204: 하단 '＋' 제거(기능은 t211 newOk) */; A.eq('ph.weekly', { page: 'weekly', on: ['복기'] }); A.eq('ph.self', 'dashboard'); A.eq('ph.hl', 'journal=hyperliquid');
    A.eq('ph.dbg', { tab: true, swipe: true, chart: true, locked: true });
    A.eq('pc.tab', false); A.eq('pc.jbar', true); A.eq('pc.fab', true); A.eq('pc.edit', false) /* PC 는 그대로 */;
    A.eq('pc.hov', ['복기', '스탑']); A.eq('pc.rev', 'ZETA');
    A.eq('pc.ver0', null); A.has('pc.ver1', '-next'); A.eq('pc.bar', '새 버전 · 탭해서 적용'); A.eq('pc.busy', { txt: '입력 중 · 끝낸 뒤 탭', mark: true }) /* ⑩ 입력 중이면 새로고침 안 함 */; A.eq('pc.after', { mark: 1, dv: true });
    A.eq('off', { tab: null, jbar: true, fab: true, sheet: null, ver: null });
    A.eq('home390.sw', 'none'); A.eq('home390.tab', ['전체|home.html', 'HL|./?journal=hyperliquid', /* v204: '＋' 없음 */ '미국|./?journal=us', '국내|./?journal=namuh', '복기|./?journal=us' /* v205: 의도는 sessionStorage */]);
    A.eq('home1440.tab', null); A.eq('home1440.sw', 'flex'); for (const k of ['home390', 'home1440']) { A.eq(k + '.ver0', null); A.has(k + '.ver1', '-next'); A.eq(k + '.bar', true); }
    A.eq('homeOff', { tab: null, sw: 'flex' });
  } },
  t207: { check(A, o) {
    A.eq('errors', []);
    for (const k of ['pc', 'ph', 'mid']) {
      A.eq(k + '.ver', ['v210', 'v210-slim']); A.eq(k + '.err', null);
      A.eq(k + '.h2.chartFirst', true) /* ⑥ 차트 → 숫자 칸 */; A.eq(k + '.h2.folds', ['tl', 'fund']); A.eq(k + '.h2.tlVis', false) /* 기본 접힘 */;
      A.eq(k + '.h2.sum', ['체결 타임라인3건 · KST', '펀딩비누적 0.00']); A.eq(k + '.h2.keep', ['tl:open', 'fund']) /* 다시 그려도 펼친 것 유지 */; A.eq(k + '.h2.tlVis2', true);
      A.eq(k + '.eth.folds', ['add', 'tl', 'fund']); A.eq(k + '.eth.add', true); A.eq(k + '.eth.inMan', true) /* '포지션 운영' 칸 안 */; A.eq(k + '.eth.notesStay', true);
      A.eq(k + '.eth.fundBtn0', false); A.eq(k + '.eth.fundBtn1', true) /* 펼치면 펀딩비 기록 단추 */;
      A.eq(k + '.dash.over', false); A.eq(k + '.sub', false);
    }
    A.eq('pc.dash', { d2: true, grid: 'grid', side: true, over: false }) /* ⑧ 1280↑ 2열 */;
    A.eq('mid.dash.grid', 'flex'); A.eq('mid.dash.side', false); A.eq('ph.dash.grid', 'flex');
    A.eq('off.h2.chartFirst', false); A.eq('off.h2.folds', []); A.eq('off.eth.add', false); A.eq('off.dash.d2', false); A.eq('off.sub', true) /* ?v202=0 예전 그대로 */;
  } },
  t208: { check(A, o) {
    A.eq('errors', []);
    A.eq('ph', { lab: { ml: '0px', align: true }, tab0: true, search: true, tab1: true /* v204: 위 시장 탭은 입력 중에도 보임 · 하단 페이지 줄 숨김은 t211 */, tab2: true, dlgFocus: false, ver: ['v210', 'v210-slim'] }) /* 입력 중 하단 탭 숨김 · 카드 들여쓰기 0 · 대화상자 입력은 그대로 */;
    A.eq('off.lab.ml', '44px'); A.eq('off.tab1', true) /* ?v203=0 예전 그대로 */;
  } },
  t209: { check(A, o) {
    A.eq('errors', []);
    for (const f of ['index', 'home']) {
      A.eq('file.' + f, { local: false, wild: false, proj: ['https://ktndayhrlhrlxtkirrvx.supabase.co'], ancestors: false }) /* 운영 CSP: localhost 없음·프로젝트 하나 */;
      A.eq(f + 'Top.disp', 'block'); A.eq(f + 'Top.h', true); A.eq(f + 'TopErr', 0) /* 맨 위 창은 그대로 */;
      A.eq(f + 'Framed.disp', 'none'); A.eq(f + 'FramedErr', 1) /* 다른 출처 iframe 안: 표시 안 함·스크립트 중단 */;
    }
    A.eq('indexTop.ready', true); A.eq('indexFramed.ready', false);
  } },
  t210: { check(A, o) {
    A.eq('errors', []); A.eq('csp', []);
    A.eq('us.ui', true); A.eq('us.vis', true); A.eq('us.btns', ['alert', 'backup', 'kiwoom', 'bybit']); A.eq('us.retireShown', true);
    for (const [p, n] of [['alert', 'KW_COLLECTOR_TOKEN'], ['backup', 'KW_BACKUP_TOKEN']]) A.eq('us.gen.' + p, { lines: 3, name: n, tokOk: true, hashOk: true, rawSent: false, shown: true, say: o.us.gen[p].say }) /* sha256만 등록·토큰 한 번 표시 */;
    A.eq('us.dbg2.st', { legacy: false, auth_ok: true, tokens: ['alert', 'backup'] }); A.eq('us.dbg2.n.retire', 1) /* 예전 토큰 폐기 */;
    A.eq('nosql.dbg2.st', null); A.eq('nosql.gen.alert.shown', false); A.eq('nosql.retireShown', false);
    if (!/token-scope1\.sql/.test(o.nosql.info0)) A.eq('nosql.info0', 'token-scope1.sql 안내');
    A.eq('off.ui', false); A.eq('kr.ui', false) /* ?kwt=0 · 국내 일지엔 없음 */;
  } },
  t211: { check(A, o) {
    A.eq('errors', []);
    A.eq('ph', { tabs: ['all', 'hyperliquid', 'us', 'namuh', 'weekly'], tabVis: true, tabAtTop: true, sbAtBottom: true, pages: ['대시보드', '거래 기록', '월간 캘린더', '더보기'], padTopOk: true, padBotOk: true, lastClear: true,
      kbSb: false, kbTab: true, kbSb2: true, moreOk: true, toastOk: true, verOk: true, navCal: 'calendar', navWeekly: 'weekly', weeklyOn: true, newOk: true, over: 0, ver: ['v210', 'v210-slim'] }) /* 폰: 시장 탭 위 · 페이지 줄 하단 · '＋' 없음 · 입력 중 하단 숨김 · 가림 없음 */;
    A.eq('off.tabs', ['all', 'hyperliquid', '+', 'us', 'namuh', 'weekly']); A.eq('off.tabAtTop', false) /* ?v204=0 예전 그대로 */;
    A.eq('pc', { tabVis: false, newBtn: true, sbLeft: true, over: 0 }) /* PC 변경 없음 · 새 매매 버튼 유지 */;
    for (const k of ['h390', 'h1440']) { A.eq(k + '.assets', true); A.eq(k + '.afterNow', true); A.eq(k + '.big', '₩46,100,000'); A.eq(k + '.rows', ['HLHyperliquid ₩14,500,00010,000.00 USDC', '미국미국 주식 ₩11,600,000$8,000.00', '국내국내 주식 ₩20,000,000']); A.eq(k + '.ver', 'v206-home'); A.eq(k + '.over', 0);
      A.eq(k + '.usd', '$31,793') /* v205: 46,100,000 ÷ 1450 */; A.eq(k + '.abigOver', false); A.eq(k + '.usdLine', o[k].w2 ? 'below' : 'same'); A.eq(k + '.usdFs', k === 'h390' ? '12px' : '13px'); A.eq(k + '.usdMuted', true); A.eq(k + '.usdBase', 0) /* v206: 달러 작게·회색·같은 기준선 */; A.eq(k + '.usdRatio', k === 'h390' ? 0.5 : 0.46); }
    A.eq('h1440.w2', false) /* PC 한 줄 */; A.eq('hBig.big', '₩123,456,815,112,345'); A.eq('hBig.usd', '$85,142,631,112') /* v206: 달러가 작아져 더 큰 합계로 아랫줄 확인 */; A.eq('hBig.w2', true); A.eq('hBig.usdLine', 'below'); A.eq('hBig.usdFs', '12px'); A.eq('hBig.usdMuted', true); A.eq('hBig.abigOver', false); A.eq('hBig.over', 0) /* 폰 390 한 줄에 안 들어가면 작게 아랫줄 */;
    A.eq('hNoFx.usd', null) /* 환율 없으면 달러 생략 */;
    A.eq('h390.links', ['전체', 'HL', '미국', '국내', '복기']); A.eq('h390.tabTop', 0); A.eq('h390.padOk', true); A.eq('h1440.links', null);
    A.eq('hNoNh.big', '₩26,100,000'); A.eq('hNoNh.rows.length', 2) /* 데이터 없는 시장 제외 */; A.eq('hNoFx.big', '—') /* 환율 없으면 합계 숨김 */;
    A.eq('hOff.assets', false); A.eq('hOff.links', ['전체', 'HL', '＋', '미국', '국내', '복기']);
  } },
  t212: { check(A, o) {
    A.eq('errors', []);
    A.eq('dot.same', true); A.eq('dot.same2', true) /* ① 가벼운 계산 = 전체 모델 결과 */; A.eq('dot.lines', ['수집기|0', '요약 · HL|0', '요약 · 국내|1']); A.eq('dot.lines2', ['수집기|0', '요약 · 국내|1', '합산|1']); A.ok('dotN');
    A.eq('d2.want', o.d2.has); A.eq('d2.n', true) /* v202 2열 판단 같은 결과(한 번) */;
    A.eq('open', { g: '?journal=us&v194open=ZETA&v194s=long', open: true, name: 'ZETA', url: '?journal=us', left: null }) /* ② 의도 → 그 거래 상세 · 주소 정리 */;
    A.eq('other', { g: null, open: false, left: null }) /* 다른 일지 의도는 지우고 무시 */; A.eq('old', { g: null, page: 'dashboard' }) /* 오래된 의도 무시 */;
    A.eq('weekly', { g: '?journal=us&v200go=weekly', page: 'weekly', url: '?journal=us' });
    A.eq('go', { req: '/?journal=hyperliquid', g: '?journal=hyperliquid&v194open=ETH&v194s=short' }) /* 다른 일지 종목 줄 */;
    A.eq('offDbg', false); A.eq('offGo', '/?journal=hyperliquid&v194open=ETH&v194s=short') /* ?v205=0 예전 주소 */;
    for (const k of ['hl1440', 'hl390']) { A.eq(k + '.c0', []); A.eq(k + '.cDetail', []); A.eq(k + '.cNew', []); A.eq(k + '.cEnd', []) /* ④ 바뀐 곳만 해도 전체와 같은 결과 */;
      A.eq(k + '.n.part', true); A.eq(k + '.err', null); A.eq(k + '.over', false); }
  } },
  /* v207-sync: 폰은 사용자가 직접 고친 변경만 올림(자동 변경은 기기 저장만) · 사용자 편집 유실 없음(섞임·경합·실패 뒤 새로고침) · PC·?v207=0 예전 그대로 · 칩 단계별 시계 */
  t213: { check(A, o) {
    A.eq('errors', []); A.eq('pc0', 'pushed'); A.eq('m0.ids', ['gA', 'gB', 'gC', 'gD', 'gE']); A.eq('m0.ver', ['v210', 'v210-slim']); A.eq('m0.casMob', 0);
    A.eq('m0.dbg.phone', true); A.eq('m0.dbg.role', 'mobile');
    A.eq('cls', { idle: 'idle', pump: 'user', hl: 'auto:hlcSync', user: 'user' }) /* (0) 판정 규칙 */;
    A.eq('a.persist', true); A.eq('a.casMob', 0); A.eq('a.dev', 97.5); A.eq('a.cloud', 98); A.eq('a.st', 'ok'); A.eq('a.casMob2', 0); A.eq('a.dbg.pending', false) /* (a) 자동 변경만: 기기 저장 ○ · 올리기 0 */;
    A.eq('b.ok', true); A.eq('b.g', 0); A.eq('b.stop', 97); A.eq('b.casMob', 0); A.eq('b.dbg.autoBy', { hlcSync: 1 }); A.eq('b.dbg.pending', false) /* (b) 손 입력 직후라도 자동 작업 안 변경 */;
    A.eq('c.pc', 'pushed'); A.eq('c.mobB', 'PC 복기 B'); A.eq('c.mobA', 97.5); A.eq('c.casMob', 0); A.eq('c.fulls2', 0) /* (c) PC 변경 받기·합치기 · 폰 자동 변경 유지 · 다시 받지 않음 */;
    A.eq('d.pend', true); A.eq('d.r', 'pushed'); A.eq('d.casMob', 1); A.eq('d.cloudNote', '폰 스탑 메모'); A.eq('d.cloudAuto', 96); A.eq('d.cloudA', 97.5); A.eq('d.dbg.pending', false); A.eq('d.pcNote', '폰 스탑 메모') /* (d) 사용자 편집 섞이면 전부 올림 */;
    A.eq('e.r', 'pushed'); A.ok('e.conflict'); A.eq('e.cloudNote', '폰 진입 메모 e'); A.eq('e.cloudPc', 'PC 복기 E'); A.eq('e.mobPc', 'PC 복기 E'); A.eq('e.pcNote', '폰 진입 메모 e'); A.eq('e.pending', false) /* (e) 경합 뒤에도 메모 유실 없음 */;
    A.eq('f.r1', false); A.ok('f.fails'); A.eq('f.pend1', true); A.eq('f.pend2', true); A.eq('f.dev', '폰 메모 f'); A.eq('f.r2', 'pushed'); A.eq('f.cloud', '폰 메모 f'); A.eq('f.pend3', false) /* (f) 새로고침 뒤에도 안 올린 편집 올림 */;
    A.eq('g.r', 'pushed'); A.eq('g.cas', 1); A.eq('g.cloud', 95.5); A.eq('g.dbg.phone', false) /* (g) PC 예전 그대로 */;
    A.eq('i.r', 'pushed'); A.eq('i.res', 'pushed'); A.eq('i.cloud', '폰 칩 메모'); A.eq('i.pcReview', 'PC 복기 C'); A.eq('i.mb', '0.1MB');
    { const s = (o.i && o.i.seen || []).map(x => x[1]); const up = s.filter(t => /^올리는 중/.test(t));
      A.eq('chip', { recv: true, up: true, fmt: true, other: [] }, { chip: { recv: s.some(t => /^받는 중 \d+초$/.test(t)), up: up.length > 0, fmt: up.every(t => /^올리는 중( \d초)? · ≈0\.1MB$/.test(t)), other: s.filter(t => !/^(받는|합치는|올리는|확인) 중/.test(t)) } }) /* (i) 단계마다 시계 새로: 올리는 중 초 < 10 (전체 경과 아님) */;
      A.eq('ph', { recv: true, up: true }, { ph: { recv: ((o.i && o.i.phase) || {})['받는'] >= 2000, up: ((o.i && o.i.phase) || {})['올리는'] >= 2500 } }); A.has('i.v114.0', '마지막 실행 focus→pushed'); }
    A.eq('h.r0', 'same'); A.eq('h.r.r', 'pushed'); A.eq('h.r.on', false); A.eq('h.cas', 1); A.eq('h.cloud', 94); A.eq('h.r.seen', ['저장 중', '저장 중 2초']) /* (h) ?v207=0 예전 */;
  } },
  /* v208-abort (배너는 해제 뒤 600ms 동안 25ms 간격으로 본 것 seen — 끊은 뒤 자동 재시도가 배너를 지울 수 있어 끝 시점 값은 타이밍 따라 다름 · 끊는 쪽(c·d·e)은 배너 대신 V110.err·v186 kill 로 판정): 현물·잔고·HL 해제는 진행 중인 올리기를 끊지 않음 · 동기화/전체 해제는 예전대로 · ?v208=0 예전 */
  t214: { check(A, o) {
    A.eq('errors', []);
    for (const k of ['a', 'b']) { A.eq(k + '.ver', ['v210', 'v210-slim']); A.eq(k + '.mid.busy', true); A.eq(k + '.mid.spot', false); A.eq(k + '.mid.bal', false);
      A.eq(k + '.r', 'pushed'); A.eq(k + '.st', 'ok'); A.eq(k + '.msg', ''); A.eq(k + '.fail', ''); A.eq(k + '.seen', '') /* 배너가 한 번도 안 뜸 */; A.eq(k + '.kills', 0); A.eq(k + '.cas', 1); A.eq(k + '.cloudReview', true); A.eq(k + '.d.on', true); A.eq(k + '.d.n.killed', 0); A.eq(k + '.d.n.spared', k === 'a' ? 2 : 3); }
    A.eq('b.mid.hlAbort', true) /* (b) 워치독: 45초+ HL 요청은 그대로 해제 */;
    A.eq('c.r', false); A.has('c.msg', '멈춘 동기화를 끊었어요(수동)'); A.ok('c.kills'); A.eq('c.d.n.killed', 1) /* (c) 동기화 범위 */;
    A.eq('d.r', false); A.has('d.msg', '멈춘 동기화를 끊었어요(수동 강제 해제)'); A.ok('d.kills'); A.has('d.seen', '멈춘 동기화를 끊었어요(수동 강제 해제)') /* (d) 전체 */;
    A.eq('e.r', false); A.eq('e.d.on', false); A.has('e.msg', '멈춘 동기화를 끊었어요(수동)'); A.ok('e.kills') /* (e) ?v208=0 예전 */;
  } },
  t215: { check(A, o) {
    A.eq('errors', []); A.eq('ver', ['v210', 'v210-slim']); A.eq('idb', true); A.eq('seed.n', 6);
    /* (a) 얇게: 5개(c2 버림) · 사용자 칸 그대로 · 원본 6개 백업 · 자동 체결 빠짐 · 멱등 */
    A.eq('a.n', 5); A.eq('a.chk.ids', ['c1', 'c3', 'c4', 'c5', 'c6']); A.eq('a.chk.bad', []); A.eq('a.chk.heavy', 0); A.eq('a.chk.marked', 5);
    A.eq('a.d.idbN', 6); A.eq('a.d.idbHeavy', 6); A.eq('a.d.savedN', 5); A.eq('a.d.savedHeavy', 0); A.eq('a.d.last.dropped', 1); A.eq('a.d.last.slimmed', 5);
    A.eq('a.d.c3fills', 1); A.eq('a.d.c1entries', 4); A.eq('a.d.c1keys', 4); A.eq('a.d.v63x', false); A.eq('a.d.funding', 0); A.eq('a.again', true);
    if (!(o.a && o.a.mb < o.seed.mb / 20)) A.fail('a.mb 줄지 않음 ' + (o.a && o.a.mb) + ' / ' + o.seed.mb);
    /* (b) 얇은 사본으로 되살림 */
    A.eq('b.review', '재묶기 전 메모 — 되살려야 함');
    /* (c) 올리기 · 칩 · 진단 */
    A.eq('c.r', 'pushed'); A.eq('c.cloudN', 5); A.eq('c.cloud.bad', []); A.eq('c.cloud.heavy', 0); A.has('c.chip', '올리는 중'); A.has('c.chip', 'MB');
    if (!(o.c && o.c.chipMB > 0 && Math.abs(o.c.chipMB - o.c.bodyMB) <= Math.max(0.05, o.c.bodyMB * 0.2))) A.fail('c.chipMB ' + (o.c && o.c.chipMB) + ' ≠ 본문 ' + (o.c && o.c.bodyMB));
    A.has('c.tries', '"res":"ok"'); A.has('c.diag', '올릴 본문'); A.has('c.diag', '충돌 사본');
    /* (d) 두 기기 교차 · 옛 버전 기기 B 섞임 */
    A.eq('dB.on', false); A.ok('dB.r'); A.eq('dB.cloud.bad', []); if (!(o.dB && o.dB.cloudHeavy >= 1)) A.fail('dB: B 가 무거운 사본을 되살리지 않음(시험 전제)');
    A.eq('d.r', 'pushed'); A.eq('d.local.bad', []); A.eq('d.cloud.bad', []); A.eq('d.cloud.heavy', 0); A.eq('d.local.heavy', 0); A.eq('d.cloudN', 6); A.eq('d.c2', false);
    A.ok('dB.r2'); A.eq('dB.after.bad', []);
    /* (e) CAS 실패 뒤 */
    A.eq('e.conflict', true); A.eq('e.cloud.bad', []); A.eq('e.cloud.heavy', 0); A.has('e.review', '+편집'); A.has('e.review', '재묶기 전 메모'); A.has('e.tries', 'cas');
    /* (f) 되돌리기 */
    A.eq('f.n', 8); A.eq('f.c2', true); A.eq('f.off', true); if (!(o.f && o.f.heavy >= 6 && o.f.still === o.f.heavy)) A.fail('f: 되돌린 원본 ' + JSON.stringify(o.f)); A.eq('f.on2', true);
    /* (g) ?v210=0 */
    A.eq('g.r', 'pushed'); A.eq('g.on', false); A.eq('g.local.bad', []); A.eq('g.cloudHeavy', 6); A.eq('g.chipB', 0);
  } },
};

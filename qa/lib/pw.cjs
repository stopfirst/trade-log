/* QA 공통 래퍼: playwright-core chromium 을 감싸서
   - CHROME_PATH(있으면) 로 브라우저 경로 지정, 없으면 Playwright 가 설치한 chromium-headless-shell 사용
   - 모든 context 에 고정 시계(QA_NOW, 기본 2026-10-31T03:00:00Z = 토 12:00 KST)를 설치하고 흐르게 둠(resume)
     → '어제/이번 주' 기준 시드가 실행 날짜와 상관없이 같은 결과 (토요일이라 복기 탭 기본 주 = 이번 주, 어제도 같은 주)
     (QA_REAL_CLOCK=1 이면 끔: 스스로 clock.install 하는 t64·t82)
   - browser.close() 뒤 프로세스 종료(일부 스크립트가 http 서버를 닫지 않음)
   - 외부 네트워크 차단: 127.0.0.1 외 요청은 abort (HL·Supabase 는 각 스크립트의 fetch 모의가 처리) */
const pw = require('playwright-core');
const fs = require('fs'), path = require('path');
const NOW = Date.parse(process.env.QA_NOW || '2026-10-31T03:00:00Z');
const real = !!process.env.QA_REAL_CLOCK;
const chromium = Object.create(pw.chromium);
chromium.launch = async (opts = {}) => {
  const o = { ...opts };
  if (process.env.CHROME_PATH) o.executablePath = process.env.CHROME_PATH; else delete o.executablePath;
  const browser = await pw.chromium.launch(o);
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (copts) => {
    const ctx = await newContext(copts);
    await ctx.route(/^(?!https?:\/\/(127\.0\.0\.1|localhost)[:/]).*/, r => {
      const u = r.request().url();
      if (u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
      (globalThis.__qaBlocked = globalThis.__qaBlocked || new Set()).add(new URL(u).host);
      return r.abort();
    });
    // 테스트 주입(보안 L3, 2027-01-02): 운영 CSP는 Supabase 프로젝트 하나만 허용 → QA의 가짜 프로젝트 주소(qa000….supabase.co 등)용으로
    // 로컬에서 받은 HTML 문서의 CSP 에만 https://*.supabase.co 를 덧붙임(운영 파일은 그대로). QA_PROD_CSP=1 이면 끔.
    if (!process.env.QA_PROD_CSP) await ctx.route(/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/, async r => {
      if (r.request().resourceType() !== 'document') return r.fallback();
      let res; try { res = await r.fetch(); } catch (e) { return r.fallback(); }
      const ct = res.headers()['content-type'] || '';
      if (!/html/i.test(ct)) return r.fulfill({ response: res });
      const body = await res.text();
      return r.fulfill({ response: res, body: body.replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*?)(https:\/\/[a-z0-9]{20}\.supabase\.co)/, '$1$2 https://*.supabase.co') });
    });
    // 배포 빌드(v205): index.html 이 부르는 app.<해시>.js(cloud/tools/split-build.mjs 가 만든 배포 사본)를 html 옆 파일에서 줌.
    // 검사 스크립트의 작은 http 서버는 html 만 보내므로. 원본(단일 html)을 검사할 땐 요청이 없어 영향 없음.
    { const dir = process.argv[2] ? path.dirname(path.resolve(process.argv[2])) : '';
      if (dir) await ctx.route(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/(?:[^?#]*\/)?app\.[0-9a-f]{12}\.js([?#].*)?$/, r => {
        const f = path.join(dir, path.basename(new URL(r.request().url()).pathname));
        if (!fs.existsSync(f)) return r.fallback();
        return r.fulfill({ status: 200, headers: { 'content-type': 'text/javascript; charset=utf-8' }, body: fs.readFileSync(f) });
      }); }
    if (!real) {
      await ctx.clock.install({ time: NOW });
      const np = ctx.newPage.bind(ctx);
      ctx.newPage = async () => { const p = await np(); await p.clock.resume(); return p; };
    }
    return ctx;
  };
  const close = browser.close.bind(browser);
  browser.close = async () => { await close(); setTimeout(() => process.exit(process.exitCode || 0), 100); };
  return browser;
};
process.on('exit', () => { if (globalThis.__qaBlocked && globalThis.__qaBlocked.size) console.error('QA blocked external hosts: ' + [...globalThis.__qaBlocked].join(',')); });
module.exports = { ...pw, chromium };

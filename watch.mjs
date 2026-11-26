// 서버 감시견 — 의존 0 · fetch 만 · 출력 = 주소·코드·걸린 ms 만(본문·열쇠 출력 0)
const OK_URL = 'https://www.banryeo.club/';
const FN_URL = 'https://wcgzjoqyddjooremxzyh.supabase.co/functions/v1/identity-otp';
const BAD_URL = 'https://www.banryeo.club.invalid/';
const failTest = process.env.FAIL_TEST === '1' || process.env.FAIL_TEST === 'true';

async function probe(name, url, judge) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(8000) });
    const body = judge.needBody ? await res.text() : '';
    const ms = Date.now() - t0;
    const ok = judge.check(res.status, body);
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${url} 코드=${res.status} ${ms}ms`);
    return ok;
  } catch (e) {
    console.log(`FAIL ${name} ${url} 코드=없음 ${Date.now() - t0}ms 이유=${e && e.name ? e.name : 'error'}`);
    return false;
  }
}

const checks = [
  // ① 웹 = 200 이고 앱 껍데기 글(id="root") 이 있음
  ['웹', failTest ? BAD_URL : OK_URL, { needBody: true, check: (s, b) => s === 200 && b.includes('id="root"') }],
  // ② 서버 함수 = 몸통 없는 GET 에 5xx 아님(identity-otp 는 GET 에 405 를 바로 줌)
  ['함수', FN_URL, { needBody: false, check: (s) => s < 500 }],
];

async function runAll() {
  const bad = [];
  for (const [name, url, judge] of checks) if (!(await probe(name, url, judge))) bad.push(name);
  return bad;
}

let bad = await runAll();
if (bad.length) {
  console.log(`실패 ${bad.join('·')} — 60초 뒤 한 번 더`);
  await new Promise((r) => setTimeout(r, 60000));
  bad = await runAll();
}
if (bad.length) {
  console.log(`최종 실패 ${bad.join('·')}`);
  process.exit(1);
}
console.log('모두 정상');

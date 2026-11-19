import assert from 'node:assert/strict';
import test from 'node:test';
import { solveAccountChallenge } from './support/altcha.ts';
import worker from '../src/index.ts';
import { memoryD1 } from './support/sqlite.ts';

const context = { waitUntil() {}, passThroughOnException() {} } as ExecutionContext;
function setup(required?: boolean) {
  const { db, sqlite, close } = memoryD1();
  const settings: Array<[string, string]> = [
    ['enabled_modules', JSON.stringify(['dashboard', 'users', 'settings'])],
    ['registration_enabled', '1'],
    ['terms_title', 'QA 테스트 약관'],
    ['terms_version', 'qa-1'],
    ['terms_content', '테스트용 약관입니다.'],
    ['privacy_title', 'QA 테스트 개인정보 안내'],
    ['privacy_version', 'qa-1'],
    ['privacy_content', '테스트용 개인정보 안내입니다.'],
  ];
  if (required !== undefined) settings.push(['registration_email_verification_required', required ? '1' : '0']);
  const insert = sqlite.prepare('INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES(?,?,1) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value');
  for (const [key, value] of settings) insert.run(key, value);
  const env = {
    DB: db,
    STORAGE: {} as R2Bucket,
    SESSION_HASH_SALT: 'fixture-salt',
    DATA_ENCRYPTION_KEY: 'fixture-encryption-key',
    ALTCHA_SECRET: 'fixture-altcha-secret',
  };
  return { env, sqlite, close };
}
function signupRequest(email: string, altcha?: string) {
  const form = new URLSearchParams({
    name: 'QA 회원',
    email,
    password: 'StrongTestPassword123!',
    passwordConfirm: 'StrongTestPassword123!',
    terms: 'yes',
    privacy: 'yes',
  });
  if (altcha) form.set('altcha', altcha);
  return new Request('https://example.test/account/register', {
    method: 'POST',
    headers: { Origin: 'https://example.test', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
}

test('회원가입 이메일 인증 옵션 기본값은 필수이며 메일 미설정이면 가입을 막는다', async () => {
  const { env, sqlite, close } = setup();
  try {
    const page = await worker.fetch(new Request('https://example.test/account/register'), env, context);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /현재 회원가입을 받지 않습니다/);
    const response = await worker.fetch(signupRequest('default@example.test'), env, context);
    assert.equal(response.status, 503);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM users').get()!.count, 0);
  } finally {
    close();
  }
});

test('ALTCHA proof 없이 가입할 수 없고 유효한 proof는 1회만 허용한다', async () => {
  const { env, sqlite, close } = setup(false);
  try {
    const page = await worker.fetch(new Request('https://example.test/account/register'), env, context);
    assert.equal(page.status, 200);
    const pageHtml = await page.text();
    assert.match(pageHtml, /name="password"/);
    assert.match(pageHtml, /altcha-widget/);
    assert.match(pageHtml, /auto="onload"/);
    assert.match(pageHtml, /<div class="registration-consent-row"><label class="checkbox"><input name="terms"[^>]*><span>QA 테스트 약관에 동의합니다\. \(필수\)<\/span><\/label><a class="registration-consent-view" href="\/terms"[^>]*>본문 확인<\/a><\/div>/);
    assert.match(pageHtml, /<div class="registration-consent-row"><label class="checkbox"><input name="privacy"[^>]*><span>QA 테스트 개인정보 안내에 동의합니다\. \(필수\)<\/span><\/label><a class="registration-consent-view" href="\/privacy"[^>]*>본문 확인<\/a><\/div>/);

    const missingProof = await worker.fetch(signupRequest('missing@example.test'), env, context);
    assert.equal(missingProof.status, 400);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM users').get()!.count, 0);

    const proof = await solveAccountChallenge(env);
    const response = await worker.fetch(signupRequest('skip@example.test', proof), env, context);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('Location'), '/account/login?registered=1');

    const replay = await worker.fetch(signupRequest('replay@example.test', proof), env, context);
    assert.equal(replay.status, 400);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM users').get()!.count, 1);

    const user = sqlite.prepare('SELECT id,email_verified_at FROM users WHERE email=?').get('skip@example.test') as { id: string; email_verified_at: number | null } | undefined;
    assert.ok(user?.email_verified_at);
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM user_auth_tokens WHERE user_id=? AND purpose='verify_email'").get(user!.id)!.count, 0);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM user_consents WHERE user_id=?').get(user!.id)!.count, 2);

    const loginPage = await worker.fetch(new Request('https://example.test/account/login'), env, context);
    assert.match(await loginPage.text(), /<altcha-widget[^>]*auto="onload"/);
    assert.match(loginPage.headers.get('Content-Security-Policy') || '', /worker-src 'self' blob:/);
    const loginWith = (altcha?: string) => worker.fetch(new Request('https://example.test/account/login', {
      method: 'POST',
      headers: { Origin: 'https://example.test', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ email: 'skip@example.test', password: 'StrongTestPassword123!', ...(altcha ? { altcha } : {}) }),
    }), env, context);
    assert.equal((await loginWith()).status, 400);
    assert.equal((await loginWith(proof)).status, 400);
    const loginProof = await solveAccountChallenge(env, 5_000);
    const parallel = await Promise.all([loginWith(loginProof), loginWith(loginProof)]);
    assert.deepEqual(parallel.map(result => result.status).sort(), [303, 400]);
    const login = parallel.find(result => result.status === 303)!;
    assert.equal(login.headers.get('Location'), '/account');
    assert.ok(login.headers.get('Set-Cookie'));
  } finally {
    close();
  }
});

test('ALTCHA secret이 없으면 회원가입과 challenge 발급을 닫는다', async () => {
  const { env, sqlite, close } = setup(false);
  delete (env as { ALTCHA_SECRET?: string }).ALTCHA_SECRET;
  try {
    const login = await worker.fetch(new Request('https://example.test/account/login'), env, context);
    assert.equal(login.status, 503);
    assert.doesNotMatch(await login.text(), /altcha-widget/);
    const page = await worker.fetch(new Request('https://example.test/account/register'), env, context);
    assert.match(await page.text(), /현재 회원가입을 받지 않습니다/);
    const challenge = await worker.fetch(new Request('https://example.test/account/altcha/challenge'), env, context);
    assert.equal(challenge.status, 503);
    const response = await worker.fetch(signupRequest('nosecret@example.test'), env, context);
    assert.equal(response.status, 503);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM users').get()!.count, 0);
  } finally {
    close();
  }
});

test('관리자 ALTCHA 설정이 회원 로그인·회원가입과 챌린지 생성에 반영된다', async () => {
  const { env, close } = setup(false);
  try {
    const request = (path: string, init?: RequestInit) => worker.fetch(new Request('https://example.test' + path, init), env, context);
    const password = 'FixtureAdminPassword123!';
    const headers = { Origin: 'https://example.test', 'Content-Type': 'application/json' };
    const setupAdmin = await request('/api/admin/setup', {
      method: 'POST', headers,
      body: JSON.stringify({ username: 'fixture-admin', displayName: '관리자', password, passwordConfirm: password }),
    });
    assert.equal(setupAdmin.status, 200);
    const cookie = setupAdmin.headers.get('Set-Cookie')!.split(';')[0];
    const onboarding = await request('/api/admin/onboarding', {
      method: 'POST', headers: { ...headers, Cookie: cookie },
      body: JSON.stringify({ displayName: '관리자', modules: ['users', 'settings'] }),
    });
    assert.equal(onboarding.status, 200);

    const save = (data: object, authenticated = true) => request('/api/admin/settings', {
      method: 'POST', headers: { ...headers, ...(authenticated ? { Cookie: cookie } : {}) }, body: JSON.stringify(data),
    });
    assert.equal((await save({ account_captcha_mode: 'onsubmit' }, false)).status, 401);
    assert.equal((await save({ account_captcha_mode: 'off' })).status, 400);
    assert.equal((await save({ account_captcha_strength: 'invalid' })).status, 400);
    assert.equal((await save({ account_captcha_mode: 'onsubmit', account_captcha_strength: 'strong' })).status, 200);

    const settings = await request('/admin/settings/captcha', { headers: { Cookie: cookie } });
    assert.equal(settings.status, 200);
    const settingsHtml = await settings.text();
    assert.match(settingsHtml, /name="account_captcha_mode">.*value="onsubmit" selected/);
    assert.match(settingsHtml, /name="account_captcha_strength">.*value="strong" selected/);
    assert.match(settingsHtml, /href=\/admin\/settings\/captcha aria-current=page/);
    for (const path of ['/account/login', '/account/register']) {
      const page = await request(path);
      assert.match(await page.text(), /<altcha-widget[^>]*auto="onsubmit"/);
    }
    const challenge = await request('/account/altcha/challenge');
    assert.equal(challenge.status, 200);
    assert.equal((await challenge.json() as { parameters: { cost: number } }).parameters.cost, 10_000);
  } finally {
    close();
  }
});

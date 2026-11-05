import assert from 'node:assert/strict';
import test from 'node:test';
import { solveChallenge } from 'altcha-lib';
import { deriveKey } from 'altcha-lib/algorithms/web/pbkdf2';
import type { Challenge } from 'altcha-lib/types';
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

async function solveRegistrationChallenge(env: ReturnType<typeof setup>['env']) {
  const response = await worker.fetch(new Request('https://example.test/account/altcha/challenge'), env, context);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Cache-Control') || '', /no-store/);
  const challenge = await response.json() as Challenge;
  const solution = await solveChallenge({ challenge, deriveKey, timeout: 30_000 });
  assert.ok(solution);
  const payload = JSON.stringify({ challenge, solution });
  return btoa(String.fromCharCode(...new TextEncoder().encode(payload)));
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
    assert.match(pageHtml, /auto="off"/);
    assert.match(pageHtml, /<div class="registration-consent-row"><label class="checkbox"><input name="terms"[^>]*><span>QA 테스트 약관에 동의합니다\. \(필수\)<\/span><\/label><a class="registration-consent-view" href="\/terms"[^>]*>본문 확인<\/a><\/div>/);
    assert.match(pageHtml, /<div class="registration-consent-row"><label class="checkbox"><input name="privacy"[^>]*><span>QA 테스트 개인정보 안내에 동의합니다\. \(필수\)<\/span><\/label><a class="registration-consent-view" href="\/privacy"[^>]*>본문 확인<\/a><\/div>/);

    const missingProof = await worker.fetch(signupRequest('missing@example.test'), env, context);
    assert.equal(missingProof.status, 400);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM users').get()!.count, 0);

    const proof = await solveRegistrationChallenge(env);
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

    const login = await worker.fetch(new Request('https://example.test/account/login', {
      method: 'POST',
      headers: { Origin: 'https://example.test', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ email: 'skip@example.test', password: 'StrongTestPassword123!' }),
    }), env, context);
    assert.equal(login.status, 303);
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

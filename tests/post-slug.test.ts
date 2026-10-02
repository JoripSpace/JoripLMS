import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { postSlugValue, slugValue } from '../src/lib/validation.ts';
import { readPostInput } from '../src/modules/posts/service.ts';
import { CLIENT_JS } from '../src/client.ts';
import worker from '../src/index.ts';

test('한글과 밑줄을 저장하고 분해된 한글을 NFC로 통일한다', () => {
  assert.equal(postSlugValue('세제개편_특강-2026'), '세제개편_특강-2026');
  assert.equal(postSlugValue('서울'.normalize('NFD')), '서울');
  assert.ok(readPostInput({slug: '세제개편_특강', title: '특강 안내', body: '본문 안내'}));
  assert.equal(slugValue('게시판_한글'), null);
  for (const slug of ['a/b', '../a', 'a?b', 'a#b', '%ED%95%9C', 'a b', '가'.repeat(101)]) {
    assert.equal(postSlugValue(slug), null);
  }
});

test('제목 자동 생성에서 한글과 밑줄을 보존한다', () => {
  const start = CLIENT_JS.indexOf('const normalizePostSlug=');
  const end = CLIENT_JS.indexOf('const slugFromTitle=', start);
  const normalize = vm.runInNewContext(CLIENT_JS.slice(start, end) + ';normalizePostSlug');
  assert.equal(normalize('서울지방세무사회 세제개편안_특강'), '서울지방세무사회-세제개편안_특강');
  assert.equal(normalize('한글_'), '한글_');
});

test('인코딩된 한글 공개 URL을 디코딩해 DB에서 조회한다', async () => {
  for (const base of ['/notices/', '/cases/']) {
    let queried = false;
    const db = {prepare(sql: string) {
      return {bind(...values: unknown[]) {
        if (sql.includes('WHERE slug=?')) {
          assert.equal(values[0], '한글_특강'); queried = true;
        }
        return this;
      }, async first() {return null;}, async all() {return {results: []};}, async run() {return {};}};
    }};
    const response = await worker.fetch(new Request('https://example.test' + base + encodeURIComponent('한글_특강')), {DB: db} as any, {} as any);
    assert.equal(response.status, 404);
    assert.ok(queried);
  }
});

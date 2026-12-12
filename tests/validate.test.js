import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateEntry } from '../js/lib/validate.js';

test('정상 입력', () => {
  assert.equal(validateEntry({ type: 'home', title: '책읽기', date: '2026-12-12' }).ok, true);
});

test('공백만 있는 제목은 거절', () => {
  const r = validateEntry({ type: 'home', title: '   ', date: '2026-12-12' });
  assert.equal(r.ok, false);
  assert.match(r.message, /제목/);
});

test('존재하지 않는 날짜는 거절', () => {
  assert.equal(validateEntry({ type: 'home', title: 'a', date: '2026-02-30' }).ok, false);
  assert.equal(validateEntry({ type: 'home', title: 'a', date: '2026-13-01' }).ok, false);
  assert.equal(validateEntry({ type: 'home', title: 'a', date: 'abc' }).ok, false);
});

test('날짜 없음은 야외활동·구매에서만 허용', () => {
  assert.equal(validateEntry({ type: 'outing', title: '동물원', date: '' }).ok, true);
  assert.equal(validateEntry({ type: 'shopping', title: '기저귀', date: '' }).ok, true);
  assert.equal(validateEntry({ type: 'meal', title: '밥', date: '' }).ok, false);
});

test('알 수 없는 영역은 거절', () => {
  assert.equal(validateEntry({ type: 'x', title: 'a', date: '2026-12-12' }).ok, false);
});

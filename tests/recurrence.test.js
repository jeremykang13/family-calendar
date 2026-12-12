import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildItems, toggleDone, skipDate } from '../js/lib/recurrence.js';

const ballet = {
  id: 'e1', type: 'private', title: '발레', date: '2026-12-01', time: '16:00',
  repeat: { weekdays: [2], until: null }, skipDates: [], doneDates: [],
};

test('반복 일정: 화요일마다 12월에 5번', () => {
  const items = buildItems([ballet], [], '2026-12-01', '2026-12-31');
  assert.deepEqual(items.map((i) => i.date), [
    '2026-12-01', '2026-12-08', '2026-12-15', '2026-12-22', '2026-12-29',
  ]);
  assert.equal(items[0].key, 'e1@2026-12-01');
  assert.equal(items[0].type, 'private');
});

test('반복 일정: 종료일 이후는 나오지 않음', () => {
  const e = { ...ballet, repeat: { weekdays: [2], until: '2026-12-15' } };
  assert.equal(buildItems([e], [], '2026-12-01', '2026-12-31').length, 3);
});

test('반복 일정: 조회 범위 앞에서 시작해도 범위 안만 나옴', () => {
  const dates = buildItems([ballet], [], '2026-12-10', '2026-12-31').map((i) => i.date);
  assert.deepEqual(dates, ['2026-12-15', '2026-12-22', '2026-12-29']);
});

test('반복 일정: 시작일 이전에는 나오지 않음', () => {
  const e = { ...ballet, date: '2027-01-05' };
  assert.equal(buildItems([e], [], '2026-12-01', '2026-12-31').length, 0);
});

test('skipDate: 그날만 빠지고 원본은 그대로', () => {
  const skipped = skipDate(ballet, '2026-12-08');
  const dates = buildItems([skipped], [], '2026-12-01', '2026-12-31').map((i) => i.date);
  assert.equal(dates.length, 4);
  assert.ok(!dates.includes('2026-12-08'));
  assert.deepEqual(ballet.skipDates, []);
});

test('toggleDone: 반복 일정은 날짜별로만 완료되고 다시 누르면 해제', () => {
  const once = toggleDone(ballet, '2026-12-08');
  const items = buildItems([once], [], '2026-12-01', '2026-12-31');
  const byDate = Object.fromEntries(items.map((i) => [i.date, i.done]));
  assert.equal(byDate['2026-12-08'], true);
  assert.equal(byDate['2026-12-15'], false);
  const twice = toggleDone(once, '2026-12-08');
  assert.deepEqual(twice.doneDates, []);
  assert.deepEqual(ballet.doneDates, []);
});

test('toggleDone: 반복 아닌 일정은 done을 뒤집음', () => {
  const e = { id: 'e2', type: 'home', title: '책읽기', date: '2026-12-12', done: false };
  assert.equal(toggleDone(e, '2026-12-12').done, true);
  assert.equal(toggleDone(toggleDone(e, '2026-12-12'), '2026-12-12').done, false);
});

test('구매: 날짜 있는 것만 나오고 구매완료가 완료', () => {
  const shopping = [
    { id: 's1', name: '기저귀', date: '2026-12-12', status: 'bought' },
    { id: 's2', name: '책', date: '2026-12-13', status: 'need' },
    { id: 's3', name: '옷', date: '', status: 'need' },
    { id: 's4', name: '장난감', status: 'need' },
  ];
  const items = buildItems([], shopping, '2026-12-01', '2026-12-31');
  assert.deepEqual(items.map((i) => [i.title, i.done, i.kind, i.type]), [
    ['기저귀', true, 'shopping', 'shopping'],
    ['책', false, 'shopping', 'shopping'],
  ]);
});

test('날짜 미정 야외활동은 제외', () => {
  const e = { id: 'o1', type: 'outing', title: '동물원', date: '' };
  assert.equal(buildItems([e], [], '2026-12-01', '2026-12-31').length, 0);
});

test('날짜, 시간 순으로 정렬', () => {
  const entries = [
    { id: 'a', type: 'home', title: 'B', date: '2026-12-12', time: '15:00' },
    { id: 'b', type: 'home', title: 'A', date: '2026-12-12', time: '09:00' },
    { id: 'c', type: 'home', title: 'C', date: '2026-12-11' },
  ];
  const titles = buildItems(entries, [], '2026-12-01', '2026-12-31').map((i) => i.title);
  assert.deepEqual(titles, ['C', 'A', 'B']);
});

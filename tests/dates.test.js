import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toDateStr, parseDate, addDays, weekKey, monthKey, weekRange, monthRange,
  monthGrid, weekdayOf, keyRange, shiftKey, ageInMonths,
} from '../js/lib/dates.js';

test('weekKey: 연말/연초 ISO 주 키', () => {
  assert.equal(weekKey('2026-12-31'), '2026-W53');
  assert.equal(weekKey('2027-01-01'), '2026-W53');
  assert.equal(weekKey('2026-12-12'), '2026-W50');
  assert.equal(weekKey('2027-01-04'), '2027-W01');
});

test('monthKey', () => {
  assert.equal(monthKey('2026-12-12'), '2026-12');
});

test('weekRange: 월요일 시작, 일요일 끝', () => {
  assert.deepEqual(weekRange('2026-12-12'), { from: '2026-12-07', to: '2026-12-13' });
  assert.deepEqual(weekRange('2026-12-13'), { from: '2026-12-07', to: '2026-12-13' });
  assert.deepEqual(weekRange('2026-12-07'), { from: '2026-12-07', to: '2026-12-13' });
});

test('monthRange', () => {
  assert.deepEqual(monthRange('2026-02-10'), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(monthRange('2028-02-10'), { from: '2028-02-01', to: '2028-02-29' });
});

test('monthGrid: 월요일 시작, 7칸 행', () => {
  const g = monthGrid(2026, 12);
  assert.equal(g[0][0], '2026-11-30');
  assert.ok(g.every((row) => row.length === 7));
  assert.ok(g.flat().includes('2026-12-31'));
});

test('addDays / weekdayOf / toDateStr / parseDate', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(weekdayOf('2026-12-13'), 0); // 일요일
  assert.equal(weekdayOf('2026-12-12'), 6); // 토요일
  assert.equal(toDateStr(new Date(2026, 11, 5)), '2026-12-05');
  assert.equal(toDateStr(parseDate('2026-12-05')), '2026-12-05');
});

test('keyRange / shiftKey', () => {
  assert.deepEqual(keyRange('2026-W50'), { from: '2026-12-07', to: '2026-12-13' });
  assert.deepEqual(keyRange('2026-12'), { from: '2026-12-01', to: '2026-12-31' });
  assert.equal(shiftKey('2026-W01', -1), '2025-W52');
  assert.equal(shiftKey('2026-12', 1), '2027-01');
  assert.equal(shiftKey('2026-W53', 1), '2027-W01');
});

test('ageInMonths', () => {
  assert.equal(ageInMonths('2024-07-12', '2026-12-12'), 29);
  assert.equal(ageInMonths('2024-07-13', '2026-12-12'), 28);
  assert.equal(ageInMonths('', '2026-12-12'), null);
});

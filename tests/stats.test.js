import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORIES, NUTRIENTS, achievement, nutrientCounts, splitNutrients,
} from '../js/lib/stats.js';

const item = (type, done, nutrients) => ({ type, done, ref: { nutrients } });

test('상수: 카테고리 5종, 영양소 6종', () => {
  assert.deepEqual(CATEGORIES.map((c) => c.code), ['home', 'private', 'meal', 'outing', 'shopping']);
  assert.deepEqual(NUTRIENTS, ['단백질', '칼슘', '비타민', '베타카로틴', '철분', '식이섬유']);
});

test('achievement: 완료/전체와 카테고리별 합계(빈 카테고리 포함)', () => {
  const a = achievement([item('home', true), item('home', false), item('meal', true)]);
  assert.equal(a.done, 2);
  assert.equal(a.total, 3);
  assert.deepEqual(a.byType.home, { done: 1, total: 2 });
  assert.deepEqual(a.byType.meal, { done: 1, total: 1 });
  assert.deepEqual(a.byType.outing, { done: 0, total: 0 });
});

test('achievement: 항목이 없으면 0/0', () => {
  assert.deepEqual(achievement([]).total, 0);
});

test('nutrientCounts: 식단만 세고 6개 키가 모두 존재', () => {
  const counts = nutrientCounts([
    item('meal', false, ['단백질', '칼슘']),
    item('meal', true, ['단백질']),
    item('home', false, ['철분']),
    item('meal', false, undefined),
  ]);
  assert.equal(counts['단백질'], 2);
  assert.equal(counts['칼슘'], 1);
  assert.equal(counts['철분'], 0);
  assert.deepEqual(Object.keys(counts), NUTRIENTS);
});

test('splitNutrients: 많이 나온 순 frequent, 0인 것은 missing', () => {
  const counts = { 단백질: 3, 칼슘: 1, 비타민: 0, 베타카로틴: 0, 철분: 2, 식이섬유: 0 };
  const { frequent, missing } = splitNutrients(counts);
  assert.deepEqual(frequent, ['단백질', '철분', '칼슘']);
  assert.deepEqual(missing, ['비타민', '베타카로틴', '식이섬유']);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeActivity, recentOthers } from '../js/lib/activity.js';

const DAY = 86400000;
const NOW = Date.UTC(2026, 11, 12, 3);

test('describeActivity: 문구', () => {
  assert.equal(
    describeActivity({ who: 'husband', action: 'edit', type: 'meal', targetDate: '2026-12-15' }),
    '남편이 12월 15일 식단을 수정했어요',
  );
  assert.equal(
    describeActivity({ who: 'wife', action: 'add', type: 'private', targetDate: '2026-12-02' }),
    '아내가 12월 2일 사교육을 추가했어요',
  );
  assert.equal(
    describeActivity({ who: 'wife', action: 'delete', type: 'shopping', targetDate: '' }),
    '아내가 준비물을 삭제했어요',
  );
});

test('recentOthers: 상대가 한 것만, 30일 이내, 최신순 3건', () => {
  const mk = (id, who, ageDays) => ({ id, who, at: NOW - ageDays * DAY });
  const list = [
    mk('a', 'wife', 1), mk('b', 'husband', 5), mk('c', 'husband', 2),
    mk('d', 'husband', 31), mk('e', 'husband', 1), mk('f', 'husband', 9),
  ];
  const out = recentOthers(list, 'wife', NOW);
  assert.deepEqual(out.map((a) => a.id), ['e', 'c', 'b']);
});

test('recentOthers: 기록이 없으면 빈 배열', () => {
  assert.deepEqual(recentOthers([], 'wife', NOW), []);
  assert.deepEqual(recentOthers(undefined, 'wife', NOW), []);
});

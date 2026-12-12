import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewId, visibleReview, hasContent } from '../js/lib/reviews.js';

const doc = (key, role, extra = {}) => ({ id: reviewId(key, role), key, role, oneLine: '한 줄', ...extra });

test('reviewId', () => {
  assert.equal(reviewId('2026-W50', 'wife'), '2026-W50_wife');
});

test('hasContent: 빈 문서는 작성한 것이 아님', () => {
  assert.equal(hasContent(undefined), false);
  assert.equal(hasContent({ oneLine: '  ', improve: '', thanks: '' }), false);
  assert.equal(hasContent({ feeling: { emoji: '😊' } }), true);
  assert.equal(hasContent({ thanks: '고마워' }), true);
});

test('숨김 켬: 내가 안 썼으면 상대 글이 보이지 않는다', () => {
  const r = visibleReview([doc('2026-W50', 'husband')], '2026-W50', 'wife', true);
  assert.equal(r.theirs, null);
  assert.equal(r.theirsHidden, true);
  assert.deepEqual(r.wrote, { wife: false, husband: true });
});

test('숨김 켬: 둘 다 쓰면 보인다', () => {
  const r = visibleReview(
    [doc('2026-W50', 'husband'), doc('2026-W50', 'wife')], '2026-W50', 'wife', true,
  );
  assert.equal(r.theirs.role, 'husband');
  assert.equal(r.theirsHidden, false);
  assert.equal(r.mine.role, 'wife');
});

test('숨김 끔: 내가 안 써도 보인다', () => {
  const r = visibleReview([doc('2026-W50', 'husband')], '2026-W50', 'wife', false);
  assert.equal(r.theirs.role, 'husband');
  assert.equal(r.theirsHidden, false);
});

test('상대가 안 썼으면 숨김 여부와 관계없이 null, hidden은 false', () => {
  const r = visibleReview([doc('2026-W50', 'wife')], '2026-W50', 'wife', true);
  assert.equal(r.theirs, null);
  assert.equal(r.theirsHidden, false);
});

test('다른 주의 회고는 섞이지 않는다', () => {
  const r = visibleReview([doc('2026-W49', 'husband')], '2026-W50', 'wife', false);
  assert.equal(r.theirs, null);
  assert.equal(r.wrote.husband, false);
});

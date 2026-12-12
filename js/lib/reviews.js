// 회고 문서 규칙. 한 주/월에 사람마다 문서 1건: id = `${key}_${role}`.

export const ROLES = { wife: '아내', husband: '남편' };

export const reviewId = (key, role) => `${key}_${role}`;

export function hasContent(r) {
  if (!r) return false;
  const filled = (s) => typeof s === 'string' && s.trim() !== '';
  return (
    filled(r.oneLine) || filled(r.improve) || filled(r.thanks) ||
    Boolean(r.feeling && (r.feeling.emoji || filled(r.feeling.note)))
  );
}

/**
 * 화면에 보여줄 회고를 정한다.
 * hideUntilBoth가 켜져 있으면, 내가 쓰기 전에는 상대 글을 내려주지 않는다(화면상의 배려).
 */
export function visibleReview(reviews, key, myRole, hideUntilBoth) {
  const otherRole = myRole === 'wife' ? 'husband' : 'wife';
  const find = (role) => (reviews || []).find((r) => r.id === reviewId(key, role));
  const mine = find(myRole) || null;
  const other = find(otherRole) || null;
  const wrote = { wife: false, husband: false };
  wrote[myRole] = hasContent(mine);
  wrote[otherRole] = hasContent(other);
  const otherWrote = wrote[otherRole];
  const hidden = Boolean(hideUntilBoth && otherWrote && !wrote[myRole]);
  return {
    mine,
    theirs: otherWrote && !hidden ? other : null,
    theirsHidden: hidden,
    wrote,
  };
}

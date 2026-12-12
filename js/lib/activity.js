// "최근 변경" 문구와 상대 변경 필터.
import { CATEGORIES } from './stats.js';

const WINDOW_MS = 30 * 86400000;
const ACTIONS = { add: '추가', edit: '수정', delete: '삭제' };

export function describeActivity(a) {
  const who = a.who === 'husband' ? '남편이' : '아내가';
  const cat = CATEGORIES.find((c) => c.code === a.type);
  const area = cat ? cat.name : '일정';
  let when = '';
  if (a.targetDate) {
    const [, m, d] = a.targetDate.split('-').map(Number);
    when = `${m}월 ${d}일 `;
  }
  return `${who} ${when}${area}을 ${ACTIONS[a.action] || '수정'}했어요`;
}

export function recentOthers(activity, myRole, nowMs, n = 3) {
  return (activity || [])
    .filter((a) => a.who !== myRole && nowMs - a.at <= WINDOW_MS)
    .sort((a, b) => b.at - a.at)
    .slice(0, n);
}

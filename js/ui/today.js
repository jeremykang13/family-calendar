// 오늘 화면: 오늘 할 일 체크리스트가 첫 화면.
import { h } from './dom.js';
import { CATEGORIES, achievement } from '../lib/stats.js';
import { buildItems } from '../lib/recurrence.js';
import { ageInMonths, weekKey, weekdayOf } from '../lib/dates.js';
import { describeActivity, recentOthers } from '../lib/activity.js';
import { hasContent, reviewId } from '../lib/reviews.js';
import { fmtDay, itemRow, emptyState } from './components.js';

export function renderToday(ctx) {
  const { state } = ctx;
  const today = ctx.today();
  const items = buildItems(state.data.entries, state.data.shopping, today, today);
  const profile = ctx.profile();
  const age = ageInMonths(profile.childBirth, today);
  const nodes = [];

  nodes.push(h('div', null,
    h('h2', { class: 'today-date' }, fmtDay(today)),
    age != null ? h('p', { class: 'muted small' }, `${profile.childName || '우리 아이'} · ${age}개월`) : null));

  if (weekdayOf(today) === 0 && new Date().getHours() >= 18 && state.role) {
    const mine = state.data.reviews.find((r) => r.id === reviewId(weekKey(today), state.role));
    if (!hasContent(mine)) {
      nodes.push(h('div', { class: 'banner' },
        h('span', null, '🌙 일요일 저녁이에요. 이번 주를 함께 돌아볼까요?'),
        h('button', {
          class: 'btn small primary', type: 'button',
          onclick: () => ctx.go('review', { reviewMode: 'week', reviewKey: weekKey(today) }),
        }, '이번 주 회고 쓰기')));
    }
  }

  const recent = recentOthers(state.data.activity, state.role, Date.now());
  if (recent.length) {
    nodes.push(h('div', { class: 'card recent' }, h('strong', null, '최근 변경'),
      h('ul', null, recent.map((a) => h('li', null, describeActivity(a))))));
  }

  if (items.length) {
    const a = achievement(items);
    nodes.push(h('p', { class: 'muted small', role: 'status' }, `오늘 ${a.done}/${a.total} 완료`));
    for (const cat of CATEGORIES) {
      const group = items.filter((i) => i.type === cat.code);
      if (!group.length) continue;
      nodes.push(h('section', { class: `cat-${cat.code}` },
        h('h3', { class: 'group-title' }, h('span', { class: 'dot', 'aria-hidden': 'true' }), `${cat.icon} ${cat.name}`),
        h('div', { class: 'list', role: 'list' }, group.map((i) => itemRow(ctx, i)))));
    }
  } else {
    nodes.push(emptyState('🌤️', '오늘은 아직 일정이 없어요.\n오늘 아이와 무엇을 해볼까요?', '첫 일정 추가하기',
      () => ctx.openSheet({ date: today })));
  }

  nodes.push(h('button', { class: 'fab', type: 'button', onclick: () => ctx.openSheet({ date: today }) }, '＋ 일정 추가'));
  return h('div', { class: 'stack' }, nodes);
}

// 여러 화면이 같이 쓰는 라벨, 포맷, 목록 행.
import { h } from './dom.js';
import { CATEGORIES } from '../lib/stats.js';
import { toggleDone } from '../lib/recurrence.js';
import { weekdayOf } from '../lib/dates.js';

export const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];
export const HOME_KINDS = { play: '놀이', reading: '책읽기', english: '영어', etc: '기타' };
export const MEAL_SLOTS = { breakfast: '아침', lunch: '점심', snack: '간식', dinner: '저녁' };
export const REACTIONS = { good: '잘 먹음', soso: '보통', refuse: '거부' };
export const OUTING_STATUS = { wish: '가고 싶음', booked: '예약', visited: '다녀옴' };
export const OUTING_KINDS = { spot: '명소', experience: '체험' };
export const SHOP_CATEGORIES = ['기저귀', '옷', '책', '놀이물품', '기타'];
export const FEELINGS = ['😊', '🥰', '😌', '😐', '😢', '😤'];

export const categoryOf = (code) => CATEGORIES.find((c) => c.code === code);

export function fmtDay(dateStr) {
  const [, m, d] = dateStr.split('-').map(Number);
  return `${m}월 ${d}일 ${WEEKDAYS_KO[weekdayOf(dateStr)]}요일`;
}

export const fmtWon = (n) => `${Number(n).toLocaleString('ko-KR')}원`;

export function fmtClock(ms) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function roleName(role) {
  return role === 'husband' ? '남편' : role === 'wife' ? '아내' : '';
}

export function authorBadge(role) {
  if (role !== 'wife' && role !== 'husband') return null;
  return h('span', {
    class: `author author-${role}`,
    title: `작성: ${roleName(role)}`,
    'aria-label': `작성자 ${roleName(role)}`,
  }, role === 'wife' ? '아' : '남');
}

/** 목록 행 아래에 보여줄 한 줄 요약 조각들 */
export function itemMeta(item) {
  const r = item.ref;
  const out = [];
  switch (item.type) {
    case 'home':
      if (r.kind) out.push(HOME_KINDS[r.kind]);
      if (item.time) out.push(item.time);
      if (r.duration) out.push(`${r.duration}분`);
      break;
    case 'private':
      if (r.org) out.push(r.org);
      if (item.time) out.push(r.endTime ? `${item.time}–${r.endTime}` : item.time);
      if (r.place) out.push(r.place);
      break;
    case 'meal':
      if (r.slot) out.push(MEAL_SLOTS[r.slot]);
      if (r.nutrients && r.nutrients.length) out.push(r.nutrients.join('·'));
      if (r.reaction) out.push(REACTIONS[r.reaction]);
      break;
    case 'outing':
      if (r.place) out.push(r.place);
      if (item.time) out.push(item.time);
      if (r.status) out.push(OUTING_STATUS[r.status]);
      if (r.needsReservation) out.push('예약 필요');
      break;
    case 'shopping':
      if (r.category) out.push(r.category);
      if (r.qty > 1) out.push(`${r.qty}개`);
      if (r.price) out.push(fmtWon(r.price * (r.qty || 1)));
      if (item.date) out.push(`${Number(item.date.slice(5, 7))}/${Number(item.date.slice(8))}까지`);
      break;
    default:
  }
  if (item.ref.repeat && item.ref.repeat.weekdays && item.ref.repeat.weekdays.length) out.push('매주 반복');
  return out;
}

/** 완료 체크: 구매는 status, 일정은 done / doneDates */
export function toggleItem(ctx, item) {
  if (item.kind === 'shopping') {
    const bought = !item.done;
    ctx.save('shopping', { ...item.ref, status: bought ? 'bought' : 'need', boughtAt: bought ? Date.now() : null });
    return;
  }
  const next = toggleDone(item.ref, item.date);
  const repeating = item.ref.repeat && item.ref.repeat.weekdays && item.ref.repeat.weekdays.length;
  if (next.type === 'outing' && !repeating && next.done) next.status = 'visited';
  ctx.save('entries', next);
}

export function itemRow(ctx, item) {
  const cat = categoryOf(item.type);
  const meta = itemMeta(item);
  return h('div', { class: `item cat-${item.type}${item.done ? ' is-done' : ''}`, role: 'listitem' },
    h('button', {
      class: 'check', type: 'button', 'aria-pressed': String(item.done),
      'aria-label': `${item.title} ${item.done ? '완료 취소' : '완료로 표시'}`,
      onclick: () => toggleItem(ctx, item),
    }, h('span', { 'aria-hidden': 'true' }, '✓')),
    h('button', {
      class: 'item-body', type: 'button',
      onclick: () => ctx.openSheet({ item }),
    },
    h('span', { class: 'item-title' }, h('span', { class: 'cat-icon', 'aria-hidden': 'true' }, cat.icon), ` ${item.title}`),
    meta.length ? h('span', { class: 'item-meta' }, meta.join(' · ')) : null),
    authorBadge(item.ref.createdBy));
}

export function emptyState(icon, text, actionLabel, onAction) {
  return h('div', { class: 'empty' },
    h('div', { class: 'empty-icon', 'aria-hidden': 'true' }, icon),
    h('p', null, text),
    actionLabel ? h('button', { class: 'btn primary', type: 'button', onclick: onAction }, actionLabel) : null);
}

export function categoryChip(cat, on, onclick) {
  return h('button', {
    class: `chip cat-${cat.code}${on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on), onclick,
  }, h('span', { 'aria-hidden': 'true' }, cat.icon), ` ${cat.name}`);
}

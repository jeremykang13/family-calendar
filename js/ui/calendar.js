// 캘린더 화면: 월간/주간 전환, 영역 필터, 날짜별 목록, 주간 영양소 요약.
import { h } from './dom.js';
import { CATEGORIES, nutrientCounts, splitNutrients } from '../lib/stats.js';
import { buildItems } from '../lib/recurrence.js';
import { addDays, monthGrid, monthKey, shiftKey, weekRange, weekdayOf } from '../lib/dates.js';
import { WEEKDAYS_KO, categoryChip, emptyState, fmtDay, itemRow } from './components.js';

export function renderCalendar(ctx) {
  const { state } = ctx;
  const today = ctx.today();
  const mode = state.calMode;

  const filterChips = h('div', { class: 'chips scroll', role: 'group', 'aria-label': '영역 필터' },
    CATEGORIES.map((c) => categoryChip(c, state.filters.has(c.code), () => {
      if (state.filters.has(c.code)) {
        if (state.filters.size > 1) state.filters.delete(c.code);
      } else {
        state.filters.add(c.code);
      }
      ctx.rerender(true);
    })));

  const modeSwitch = h('div', { class: 'seg', role: 'group', 'aria-label': '보기 방식' },
    [['month', '월'], ['week', '주']].map(([m, label]) => h('button', {
      type: 'button', 'aria-pressed': String(mode === m), onclick: () => { state.calMode = m; ctx.rerender(true); },
    }, label)));

  const body = mode === 'month' ? monthView(ctx, today) : weekView(ctx, today);
  const wishlist = wishlistCard(ctx);

  return h('div', { class: 'stack' },
    h('div', { class: 'row between' }, modeSwitch),
    filterChips,
    wishlist,
    body,
    h('button', { class: 'fab', type: 'button', onclick: () => ctx.openSheet({ date: state.date, type: singleFilter(state) }) }, '＋ 일정 추가'));
}

/** 필터가 한 영역뿐이면 추가 시트의 기본 영역으로 쓴다 */
function singleFilter(state) {
  return state.filters.size === 1 ? [...state.filters][0] : undefined;
}

function wishlistCard(ctx) {
  const { state } = ctx;
  if (!(state.filters.size === 1 && state.filters.has('outing'))) return null;
  const wishes = state.data.entries
    .filter((e) => e.type === 'outing' && !e.date)
    .map((e) => ({
      key: e.id, kind: 'entry', type: 'outing', date: '', title: e.title, time: '', done: Boolean(e.done), ref: e,
    }));
  return h('section', { class: 'card cat-outing' },
    h('h3', { class: 'group-title' }, '🌳 가고 싶은 곳 (날짜 미정)'),
    wishes.length
      ? h('div', { class: 'list', role: 'list' }, wishes.map((i) => itemRow(ctx, i)))
      : h('p', { class: 'muted small' }, '아직 없어요. "일정 추가"에서 날짜 미정으로 저장하면 여기에 모여요.'));
}

function visible(ctx, items) {
  return items.filter((i) => ctx.state.filters.has(i.type));
}

function dayList(ctx, date, items) {
  const dayItems = items.filter((i) => i.date === date);
  return h('section', { class: 'stack' },
    h('div', { class: 'row between' },
      h('h3', null, fmtDay(date)),
      h('button', { class: 'btn small', type: 'button', onclick: () => ctx.openSheet({ date, type: singleFilter(ctx.state) }) }, '＋ 추가')),
    dayItems.length
      ? h('div', { class: 'list', role: 'list' }, dayItems.map((i) => itemRow(ctx, i)))
      : emptyState('🗓️', '이 날은 비어 있어요.', null));
}

function monthView(ctx, today) {
  const { state } = ctx;
  const [y, m] = state.month.split('-').map(Number);
  const grid = monthGrid(y, m);
  const from = grid[0][0];
  const to = grid[grid.length - 1][6];
  const items = visible(ctx, buildItems(state.data.entries, state.data.shopping, from, to));
  const typesByDate = new Map();
  for (const it of items) {
    if (!typesByDate.has(it.date)) typesByDate.set(it.date, new Set());
    typesByDate.get(it.date).add(it.type);
  }

  const go = (n) => {
    state.month = shiftKey(state.month, n);
    state.date = monthKey(today) === state.month ? today : `${state.month}-01`;
    ctx.rerender(true);
  };

  const head = h('div', { class: 'cal-head' },
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': '이전 달', onclick: () => go(-1) }, '‹'),
    h('h2', null, `${y}년 ${m}월`),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': '다음 달', onclick: () => go(1) }, '›'),
    h('button', {
      class: 'btn small', type: 'button',
      onclick: () => { state.month = monthKey(today); state.date = today; ctx.rerender(true); },
    }, '오늘'));

  const cells = grid.flat().map((d) => {
    const inMonth = monthKey(d) === state.month;
    const types = [...(typesByDate.get(d) || [])];
    const dayNum = Number(d.slice(8));
    const count = (items.filter((i) => i.date === d)).length;
    return h('button', {
      type: 'button',
      class: `day${inMonth ? '' : ' out'}${d === today ? ' today' : ''}${d === state.date ? ' sel' : ''}`,
      'aria-label': `${fmtDay(d)}${count ? `, 일정 ${count}개` : ''}`,
      'aria-pressed': String(d === state.date),
      onclick: () => { state.date = d; if (!inMonth) state.month = monthKey(d); ctx.rerender(true); },
    },
    h('span', { class: 'num' }, dayNum),
    h('span', { class: 'dots', 'aria-hidden': 'true' },
      CATEGORIES.filter((c) => types.includes(c.code)).map((c) => h('i', { class: `cat-${c.code}` }))));
  });

  const calendar = h('div', { class: 'card' },
    head,
    h('div', { class: 'grid7' },
      ['월', '화', '수', '목', '금', '토', '일'].map((w) => h('div', { class: 'dow' }, w)),
      cells));

  return h('div', { class: 'cal-layout' }, calendar, dayList(ctx, state.date, items));
}

function weekView(ctx, today) {
  const { state } = ctx;
  const { from, to } = weekRange(state.date);
  const items = visible(ctx, buildItems(state.data.entries, state.data.shopping, from, to));
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));

  const shift = (n) => { state.date = addDays(state.date, 7 * n); state.month = monthKey(state.date); ctx.rerender(true); };
  const label = (d) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`;

  const head = h('div', { class: 'cal-head' },
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': '이전 주', onclick: () => shift(-1) }, '‹'),
    h('h2', null, `${label(from)} – ${label(to)}`),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': '다음 주', onclick: () => shift(1) }, '›'),
    h('button', {
      class: 'btn small', type: 'button',
      onclick: () => { state.date = today; state.month = monthKey(today); ctx.rerender(true); },
    }, '이번 주'));

  const allItems = buildItems(state.data.entries, state.data.shopping, from, to);
  const { frequent, missing } = splitNutrients(nutrientCounts(allItems));
  const counts = nutrientCounts(allItems);
  const mealCount = allItems.filter((i) => i.type === 'meal').length;
  const nutri = h('section', { class: 'card nutri', 'aria-label': '이번 주 영양소 요약' },
    h('strong', null, '🍚 이번 주 영양소'),
    mealCount === 0
      ? h('p', { class: 'muted small' }, '식단을 입력하면 자주 나온 영양소와 아직 없는 영양소를 알려드려요.')
      : [
        h('div', { class: 'tags' }, h('span', { class: 'small muted' }, '자주 나온'),
          frequent.length ? frequent.map((n) => h('span', { class: 'tag' }, `${n} ${counts[n]}`)) : h('span', { class: 'small muted' }, '없음')),
        h('div', { class: 'tags' }, h('span', { class: 'small muted' }, '아직 없는'),
          missing.length ? missing.map((n) => h('span', { class: 'tag miss' }, n)) : h('span', { class: 'small muted' }, '모두 챙겼어요 👍')),
      ]);

  const rows = days.map((d) => {
    const dayItems = items.filter((i) => i.date === d);
    return h('div', { class: 'week-row' },
      h('button', {
        class: `btn small wd${d === today ? ' today' : ''}`, type: 'button', 'aria-label': `${fmtDay(d)}에 일정 추가`,
        onclick: () => { state.date = d; ctx.openSheet({ date: d, type: singleFilter(state) }); },
      }, `${WEEKDAYS_KO[weekdayOf(d)]} ${Number(d.slice(8))}`),
      dayItems.length
        ? h('div', { class: 'list', role: 'list' }, dayItems.map((i) => itemRow(ctx, i)))
        : h('span', { class: 'muted small', style: { padding: '10px 0' } }, '일정 없음'));
  });

  return h('div', { class: 'stack' }, nutri, h('div', { class: 'card' }, head, rows));
}


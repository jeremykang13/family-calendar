// 준비물 화면: 필요/구매완료 탭, 분류별 목록, 합계.
import { h } from './dom.js';
import { SHOP_CATEGORIES, emptyState, fmtWon, itemRow } from './components.js';
import { monthKey, toDateStr } from '../lib/dates.js';

const toItem = (s) => ({
  key: s.id, kind: 'shopping', type: 'shopping', date: s.date || '', title: s.name, time: '',
  done: s.status === 'bought', ref: s,
});

const lineTotal = (s) => (Number(s.price) || 0) * (Number(s.qty) || 1);

export function renderShopping(ctx) {
  const { state } = ctx;
  const tab = state.shopTab;
  const all = state.data.shopping;
  const thisMonth = monthKey(toDateStr(new Date()));

  const need = all.filter((s) => s.status !== 'bought');
  const bought = all.filter((s) => s.status === 'bought')
    .sort((a, b) => (b.boughtAt || 0) - (a.boughtAt || 0));
  const list = tab === 'need' ? need : bought;

  const boughtThisMonth = bought.filter((s) => s.boughtAt && monthKey(toDateStr(new Date(s.boughtAt))) === thisMonth);
  const total = tab === 'need'
    ? { label: '구매 예정 합계', value: need.reduce((n, s) => n + lineTotal(s), 0) }
    : { label: '이번 달 구매 합계', value: boughtThisMonth.reduce((n, s) => n + lineTotal(s), 0) };

  const tabs = h('div', { class: 'seg', role: 'group', 'aria-label': '준비물 상태' },
    [['need', `필요 ${need.length}`], ['bought', `구매완료 ${bought.length}`]].map(([v, label]) => h('button', {
      type: 'button', 'aria-pressed': String(tab === v), onclick: () => { state.shopTab = v; ctx.rerender(true); },
    }, label)));

  const nodes = [h('div', { class: 'row between' }, tabs,
    h('span', { class: 'sum' }, `${total.label} ${fmtWon(total.value)}`))];

  if (!list.length) {
    nodes.push(tab === 'need'
      ? emptyState('🛒', '살 것이 아직 없어요.\n기저귀, 옷, 책, 놀이물품을 적어 두면 잊지 않아요.', '준비물 추가하기',
        () => ctx.openSheet({ type: 'shopping', noDate: true }))
      : emptyState('📦', '구매 완료한 항목이 여기에 쌓여요.', null));
  } else if (tab === 'need') {
    const cats = [...SHOP_CATEGORIES, ...new Set(list.map((s) => s.category).filter((c) => c && !SHOP_CATEGORIES.includes(c)))];
    for (const c of cats) {
      const group = list.filter((s) => (s.category || '기타') === c);
      if (!group.length) continue;
      nodes.push(h('section', { class: 'cat-shopping' }, h('h3', { class: 'group-title' }, `${c}`),
        h('div', { class: 'list', role: 'list' }, group.map((s) => itemRow(ctx, toItem(s))))));
    }
  } else {
    nodes.push(h('div', { class: 'list cat-shopping', role: 'list' }, list.map((s) => itemRow(ctx, toItem(s)))));
  }

  nodes.push(h('button', { class: 'fab', type: 'button', onclick: () => ctx.openSheet({ type: 'shopping', noDate: true }) }, '＋ 준비물 추가'));
  return h('div', { class: 'stack' }, nodes);
}

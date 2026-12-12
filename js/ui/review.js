// 회고 화면: 주간/월간, 부부가 각자 4항목을 쓰고(감사는 마지막), 둘 다 쓰면 나란히 본다.
import { h } from './dom.js';
import { CATEGORIES, achievement } from '../lib/stats.js';
import { buildItems } from '../lib/recurrence.js';
import { keyRange, monthKey, shiftKey, weekKey } from '../lib/dates.js';
import { reviewId, visibleReview } from '../lib/reviews.js';
import { FEELINGS, roleName } from './components.js';

const SAVE_DELAY_MS = 600;

function periodLabel(mode, key) {
  if (mode === 'month') {
    const [y, m] = key.split('-');
    return `${y}년 ${Number(m)}월`;
  }
  const { from, to } = keyRange(key);
  const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;
  return `${md(from)} – ${md(to)}`;
}

export function renderReview(ctx) {
  const { state } = ctx;
  const mode = state.reviewMode;
  const key = state.reviewKey;
  const role = state.role;
  const word = mode === 'week' ? '이번 주' : '이번 달';
  const other = role === 'wife' ? 'husband' : 'wife';
  const today = ctx.today();
  const isCurrent = key === (mode === 'week' ? weekKey(today) : monthKey(today));
  const hide = ctx.profile().hideUntilBoth !== false;
  const view = visibleReview(state.data.reviews, key, role, hide);

  const modeSwitch = h('div', { class: 'seg', role: 'group', 'aria-label': '회고 기간' },
    [['week', '주간'], ['month', '월간']].map(([m, label]) => h('button', {
      type: 'button', 'aria-pressed': String(mode === m),
      onclick: () => {
        state.reviewMode = m;
        state.reviewKey = m === 'week' ? weekKey(today) : monthKey(today);
        ctx.rerender(true);
      },
    }, label)));

  const nav = h('div', { class: 'cal-head' },
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': '이전', onclick: () => { state.reviewKey = shiftKey(key, -1); ctx.rerender(true); } }, '‹'),
    h('h2', null, periodLabel(mode, key), isCurrent ? h('span', { class: 'muted small' }, ` (${word})`) : null),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': '다음', onclick: () => { state.reviewKey = shiftKey(key, 1); ctx.rerender(true); } }, '›'));

  const { from, to } = keyRange(key);
  const a = achievement(buildItems(state.data.entries, state.data.shopping, from, to));
  const pct = a.total ? Math.round((a.done / a.total) * 100) : 0;
  const summary = h('section', { class: 'card stack', 'aria-label': '일정 달성률' },
    h('div', { class: 'row between' }, h('strong', null, `${word} 일정 달성률`), h('strong', null, a.total ? `${pct}% (${a.done}/${a.total})` : '일정 없음')),
    h('div', { class: 'bar', role: 'img', 'aria-label': `달성률 ${pct}%` }, h('span', { style: { width: `${pct}%` } })),
    a.total ? h('div', { class: 'mini-bars' }, CATEGORIES.filter((c) => a.byType[c.code].total).map((c) => {
      const t = a.byType[c.code];
      return h('div', { class: `line cat-${c.code}` },
        h('span', null, `${c.icon} ${c.name}`),
        h('div', { class: 'bar' }, h('span', { style: { width: `${Math.round((t.done / t.total) * 100)}%` } })),
        h('span', { class: 'muted' }, `${t.done}/${t.total}`));
    })) : null);

  const pill = (r) => h('span', { class: `status-pill${view.wrote[r] ? ' done' : ''}` }, `${roleName(r)} ${view.wrote[r] ? '✓' : '아직'}`);
  const status = h('div', { class: 'row', 'aria-label': '작성 현황' }, pill('wife'), pill('husband'));

  const mine = myForm(ctx, { mode, key, role, other, word, doc: view.mine });
  const theirs = theirsCard(view, other, word);

  return h('div', { class: 'stack' }, h('div', { class: 'row between' }, modeSwitch), nav, summary, status,
    h('div', { class: `review-cols${view.theirs ? ' two' : ''}` }, mine, theirs));
}

function myForm(ctx, { mode, key, role, other, word, doc }) {
  const draft = {
    oneLine: (doc && doc.oneLine) || '',
    feeling: { emoji: (doc && doc.feeling && doc.feeling.emoji) || '', note: (doc && doc.feeling && doc.feeling.note) || '' },
    improve: (doc && doc.improve) || '',
    thanks: (doc && doc.thanks) || '',
  };
  let timer = null;
  const flush = () => {
    clearTimeout(timer);
    timer = null;
    ctx.save('reviews', { id: reviewId(key, role), key, role, period: mode, ...draft });
  };
  const queue = () => { clearTimeout(timer); timer = setTimeout(flush, SAVE_DELAY_MS); };
  const bind = (obj, prop) => (e) => { obj[prop] = e.target.value; queue(); };

  const area = (label, hint, obj, prop, props = {}) => h('label', { class: 'field' }, label,
    h('textarea', { value: obj[prop], placeholder: hint, oninput: bind(obj, prop), onblur: () => { if (timer) flush(); }, ...props }));

  const feelBtns = FEELINGS.map((emo) => h('button', {
    type: 'button', 'aria-pressed': String(draft.feeling.emoji === emo), 'aria-label': `감정 ${emo}`,
    onclick: (e) => {
      draft.feeling.emoji = draft.feeling.emoji === emo ? '' : emo;
      e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === draft.feeling.emoji)));
      flush();
    },
  }, emo));

  return h('section', { class: 'card stack' },
    h('h3', null, `내 회고 (${roleName(role)})`),
    area(`${word} 육아 한 줄 기록`, '오늘의 한 문장이면 충분해요', draft, 'oneLine', { rows: 2 }),
    h('div', { class: 'field' }, '느낀 감정', h('div', { class: 'feel' }, feelBtns),
      h('input', {
        type: 'text', placeholder: '한 줄 메모 (선택)', value: draft.feeling.note, 'aria-label': '감정 메모',
        oninput: bind(draft.feeling, 'note'), onblur: () => { if (timer) flush(); },
      })),
    area('우리가 바꿔볼 것', mode === 'week' ? '다음 주에 우리가 한 가지 바꾼다면?' : '다음 달에 우리가 한 가지 바꾼다면?', draft, 'improve', { rows: 3 }),
    area(`${roleName(other)}에게 고마웠던 점`, '작은 것도 좋아요', draft, 'thanks', { rows: 3 }));
}

function theirsCard(view, other, word) {
  const name = roleName(other);
  if (view.theirsHidden) {
    return h('section', { class: 'card' }, h('h3', null, `${name}의 회고`),
      h('p', { class: 'muted' }, `${name}가 ${word} 회고를 작성했어요. 내 회고를 먼저 쓰면 함께 볼 수 있어요.`));
  }
  if (!view.theirs) {
    return h('section', { class: 'card' }, h('h3', null, `${name}의 회고`), h('p', { class: 'muted' }, '아직 작성 전이에요.'));
  }
  const t = view.theirs;
  const line = (label, text) => (text ? h('div', null, h('p', { class: 'small muted' }, label), h('p', { class: 'quote' }, text)) : null);
  return h('section', { class: 'card stack' }, h('h3', null, `${name}의 회고`),
    line(`${word} 한 줄`, t.oneLine),
    t.feeling && (t.feeling.emoji || t.feeling.note) ? line('느낀 감정', `${t.feeling.emoji || ''} ${t.feeling.note || ''}`.trim()) : null,
    line('우리가 바꿔볼 것', t.improve),
    line('고마웠던 점', t.thanks));
}

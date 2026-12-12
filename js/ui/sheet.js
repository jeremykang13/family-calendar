// 빠른 추가/수정 시트. 필수는 영역·제목·날짜뿐이고, 나머지는 "상세 입력 더보기" 안에 둔다.
import { h, newId } from './dom.js';
import { CATEGORIES, NUTRIENTS } from '../lib/stats.js';
import { validateEntry } from '../lib/validate.js';
import { skipDate } from '../lib/recurrence.js';
import {
  WEEKDAYS_KO, HOME_KINDS, MEAL_SLOTS, REACTIONS, OUTING_STATUS, OUTING_KINDS, SHOP_CATEGORIES,
  roleName, fmtClock,
} from './components.js';

const isRepeating = (r) => Boolean(r && r.repeat && r.repeat.weekdays && r.repeat.weekdays.length);

function formFromRef(item) {
  const r = item.ref;
  const f = {
    type: item.type, title: item.kind === 'shopping' ? r.name : r.title, date: r.date || '', noDate: !r.date,
    time: r.time || '', memo: r.memo || '',
    kind: r.kind || 'play', duration: r.duration || '', prep: r.prep || '',
    org: r.org || '', endTime: r.endTime || '', place: r.place || '', cost: r.cost || '',
    slot: r.slot || 'lunch', nutrients: [...(r.nutrients || [])], reaction: r.reaction || '',
    outKind: r.outKind || 'spot', link: r.link || '', needsReservation: Boolean(r.needsReservation),
    status: r.status || 'wish',
    category: r.category || '기타', qty: r.qty || 1, price: r.price || '', assignee: r.assignee || '',
    weekdays: [...((r.repeat && r.repeat.weekdays) || [])], until: (r.repeat && r.repeat.until) || '',
  };
  if (item.kind === 'shopping') f.status = 'need';
  return f;
}

function blankForm(type, date) {
  return {
    type, title: '', date, noDate: false, time: '', memo: '',
    kind: 'play', duration: '', prep: '',
    org: '', endTime: '', place: '', cost: '',
    slot: 'lunch', nutrients: [], reaction: '',
    outKind: 'spot', link: '', needsReservation: false, status: 'wish',
    category: '기타', qty: 1, price: '', assignee: '',
    weekdays: [], until: '',
  };
}

export function openSheet(ctx, { item, type, date, noDate } = {}) {
  const editing = Boolean(item);
  const ref = editing ? item.ref : null;
  const f = editing ? formFromRef(item) : blankForm(type || 'home', date || ctx.state.date);
  if (!editing && noDate) f.noDate = true;
  const collection = () => (f.type === 'shopping' ? 'shopping' : 'entries');
  let showDetails = editing;
  let error = '';
  let confirmDelete = false;

  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': editing ? '일정 수정' : '일정 추가' });
  const root = h('div', { class: 'backdrop', onclick: (e) => { if (e.target === root) close(); } }, sheet);

  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  function close() {
    document.removeEventListener('keydown', onKey);
    root.remove();
  }

  const field = (label, input) => h('label', { class: 'field' }, label, input);
  const text = (key, props = {}) => h('input', {
    type: 'text', value: f[key] || '', oninput: (e) => { f[key] = e.target.value; }, ...props,
  });
  const num = (key, props = {}) => h('input', {
    type: 'number', inputMode: 'numeric', min: '0', value: f[key] === '' ? '' : f[key],
    oninput: (e) => { f[key] = e.target.value; }, ...props,
  });
  const select = (key, options, blank) => h('select', { onchange: (e) => { f[key] = e.target.value; } },
    blank ? h('option', { value: '' }, blank) : null,
    Object.entries(options).map(([v, label]) => h('option', { value: v, selected: f[key] === v }, label)));

  function detailFields() {
    const out = [];
    if (f.type !== 'shopping') out.push(field('시간 (선택)', h('input', { type: 'time', value: f.time, oninput: (e) => { f.time = e.target.value; } })));
    switch (f.type) {
      case 'home':
        out.push(h('div', { class: 'field-row' },
          field('활동 유형', select('kind', HOME_KINDS)),
          field('소요 시간(분)', num('duration'))));
        out.push(field('준비물 메모', text('prep')));
        break;
      case 'private':
        out.push(field('기관명', text('org', { placeholder: '예: 발레 학원, 문화센터' })));
        out.push(field('끝나는 시간', h('input', { type: 'time', value: f.endTime, oninput: (e) => { f.endTime = e.target.value; } })));
        out.push(h('div', { class: 'field-row' }, field('장소', text('place')), field('비용(원)', num('cost'))));
        break;
      case 'meal':
        out.push(field('끼니', select('slot', MEAL_SLOTS)));
        out.push(h('div', { class: 'field' }, '영양소 태그',
          h('div', { class: 'chips', role: 'group', 'aria-label': '영양소 태그' },
            NUTRIENTS.map((n) => h('button', {
              type: 'button', class: `chip cat-meal${f.nutrients.includes(n) ? ' on' : ''}`,
              'aria-pressed': String(f.nutrients.includes(n)),
              onclick: () => {
                f.nutrients = f.nutrients.includes(n) ? f.nutrients.filter((x) => x !== n) : [...f.nutrients, n];
                draw();
              },
            }, n)))));
        out.push(field('아이 반응', select('reaction', REACTIONS, '선택 안 함')));
        break;
      case 'outing':
        out.push(h('div', { class: 'field-row' }, field('장소', text('place')), field('유형', select('outKind', OUTING_KINDS))));
        out.push(field('상태', select('status', OUTING_STATUS)));
        out.push(field('링크', text('link', { type: 'url', placeholder: 'https://' })));
        out.push(h('div', { class: 'field-row' }, field('비용(원)', num('cost')), field('준비물', text('prep'))));
        out.push(h('label', { class: 'check-line' },
          h('input', { type: 'checkbox', checked: f.needsReservation, onchange: (e) => { f.needsReservation = e.target.checked; } }),
          '예약이 필요해요'));
        break;
      case 'shopping':
        out.push(h('div', { class: 'field-row' },
          field('분류', h('select', { onchange: (e) => { f.category = e.target.value; } },
            SHOP_CATEGORIES.map((c) => h('option', { value: c, selected: f.category === c }, c)))),
          field('수량', num('qty', { min: '1' }))));
        out.push(h('div', { class: 'field-row' }, field('예상 금액(원)', num('price')),
          field('담당', h('select', { onchange: (e) => { f.assignee = e.target.value; } },
            [['', '미정'], ['wife', '아내'], ['husband', '남편']].map(([v, l]) => h('option', { value: v, selected: f.assignee === v }, l))))));
        out.push(field('구매 링크', text('link', { type: 'url', placeholder: 'https://' })));
        break;
      default:
    }
    if (f.type === 'home' || f.type === 'private') {
      out.push(h('div', { class: 'field' }, '매주 반복할 요일',
        h('div', { class: 'wd-pick', role: 'group', 'aria-label': '반복 요일' },
          [1, 2, 3, 4, 5, 6, 0].map((wd) => h('button', {
            type: 'button', 'aria-pressed': String(f.weekdays.includes(wd)), 'aria-label': `${WEEKDAYS_KO[wd]}요일`,
            onclick: () => {
              f.weekdays = f.weekdays.includes(wd) ? f.weekdays.filter((x) => x !== wd) : [...f.weekdays, wd];
              draw();
            },
          }, WEEKDAYS_KO[wd])))));
      if (f.weekdays.length) {
        out.push(field('반복 종료일 (비우면 계속)', h('input', { type: 'date', value: f.until, oninput: (e) => { f.until = e.target.value; } })));
      }
    }
    out.push(field('메모', h('textarea', { value: f.memo, oninput: (e) => { f.memo = e.target.value; } })));
    return out;
  }

  function buildDoc() {
    const date = f.noDate ? '' : f.date;
    const id = ref ? ref.id : newId();
    if (f.type === 'shopping') {
      return {
        ...(ref || {}), id, name: f.title.trim(), date, category: f.category,
        qty: Math.max(1, Number(f.qty) || 1), price: f.price === '' ? 0 : Number(f.price),
        link: f.link.trim(), assignee: f.assignee, memo: f.memo.trim(),
        status: (ref && ref.status) || 'need',
      };
    }
    const doc = {
      ...(ref || {}), id, type: f.type, title: f.title.trim(), date, time: f.time, memo: f.memo.trim(),
      done: ref ? Boolean(ref.done) : false, skipDates: (ref && ref.skipDates) || [], doneDates: (ref && ref.doneDates) || [],
    };
    if (f.type === 'home') Object.assign(doc, { kind: f.kind, duration: f.duration === '' ? '' : Number(f.duration), prep: f.prep.trim() });
    if (f.type === 'private') Object.assign(doc, { org: f.org.trim(), endTime: f.endTime, place: f.place.trim(), cost: f.cost === '' ? '' : Number(f.cost) });
    if (f.type === 'meal') Object.assign(doc, { slot: f.slot, nutrients: f.nutrients, reaction: f.reaction });
    if (f.type === 'outing') {
      Object.assign(doc, {
        place: f.place.trim(), outKind: f.outKind, link: f.link.trim(), cost: f.cost === '' ? '' : Number(f.cost),
        needsReservation: f.needsReservation, prep: f.prep.trim(), status: f.status,
      });
    }
    doc.repeat = (f.type === 'home' || f.type === 'private') && f.weekdays.length
      ? { weekdays: [...f.weekdays].sort(), until: f.until || null }
      : null;
    return doc;
  }

  function submit() {
    const v = validateEntry({ type: f.type, title: f.title, date: f.noDate ? '' : f.date });
    if (!v.ok) { error = v.message; draw(); return; }
    const doc = buildDoc();
    ctx.save(collection(), doc, { action: editing ? 'edit' : 'add', type: f.type, targetDate: doc.date, title: f.title.trim() });
    close();
  }

  function remove() {
    if (!confirmDelete) { confirmDelete = true; draw(); return; }
    ctx.remove(collection(), ref.id, { action: 'delete', type: f.type, targetDate: ref.date || '', title: f.title });
    close();
  }

  function removeOnce() {
    ctx.save('entries', skipDate(ref, item.date), { action: 'delete', type: f.type, targetDate: item.date, title: f.title });
    close();
  }

  function draw() {
    const dateLabel = isRepeating(ref) ? '시작 날짜' : '날짜';
    const noDateLabel = f.type === 'outing' ? '날짜 미정 (가고 싶은 곳으로 저장)' : f.type === 'shopping' ? '날짜 없음 (준비물 목록에만)' : null;
    sheet.replaceChildren(
      h('div', { class: 'sheet-head' },
        h('h2', null, editing ? '일정 수정' : '일정 추가'),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': '닫기', onclick: close }, '✕')),
      h('div', { class: 'stack' },
        h('div', { class: 'cat-pick', role: 'group', 'aria-label': '영역 선택' },
          CATEGORIES.map((c) => h('button', {
            type: 'button', class: `cat-${c.code}`, 'aria-pressed': String(f.type === c.code), disabled: editing,
            onclick: () => { f.type = c.code; if (c.code === 'shopping' || c.code === 'outing') f.noDate = false; draw(); },
          }, h('span', { class: 'ic', 'aria-hidden': 'true' }, c.icon), c.name))),
        field(f.type === 'shopping' ? '품목' : f.type === 'meal' ? '메뉴' : '제목',
          text('title', { id: 'sheet-title', placeholder: placeholderFor(f.type), maxLength: 80 })),
        field(dateLabel, h('input', { type: 'date', value: f.date, disabled: f.noDate, oninput: (e) => { f.date = e.target.value; } })),
        noDateLabel ? h('label', { class: 'check-line' },
          h('input', { type: 'checkbox', checked: f.noDate, onchange: (e) => { f.noDate = e.target.checked; draw(); } }), noDateLabel) : null,
        isRepeating(ref) ? h('p', { class: 'small muted' }, '반복 일정은 수정하면 모든 날짜에 적용돼요.') : null,
        h('button', { class: 'btn', type: 'button', onclick: () => { showDetails = !showDetails; draw(); }, 'aria-expanded': String(showDetails) },
          showDetails ? '상세 입력 접기 ▴' : '상세 입력 더보기 ▾'),
        showDetails ? h('div', { class: 'stack' }, detailFields()) : null,
        error ? h('p', { class: 'err', role: 'alert' }, error) : null,
        h('div', { class: 'sheet-foot' },
          h('button', { class: 'btn primary', type: 'button', onclick: submit }, '저장'),
          editing ? h('button', { class: `btn danger${confirmDelete ? ' confirm' : ''}`, type: 'button', onclick: remove },
            confirmDelete ? '정말 삭제할까요?' : '삭제') : null,
          editing && isRepeating(ref) ? h('button', { class: 'btn', type: 'button', onclick: removeOnce }, '이번 하루만 삭제') : null),
        editing ? h('p', { class: 'audit' }, auditText(ref)) : null));
  }

  draw();
  document.getElementById('overlay-root').append(root);
  if (!editing) setTimeout(() => { const t = document.getElementById('sheet-title'); if (t) t.focus(); }, 30);
  return close;
}

function placeholderFor(type) {
  return {
    home: '예: 블록 쌓기, 그림책 3권', private: '예: 발레 수업', meal: '예: 연어 오트밀죽',
    outing: '예: 서울숲 나들이', shopping: '예: 기저귀 4단계',
  }[type] || '';
}

function auditText(r) {
  const made = r.createdBy ? `작성: ${roleName(r.createdBy)}` : '';
  const edit = r.updatedBy && r.updatedAt ? `마지막 수정: ${roleName(r.updatedBy)}, ${fmtClock(r.updatedAt)}` : '';
  return [made, edit].filter(Boolean).join(' · ');
}

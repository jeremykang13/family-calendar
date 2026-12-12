// 일정(entries)과 구매(shopping)를 화면용 항목(Item)으로 펼친다.
// 반복 일정은 규칙만 저장하고, 완료는 doneDates[]·하루 삭제는 skipDates[]에 날짜별로 기록한다.
import { addDays, weekdayOf } from './dates.js';

const isRepeating = (e) => Boolean(e.repeat && e.repeat.weekdays && e.repeat.weekdays.length);

function entryItem(entry, date, done) {
  return {
    key: `${entry.id}@${date}`,
    kind: 'entry',
    type: entry.type,
    date,
    title: entry.title || '',
    time: entry.time || '',
    done,
    ref: entry,
  };
}

function expandEntry(entry, from, to) {
  if (!entry.date) return [];
  if (!isRepeating(entry)) {
    return entry.date >= from && entry.date <= to ? [entryItem(entry, entry.date, Boolean(entry.done))] : [];
  }
  const skip = new Set(entry.skipDates || []);
  const doneSet = new Set(entry.doneDates || []);
  const start = entry.date > from ? entry.date : from;
  const end = entry.repeat.until && entry.repeat.until < to ? entry.repeat.until : to;
  const out = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (!entry.repeat.weekdays.includes(weekdayOf(d)) || skip.has(d)) continue;
    out.push(entryItem(entry, d, doneSet.has(d)));
  }
  return out;
}

export function buildItems(entries, shopping, from, to) {
  const items = [];
  for (const e of entries || []) items.push(...expandEntry(e, from, to));
  for (const s of shopping || []) {
    if (!s.date || s.date < from || s.date > to) continue;
    items.push({
      key: `${s.id}@${s.date}`,
      kind: 'shopping',
      type: 'shopping',
      date: s.date,
      title: s.name || '',
      time: '',
      done: s.status === 'bought',
      ref: s,
    });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

export function toggleDone(entry, date) {
  if (!isRepeating(entry)) return { ...entry, done: !entry.done };
  const set = new Set(entry.doneDates || []);
  if (set.has(date)) set.delete(date);
  else set.add(date);
  return { ...entry, doneDates: [...set].sort() };
}

export function skipDate(entry, date) {
  const set = new Set(entry.skipDates || []);
  set.add(date);
  return { ...entry, skipDates: [...set].sort() };
}

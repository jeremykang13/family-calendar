// 날짜 유틸. 날짜는 로컬 'YYYY-MM-DD' 문자열, 주는 월요일 시작(ISO).
// 내부 계산은 UTC 정오 기준 Date를 써서 시간대·서머타임 오차를 피한다.

const pad = (n) => String(n).padStart(2, '0');

export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

function fromUtc(date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function toDateStr(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(str, n) {
  const d = parseDate(str);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUtc(d);
}

/** 일요일=0 … 토요일=6 */
export function weekdayOf(str) {
  return parseDate(str).getUTCDay();
}

const mondayOffset = (str) => (weekdayOf(str) + 6) % 7;

export function weekRange(str) {
  const from = addDays(str, -mondayOffset(str));
  return { from, to: addDays(from, 6) };
}

export function monthRange(str) {
  const [y, m] = str.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
  return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(last)}` };
}

export function monthKey(str) {
  return str.slice(0, 7);
}

export function weekKey(str) {
  const thursday = addDays(str, 3 - mondayOffset(str));
  const year = Number(thursday.slice(0, 4));
  const jan1 = `${year}-01-01`;
  const dayOfYear = Math.round((parseDate(thursday) - parseDate(jan1)) / 86400000);
  return `${year}-W${pad(Math.floor(dayOfYear / 7) + 1)}`;
}

/** 월요일 시작 달력 격자: 행(주) 배열, 각 행은 7개의 날짜 문자열. */
export function monthGrid(year, month) {
  const { from, to } = monthRange(`${year}-${pad(month)}-01`);
  let cur = weekRange(from).from;
  const end = weekRange(to).to;
  const rows = [];
  while (cur <= end) {
    const row = [];
    for (let i = 0; i < 7; i++) row.push(addDays(cur, i));
    rows.push(row);
    cur = addDays(cur, 7);
  }
  return rows;
}

/** '2026-W50' 또는 '2026-12' → { from, to } */
export function keyRange(key) {
  if (key.includes('-W')) {
    const [y, w] = key.split('-W').map(Number);
    const jan4 = `${y}-01-04`;
    const week1Monday = addDays(jan4, -mondayOffset(jan4));
    const from = addDays(week1Monday, (w - 1) * 7);
    return { from, to: addDays(from, 6) };
  }
  return monthRange(`${key}-01`);
}

export function shiftKey(key, n) {
  if (key.includes('-W')) {
    return weekKey(addDays(keyRange(key).from, 7 * n));
  }
  const [y, m] = key.split('-').map(Number);
  const idx = y * 12 + (m - 1) + n;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}

/** 생년월일 → 만 개월 수. 날짜가 비었으면 null. */
export function ageInMonths(birth, today) {
  if (!birth) return null;
  const [by, bm, bd] = birth.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  let months = (ty - by) * 12 + (tm - bm);
  if (td < bd) months -= 1;
  return Math.max(months, 0);
}

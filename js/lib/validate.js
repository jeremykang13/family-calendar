// 입력 검증. 반환: { ok, message }
import { CATEGORIES } from './stats.js';
import { parseDate } from './dates.js';

const DATE_OPTIONAL = new Set(['outing', 'shopping']);

function isRealDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = parseDate(str);
  const [y, m, day] = str.split('-').map(Number);
  return d.getUTCFullYear() === y && d.getUTCMonth() === m - 1 && d.getUTCDate() === day;
}

export function validateEntry({ type, title, date }) {
  if (!CATEGORIES.some((c) => c.code === type)) {
    return { ok: false, message: '영역을 선택해 주세요' };
  }
  if (!title || !title.trim()) return { ok: false, message: '제목을 입력해 주세요' };
  if (!date) {
    return DATE_OPTIONAL.has(type) ? { ok: true, message: '' } : { ok: false, message: '날짜를 선택해 주세요' };
  }
  if (!isRealDate(date)) return { ok: false, message: '날짜를 확인해 주세요' };
  return { ok: true, message: '' };
}

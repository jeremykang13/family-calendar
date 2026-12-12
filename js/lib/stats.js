// 영역·영양소 상수와 달성률/영양소 빈도 계산.

export const CATEGORIES = [
  { code: 'home', name: '가정교육', icon: '🧸' },
  { code: 'private', name: '사교육', icon: '🩰' },
  { code: 'meal', name: '식단', icon: '🍚' },
  { code: 'outing', name: '야외활동', icon: '🌳' },
  { code: 'shopping', name: '준비물', icon: '🛒' },
];

export const NUTRIENTS = ['단백질', '칼슘', '비타민', '베타카로틴', '철분', '식이섬유'];

export function achievement(items) {
  const byType = Object.fromEntries(CATEGORIES.map((c) => [c.code, { done: 0, total: 0 }]));
  let done = 0;
  let total = 0;
  for (const it of items) {
    total += 1;
    if (it.done) done += 1;
    const bucket = byType[it.type];
    if (bucket) {
      bucket.total += 1;
      if (it.done) bucket.done += 1;
    }
  }
  return { done, total, byType };
}

export function nutrientCounts(items) {
  const counts = Object.fromEntries(NUTRIENTS.map((n) => [n, 0]));
  for (const it of items) {
    if (it.type !== 'meal') continue;
    for (const n of (it.ref && it.ref.nutrients) || []) {
      if (n in counts) counts[n] += 1;
    }
  }
  return counts;
}

export function splitNutrients(counts) {
  const frequent = NUTRIENTS.filter((n) => counts[n] > 0)
    .sort((a, b) => counts[b] - counts[a] || NUTRIENTS.indexOf(a) - NUTRIENTS.indexOf(b));
  const missing = NUTRIENTS.filter((n) => !counts[n]);
  return { frequent, missing };
}

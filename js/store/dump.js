// 저장소 공통: 컬렉션 이름과 백업(JSON) 형식 검증.

export const NAMES = ['meta', 'entries', 'shopping', 'reviews', 'activity'];

export function assertName(name) {
  if (!NAMES.includes(name)) throw new Error(`알 수 없는 컬렉션: ${name}`);
}

export function assertDoc(doc) {
  if (!doc || typeof doc !== 'object' || typeof doc.id !== 'string' || !doc.id) {
    throw new Error('문서에는 문자열 id가 필요해요');
  }
}

export function emptyDump() {
  return { version: 1, ...Object.fromEntries(NAMES.map((n) => [n, []])) };
}

/** 불러오기 전에 전체를 검증한다. 하나라도 잘못되면 아무것도 적용하지 않도록 먼저 던진다. */
export function validateDump(dump) {
  if (!dump || typeof dump !== 'object' || Array.isArray(dump)) {
    throw new Error('백업 파일 형식이 아니에요');
  }
  for (const name of NAMES) {
    if (dump[name] === undefined) continue;
    if (!Array.isArray(dump[name])) throw new Error(`백업 파일의 ${name} 형식이 잘못됐어요`);
    dump[name].forEach(assertDoc);
  }
}

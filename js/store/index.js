// 가족 코드 결정과 저장소 선택.
// firebase-config.js가 비어 있으면 localStorage 체험 모드, 값이 있으면 Firestore를 쓴다.
import { firebaseConfig } from '../../firebase-config.js';
import { createLocalStore } from './local.js';

const CODE_RE = /^[A-Za-z0-9]{20,}$/;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const LAST_CODE_KEY = 'family:lastCode';

export function newFamilyCode() {
  let out = '';
  while (out.length < 24) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    for (const b of bytes) {
      // 62*4=248 미만만 써서 나머지 연산 편향을 없앤다
      if (b < 248 && out.length < 24) out += ALPHABET[b % 62];
    }
  }
  return out;
}

/** 주소의 #코드 > 이 기기에 저장된 코드 > 새로 만들기 */
export function resolveFamilyCode(hash, storage) {
  const fromHash = (hash || '').replace(/^#/, '');
  if (CODE_RE.test(fromHash)) {
    storage.setItem(LAST_CODE_KEY, fromHash);
    return { code: fromHash, created: false };
  }
  const last = storage.getItem(LAST_CODE_KEY);
  if (last && CODE_RE.test(last)) return { code: last, created: false };
  const code = newFamilyCode();
  storage.setItem(LAST_CODE_KEY, code);
  return { code, created: true };
}

export async function createStore(code) {
  if (firebaseConfig) {
    const { createFirestoreStore } = await import('./firestore.js');
    return createFirestoreStore(code, firebaseConfig);
  }
  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(`family-${code}`) : undefined;
  return createLocalStore(code, { storage: globalThis.localStorage, channel });
}

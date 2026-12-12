import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalStore } from '../js/store/local.js';
import { resolveFamilyCode, newFamilyCode } from '../js/store/index.js';

const CODE = 'a'.repeat(24);

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

/** 두 스토어 사이에서 동기적으로 메시지를 전달하는 가짜 채널 한 쌍 */
function channelPair() {
  const a = { onmessage: null, postMessage: (m) => b.onmessage && b.onmessage({ data: m }) };
  const b = { onmessage: null, postMessage: (m) => a.onmessage && a.onmessage({ data: m }) };
  return [a, b];
}

test('subscribe: 구독 즉시 현재 값을 주고, 저장·삭제 때마다 다시 준다', () => {
  const store = createLocalStore(CODE, { storage: memoryStorage() });
  const seen = [];
  store.subscribe('entries', (docs) => seen.push(docs.map((d) => d.id)));
  store.save('entries', { id: 'e1', title: 'a' });
  store.save('entries', { id: 'e2', title: 'b' });
  store.remove('entries', 'e1');
  assert.deepEqual(seen, [[], ['e1'], ['e1', 'e2'], ['e2']]);
});

test('save: 같은 id는 덮어쓰고 개수는 늘지 않는다', () => {
  const store = createLocalStore(CODE, { storage: memoryStorage() });
  let last;
  store.subscribe('entries', (d) => { last = d; });
  store.save('entries', { id: 'e1', title: 'old' });
  store.save('entries', { id: 'e1', title: 'new' });
  assert.equal(last.length, 1);
  assert.equal(last[0].title, 'new');
});

test('unsubscribe 후에는 알림이 오지 않는다', () => {
  const store = createLocalStore(CODE, { storage: memoryStorage() });
  let calls = 0;
  const off = store.subscribe('entries', () => { calls += 1; });
  off();
  store.save('entries', { id: 'e1' });
  assert.equal(calls, 1); // 구독 직후 1번뿐
});

test('같은 가족 코드의 다른 탭에 변경이 전달된다', () => {
  const storage = memoryStorage();
  const [ca, cb] = channelPair();
  const tabA = createLocalStore(CODE, { storage, channel: ca });
  const tabB = createLocalStore(CODE, { storage, channel: cb });
  let seenByB;
  tabB.subscribe('entries', (d) => { seenByB = d; });
  tabA.save('entries', { id: 'e1', title: 'from A' });
  assert.equal(seenByB.length, 1);
  assert.equal(seenByB[0].title, 'from A');
});

test('다른 가족 코드의 데이터는 보이지 않는다', () => {
  const storage = memoryStorage();
  const one = createLocalStore(CODE, { storage });
  const two = createLocalStore('b'.repeat(24), { storage });
  one.save('entries', { id: 'e1' });
  let seen;
  two.subscribe('entries', (d) => { seen = d; });
  assert.deepEqual(seen, []);
});

test('exportAll → importAll 왕복', async () => {
  const src = createLocalStore(CODE, { storage: memoryStorage() });
  src.save('entries', { id: 'e1', title: 'a' });
  src.save('shopping', { id: 's1', name: '기저귀' });
  src.save('reviews', { id: '2026-W50_wife', oneLine: '좋았다' });
  src.save('meta', { id: 'profile', childName: '하루' });
  const dump = await src.exportAll();
  assert.equal(JSON.stringify(dump).includes(CODE), false, '내보내기에 가족 코드가 들어가면 안 된다');

  const dst = createLocalStore('c'.repeat(24), { storage: memoryStorage() });
  await dst.importAll(dump);
  assert.deepEqual(await dst.exportAll(), dump);
});

test('importAll: 형식이 잘못되면 거절하고 기존 데이터를 지키지 않는 부분 적용도 없다', async () => {
  const store = createLocalStore(CODE, { storage: memoryStorage() });
  store.save('entries', { id: 'keep' });
  await assert.rejects(() => store.importAll({ entries: 'nope' }));
  await assert.rejects(() => store.importAll(null));
  let seen;
  store.subscribe('entries', (d) => { seen = d; });
  assert.deepEqual(seen.map((d) => d.id), ['keep']);
});

test('migrateTo: 새 코드로 복사하고 옛 코드는 비운다', async () => {
  const storage = memoryStorage();
  const store = createLocalStore(CODE, { storage });
  store.save('entries', { id: 'e1', title: 'a' });
  store.save('meta', { id: 'profile', childName: '하루' });
  const newCode = 'd'.repeat(24);
  await store.migrateTo(newCode);

  const moved = createLocalStore(newCode, { storage });
  const old = createLocalStore(CODE, { storage });
  let m; let o;
  moved.subscribe('entries', (d) => { m = d; });
  old.subscribe('entries', (d) => { o = d; });
  assert.equal(m.length, 1);
  assert.deepEqual(o, []);
});

test('onSaveState: 저장 시 saving → saved', () => {
  const store = createLocalStore(CODE, { storage: memoryStorage() });
  const states = [];
  store.onSaveState((s) => states.push(s));
  store.save('entries', { id: 'e1' });
  assert.deepEqual(states, ['saving', 'saved']);
});

test('save: id가 없으면 거절', () => {
  const store = createLocalStore(CODE, { storage: memoryStorage() });
  assert.throws(() => store.save('entries', { title: 'x' }));
});

test('newFamilyCode: 24자 영숫자, 매번 다름', () => {
  const a = newFamilyCode();
  const b = newFamilyCode();
  assert.match(a, /^[A-Za-z0-9]{24}$/);
  assert.notEqual(a, b);
});

test('resolveFamilyCode: 주소 > 저장된 값 > 새로 만들기', () => {
  const storage = memoryStorage();
  const fromHash = resolveFamilyCode(`#${CODE}`, storage);
  assert.deepEqual(fromHash, { code: CODE, created: false });

  const remembered = resolveFamilyCode('', storage);
  assert.deepEqual(remembered, { code: CODE, created: false });

  const fresh = resolveFamilyCode('', memoryStorage());
  assert.equal(fresh.created, true);
  assert.match(fresh.code, /^[A-Za-z0-9]{24}$/);
});

test('resolveFamilyCode: 너무 짧거나 이상한 주소 값은 무시한다', () => {
  const storage = memoryStorage();
  const r = resolveFamilyCode('#abc', storage);
  assert.equal(r.created, true);
  assert.notEqual(r.code, 'abc');
  const r2 = resolveFamilyCode('#' + 'a/b'.repeat(10), memoryStorage());
  assert.equal(r2.created, true);
});

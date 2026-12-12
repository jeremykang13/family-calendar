// Firestore 어댑터. 경로: families/{가족코드}/{컬렉션}/{id}
// 주의: 실제 Firebase 프로젝트 없이는 검증하지 못했다. M0 설정 후 두 기기로 동작을 확인할 것.
import { NAMES, assertName, assertDoc, emptyDump, validateDump } from './dump.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
const BATCH_LIMIT = 400;

export async function createFirestoreStore(code, config) {
  const [{ initializeApp }, fs] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);

  const app = initializeApp(config);
  let db;
  try {
    // 오프라인에서도 열리고, 연결되면 동기화된다. 지원하지 않는 환경이면 일반 모드로 대체.
    db = fs.initializeFirestore(app, {
      localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
    });
  } catch {
    db = fs.getFirestore(app);
  }

  const coll = (c, name) => fs.collection(db, 'families', c, name);
  const ref = (c, name, id) => fs.doc(db, 'families', c, name, id);
  const clean = (obj) => JSON.parse(JSON.stringify(obj)); // undefined 제거

  const stateListeners = new Set();
  const emitState = (s) => stateListeners.forEach((cb) => cb(s));
  let pending = 0;
  let failed = false;
  const track = (promise) => {
    pending += 1;
    emitState('saving');
    return promise
      .catch((err) => { failed = true; throw err; })
      .finally(() => {
        pending -= 1;
        if (pending === 0) {
          emitState(failed ? 'error' : 'saved');
          failed = false;
        }
      });
  };

  async function readAll(c, name) {
    const snap = await fs.getDocs(coll(c, name));
    return snap.docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => a.id.localeCompare(b.id));
  }

  async function commitInBatches(ops) {
    for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
      const batch = fs.writeBatch(db);
      for (const op of ops.slice(i, i + BATCH_LIMIT)) op(batch);
      await batch.commit();
    }
  }

  return {
    mode: 'cloud',

    subscribe(name, cb) {
      assertName(name);
      return fs.onSnapshot(
        coll(code, name),
        (snap) => cb(snap.docs.map((d) => ({ ...d.data(), id: d.id }))),
        () => emitState('error'),
      );
    },

    save(name, doc) {
      assertName(name);
      assertDoc(doc);
      const { id, ...rest } = doc;
      return track(fs.setDoc(ref(code, name, id), clean(rest)));
    },

    remove(name, id) {
      assertName(name);
      return track(fs.deleteDoc(ref(code, name, id)));
    },

    async exportAll() {
      const dump = emptyDump();
      for (const name of NAMES) dump[name] = await readAll(code, name);
      return dump;
    },

    async importAll(dump) {
      validateDump(dump);
      const ops = [];
      for (const name of NAMES) {
        for (const { id, ...rest } of dump[name] || []) {
          ops.push((b) => b.set(ref(code, name, id), clean(rest)));
        }
      }
      await track(commitInBatches(ops));
    },

    async migrateTo(newCode) {
      const all = {};
      for (const name of NAMES) all[name] = await readAll(code, name);
      const copy = [];
      for (const name of NAMES) {
        for (const { id, ...rest } of all[name]) copy.push((b) => b.set(ref(newCode, name, id), clean(rest)));
      }
      await track(commitInBatches(copy)); // 새 코드에 다 쓴 다음에만 옛 데이터를 지운다
      const del = [];
      for (const name of NAMES) {
        for (const { id } of all[name]) del.push((b) => b.delete(ref(code, name, id)));
      }
      await track(commitInBatches(del));
    },

    onSaveState(cb) {
      stateListeners.add(cb);
      return () => stateListeners.delete(cb);
    },
  };
}

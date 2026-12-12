// localStorage 어댑터(체험 모드). 같은 브라우저의 다른 탭과는 BroadcastChannel로 동기화한다.
import { NAMES, assertName, assertDoc, emptyDump, validateDump } from './dump.js';

const keyOf = (code, name) => `family:${code}:${name}`;

export function createLocalStore(code, { storage = globalThis.localStorage, channel } = {}) {
  const listeners = Object.fromEntries(NAMES.map((n) => [n, new Set()]));
  const stateListeners = new Set();

  const read = (c, name) => {
    try {
      const parsed = JSON.parse(storage.getItem(keyOf(c, name)) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };
  const write = (c, name, docs) => storage.setItem(keyOf(c, name), JSON.stringify(docs));
  const emitState = (s) => stateListeners.forEach((cb) => cb(s));
  const notify = (name) => {
    const docs = read(code, name);
    listeners[name].forEach((cb) => cb(docs));
  };

  if (channel) {
    channel.onmessage = (e) => {
      const m = e && e.data;
      if (m && m.code === code && NAMES.includes(m.name)) notify(m.name);
    };
  }
  const announce = (name) => {
    notify(name);
    if (channel) channel.postMessage({ code, name });
  };

  return {
    mode: 'local',

    subscribe(name, cb) {
      assertName(name);
      listeners[name].add(cb);
      cb(read(code, name));
      return () => listeners[name].delete(cb);
    },

    save(name, doc) {
      assertName(name);
      assertDoc(doc);
      emitState('saving');
      try {
        const docs = read(code, name);
        const i = docs.findIndex((d) => d.id === doc.id);
        const copy = JSON.parse(JSON.stringify(doc));
        if (i >= 0) docs[i] = copy;
        else docs.push(copy);
        write(code, name, docs);
      } catch (err) {
        emitState('error');
        throw err;
      }
      announce(name);
      emitState('saved');
    },

    remove(name, id) {
      assertName(name);
      emitState('saving');
      try {
        write(code, name, read(code, name).filter((d) => d.id !== id));
      } catch (err) {
        emitState('error');
        throw err;
      }
      announce(name);
      emitState('saved');
    },

    async exportAll() {
      const dump = emptyDump();
      for (const name of NAMES) dump[name] = read(code, name);
      return dump;
    },

    async importAll(dump) {
      validateDump(dump);
      for (const name of NAMES) {
        if (!dump[name]) continue;
        const byId = new Map(read(code, name).map((d) => [d.id, d]));
        for (const d of dump[name]) byId.set(d.id, JSON.parse(JSON.stringify(d)));
        write(code, name, [...byId.values()]);
        announce(name);
      }
    },

    async migrateTo(newCode) {
      for (const name of NAMES) write(newCode, name, read(code, name));
      for (const name of NAMES) {
        storage.removeItem(keyOf(code, name));
        notify(name);
      }
    },

    onSaveState(cb) {
      stateListeners.add(cb);
      return () => stateListeners.delete(cb);
    },
  };
}

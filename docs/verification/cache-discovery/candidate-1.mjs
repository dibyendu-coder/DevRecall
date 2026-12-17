export function createCache(load) {
  const values = new Map();
  const pending = new Map();
  const generations = new Map();

  return {
    async get(key) {
      if (values.has(key)) return values.get(key);

      const generation = generations.get(key) ?? 0;
      const active = pending.get(key);
      if (active?.generation === generation) return active.request;

      const request = Promise.resolve().then(() => load(key));
      const entry = { generation, request };
      pending.set(key, entry);

      try {
        const value = await request;
        if ((generations.get(key) ?? 0) === generation && pending.get(key) === entry) {
          values.set(key, value);
        }
        return value;
      } finally {
        if (pending.get(key) === entry) pending.delete(key);
      }
    },

    invalidate(key) {
      values.delete(key);
      pending.delete(key);
      generations.set(key, (generations.get(key) ?? 0) + 1);
    }
  };
}

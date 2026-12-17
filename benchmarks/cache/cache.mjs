export function createCache(load) {
  const values = new Map(), pending = new Map();
  return {
    async get(key) {
      if (values.has(key)) return values.get(key);
      if (pending.has(key)) return pending.get(key);
      const request = Promise.resolve().then(() => load(key));
      pending.set(key, request);
      try {
        const value = await request;
        values.set(key, value);
        return value;
      } finally {
        pending.delete(key);
      }
    },
    invalidate(key) { values.delete(key); }
  };
}

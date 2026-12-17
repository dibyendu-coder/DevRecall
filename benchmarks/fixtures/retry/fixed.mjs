export async function retry(operation, limit) {
  for (let retries = 0; ; retries++) {
    try { return await operation(); }
    catch (error) { if (retries >= limit) throw error; }
  }
}

export async function retry(operation, limit) {
  try { return await operation(); }
  catch { return operation(); }
}

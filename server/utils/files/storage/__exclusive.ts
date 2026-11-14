import __context from "./__context.js";

/**
 * Serialize finalization and cancellation with tus writes in this Node process.
 *
 * @description
 * Release the shared resource lock after either success or failure.
 *
 * @template T - Exclusive operation result
 *
 * @param id - Resource UUID
 * @param operation - Exclusive operation
 *
 * @return Operation result
 */
export default async function <T>(
  id: string,
  operation: () => Promise<T>,
): Promise<T> {
  const lock = __context.locker.newLock(id);
  await lock.lock(new AbortController().signal, () => undefined);
  try {
    return await operation();
  } finally {
    await lock.unlock();
  }
}

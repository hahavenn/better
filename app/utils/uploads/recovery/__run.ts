import type createContext from "./__context.js";

/**
 * Serialize mutations and avoid competing cache writers in other tabs.
 *
 * @param context - Account-owned cache context
 * @param id - Upload whose directory the operation owns
 * @param operation - Best-effort storage operation
 * @param waitForLock - Wait for an earlier page's writer during recovery
 * @return Whether the operation ran successfully before cache shutdown
 */
export default function (
  context: ReturnType<typeof createContext>,
  id: string,
  operation: () => Promise<void>,
  waitForLock = false,
): Promise<boolean> {
  const previous = context.pending.get(id) ?? Promise.resolve(true);
  const pending = previous.then(async () => {
    if (context.closed) {
      return false;
    }
    try {
      const run = async () => {
        if (context.closed) {
          return false;
        }
        await operation();
        return !context.closed;
      };
      if (globalThis.navigator?.locks) {
        return await navigator.locks.request(
          `better-upload-cache:${context.ownerId}:${id}`,
          waitForLock
            ? {
                signal: context.lifecycle.signal,
              }
            : {
                ifAvailable: true,
              },
          async (lock) => (lock ? await run() : false),
        );
      }
      return await run();
    } catch {
      return false;
    }
  });
  context.pending.set(id, pending);
  pending.finally(() => {
    if (context.pending.get(id) === pending) {
      context.pending.delete(id);
    }
  });
  return pending;
}

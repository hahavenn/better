import type createContext from "./__context.js";

/**
 * Hold an exclusive draft lock until deletion, completion or session disposal.
 *
 * @param context - Account lock owner
 * @param id - Draft being edited
 * @return Whether this tab acquired the draft
 */
export default function (
  context: ReturnType<typeof createContext>,
  id: string,
): Promise<boolean> {
  if (context.closed) {
    return Promise.resolve(false);
  }
  if (context.locks.has(id)) {
    return Promise.resolve(true);
  }
  if (!globalThis.navigator?.locks) {
    // Recovery still works without Web Locks, but cross-tab exclusion is unavailable.
    return Promise.resolve(true);
  }
  return new Promise<boolean>((resolve) => {
    navigator.locks
      .request(
        `better-recording:${context.ownerId}:${id}`,
        {
          ifAvailable: true,
        },
        async (lock) => {
          if (!lock || context.closed) {
            resolve(false);
            return;
          }
          // Resolve the caller now, but keep the browser lock callback pending
          // through pauses until discard, successful upload or session reset.
          await new Promise<void>((release) => {
            context.locks.set(id, release);
            resolve(true);
          });
          context.locks.delete(id);
        },
      )
      .catch(() => resolve(false));
  });
}

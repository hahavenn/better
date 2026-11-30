import type createContext from "./__context.js";

/**
 * Stop session-owned writes without deleting another login's recovery data.
 *
 * @param context - Storage lifetime to end
 */
export default function (context: ReturnType<typeof createContext>) {
  context.closed = true;
  for (const release of context.locks.values()) {
    release();
  }
  context.locks.clear();
}

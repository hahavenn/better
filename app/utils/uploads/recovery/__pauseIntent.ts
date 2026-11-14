import type createContext from "./__context.js";

/**
 * Journal manual pause intent synchronously before an asynchronous disk write.
 *
 * @description
 * A tiny account-scoped marker preserves the latest user choice if the tab
 * closes during metadata replacement. Storage denial remains best effort.
 *
 * @param context - Account-owned cache context
 * @param id - Upload whose manual intent is being read or changed
 * @param paused - New intent, null to clear, or omitted to read
 * @return Remembered intent, or null when no marker is available
 */
export default function (
  context: ReturnType<typeof createContext>,
  id: string,
  paused?: boolean | null,
): boolean | null {
  try {
    const key = `better.uploadRecovery.${context.ownerId}.${id}.paused`;
    if (paused === null) {
      localStorage.removeItem(key);
      return null;
    }
    const current = localStorage.getItem(key);
    if (paused !== undefined) {
      const value = paused ? "paused" : "auto";
      if (current !== value && (paused || current !== null)) {
        localStorage.setItem(key, value);
      }
      return paused;
    }
    return current === "paused" ? true : current === "auto" ? false : null;
  } catch {
    return null;
  }
}

import type createContext from "./__context.js";

/**
 * Release an owned draft lock.
 *
 * @param context - Account lock owner
 * @param id - Draft no longer being edited
 */
export default function (
  context: ReturnType<typeof createContext>,
  id: string,
) {
  context.locks.get(id)?.();
}

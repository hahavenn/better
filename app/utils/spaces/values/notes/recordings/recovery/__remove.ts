import type createContext from "./__context.js";

/**
 * Remove a confirmed discarded or successfully published local draft.
 *
 * @param context - Authenticated storage owner
 * @param id - Draft whose operation already holds its lock
 */
export default async function (
  context: ReturnType<typeof createContext>,
  id: string,
) {
  const root = await context.directory;
  if (root && !context.closed) {
    await root
      .removeEntry(id, {
        recursive: true,
      })
      .catch(() => undefined);
  }
}

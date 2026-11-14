import type createContext from "./__context.js";

import pauseIntent from "./__pauseIntent.js";
import run from "./__run.js";

/**
 * Abort pending copying and remove an original plus its recovery metadata.
 *
 * @param context - Account-owned cache context
 * @param id - Completed, cancelled, mismatched or abandoned upload
 * @return Whether best-effort removal completed
 */
export default function (
  context: ReturnType<typeof createContext>,
  id: string,
) {
  pauseIntent(context, id, null);
  context.controllers.get(id)?.abort();
  context.records.delete(id);
  context.ready.delete(id);
  context.writes.delete(id);
  return run(context, id, async () => {
    const root = await context.directory;
    await root?.removeEntry(id, {
      recursive: true,
    });
  });
}

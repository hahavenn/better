import type { AudioDraftSource } from "~/types/spaces/values/notes/recordings.js";
import type createContext from "./__context.js";

import read from "./__read.js";

/**
 * Restore only complete checkpoints; leave an interrupted last block unused.
 *
 * @param context - Account whose drafts may be read
 * @return Valid metadata and file-backed PCM blocks
 */
export default async function (
  context: ReturnType<typeof createContext>,
): Promise<AudioDraftSource[]> {
  const root = await context.directory;
  if (!root || context.closed) {
    return [];
  }
  const reads: Promise<AudioDraftSource | null>[] = [];
  for await (const [id, handle] of root.entries()) {
    if (handle.kind !== "directory") {
      continue;
    }
    reads.push(read(context, id));
  }
  const entries = await Promise.all(reads);
  return context.closed ? [] : entries.filter((entry) => entry !== null);
}

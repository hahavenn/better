import type { AudioDraftSource } from "~/types/spaces/values/notes/recordings.js";
import type createContext from "./__context.js";

import AudioDraftSchema from "~~/shared/schemas/spaces/values/notes/recordings/audioDraft.js";

/**
 * Read the last usable checkpoint of a single recording.
 *
 * @param context - Account storage owner
 * @param id - Draft identity
 * @return Complete PCM data or null if no valid checkpoint remains
 */
export default async function (
  context: ReturnType<typeof createContext>,
  id: string,
): Promise<AudioDraftSource | null> {
  const root = await context.directory;
  if (!root || context.closed) {
    return null;
  }
  try {
    const directory = await root.getDirectoryHandle(id);
    /**
     * Validate one metadata file together with all of its referenced blocks.
     *
     * @param name - Primary or backup checkpoint filename.
     * @return Usable checkpoint, or null to permit trying the backup.
     */
    const readCheckpoint = async (
      name: string,
    ): Promise<AudioDraftSource | null> => {
      try {
        const file = await (await directory.getFileHandle(name)).getFile();
        const metadata = AudioDraftSchema.parse(JSON.parse(await file.text()));
        if (metadata.id !== id) {
          return null;
        }
        const parts = await Promise.all(
          Array.from(
            {
              length: metadata.chunks,
            },
            async (_, index) =>
              (await directory.getFileHandle(`chunk-${index}.pcm`)).getFile(),
          ),
        );
        // Only the declared, complete PCM prefix is recoverable; extra files
        // from an interrupted newer checkpoint must not extend this recording.
        if (
          parts.some((part) => part.size % 2 !== 0) ||
          parts.reduce((total, part) => total + part.size, 0) !==
            metadata.samples * 2 ||
          context.closed
        ) {
          return null;
        }
        return {
          metadata,
          parts,
        };
      } catch {
        // An interrupted rewrite must not invalidate the previous checkpoint.
        return null;
      }
    };
    // Prefer the latest checkpoint; read its backup only when validation fails.
    return (
      (await readCheckpoint("metadata.json")) ??
      (await readCheckpoint("metadata.backup.json"))
    );
  } catch {
    return null;
  }
}

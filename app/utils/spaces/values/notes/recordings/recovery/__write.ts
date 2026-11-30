import type { AudioDraftMetadata } from "~~/shared/types/spaces/values/notes/recordings.js";
import type createContext from "./__context.js";

import AudioDraftSchema from "~~/shared/schemas/spaces/values/notes/recordings/audioDraft.js";

/**
 * Commit metadata only after the corresponding PCM block is closed on disk.
 *
 * @param context - Account storage owner
 * @param metadata - Latest complete checkpoint
 * @param block - Optional next PCM block
 * @return Disk-backed block, or null for a metadata-only update
 */
export default async function (
  context: ReturnType<typeof createContext>,
  metadata: AudioDraftMetadata,
  block: Blob | null = null,
): Promise<File | null> {
  const root = await context.directory;
  if (!root || context.closed) {
    throw new Error("Recording storage unavailable");
  }
  const directory = await root.getDirectoryHandle(metadata.id, {
    create: true,
  });
  /**
   * Publish one file only after its writable has closed successfully.
   *
   * @param name - Checkpoint or PCM block filename inside this draft directory.
   * @param data - Complete replacement contents for this file.
   * @return Handle whose newly committed bytes can be read.
   */
  const write = async (name: string, data: Blob | string) => {
    if (context.closed) {
      throw new Error("Recording storage closed");
    }
    const handle = await directory.getFileHandle(name, {
      create: true,
    });
    const writable = await handle.createWritable();
    try {
      await writable.write(data);
      if (context.closed) {
        throw new Error("Recording storage closed");
      }
      await writable.close();
      return handle;
    } catch (error) {
      await writable.abort().catch(() => undefined);
      throw error;
    }
  };
  let file: File | null = null;
  if (block) {
    // Publish bytes before metadata refers to them; orphan last blocks are ignored.
    const handle = await write(`chunk-${metadata.chunks - 1}.pcm`, block);
    file = await handle.getFile();
  }
  const previous = await directory.getFileHandle("metadata.json").then(
    async (handle) => (await handle.getFile()).text(),
    () => null,
  );
  if (previous) {
    let valid = false;
    try {
      valid = AudioDraftSchema.safeParse(JSON.parse(previous)).success;
    } catch {
      // Keep the existing backup when the latest metadata was interrupted.
    }
    if (valid) {
      // Retain the previous valid metadata if replacing the latest file is interrupted.
      await write("metadata.backup.json", previous);
    }
  }
  await write("metadata.json", JSON.stringify(metadata));
  return file;
}

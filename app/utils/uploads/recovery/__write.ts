import type createContext from "./__context.js";

import read from "./__read.js";

/**
 * Commit the latest metadata only for a fully written original.
 *
 * @description
 * Preserve the prior commit before replacement so closing during a metadata
 * rewrite cannot invalidate an already copied source.
 *
 * @param context - Account-owned cache context
 * @param id - Upload whose latest recovery intent is being committed
 * @return Completion after the metadata stream is closed
 */
export default async function (
  context: ReturnType<typeof createContext>,
  id: string,
) {
  const record = context.records.get(id);
  const root = await context.directory;
  if (context.closed || !record || !root || !context.ready.has(id)) {
    return;
  }
  const directory = await root.getDirectoryHandle(id);
  const metadata = await directory.getFileHandle("metadata.json", {
    create: true,
  });
  const previous = await read(directory);
  if (previous) {
    const backup = await directory.getFileHandle("metadata.backup.json", {
      create: true,
    });
    const backupWriter = await backup.createWritable();
    try {
      await backupWriter.write(JSON.stringify(previous));
      await backupWriter.close();
    } catch (error) {
      await backupWriter.abort().catch(() => undefined);
      throw error;
    }
  }
  context.writes.set(id, {
    signature: JSON.stringify({
      paused: record.paused,
      reserved: record.reserved,
    }),
    time: Date.now(),
  });
  const writable = await metadata.createWritable();
  try {
    await writable.write(JSON.stringify(record));
    if (context.closed) {
      await writable.abort();
      return;
    }
    await writable.close();
  } catch (error) {
    await writable.abort().catch(() => undefined);
    throw error;
  }
}

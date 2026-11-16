import type { UploadTask } from "~/types/uploads.js";
import type createContext from "./__context.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import describe from "./__describe.js";
import pauseIntent from "./__pauseIntent.js";
import run from "./__run.js";
import write from "./__write.js";

/**
 * Stream an original to OPFS before committing its recovery marker.
 *
 * @description
 * Only one source copy runs at a time in this account-owned instance.
 * Copying never buffers the full file or delays the network upload.
 * Failure leaves the ordinary in-memory upload usable.
 *
 * @param context - Account-owned cache context
 * @param task - Generic task to recover after a later visit
 * @param file - Selected original whose bytes must survive page closure
 * @return Whether the optional local copy completed successfully
 */
export default function (
  context: ReturnType<typeof createContext>,
  task: UploadTask,
  file: File,
): Promise<boolean> {
  context.controllers.get(task.id)?.abort();
  const controller = new AbortController();
  context.controllers.set(task.id, controller);
  const position = context.records.get(task.id)?.position ?? context.position++;
  context.records.set(task.id, describe(task, position));
  const previous = context.copies;
  const pending = run(context, task.id, async () => {
    await previous;
    controller.signal.throwIfAborted();
    const root = await context.directory;
    if (!root) {
      throw CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Browser upload storage unavailable",
      });
    }
    const directory = await root.getDirectoryHandle(task.id, {
      create: true,
    });
    try {
      const original = await directory.getFileHandle("original", {
        create: true,
      });
      const writable = await original.createWritable();
      await file.stream().pipeTo(writable, {
        signal: controller.signal,
      });
      controller.signal.throwIfAborted();
      if (context.closed || !context.records.has(task.id)) {
        return;
      }
      context.ready.add(task.id);
      await write(context, task.id);
    } catch (error) {
      pauseIntent(context, task.id, null);
      context.ready.delete(task.id);
      await root
        .removeEntry(task.id, {
          recursive: true,
        })
        .catch(() => undefined);
      throw error;
    }
  });
  context.copies = pending.then(() => undefined);
  pending.finally(() => {
    if (context.controllers.get(task.id) === controller) {
      context.controllers.delete(task.id);
    }
  });
  return pending;
}

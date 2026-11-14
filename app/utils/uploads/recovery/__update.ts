import type { UploadTask } from "~/types/uploads.js";
import type createContext from "./__context.js";

import describe from "./__describe.js";
import pauseIntent from "./__pauseIntent.js";
import run from "./__run.js";
import write from "./__write.js";

/**
 * Persist pause/identity changes while throttling byte-progress disk touches.
 *
 * @param context - Account-owned cache context
 * @param task - Latest queue snapshot, including manual pause intent
 * @return Completion of any necessary metadata write
 */
export default async function (
  context: ReturnType<typeof createContext>,
  task: UploadTask,
) {
  if (context.closed || !context.records.has(task.id)) {
    return;
  }
  const metadata = describe(task, context.records.get(task.id)?.position ?? 0);
  context.records.set(task.id, metadata);
  if (!context.ready.has(task.id)) {
    return;
  }
  pauseIntent(context, task.id, metadata.paused);
  const signature = JSON.stringify({
    paused: metadata.paused,
    reserved: metadata.reserved,
  });
  const previous = context.writes.get(task.id);
  if (
    previous?.signature === signature &&
    Date.now() - previous.time < 60_000
  ) {
    return;
  }
  context.writes.set(task.id, {
    signature,
    time: Date.now(),
  });
  if (!(await run(context, task.id, () => write(context, task.id)))) {
    context.writes.delete(task.id);
  }
}

import type { UploadConsumerAdapter } from "~/types/uploads.js";

import createContext from "./__context.js";
import finish from "./__finish.js";
import onComplete from "./__onComplete.js";
import open from "./__open.js";
import reserve from "./__reserve.js";
import restore from "./__restore.js";

/**
 * Assemble Notes upload capabilities for one application store instance.
 *
 * @return Adapter with feature-owned API, refresh and navigation behavior
 */
export default function (): UploadConsumerAdapter {
  const context = createContext();
  return {
    reserve: (tasks) => reserve(context, tasks),
    restore: () => restore(context),
    finish: (task, signal) => finish(context, task, signal),
    onComplete: (task) => onComplete(context, task),
    open: (task) => open(context, task),
  };
}

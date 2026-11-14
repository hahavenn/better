import type createContext from "./__context.js";

/**
 * Stop session-owned cache work without deleting committed recovery copies.
 *
 * @param context - Ending account/session's cache context
 */
export default function (context: ReturnType<typeof createContext>) {
  context.closed = true;
  context.lifecycle.abort();
  for (const controller of context.controllers.values()) {
    controller.abort();
  }
  context.controllers.clear();
  context.records.clear();
  context.ready.clear();
  context.writes.clear();
}

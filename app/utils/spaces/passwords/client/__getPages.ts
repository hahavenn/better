import type { PasswordResult } from "~~/shared/apiResponses/spaces/values/passwords/index.js";
import type {
  PasswordCommandPayloads,
  PasswordVaultAccess,
} from "~~/shared/types/spaces/values/passwords/index.js";
import type createContext from "./__context.js";

/**
 * Iterate projections of a single content revision using server cursors.
 *
 * @param context - Command sender and lifetime of the current client
 * @param auth - Access captured before reading the first page
 * @param projection - Fields requested for each entry
 * @param ascending - Read oldest first by creation time for the list or
 *   modification time for cursor pages
 * @param cancel - Signal for the current traversal
 * @return Asynchronous page iterator
 */
export default function (
  context: ReturnType<typeof createContext>,
  auth: PasswordVaultAccess,
  projection: PasswordCommandPayloads["page"]["projection"],
  ascending = false,
  cancel = context.signal,
) {
  let cursor: PasswordResult["cursor"] = null;
  let done = false;

  return {
    [Symbol.asyncIterator]() {
      return this;
    },

    /**
     * Advance the cursor only after a page has been received.
     *
     * @return Current page or the end of this traversal
     */
    async next(): Promise<IteratorResult<PasswordResult>> {
      if (done) {
        return {
          done: true,
          value: undefined,
        };
      }

      const result = await context.send(
        "page",
        {
          access: auth,
          projection,
          ids: null,
          cursor,
          ascending,
        },
        cancel,
      );
      cursor = result.cursor;
      done = !cursor;

      return {
        done: false,
        value: result,
      };
    },
  };
}

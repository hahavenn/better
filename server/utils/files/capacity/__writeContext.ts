import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Bind the admitted write policy to one asynchronous publication lifetime.
 *
 * @description
 * Context is automatically released on completion, failure and cancellation.
 * Byte writers never read services or mutate the policy of another request.
 */
const WRITE_CONTEXT = new AsyncLocalStorage<{
  /**
   * Minimum available filesystem bytes for this admitted write.
   *
   * @description
   * Captured from the authoritative policy while the capacity coordinator
   * is held and read by stream guards throughout this operation.
   */
  reserveBytes: number;
}>();
export default WRITE_CONTEXT;

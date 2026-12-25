import logContext from "./__logContext.js";

/**
 * Serialize filesystem changes so clearing a file cannot strand an open writer.
 *
 * @template T - Operation result
 * @param task - One filesystem operation
 * @return Result independent of earlier failures
 */
export default function <T>(task: () => Promise<T>) {
  const result = logContext.pending.then(task);
  logContext.pending = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

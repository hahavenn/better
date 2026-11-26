/**
 * Settle cancelled work immediately and discard a late dependency result.
 *
 * @template Data - Operation result
 * @param operation - Work started only while the signal is live
 * @param signal - Owner's cancellation boundary
 * @return Result while the owner is still active
 */
export default async function <Data>(
  operation: () => Promise<Data>,
  signal: AbortSignal,
): Promise<Data> {
  signal.throwIfAborted();
  let cancel: () => void = () => undefined;
  const cancelled = new Promise<never>((_resolve, reject) => {
    cancel = () => reject(signal.reason);
    signal.addEventListener("abort", cancel, {
      once: true,
    });
  });
  try {
    const result = await Promise.race([
      operation(),
      cancelled,
    ]);
    signal.throwIfAborted();
    return result;
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}

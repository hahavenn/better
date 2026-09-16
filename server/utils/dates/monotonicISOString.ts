/**
 * Get a monotonic ISO timestamp: `now` or `previous + 1ms`, whichever is later
 *
 * @description
 * Guarantees strictly ascending timestamps within a single batch of creations,
 * so ordering by `createdAt` is deterministic even when multiple entities are
 * created within the same millisecond
 *
 * @param now - candidate timestamp (current time) in ISO format
 * @param previous - previously issued timestamp in ISO format, `null` when none issued yet
 *
 * @return ISO timestamp that is strictly greater than `previous`
 */
export default function (now: string, previous: string | null): string {
  if (previous === null) {
    return now;
  }

  const nowTime = Date.parse(now);
  const previousTime = Date.parse(previous);

  if (nowTime > previousTime) {
    return now;
  }

  return new Date(previousTime + 1).toISOString();
}

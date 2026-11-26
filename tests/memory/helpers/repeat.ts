/**
 * Execute diagnostic cycles sequentially without overlapping application work.
 *
 * @param count - Number of cycles
 * @param operation - One complete balanced scenario
 * @return Completion of all cycles
 */
export default function (
  count: number,
  operation: (index: number) => Promise<void>,
): Promise<void> {
  async function __next(index: number): Promise<void> {
    if (index === count) {
      return;
    }
    await operation(index);
    return __next(index + 1);
  }
  return __next(0);
}

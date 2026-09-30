import {
  type ComputedRef,
  computed,
  type MaybeRefOrGetter,
  shallowRef,
  toValue,
  useTimeoutFn,
  watch,
} from "#imports";

/**
 * Loading state held for a minimum time
 *
 * @description
 * Turns a raw loading state into a visual one: the result becomes `true` as
 * soon as the source does, and, once the source turns off, it is kept for at
 * least `minDuration` — measured from the moment the source turned on, so the
 * hold is only the remaining part of the minimum time. A load shorter than
 * the minimum therefore produces a brief, consistent indicator instead of a
 * one-frame flicker. The source state is never delayed: use it directly for
 * anything that must react immediately (blocking, disabling)
 *
 * @param isLoading - Raw loading state to hold
 * @param minDuration - Minimum time the result stays `true`, in milliseconds
 * @return Ref that is `true` while the source is loading or while its minimum
 * time is still being held
 */
export default function (
  isLoading: MaybeRefOrGetter<boolean>,
  minDuration: number,
): ComputedRef<boolean> {
  /**
   * Whether the minimum time is still being held after the source turned off
   */
  const isHolding = shallowRef(false);

  /**
   * Time the result is still held for after the source turned off
   */
  const holdDuration = shallowRef(minDuration);

  /**
   * Timestamp of the last source turn-on, used to compute how much of the
   * minimum time is left
   */
  let startedAt = 0;

  const { start: startHolding, stop: stopHolding } = useTimeoutFn(
    () => {
      isHolding.value = false;
    },
    holdDuration,
    {
      immediate: false,
    },
  );

  watch(
    () => toValue(isLoading),
    (loading) => {
      if (loading) {
        stopHolding();
        isHolding.value = false;
        startedAt = Date.now();
        return;
      }

      const remaining = minDuration - (Date.now() - startedAt);
      if (remaining <= 0) {
        return;
      }

      holdDuration.value = remaining;
      isHolding.value = true;
      startHolding();
    },
    {
      immediate: true,
    },
  );

  return computed(() => toValue(isLoading) || isHolding.value);
}

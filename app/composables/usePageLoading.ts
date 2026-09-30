import {
  computed,
  shallowRef,
  useLoadingIndicator,
  useTimeoutFn,
  watch,
} from "#imports";

import { PAGE_LOADING_MIN_DURATION } from "~/constants/loading/pageLoading.ts";

/**
 * Loading state of a page navigation, held for a minimum time
 *
 * @description
 * Wraps the Nuxt `useLoadingIndicator` (which follows `page:loading:start` /
 * `page:loading:end`, so it covers every client-side navigation) with the
 * outline timings of the app: the indicator is shown immediately (`throttle`
 * and `hideDelay` are `0`) and, once the navigation is finished, it is kept
 * for at least `PAGE_LOADING_MIN_DURATION` — so even an instant navigation
 * produces a visible outline instead of a flicker
 *
 * @return Ref that is `true` while a navigation is running or while its
 * minimum outline time is still being held
 */
export default function () {
  const { isLoading: isNavigating } = useLoadingIndicator({
    hideDelay: 0,
    throttle: 0,
  });

  /**
   * Whether the minimum outline time is still being held after the navigation
   * has finished
   */
  const isHolding = shallowRef(false);

  /**
   * Time the outline is still held for after the navigation has finished
   */
  const holdDuration = shallowRef(PAGE_LOADING_MIN_DURATION);

  /**
   * Timestamp of the last navigation start, used to compute how much of the
   * minimum outline time is left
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

  watch(isNavigating, (isLoading) => {
    if (isLoading) {
      stopHolding();
      isHolding.value = false;
      startedAt = Date.now();
      return;
    }

    const remaining = PAGE_LOADING_MIN_DURATION - (Date.now() - startedAt);
    if (remaining <= 0) {
      return;
    }

    holdDuration.value = remaining;
    isHolding.value = true;
    startHolding();
  });

  return computed(() => isNavigating.value || isHolding.value);
}

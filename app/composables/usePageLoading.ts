import { useLoadingIndicator } from "#imports";

import { LOADING_MIN_DURATION } from "~/constants/loading/minDuration.ts";

import useMinLoadingDuration from "~/composables/useMinLoadingDuration.ts";

/**
 * Loading state of a page navigation, held for a minimum time
 *
 * @description
 * Wraps the Nuxt `useLoadingIndicator` (which follows `page:loading:start` /
 * `page:loading:end`, so it covers every client-side navigation) with the
 * outline timings of the app: the indicator is shown immediately (`throttle`
 * and `hideDelay` are `0`) and, once the navigation is finished, it is kept
 * for at least `LOADING_MIN_DURATION` through `useMinLoadingDuration` — so
 * even an instant navigation produces a visible outline instead of a flicker
 *
 * @return Ref that is `true` while a navigation is running or while its
 * minimum outline time is still being held
 */
export default function () {
  const { isLoading: isNavigating } = useLoadingIndicator({
    hideDelay: 0,
    throttle: 0,
  });

  return useMinLoadingDuration(isNavigating, LOADING_MIN_DURATION);
}

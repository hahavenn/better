import {
  computed,
  nextTick,
  onMounted,
  shallowRef,
  useLoadingIndicator,
} from "#imports";

import { LOADING_MIN_DURATION } from "~/constants/loading/minDuration.ts";

import useMinLoadingDuration from "~/composables/useMinLoadingDuration.ts";

/**
 * Loading state of the initial page render or a page navigation
 *
 * @description
 * Keeps the indicator active through the first client render, when a page
 * wrapped in `ClientOnly` still has no visible content. After hydration it
 * follows Nuxt's `useLoadingIndicator` (`page:loading:start` /
 * `page:loading:end`) for client-side navigation. The combined state is held
 * for at least `LOADING_MIN_DURATION` through `useMinLoadingDuration`, so even
 * an instant render or navigation produces a visible outline instead of a
 * flicker
 *
 * @return Ref that is `true` during the initial render, while a navigation is
 * running, or while the minimum outline time is still being held
 */
export default function () {
  const { isLoading: isNavigating } = useLoadingIndicator({
    hideDelay: 0,
    throttle: 0,
  });
  const isInitialRender = shallowRef(true);

  onMounted(async () => {
    await nextTick();
    isInitialRender.value = false;
  });

  const isLoading = computed(() => isInitialRender.value || isNavigating.value);

  return useMinLoadingDuration(isLoading, LOADING_MIN_DURATION);
}

import { describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

const { onMountedMock, useLoadingIndicatorMock, useMinLoadingDurationMock } =
  vi.hoisted(() => ({
    onMountedMock: vi.fn(),
    useLoadingIndicatorMock: vi.fn(),
    useMinLoadingDurationMock: vi.fn(),
  }));

const isNavigating = shallowRef(false);

vi.mock("#imports", () => ({
  computed: (getter: () => boolean) => ({
    get value() {
      return getter();
    },
  }),
  nextTick: vi.fn(() => Promise.resolve()),
  onMounted: onMountedMock,
  shallowRef,
  useLoadingIndicator: useLoadingIndicatorMock,
}));

vi.mock("~~/app/composables/useMinLoadingDuration.ts", () => ({
  default: useMinLoadingDurationMock,
}));

import { LOADING_MIN_DURATION } from "~~/app/constants/loading/minDuration.js";

import usePageLoading from "~~/app/composables/usePageLoading.js";

describe("usePageLoading", () => {
  it("holds the initial render and Nuxt navigation indicator for the shared duration", async () => {
    const visualLoading = shallowRef(true);
    let onMountedCallback: (() => Promise<void>) | undefined;
    onMountedMock.mockImplementation((callback) => {
      onMountedCallback = callback;
    });
    useLoadingIndicatorMock.mockReturnValue({
      isLoading: isNavigating,
    });
    useMinLoadingDurationMock.mockReturnValue(visualLoading);

    expect(usePageLoading()).toBe(visualLoading);
    expect(useLoadingIndicatorMock).toHaveBeenCalledWith({
      hideDelay: 0,
      throttle: 0,
    });
    const loadingSource = useMinLoadingDurationMock.mock.calls[0]?.[0];

    expect(loadingSource.value).toBe(true);
    expect(useMinLoadingDurationMock).toHaveBeenCalledWith(
      loadingSource,
      LOADING_MIN_DURATION,
    );

    await onMountedCallback?.();

    expect(loadingSource.value).toBe(false);

    isNavigating.value = true;

    expect(loadingSource.value).toBe(true);
  });
});

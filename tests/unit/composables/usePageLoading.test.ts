import { describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

const { useLoadingIndicatorMock, useMinLoadingDurationMock } = vi.hoisted(
  () => ({
    useLoadingIndicatorMock: vi.fn(),
    useMinLoadingDurationMock: vi.fn(),
  }),
);

const isNavigating = shallowRef(false);

vi.mock("#imports", () => ({
  useLoadingIndicator: useLoadingIndicatorMock,
}));

vi.mock("~~/app/composables/useMinLoadingDuration.ts", () => ({
  default: useMinLoadingDurationMock,
}));

import { LOADING_MIN_DURATION } from "~~/app/constants/loading/minDuration.js";

import usePageLoading from "~~/app/composables/usePageLoading.js";

describe("usePageLoading", () => {
  it("holds the immediate Nuxt navigation indicator for the shared duration", () => {
    const visualLoading = shallowRef(true);
    useLoadingIndicatorMock.mockReturnValue({
      isLoading: isNavigating,
    });
    useMinLoadingDurationMock.mockReturnValue(visualLoading);

    expect(usePageLoading()).toBe(visualLoading);
    expect(useLoadingIndicatorMock).toHaveBeenCalledWith({
      hideDelay: 0,
      throttle: 0,
    });
    expect(useMinLoadingDurationMock).toHaveBeenCalledWith(
      isNavigating,
      LOADING_MIN_DURATION,
    );
  });
});

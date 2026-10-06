import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, shallowRef } from "vue";

const { lifecycle } = vi.hoisted(() => ({
  lifecycle: {
    mounted: null as (() => void) | null,
  },
}));

vi.mock("#imports", async () => {
  const vue = await vi.importActual<typeof import("vue")>("vue");

  return {
    ...vue,
    onMounted: (callback: () => void) => {
      lifecycle.mounted = callback;
    },
  };
});

import useLoadingGradient from "~~/app/composables/useLoadingGradient.js";

describe("useLoadingGradient", () => {
  beforeEach(() => {
    lifecycle.mounted = null;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts with the hydration-safe default while idle", () => {
    const isLoading = shallowRef(false);

    expect(useLoadingGradient(isLoading).value).toBe(0);
  });

  it("picks a non-default gradient for a load already active at mount", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const gradient = useLoadingGradient(shallowRef(true));

    lifecycle.mounted?.();

    expect(gradient.value).toBe(1);
  });

  it("picks a different gradient on every loading transition", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const isLoading = shallowRef(false);
    const gradient = useLoadingGradient(isLoading);

    isLoading.value = true;
    await nextTick();
    expect(gradient.value).toBe(1);

    isLoading.value = false;
    await nextTick();
    expect(gradient.value).toBe(1);

    isLoading.value = true;
    await nextTick();
    expect(gradient.value).toBe(0);
  });
});

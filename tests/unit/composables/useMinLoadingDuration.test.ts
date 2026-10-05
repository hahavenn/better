import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, shallowRef } from "vue";

vi.mock("#imports", async () => ({
  ...(await vi.importActual<typeof import("vue")>("vue")),
  ...(await vi.importActual<typeof import("@vueuse/core")>("@vueuse/core")),
}));

import useMinLoadingDuration from "~~/app/composables/useMinLoadingDuration.js";

describe("useMinLoadingDuration", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("turns on immediately and holds a short load for the remaining time", async () => {
    const source = shallowRef(false);
    const visual = useMinLoadingDuration(source, 500);

    source.value = true;
    await nextTick();
    expect(visual.value).toBe(true);

    await vi.advanceTimersByTimeAsync(100);
    source.value = false;
    await nextTick();
    expect(visual.value).toBe(true);

    await vi.advanceTimersByTimeAsync(399);
    expect(visual.value).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(visual.value).toBe(false);
  });

  it("turns off immediately after a load longer than the minimum", async () => {
    const source = shallowRef(false);
    const visual = useMinLoadingDuration(source, 500);

    source.value = true;
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);
    source.value = false;
    await nextTick();

    expect(visual.value).toBe(false);
  });

  it("cancels an existing hold when a new load starts", async () => {
    const source = shallowRef(false);
    const visual = useMinLoadingDuration(source, 500);

    source.value = true;
    await nextTick();
    source.value = false;
    await nextTick();
    await vi.advanceTimersByTimeAsync(200);

    source.value = true;
    await nextTick();
    await vi.advanceTimersByTimeAsync(300);

    expect(visual.value).toBe(true);
  });
});

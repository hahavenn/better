import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";

import useContextModeStore from "~~/app/stores/contextMode.js";

import useContextMode from "~~/app/composables/useContextMode.js";

describe("scoped context modes", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("invalidates captured work across reactivation and releases blocked owners on disposal", () => {
    const scope = effectScope();
    const cleanup = vi.fn();
    const mode = scope.run(() =>
      useContextMode({
        onClose: cleanup,
        canClose: () => false,
      }),
    );
    if (!mode) {
      throw new Error("Mode not created");
    }
    expect(mode.capture()()).toBe(false);
    mode.activate();
    const firstCapture = mode.capture();
    expect(firstCapture()).toBe(true);
    expect(mode.close()).toBe(false);
    mode.reset();
    expect(firstCapture()).toBe(false);
    mode.activate();
    expect(firstCapture()).toBe(false);
    const secondCapture = mode.capture();
    scope.stop();
    expect(secondCapture()).toBe(false);
    expect(useContextModeStore().activeOwner).toBeNull();
    expect(cleanup).toHaveBeenCalledTimes(2);
    expect(mode.activate()).toBe(false);
  });

  it("does not let an older scope's disposal close a replacement", () => {
    const firstScope = effectScope();
    const secondScope = effectScope();
    const first = firstScope.run(() =>
      useContextMode({
        onClose: vi.fn(),
      }),
    );
    const second = secondScope.run(() =>
      useContextMode({
        onClose: vi.fn(),
      }),
    );
    first?.activate();
    second?.activate();
    firstScope.stop();
    expect(first?.isActive.value).toBe(false);
    expect(second?.isActive.value).toBe(true);
    secondScope.stop();
    expect(useContextModeStore().activeOwner).toBeNull();
  });
});

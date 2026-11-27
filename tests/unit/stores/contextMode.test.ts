import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

import useContextModeStore from "~~/app/stores/contextMode.js";

describe("context mode ownership", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("completes the previous mode before activating its replacement", () => {
    const store = useContextModeStore();
    const first = Symbol("test context");
    const second = Symbol("test context");
    const cleanup = vi.fn(() => expect(store.activeOwner).toBeNull());
    store.activate({
      owner: first,
      onClose: cleanup,
    });
    expect(
      store.activate({
        owner: second,
        onClose: vi.fn(),
      }),
    ).toBe(true);
    expect(cleanup).toHaveBeenCalledOnce();
    expect(store.close(first, true)).toBe(false);
    expect(store.activeOwner).toBe(second);
    store.reset();
    expect(store.activeOwner).toBeNull();
    expect(store.escape()).toBe(false);
  });

  it("blocks user close, replacement and Escape while pending, but allows reset", () => {
    const store = useContextModeStore();
    const pending = shallowRef(false);
    const owner = Symbol("test context");
    const cleanup = vi.fn();
    store.activate({
      owner,
      onClose: cleanup,
      canClose: () => !pending.value,
    });
    expect(store.isBlocked).toBe(false);
    pending.value = true;
    expect(store.isBlocked).toBe(true);
    expect(store.close(owner)).toBe(false);
    expect(
      store.activate({
        owner: Symbol("test context"),
        onClose: vi.fn(),
      }),
    ).toBe(false);
    expect(store.escape()).toBe(true);
    expect(cleanup).not.toHaveBeenCalled();
    store.reset();
    expect(cleanup).toHaveBeenCalledOnce();
    expect(store.isBlocked).toBe(false);
  });

  it("allows a nested Escape operation to retain the mode", () => {
    const store = useContextModeStore();
    const cleanup = vi.fn();
    const nestedEscape = vi
      .fn()
      .mockReturnValueOnce(true)
      .mockReturnValue(false);
    store.activate({
      owner: Symbol("test context"),
      onClose: cleanup,
      onEscape: nestedEscape,
    });
    store.escape();
    expect(cleanup).not.toHaveBeenCalled();
    store.escape();
    expect(cleanup).toHaveBeenCalledOnce();
    expect(store.activeOwner).toBeNull();
  });

  it("does not overwrite a mode activated by the previous cleanup", () => {
    const store = useContextModeStore();
    const nested = Symbol("test context");
    store.activate({
      owner: Symbol("test context"),
      onClose: () => {
        store.activate({
          owner: nested,
          onClose: vi.fn(),
        });
      },
    });
    expect(
      store.activate({
        owner: Symbol("test context"),
        onClose: vi.fn(),
      }),
    ).toBe(false);
    expect(store.activeOwner).toBe(nested);
  });

  it("keeps callbacks and ownership isolated between application instances", () => {
    const first = useContextModeStore();
    const cleanup = vi.fn();
    first.activate({
      owner: Symbol("test context"),
      onClose: cleanup,
    });
    const second = useContextModeStore(createPinia());
    expect(second.activeOwner).toBeNull();
    second.reset();
    expect(cleanup).not.toHaveBeenCalled();
    first.reset();
    expect(cleanup).toHaveBeenCalledOnce();
  });
});

import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

import useUserSettingsStore from "~~/app/stores/userSettings/index.js";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  shallowRef,
  useRequestHeaders: vi.fn(() => ({})),
}));

vi.mock("~~/app/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));

describe("userSettings store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    requestMock.mockReset();
  });

  it("loads settings once", async () => {
    requestMock.mockResolvedValue({
      data: {
        animationsDisabled: true,
      },
      ok: true,
    });
    const store = useUserSettingsStore();

    await expect(store.fetchSettings()).resolves.toBe(true);
    await expect(store.fetchSettings()).resolves.toBe(true);

    expect(store.settings).toEqual({
      animationsDisabled: true,
    });
    expect(store.isLoaded).toBe(true);
    expect(requestMock).toHaveBeenCalledOnce();
  });

  it("optimistically updates and accepts the server result", async () => {
    let resolveRequest:
      | ((value: {
          data: {
            animationsDisabled: boolean;
          };
          ok: true;
        }) => void)
      | undefined;
    requestMock.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );
    const store = useUserSettingsStore();
    const update = store.updateAnimationsDisabled(true);

    expect(store.settings.animationsDisabled).toBe(true);
    expect(store.isSaving).toBe(true);

    resolveRequest?.({
      data: {
        animationsDisabled: true,
      },
      ok: true,
    });

    await expect(update).resolves.toBe(true);
    expect(store.isSaving).toBe(false);
    expect(store.isLoaded).toBe(true);
  });

  it("rolls an optimistic update back after a request failure", async () => {
    requestMock.mockResolvedValue({
      error: {
        code: 500,
        message: "Fatal",
      },
      ok: false,
    });
    const store = useUserSettingsStore();

    await expect(store.updateAnimationsDisabled(true)).resolves.toBe(false);

    expect(store.settings.animationsDisabled).toBe(false);
    expect(store.isSaving).toBe(false);
  });

  it("ignores repeated updates while saving", async () => {
    requestMock.mockReturnValue(new Promise(() => undefined));
    const store = useUserSettingsStore();

    store.updateAnimationsDisabled(true);
    await expect(store.updateAnimationsDisabled(false)).resolves.toBe(false);

    expect(requestMock).toHaveBeenCalledOnce();
  });

  it("resets session-owned settings", () => {
    const store = useUserSettingsStore();
    store.settings = {
      animationsDisabled: true,
    };
    store.isLoaded = true;

    store.reset();

    expect(store.settings).toEqual({
      animationsDisabled: false,
    });
    expect(store.isLoaded).toBe(false);
  });
});

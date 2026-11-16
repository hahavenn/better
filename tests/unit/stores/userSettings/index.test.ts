/**
 * Tests for settings.
 *
 * @module-tag settings
 */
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
        acknowledgedSpaceTutorials: [
          "notes",
        ],
        animationsDisabled: true,
        infoToastsEnabled: false,
        successToastsEnabled: false,
      },
      ok: true,
    });
    const store = useUserSettingsStore();

    await expect(store.fetchSettings()).resolves.toBe(true);
    await expect(store.fetchSettings()).resolves.toBe(true);

    expect(store.settings).toEqual({
      acknowledgedSpaceTutorials: [
        "notes",
      ],
      animationsDisabled: true,
      infoToastsEnabled: false,
      successToastsEnabled: false,
    });
    expect(store.isLoaded).toBe(true);
    expect(requestMock).toHaveBeenCalledOnce();
  });

  it("optimistically updates and accepts the server result", async () => {
    let resolveRequest:
      | ((value: {
          data: {
            acknowledgedSpaceTutorials: string[];
            animationsDisabled: boolean;
            infoToastsEnabled: boolean;
            successToastsEnabled: boolean;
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
    const update = store.update("animationsDisabled", true);

    expect(store.settings.animationsDisabled).toBe(true);
    expect(store.isSaving).toBe(true);

    resolveRequest?.({
      data: {
        acknowledgedSpaceTutorials: [],
        animationsDisabled: true,
        infoToastsEnabled: true,
        successToastsEnabled: true,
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

    await expect(store.update("animationsDisabled", true)).resolves.toBe(false);

    expect(store.settings.animationsDisabled).toBe(false);
    expect(store.isSaving).toBe(false);
  });

  it("ignores another setting update while saving", async () => {
    requestMock.mockReturnValue(new Promise(() => undefined));
    const store = useUserSettingsStore();

    store.update("animationsDisabled", true);
    await expect(store.update("infoToastsEnabled", false)).resolves.toBe(false);

    expect(requestMock).toHaveBeenCalledOnce();
  });

  it("updates settings by key with its matching value", async () => {
    requestMock
      .mockResolvedValueOnce({
        data: {
          acknowledgedSpaceTutorials: [],
          animationsDisabled: false,
          infoToastsEnabled: false,
          successToastsEnabled: true,
        },
        ok: true,
      })
      .mockResolvedValueOnce({
        data: {
          acknowledgedSpaceTutorials: [],
          animationsDisabled: false,
          infoToastsEnabled: false,
          successToastsEnabled: false,
        },
        ok: true,
      });
    const store = useUserSettingsStore();

    await expect(store.update("infoToastsEnabled", false)).resolves.toBe(true);
    await expect(store.update("successToastsEnabled", false)).resolves.toBe(
      true,
    );

    expect(store.settings).toEqual({
      acknowledgedSpaceTutorials: [],
      animationsDisabled: false,
      infoToastsEnabled: false,
      successToastsEnabled: false,
    });
    expect(requestMock).toHaveBeenNthCalledWith(1, "/api/users/me/settings", {
      body: {
        infoToastsEnabled: false,
      },
      method: "PATCH",
    });
    expect(requestMock).toHaveBeenNthCalledWith(2, "/api/users/me/settings", {
      body: {
        successToastsEnabled: false,
      },
      method: "PATCH",
    });
  });

  it("resets session-owned settings", {
    tags: [
      "auth",
    ],
  }, () => {
    const store = useUserSettingsStore();
    store.settings = {
      acknowledgedSpaceTutorials: [
        "notes",
      ],
      animationsDisabled: true,
      infoToastsEnabled: false,
      successToastsEnabled: false,
    };
    store.isLoaded = true;

    store.reset();

    expect(store.settings).toEqual({
      acknowledgedSpaceTutorials: [],
      animationsDisabled: false,
      infoToastsEnabled: true,
      successToastsEnabled: true,
    });
    expect(store.isLoaded).toBe(false);
  });
});

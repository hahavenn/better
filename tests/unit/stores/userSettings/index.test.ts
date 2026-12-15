/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

import type { UserSettings } from "~~/shared/types/users.js";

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
        acknowledgedSpaceCreationTutorial: false,
        acknowledgedSpaceTutorials: [
          "notes",
        ],
        animationsDisabled: true,
        dateFormat: "locale",
        relativeDatesEnabled: true,
        timeFormat: "locale",
        timeSecondsEnabled: false,
        timeZone: null,
        weekStartsOn: "locale",
        infoToastsEnabled: false,
        successToastsEnabled: false,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
      },
      ok: true,
    });
    const store = useUserSettingsStore();

    await expect(store.fetchSettings()).resolves.toBe(true);
    await expect(store.fetchSettings()).resolves.toBe(true);

    expect(store.settings).toEqual({
      acknowledgedSpaceCreationTutorial: false,
      acknowledgedSpaceTutorials: [
        "notes",
      ],
      animationsDisabled: true,
      dateFormat: "locale",
      relativeDatesEnabled: true,
      timeFormat: "locale",
      timeSecondsEnabled: false,
      timeZone: null,
      weekStartsOn: "locale",
      infoToastsEnabled: false,
      successToastsEnabled: false,
      themePalette: "neutral",
      uploadsAutoExpandEnabled: true,
    });
    expect(store.isLoaded).toBe(true);
    expect(requestMock).toHaveBeenCalledOnce();
  });

  it("optimistically updates and accepts the server result", async () => {
    let resolveRequest:
      | ((value: { data: UserSettings; ok: true }) => void)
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
        acknowledgedSpaceCreationTutorial: false,
        acknowledgedSpaceTutorials: [],
        animationsDisabled: true,
        dateFormat: "locale",
        relativeDatesEnabled: true,
        timeFormat: "locale",
        timeSecondsEnabled: false,
        timeZone: null,
        weekStartsOn: "locale",
        infoToastsEnabled: true,
        successToastsEnabled: true,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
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
          acknowledgedSpaceCreationTutorial: false,
          acknowledgedSpaceTutorials: [],
          animationsDisabled: false,
          dateFormat: "locale",
          relativeDatesEnabled: true,
          timeFormat: "locale",
          timeSecondsEnabled: false,
          timeZone: null,
          weekStartsOn: "locale",
          infoToastsEnabled: false,
          successToastsEnabled: true,
          themePalette: "neutral",
          uploadsAutoExpandEnabled: true,
        },
        ok: true,
      })
      .mockResolvedValueOnce({
        data: {
          acknowledgedSpaceCreationTutorial: false,
          acknowledgedSpaceTutorials: [],
          animationsDisabled: false,
          dateFormat: "locale",
          relativeDatesEnabled: true,
          timeFormat: "locale",
          timeSecondsEnabled: false,
          timeZone: null,
          weekStartsOn: "locale",
          infoToastsEnabled: false,
          successToastsEnabled: false,
          themePalette: "neutral",
          uploadsAutoExpandEnabled: true,
        },
        ok: true,
      });
    const store = useUserSettingsStore();

    await expect(store.update("infoToastsEnabled", false)).resolves.toBe(true);
    await expect(store.update("successToastsEnabled", false)).resolves.toBe(
      true,
    );

    expect(store.settings).toEqual({
      acknowledgedSpaceCreationTutorial: false,
      acknowledgedSpaceTutorials: [],
      animationsDisabled: false,
      dateFormat: "locale",
      relativeDatesEnabled: true,
      timeFormat: "locale",
      timeSecondsEnabled: false,
      timeZone: null,
      weekStartsOn: "locale",
      infoToastsEnabled: false,
      successToastsEnabled: false,
      themePalette: "neutral",
      uploadsAutoExpandEnabled: true,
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
      acknowledgedSpaceCreationTutorial: true,
      acknowledgedSpaceTutorials: [
        "notes",
      ],
      animationsDisabled: true,
      dateFormat: "long",
      relativeDatesEnabled: false,
      timeFormat: "12h",
      timeSecondsEnabled: true,
      timeZone: "Asia/Tokyo",
      weekStartsOn: "sunday",
      infoToastsEnabled: false,
      successToastsEnabled: false,
      themePalette: "forest",
      uploadsAutoExpandEnabled: true,
    };
    store.isLoaded = true;

    store.reset();

    expect(store.settings).toEqual({
      acknowledgedSpaceCreationTutorial: false,
      acknowledgedSpaceTutorials: [],
      animationsDisabled: false,
      dateFormat: "locale",
      relativeDatesEnabled: true,
      timeFormat: "locale",
      timeSecondsEnabled: false,
      timeZone: null,
      weekStartsOn: "locale",
      infoToastsEnabled: true,
      successToastsEnabled: true,
      themePalette: "neutral",
      uploadsAutoExpandEnabled: true,
    });
    expect(store.isLoaded).toBe(false);
  });
  it("blocks updates while the initial settings request is pending", async () => {
    let finish: ((value: unknown) => void) | undefined;
    requestMock.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const store = useUserSettingsStore();
    const loading = store.fetchSettings();
    await expect(store.update("themePalette", "forest")).resolves.toBe(false);
    expect(store.settings.themePalette).toBe("neutral");
    expect(requestMock).toHaveBeenCalledOnce();
    finish?.({
      ok: true,
      data: {
        ...store.settings,
        themePalette: "red",
      },
    });
    await loading;
    expect(store.settings.themePalette).toBe("red");
  });

  it("accepts the complete authoritative response after a palette update", async () => {
    const store = useUserSettingsStore();
    requestMock.mockResolvedValue({
      ok: true,
      data: {
        ...store.settings,
        themePalette: "forest",
        infoToastsEnabled: false,
      },
    });
    await expect(store.update("themePalette", "forest")).resolves.toBe(true);
    expect(store.settings.themePalette).toBe("forest");
    expect(store.settings.infoToastsEnabled).toBe(false);
    expect(requestMock).toHaveBeenCalledWith("/api/users/me/settings", {
      method: "PATCH",
      body: {
        themePalette: "forest",
      },
    });
    await expect(store.update("themePalette", "forest")).resolves.toBe(false);
    expect(requestMock).toHaveBeenCalledOnce();
  });

  it("rolls random mode back to the previous fixed color on failure", async () => {
    const store = useUserSettingsStore();
    store.settings = {
      ...store.settings,
      themePalette: "red",
    };
    let finish: ((value: unknown) => void) | undefined;
    requestMock.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const saving = store.update("themePalette", "random");
    expect(store.settings.themePalette).toBe("random");
    finish?.({
      ok: false,
      error: {
        code: 500,
        message: "Failed",
      },
    });
    await expect(saving).resolves.toBe(false);
    expect(store.settings.themePalette).toBe("red");
    expect(store.isSaving).toBe(false);
  });

  it("can retry an initial settings load failure", async () => {
    const store = useUserSettingsStore();
    requestMock.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 500,
        message: "Failed",
      },
    });
    await expect(store.fetchSettings()).resolves.toBe(false);
    expect(store.isLoading).toBe(false);
    expect(store.isLoaded).toBe(false);
    requestMock.mockResolvedValueOnce({
      ok: true,
      data: {
        ...store.settings,
        themePalette: "random",
      },
    });
    await expect(store.fetchSettings()).resolves.toBe(true);
    expect(store.settings.themePalette).toBe("random");
    expect(store.isLoaded).toBe(true);
  });

  it("reloads cached settings only when explicitly forced", async () => {
    const store = useUserSettingsStore();
    store.isLoaded = true;
    requestMock.mockResolvedValue({
      ok: true,
      data: {
        ...store.settings,
        themePalette: "forest",
      },
    });

    await expect(store.fetchSettings()).resolves.toBe(true);
    expect(requestMock).not.toHaveBeenCalled();
    await expect(
      store.fetchSettings({
        force: true,
      }),
    ).resolves.toBe(true);

    expect(store.settings.themePalette).toBe("forest");
    expect(store.isLoaded).toBe(true);
    expect(store.isLoading).toBe(false);
    expect(requestMock).toHaveBeenCalledOnce();
    expect(requestMock).toHaveBeenCalledWith("/api/users/me/settings", {});
  });

  it("preserves loaded settings after a failed refresh and allows retry", async () => {
    const store = useUserSettingsStore();
    store.isLoaded = true;
    store.settings = {
      ...store.settings,
      themePalette: "blue",
    };
    requestMock.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 500,
        message: "Failed",
      },
    });

    await expect(
      store.fetchSettings({
        force: true,
      }),
    ).resolves.toBe(false);
    expect(store.settings.themePalette).toBe("blue");
    expect(store.isLoaded).toBe(true);
    expect(store.isLoading).toBe(false);

    requestMock.mockResolvedValueOnce({
      ok: true,
      data: {
        ...store.settings,
        themePalette: "forest",
      },
    });
    await expect(
      store.fetchSettings({
        force: true,
      }),
    ).resolves.toBe(true);
    expect(store.settings.themePalette).toBe("forest");
  });

  it("blocks forced refreshes during an existing load or optimistic save", async () => {
    const store = useUserSettingsStore();
    let finish: ((value: unknown) => void) | undefined;
    requestMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const loading = store.fetchSettings();
    await expect(
      store.fetchSettings({
        force: true,
      }),
    ).resolves.toBe(false);
    finish?.({
      ok: true,
      data: {
        ...store.settings,
      },
    });
    await loading;

    const saving = store.update("themePalette", "blue");
    await expect(
      store.fetchSettings({
        force: true,
      }),
    ).resolves.toBe(false);
    expect(store.settings.themePalette).toBe("blue");
    expect(requestMock).toHaveBeenCalledTimes(2);
    finish?.({
      ok: true,
      data: {
        ...store.settings,
      },
    });
    await saving;
  });
  it.each([
    true,
    false,
  ])(
    "ignores a late save/rollback after reset (success %s)",
    {
      tags: [
        "auth",
      ],
    },
    async (ok) => {
      const store = useUserSettingsStore();
      let finish: (result: unknown) => void = () => undefined;
      requestMock.mockReturnValueOnce(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      const previous = store.update("themePalette", "red");
      store.reset();
      const current = {
        ...store.settings,
        themePalette: "forest" as const,
      };
      requestMock.mockReturnValueOnce(new Promise(() => undefined));
      store.update("themePalette", "forest");
      finish(
        ok
          ? {
              ok: true,
              data: {
                ...current,
                themePalette: "red",
              },
            }
          : {
              ok: false,
              error: {
                code: 500,
                message: null,
              },
            },
      );
      await expect(previous).resolves.toBe(false);
      expect(store.settings).toEqual(current);
      expect(store.isSaving).toBe(true);
      expect(store.isLoaded).toBe(false);
    },
  );

  it("ignores an old settings read and its cleanup after a new session starts", {
    tags: [
      "auth",
    ],
  }, async () => {
    const store = useUserSettingsStore();
    let finish: (result: unknown) => void = () => undefined;
    requestMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const previous = store.fetchSettings();
    store.reset();
    requestMock.mockReturnValueOnce(new Promise(() => undefined));
    store.fetchSettings();
    finish({
      ok: true,
      data: {
        ...store.settings,
        themePalette: "red",
      },
    });
    await expect(previous).resolves.toBe(false);
    expect(store.settings.themePalette).toBe("neutral");
    expect(store.isLoading).toBe(true);
    expect(store.isLoaded).toBe(false);
  });
});

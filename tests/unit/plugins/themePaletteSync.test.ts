/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { createPinia, disposePinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, onScopeDispose, shallowRef, watch } from "vue";

import type { ThemePalette } from "~~/shared/types/users.js";

import { DEFAULT_USER_SETTINGS } from "~~/shared/constants/users.js";

import useThemePaletteStore from "~~/app/stores/themePalette.js";
import useUserSettingsStore from "~~/app/stores/userSettings/index.js";

import paletteSyncPlugin from "~~/app/plugins/themePaletteSync.client.js";

const { requestMock, sessionMock, channelMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
  sessionMock: vi.fn(),
  channelMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  defineNuxtPlugin: (setup: () => void) => setup,
  onScopeDispose,
  shallowRef,
  useBroadcastChannel: channelMock,
  useRequestHeaders: vi.fn(() => ({})),
  useUserSession: sessionMock,
  watch,
}));

vi.mock("~~/app/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));

function createTab(palette: ThemePalette = "neutral", userId = "user-a") {
  const pinia = createPinia();
  setActivePinia(pinia);
  const scope = effectScope();
  const store = useUserSettingsStore(pinia);
  store.settings = {
    ...DEFAULT_USER_SETTINGS,
    themePalette: palette,
  };
  store.isLoaded = true;
  const session = {
    loggedIn: shallowRef(true),
    user: shallowRef<{
      id: string;
    } | null>({
      id: userId,
    }),
  };
  const data = shallowRef<unknown>();
  const channel = {
    data,
    post: vi.fn(),
    close: vi.fn(),
  };
  sessionMock.mockReturnValue(session);
  channelMock.mockImplementation(() => {
    onScopeDispose(channel.close);
    return channel;
  });
  scope.run(paletteSyncPlugin as unknown as () => void);

  return {
    store,
    session,
    channel,
    theme: useThemePaletteStore(pinia),
    receive: (
      message: unknown = {
        type: "themePalette.updated",
        userId,
      },
    ) => {
      data.value = message;
    },
    stop: () => {
      scope.stop();
      disposePinia(pinia);
    },
  };
}

describe("themePaletteSync plugin", () => {
  const tabs: ReturnType<typeof createTab>[] = [];

  function openTab(palette?: ThemePalette, userId?: string) {
    const tab = createTab(palette, userId);
    tabs.push(tab);
    return tab;
  }

  beforeEach(() => {
    requestMock.mockReset();
    sessionMock.mockReset();
    channelMock.mockReset();
  });

  afterEach(() => {
    for (const tab of tabs.splice(0)) {
      tab.stop();
    }
  });

  it("notifies another tab only after persistence and refreshes without echoing", async () => {
    const first = openTab("blue");
    const second = openTab("blue");
    first.channel.post.mockImplementation((message) => second.receive(message));
    let finish: ((value: unknown) => void) | undefined;
    requestMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const saving = first.store.update("themePalette", "forest");
    expect(first.store.settings.themePalette).toBe("forest");
    expect(second.store.settings.themePalette).toBe("blue");
    expect(first.channel.post).not.toHaveBeenCalled();

    requestMock.mockResolvedValue({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "forest",
      },
    });
    finish?.({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "forest",
      },
    });
    await saving;
    await vi.waitFor(() =>
      expect(second.store.settings.themePalette).toBe("forest"),
    );
    expect(first.channel.post).toHaveBeenCalledExactlyOnceWith({
      type: "themePalette.updated",
      userId: "user-a",
    });
    expect(second.channel.post).not.toHaveBeenCalled();
    expect(requestMock).toHaveBeenCalledTimes(2);
    expect(requestMock).toHaveBeenLastCalledWith("/api/users/me/settings", {});
  });

  it("does not broadcast failed, unchanged or unrelated setting updates", async () => {
    const tab = openTab("blue");
    await tab.store.update("themePalette", "blue");
    requestMock.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 500,
        message: "Failed",
      },
    });
    await tab.store.update("themePalette", "forest");
    requestMock.mockResolvedValueOnce({
      ok: true,
      data: {
        ...tab.store.settings,
        infoToastsEnabled: false,
      },
    });
    await tab.store.update("infoToastsEnabled", false);
    expect(tab.store.settings.themePalette).toBe("blue");
    expect(tab.channel.post).not.toHaveBeenCalled();
    expect(requestMock).toHaveBeenCalledTimes(2);
  });

  it("coalesces notifications during a local save and then loads the latest server value", async () => {
    const tab = openTab("blue");
    let finish: ((value: unknown) => void) | undefined;
    requestMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const saving = tab.store.update("themePalette", "red");
    tab.receive();
    await nextTick();
    tab.receive();
    await nextTick();
    expect(requestMock).toHaveBeenCalledOnce();
    expect(tab.store.settings.themePalette).toBe("red");
    requestMock.mockResolvedValueOnce({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "forest",
      },
    });
    finish?.({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "red",
      },
    });
    await saving;
    await vi.waitFor(() =>
      expect(tab.store.settings.themePalette).toBe("forest"),
    );
    expect(requestMock).toHaveBeenCalledTimes(2);
  });

  it("refreshes again when a new invalidation arrives during the previous refresh", async () => {
    const tab = openTab("blue");
    let finish: ((value: unknown) => void) | undefined;
    requestMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    tab.receive();
    await nextTick();
    expect(tab.store.isLoading).toBe(true);
    tab.receive();
    await nextTick();
    expect(requestMock).toHaveBeenCalledOnce();
    requestMock.mockResolvedValueOnce({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "neutral",
      },
    });
    finish?.({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "forest",
      },
    });
    await vi.waitFor(() =>
      expect(tab.store.settings.themePalette).toBe("neutral"),
    );
    expect(requestMock).toHaveBeenCalledTimes(2);
    expect(tab.channel.post).not.toHaveBeenCalled();
  });

  it.each([
    null,
    "forest",
    {},
    {
      type: "other",
      userId: "user-a",
    },
    {
      type: "themePalette.updated",
      userId: "user-b",
    },
  ])(
    "ignores malformed or unrelated notification %j",
    {
      tags: [
        "auth",
      ],
    },
    async (message) => {
      const tab = openTab("blue");
      tab.receive(message);
      await nextTick();
      expect(requestMock).not.toHaveBeenCalled();
      expect(tab.store.settings.themePalette).toBe("blue");
    },
  );

  it("ignores notifications in anonymous sessions", {
    tags: [
      "auth",
    ],
  }, async () => {
    const tab = openTab("blue");
    tab.session.loggedIn.value = false;
    tab.session.user.value = null;
    tab.receive();
    await nextTick();
    expect(requestMock).not.toHaveBeenCalled();
    expect(tab.store.settings.themePalette).toBe("blue");
  });

  it("drops queued invalidations and outgoing notifications after an account change", {
    tags: [
      "auth",
    ],
  }, async () => {
    const tab = openTab("blue");
    let finish: ((value: unknown) => void) | undefined;
    requestMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const saving = tab.store.update("themePalette", "red");
    tab.receive();
    await nextTick();
    tab.session.user.value = {
      id: "user-b",
    };
    finish?.({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "red",
      },
    });
    await saving;
    await nextTick();
    expect(requestMock).toHaveBeenCalledOnce();
    expect(tab.channel.post).not.toHaveBeenCalled();
  });

  it("synchronizes random preference while retaining each document's own candidate", async () => {
    const first = openTab("blue");
    const second = openTab("blue");
    first.theme.randomPalette = "red";
    second.theme.randomPalette = "forest";
    first.channel.post.mockImplementation((message) => second.receive(message));
    requestMock.mockResolvedValue({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "random",
      },
    });
    await first.store.update("themePalette", "random");
    await vi.waitFor(() =>
      expect(second.store.settings.themePalette).toBe("random"),
    );
    expect(first.theme.palette).toBe("red");
    expect(second.theme.palette).toBe("forest");
    expect(first.channel.post).toHaveBeenCalledExactlyOnceWith({
      type: "themePalette.updated",
      userId: "user-a",
    });
  });

  it("releases the channel and subscription on disposal", async () => {
    const tab = openTab("blue");
    tab.stop();
    requestMock.mockResolvedValue({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "forest",
      },
    });
    tab.receive();
    await nextTick();
    expect(requestMock).not.toHaveBeenCalled();
    await tab.store.update("themePalette", "forest");
    expect(tab.channel.post).not.toHaveBeenCalled();
    expect(tab.channel.close).toHaveBeenCalledOnce();
  });
});

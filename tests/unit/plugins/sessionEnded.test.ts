/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getAuthLocationMock,
  clearMock,
  resumeRequestsMock,
  endedCookie,
  lifecycleStore,
  loggedIn,
  navigateToMock,
  ready,
  resetSessionStateMock,
  session,
  showToastMock,
  translateMock,
  watchMock,
} = vi.hoisted(() => ({
  getAuthLocationMock: vi.fn(),
  clearMock: vi.fn(),
  resumeRequestsMock: vi.fn(),
  endedCookie: {
    value: null as string | null,
  },
  lifecycleStore: {
    end: vi.fn(),
    isEnding: true,
    reset: vi.fn(),
  },
  loggedIn: {
    value: false,
  },
  navigateToMock: vi.fn(),
  ready: {
    value: true,
  },
  resetSessionStateMock: vi.fn(),
  session: {
    value: {} as {
      ended?: boolean;
    },
  },
  showToastMock: vi.fn(),
  translateMock: vi.fn(),
  watchMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  defineNuxtPlugin: (setup: () => void) => setup,
  navigateTo: navigateToMock,
  useCookie: () => endedCookie,
  useNuxtApp: () => ({
    $i18n: {
      t: translateMock,
    },
  }),
  useUserSession: () => ({
    clear: clearMock,
    loggedIn,
    ready,
    session,
  }),
  watch: watchMock,
}));

vi.mock("~~/app/composables/useAuthRedirect.js", () => ({
  default: () => ({
    getAuthLocation: getAuthLocationMock,
  }),
}));

vi.mock("~~/app/composables/useToast.ts", () => ({
  default: () => ({
    show: showToastMock,
  }),
}));

vi.mock("~~/app/stores/requests.js", () => ({
  default: () => ({
    resume: resumeRequestsMock,
  }),
}));

vi.mock("~~/app/stores/sessionLifecycle.ts", () => ({
  default: () => lifecycleStore,
}));

vi.mock("~~/app/utils/user/resetSessionState.js", () => ({
  default: resetSessionStateMock,
}));

import sessionEndedPlugin from "~~/app/plugins/sessionEnded.client.js";

describe("sessionEnded plugin", () => {
  beforeEach(() => {
    getAuthLocationMock.mockReset().mockReturnValue({
      path: "/en/auth",
      query: {
        backUrl: "/en/settings/account",
      },
    });
    resumeRequestsMock.mockReset();
    clearMock.mockReset().mockResolvedValue(undefined);
    endedCookie.value = "1";
    lifecycleStore.end.mockReset();
    lifecycleStore.isEnding = true;
    lifecycleStore.reset.mockReset();
    loggedIn.value = false;
    navigateToMock.mockReset().mockResolvedValue(undefined);
    ready.value = true;
    resetSessionStateMock.mockReset();
    session.value = {};
    showToastMock.mockReset();
    translateMock.mockReset().mockReturnValue("Session ended");
    watchMock.mockReset().mockImplementation((source, callback, options) => {
      if (options?.immediate) {
        const value = typeof source === "function" ? source() : source.value;
        callback(value);
      }
    });
  });

  it("clears session state and redirects with the current auth return context", async () => {
    const setup = sessionEndedPlugin as unknown as () => void;

    setup();

    await vi.waitFor(() => expect(navigateToMock).toHaveBeenCalledOnce());

    expect(clearMock).toHaveBeenCalledOnce();
    expect(resetSessionStateMock).toHaveBeenCalledOnce();
    expect(endedCookie.value).toBeNull();
    expect(session.value).toBeNull();
    expect(resumeRequestsMock).toHaveBeenCalledOnce();
    expect(getAuthLocationMock).toHaveBeenCalledOnce();
    expect(navigateToMock).toHaveBeenCalledWith(
      {
        path: "/en/auth",
        query: {
          backUrl: "/en/settings/account",
        },
      },
      {
        replace: true,
      },
    );
    expect(showToastMock).toHaveBeenCalledWith({
      description: "Session ended",
      type: "warning",
    });
  });
  it("still clears local authentication and reopens requests when session DELETE fails", async () => {
    clearMock.mockRejectedValue(new Error("network unavailable"));
    const setup = sessionEndedPlugin as unknown as () => void;
    setup();
    await vi.waitFor(() => expect(navigateToMock).toHaveBeenCalledOnce());
    expect(session.value).toBeNull();
    expect(resetSessionStateMock).toHaveBeenCalledOnce();
    expect(resumeRequestsMock).toHaveBeenCalledOnce();
    expect(showToastMock).toHaveBeenCalledOnce();
  });
});

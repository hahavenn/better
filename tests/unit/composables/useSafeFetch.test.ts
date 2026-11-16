import { beforeEach, describe, expect, it, vi } from "vitest";

const { endMock, loggedIn, safeFetchMock, showMock, translateMock } =
  vi.hoisted(() => ({
    endMock: vi.fn(),
    loggedIn: {
      value: false,
    },
    safeFetchMock: vi.fn(),
    showMock: vi.fn(),
    translateMock: vi.fn((key: string) => `translated:${key}`),
  }));

vi.mock("#imports", () => ({
  useNuxtApp: vi.fn(() => ({
    $i18n: {
      t: translateMock,
    },
  })),
  useUserSession: vi.fn(() => ({
    loggedIn,
  })),
}));

vi.mock("~~/app/stores/sessionLifecycle.ts", () => ({
  default: () => ({
    end: endMock,
  }),
}));

vi.mock("~~/app/utils/fetch/safeFetch.js", () => ({
  default: safeFetchMock,
}));

vi.mock("~~/app/composables/useToast.ts", () => ({
  default: () => ({
    show: showMock,
  }),
}));

import useSafeFetch from "~~/app/composables/useSafeFetch.js";

describe("useSafeFetch", () => {
  beforeEach(() => {
    safeFetchMock.mockReset();
    showMock.mockReset();
    translateMock.mockClear();
    endMock.mockReset();
    loggedIn.value = false;
  });

  it("does not end an authenticated session server-side after a 401", {
    tags: [
      "auth",
    ],
  }, async () => {
    loggedIn.value = true;
    const result = {
      error: {
        code: 401,
        message: "Unauthorized",
      },
      ok: false,
    } as const;
    safeFetchMock.mockResolvedValue(result);

    await expect(useSafeFetch()("/api/protected")).resolves.toBe(result);
    expect(endMock).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
  });

  it("does not end an anonymous session for a login 401", {
    tags: [
      "auth",
    ],
  }, async () => {
    safeFetchMock.mockResolvedValue({
      error: {
        code: 401,
        message: "Unauthorized",
      },
      ok: false,
    });

    await useSafeFetch()("/api/users/auth/log-in");
    expect(endMock).not.toHaveBeenCalled();
  });

  it("passes request arguments through and returns a successful result", async () => {
    const result = {
      data: {
        id: "space-id",
      },
      ok: true,
    } as const;
    const fetchOptions = {
      method: "GET" as const,
    };
    safeFetchMock.mockResolvedValue(result);

    await expect(useSafeFetch()("/api/spaces", fetchOptions)).resolves.toBe(
      result,
    );
    expect(safeFetchMock).toHaveBeenCalledWith("/api/spaces", fetchOptions);
    expect(showMock).not.toHaveBeenCalled();
  });

  it("does not enqueue server-side error toasts", async () => {
    const result = {
      error: {
        code: 503,
        message: "Unavailable",
      },
      ok: false,
    } as const;
    safeFetchMock.mockResolvedValue(result);

    await expect(useSafeFetch()("/api/spaces")).resolves.toBe(result);

    expect(showMock).not.toHaveBeenCalled();
  });

  it("keeps silent failures silent", async () => {
    safeFetchMock.mockResolvedValue({
      error: {
        code: 404,
        message: "Not found",
      },
      ok: false,
    });

    await useSafeFetch()("/api/spaces", undefined, {
      onError: "silent",
    });

    expect(translateMock).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
  });
});

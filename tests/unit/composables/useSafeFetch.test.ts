import { beforeEach, describe, expect, it, vi } from "vitest";

const { safeFetchMock, showMock, translateMock } = vi.hoisted(() => ({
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
  });

  it("passes request arguments through and returns a successful result", async () => {
    const result = {
      data: {
        id: "workspace-id",
      },
      ok: true,
    } as const;
    const fetchOptions = {
      method: "GET" as const,
    };
    safeFetchMock.mockResolvedValue(result);

    await expect(useSafeFetch()("/api/workspaces", fetchOptions)).resolves.toBe(
      result,
    );
    expect(safeFetchMock).toHaveBeenCalledWith("/api/workspaces", fetchOptions);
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

    await expect(useSafeFetch()("/api/workspaces")).resolves.toBe(result);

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

    await useSafeFetch()("/api/workspaces", undefined, {
      onError: "silent",
    });

    expect(translateMock).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
  });
});

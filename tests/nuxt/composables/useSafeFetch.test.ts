/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent } from "vue";

import useSafeFetch from "~/composables/useSafeFetch.js";

const { owner, fetchMock, endMock, showMock } = vi.hoisted(() => ({
  owner: {
    controller: new AbortController(),
  },
  fetchMock: vi.fn(),
  endMock: vi.fn(),
  showMock: vi.fn(),
}));

mockNuxtImport("useUserSession", () => () => ({
  loggedIn: {
    value: true,
  },
}));
vi.mock("~/utils/fetch/safeFetch.js", () => ({
  default: fetchMock,
}));
vi.mock("~/stores/requests.js", () => ({
  default: () => ({
    getSignal: () => owner.controller.signal,
  }),
}));
vi.mock("~/stores/sessionLifecycle.ts", () => ({
  default: () => ({
    end: endMock,
  }),
}));
vi.mock("~/composables/useToast.ts", () => ({
  default: () => ({
    show: showMock,
  }),
}));

describe("client request feedback", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    owner.controller = new AbortController();
    endMock.mockImplementation(() => owner.controller.abort());
  });

  it("ends the authenticated session on 401 and suppresses pending stale results", async () => {
    let request: ReturnType<typeof useSafeFetch> = () => {
      throw new Error("Not mounted");
    };
    const wrapper = await mountSuspended(
      defineComponent(() => {
        request = useSafeFetch();
        return () => null;
      }),
    );
    let finish: (result: unknown) => void = () => undefined;
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const previous = request("/api/spaces");
    const unauthorized = {
      ok: false,
      error: {
        cancelled: false,
        code: 401,
        message: null,
      },
    };
    fetchMock.mockResolvedValueOnce(unauthorized);
    await expect(request("/api/protected")).resolves.toEqual(unauthorized);
    expect(endMock).toHaveBeenCalledOnce();
    expect(owner.controller.signal.aborted).toBe(true);
    finish({
      ok: true,
      data: {
        private: true,
      },
    });
    await expect(previous).resolves.toEqual({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
    expect(showMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("silences cancellation while retaining ordinary error feedback", async () => {
    let request: ReturnType<typeof useSafeFetch> = () => {
      throw new Error("Not mounted");
    };
    const wrapper = await mountSuspended(
      defineComponent(() => {
        request = useSafeFetch();
        return () => null;
      }),
    );
    fetchMock.mockResolvedValueOnce({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
    await request("/api/spaces");
    expect(showMock).not.toHaveBeenCalled();
    expect(endMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce({
      ok: false,
      error: {
        cancelled: false,
        code: 500,
        message: null,
      },
    });
    await request("/api/spaces");
    expect(showMock).toHaveBeenCalledOnce();
    wrapper.unmount();
  });
});

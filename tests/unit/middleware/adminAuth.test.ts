/**
 * Administrative navigation and access lifecycle.
 *
 * @module-tag admin
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  navigate: vi.fn(),
  abort: vi.fn(() => false),
  stop: vi.fn(),
  listener: undefined as undefined | (() => void),
  user: {
    value: null as object | null,
  },
}));
vi.mock("#imports", () => ({
  defineNuxtRouteMiddleware: (handler: unknown) => handler,
  useUserSession: () => ({
    user: mocks.user,
  }),
  useRequestHeaders: () => ({
    cookie: "session=cookie",
  }),
  navigateTo: mocks.navigate,
  abortNavigation: mocks.abort,
  createError: (data: object) => Object.assign(new Error("access"), data),
  useNuxtApp: () => ({
    hook: (_name: string, callback: () => void) => {
      mocks.listener = callback;
      return mocks.stop;
    },
  }),
}));
vi.mock("~/composables/useAuthRedirect.js", () => ({
  default: (backUrl: string) => ({
    getAuthLocation: () => ({
      path: "/en/auth",
      query: {
        backUrl,
      },
    }),
  }),
}));
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => mocks.request,
}));

import middleware from "~/middleware/adminAuth.js";

const run = middleware as unknown as (to: {
  fullPath: string;
}) => Promise<unknown>;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.user.value = null;
});
describe("administrative middleware", () => {
  it("allows only a successful authoritative check with a bounded request", async () => {
    mocks.request.mockResolvedValue({
      ok: true,
    });
    await run({
      fullPath: "/en/admin",
    });
    expect(mocks.request).toHaveBeenCalledWith(
      "/api/admin/access",
      expect.objectContaining({
        headers: {},
        signal: expect.any(AbortSignal),
        timeout: 10_000,
      }),
      {
        onError: "silent",
      },
    );
    expect(mocks.stop).toHaveBeenCalledOnce();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("preserves the destination for anonymous sign-in", async () => {
    mocks.request.mockResolvedValue({
      ok: false,
      error: {
        code: 401,
        cancelled: false,
      },
    });
    await run({
      fullPath: "/en/admin?x=1#overview",
    });
    expect(mocks.navigate).toHaveBeenCalledWith({
      path: "/en/auth",
      query: {
        backUrl: "/en/admin?x=1#overview",
      },
    });
  });
  it.each([
    403,
    500,
    503,
  ])("shows %i even if the client session is empty", async (code) => {
    mocks.request.mockResolvedValue({
      ok: false,
      error: {
        code,
        cancelled: false,
      },
    });
    await expect(
      run({
        fullPath: "/en/admin",
      }),
    ).rejects.toMatchObject({
      statusCode: code,
      fatal: true,
    });
    expect(mocks.stop).toHaveBeenCalledOnce();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("aborts superseded navigation and releases the temporary hook", async () => {
    mocks.request.mockImplementation(
      (
        _url: string,
        options: {
          signal: AbortSignal;
        },
      ) =>
        new Promise((resolve) => {
          options.signal.addEventListener(
            "abort",
            () =>
              resolve({
                ok: false,
                error: {
                  cancelled: true,
                  code: 0,
                },
              }),
            {
              once: true,
            },
          );
        }),
    );
    const pending = run({
      fullPath: "/en/admin",
    });
    mocks.listener?.();
    await pending;
    expect(mocks.abort).toHaveBeenCalledOnce();
    expect(mocks.stop).toHaveBeenCalledOnce();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});

/**
 * Tests for auth.
 *
 * @module-tag admin
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  validate: vi.fn(),
  publicUser: vi.fn(),
  hook: vi.fn(),
}));
vi.mock("#imports", () => ({
  defineNitroPlugin: (setup: unknown) => setup,
  sessionHooks: {
    hook: mocks.hook,
  },
}));
vi.mock("nuxt/server", () => ({
  isNuxtError: (error: unknown) => error instanceof Error && "status" in error,
}));
vi.mock("~~/server/guards/ensureValidUserSession.js", () => ({
  default: mocks.validate,
}));

vi.mock("~~/server/utils/session/getAuthenticatedUser.js", () => ({
  default: mocks.publicUser,
}));

import plugin from "~~/server/plugins/session.js";

beforeEach(() => vi.clearAllMocks());

describe("server session validation hook", () => {
  it("strips only ended authentication and preserves infrastructure failures", async () => {
    (plugin as unknown as () => void)();
    const callback = mocks.hook.mock.calls[0]?.[1] as unknown as (
      session: object,
      event: object,
    ) => Promise<void>;
    const session = {
      user: {
        id: "owner",
      },
      secure: {
        sessionVersion: 1,
      },
    };
    mocks.validate.mockRejectedValueOnce(
      Object.assign(new Error("ended"), {
        status: 401,
      }),
    );
    await callback(session, {});
    expect(session).toEqual({
      ended: true,
    });
    const temporary = Object.assign(new Error("retry"), {
      status: 503,
    });
    const valid = {
      user: {
        id: "owner",
      },
      secure: {
        sessionVersion: 1,
      },
    };
    mocks.validate.mockRejectedValueOnce(temporary);
    await expect(callback(valid, {})).rejects.toBe(temporary);
    expect(valid).toHaveProperty("user");
    mocks.validate.mockClear();
    await callback({}, {});
    expect(mocks.validate).not.toHaveBeenCalled();
  });
});

it("refreshes authoritative groups without writing cookies", async () => {
  (plugin as unknown as () => void)();
  const callback = mocks.hook.mock.calls[0]?.[1] as (
    session: object,
    event: object,
  ) => Promise<void>;
  const fresh = {
    id: "owner",
    username: "owner",
    groups: [],
  };
  const session = {
    user: {
      id: "owner",
      groups: [
        "stale",
      ],
    },
    secure: {
      sessionVersion: 1,
    },
  };
  mocks.validate.mockResolvedValue("owner");
  mocks.publicUser.mockResolvedValue(fresh);
  await callback(session, {});
  expect(session.user).toBe(fresh);
  expect(mocks.publicUser).toHaveBeenCalledWith({
    id: "owner",
    groups: [
      "stale",
    ],
  });
});

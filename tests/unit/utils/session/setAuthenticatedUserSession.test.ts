/**
 * Administrative access and group contracts.
 *
 * @module-tag admin
 */
import { expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  replace: vi.fn(),
}));
vi.mock("#imports", () => ({
  replaceUserSession: mocks.replace,
}));
vi.mock("~~/server/utils/session/getAuthenticatedUser.js", () => ({
  default: mocks.get,
}));

import setSession from "~~/server/utils/session/setAuthenticatedUserSession.js";

it("keeps authoritative groups when replacing a cookie after credential changes", async () => {
  const user = {
    id: "owner",
    username: "name",
    groups: [
      "group",
    ],
  };
  mocks.get.mockResolvedValue(user);
  const event = {} as Parameters<typeof setSession>[0];
  await expect(
    setSession(event, {
      id: "owner",
      username: "name",
      sessionVersion: 3,
    }),
  ).resolves.toBe(user);
  expect(mocks.replace).toHaveBeenCalledWith(event, {
    user,
    secure: {
      sessionVersion: 3,
    },
  });
});

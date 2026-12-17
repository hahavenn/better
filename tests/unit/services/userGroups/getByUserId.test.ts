/**
 * Administrative access and group contracts.
 *
 * @module-tag admin
 */
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  call: vi.fn(),
}));
vi.mock("~~/server/repositories/userGroups/index.js", () => ({
  default: {
    getByUserId: mocks.call,
  },
}));

import operation from "~~/server/services/userGroups/__getByUserId.js";

beforeEach(() => vi.resetAllMocks());
it.each([
  {
    data: [],
  },
  {
    error: {
      code: "retry",
      message: "busy",
    },
  },
])(
  "delegates exact arguments and passes the result through",
  async (result) => {
    mocks.call.mockResolvedValue(result);
    await expect(operation("owner")).resolves.toBe(result);
    expect(mocks.call).toHaveBeenCalledWith("owner");
  },
);

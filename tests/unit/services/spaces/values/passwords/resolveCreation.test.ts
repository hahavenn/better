/**
 * Interrupted space creation.
 *
 * @module-tag space/passwords
 */
import { describe, expect, it, vi } from "vitest";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

import resolveCreation from "~~/server/services/spaces/values/passwords/__resolveCreation.js";

const resolve = vi.hoisted(() => vi.fn());
vi.mock("~~/server/repositories/spaces/values/passwords/index.js", () => ({
  default: {
    resolve,
  },
}));

describe("resolveCreation", () => {
  it("scopes recovery to the current owner and maps an empty lookup to not found", async () => {
    resolve
      .mockResolvedValueOnce({
        data: {
          id: "id",
        },
      })
      .mockResolvedValueOnce({
        data: null,
      });
    expect(await resolveCreation("owner", "context")).toEqual({
      data: {
        id: "id",
      },
    });
    expect(resolve).toHaveBeenCalledWith("owner", "context");
    expect(await resolveCreation("other", "context")).toEqual({
      error: PASSWORD_ERRORS.SPACE_NOT_FOUND,
    });
  });

  it("preserves safe repository failures", async () => {
    const failure = {
      error: PASSWORD_ERRORS.SERVER_KEY_UNAVAILABLE,
    };
    resolve.mockResolvedValueOnce(failure);
    expect(await resolveCreation("owner", "context")).toBe(failure);
  });
});

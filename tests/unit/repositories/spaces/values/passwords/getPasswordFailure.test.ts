/**
 * Safe rollback diagnostics.
 *
 * @module-tag space/passwords
 */
import { describe, expect, it } from "vitest";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

import failure from "~~/server/repositories/spaces/values/passwords/__getPasswordFailure.js";

describe("Password repository failures", () => {
  it("passes through only bounded capacity information and recognized messages", () => {
    const input = {
      ...PASSWORD_ERRORS.VAULT_FULL,
      available: 3,
      details: "private fixture",
    };
    expect(failure(input)).toEqual({
      error: PASSWORD_ERRORS.VAULT_FULL,
      available: 3,
    });
    expect(
      failure({
        ...input,
        available: 101,
      }).available,
    ).toBeNull();
    expect(
      JSON.stringify(
        failure({
          ...input,
          message: "private fixture",
        }),
      ),
    ).not.toContain("private fixture");
    expect(JSON.stringify(failure(new Error("private fixture")))).not.toContain(
      "private fixture",
    );
  });
});

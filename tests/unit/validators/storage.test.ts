/**
 * Complete storage policy validation at the API boundary.
 *
 * @module-tag admin
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import { STORAGE_DEFAULTS } from "~~/shared/constants/storage.js";

import validate from "~~/shared/validators/storage.js";

const INPUT = {
  ...STORAGE_DEFAULTS,
  revision: 0,
  password: "password",
};
describe("storage validation", () => {
  it("accepts defaults and zero reserve in decimal bytes", () => {
    expect(validate(INPUT)).toEqual({
      success: true,
      data: INPUT,
    });
    expect(
      validate({
        ...INPUT,
        reserveBytes: 0,
      }).success,
    ).toBe(true);
  });
  it.each([
    {
      maxFileBytes: 0,
    },
    {
      maxStorageBytes: 0,
    },
    {
      reserveBytes: -1,
    },
    {
      maxFileBytes: 1.5,
    },
    {
      maxStorageBytes: "100",
    },
    {
      reserveBytes: Number.MAX_SAFE_INTEGER + 1,
    },
    {
      revision: -1,
    },
    {
      revision: 0.5,
    },
    {
      password: "",
    },
    {
      extra: true,
    },
    {
      maxFileBytes: INPUT.maxStorageBytes + 1,
    },
  ])("rejects invalid replacement %j", (changes) => {
    expect(
      validate({
        ...INPUT,
        ...changes,
      }).success,
    ).toBe(false);
  });
  it("requires the complete policy, revision and password", () => {
    for (const key of Object.keys(INPUT)) {
      const input: Record<string, unknown> = {
        ...INPUT,
      };
      delete input[key];
      expect(validate(input).success).toBe(false);
    }
  });
});

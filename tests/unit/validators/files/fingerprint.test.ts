/**
 * Tests for files.
 *
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import FilesValidator from "~~/shared/validators/files/index.js";

describe("FilesValidator.fingerprint", () => {
  it("accepts exactly 64 lowercase hexadecimal characters", () => {
    const body = {
      fingerprint: "0123456789abcdef".repeat(4),
    };
    expect(FilesValidator.fingerprint(body)).toEqual({
      data: body,
    });
  });

  it.each([
    {},
    null,
    {
      fingerprint: "A".repeat(64),
    },
    {
      fingerprint: "g".repeat(64),
    },
    {
      fingerprint: "a".repeat(63),
    },
    {
      fingerprint: "a".repeat(65),
    },
    {
      fingerprint: "0".repeat(64),
      owner: "fake",
    },
  ])("rejects invalid identities %j", (body) => {
    expect(FilesValidator.fingerprint(body)).toEqual({
      error: expect.any(String),
    });
  });
});

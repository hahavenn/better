/**
 * Tests for files.
 *
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import FilesValidator from "~~/shared/validators/files/index.js";

describe("FilesValidator.id", () => {
  it("accepts a resource UUID v4", () => {
    const { id } = createBaseData();
    expect(FilesValidator.id(id)).toEqual({
      data: id,
    });
  });

  it.each([
    null,
    undefined,
    1,
    "",
    "../secret",
    "00000000-0000-1000-8000-000000000000",
  ])("rejects %s", (value) => {
    expect(FilesValidator.id(value)).toEqual({
      error: expect.any(String),
    });
  });
});

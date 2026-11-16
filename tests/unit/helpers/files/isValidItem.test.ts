/**
 * Tests for files.
 *
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import isValidItem from "~~/shared/helpers/files/isValidItem.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

describe("isValidItem", () => {
  it("accepts text with absent creation fields or explicit nulls", () => {
    expect(
      isValidItem({
        type: "text",
      }),
    ).toBe(true);
    expect(
      isValidItem({
        type: "text",
        file: null,
        fileId: null,
      }),
    ).toBe(true);
  });

  it.each([
    [
      "image/png",
      "image",
    ],
    [
      "video/mp4",
      "video",
    ],
    [
      "audio/wav",
      "audio",
    ],
    [
      "application/pdf",
      "pdf",
    ],
    [
      "image/svg+xml",
      "file",
    ],
  ])("accepts consistent %s metadata", (mime, type) => {
    const file = createBaseData({
      mime,
    });
    expect(
      isValidItem({
        type,
        file,
        fileId: file.id,
      }),
    ).toBe(true);
  });

  it("rejects missing files, mismatched ids, MIME and text with a file", () => {
    const file = createBaseData({
      mime: "image/png",
    });
    expect(
      isValidItem({
        type: "image",
      }),
    ).toBe(false);
    expect(
      isValidItem({
        type: "image",
        file,
        fileId: createBaseData().id,
      }),
    ).toBe(false);
    expect(
      isValidItem({
        type: "video",
        file,
        fileId: file.id,
      }),
    ).toBe(false);
    expect(
      isValidItem({
        type: "text",
        file,
        fileId: file.id,
      }),
    ).toBe(false);
  });
});

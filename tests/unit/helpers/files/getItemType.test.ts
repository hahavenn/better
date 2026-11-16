/**
 * Tests for files.
 *
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import getItemType from "~~/shared/helpers/files/getItemType.js";

describe("getItemType", () => {
  it.each([
    [
      "image/png",
      "image",
    ],
    [
      "image/jpeg",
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
    [
      "text/html",
      "file",
    ],
    [
      "application/octet-stream",
      "file",
    ],
  ])("classifies %s as %s", (mime, expected) => {
    expect(getItemType(mime)).toBe(expected);
  });
});

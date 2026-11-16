/**
 * Tests for files.
 *
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import formatSize from "~~/app/utils/files/formatSize.js";

describe("formatSize", () => {
  it.each([
    [
      0,
      "0 byte",
    ],
    [
      999,
      "999 byte",
    ],
    [
      1000,
      "1 kB",
    ],
    [
      1_500_000,
      "1.5 MB",
    ],
    [
      2_000_000_000,
      "2 GB",
    ],
    [
      1_000_000_000_000,
      "1 TB",
    ],
  ])("formats %i decimal bytes", (bytes, expected) => {
    expect(formatSize(bytes, "en")).toBe(expected);
  });

  it("uses localized fractions and units", () => {
    expect(formatSize(1_500_000, "ru").replaceAll("\u00a0", " ")).toBe(
      "1,5 МБ",
    );
  });
});

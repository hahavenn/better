import { describe, expect, it } from "vitest";

import normalizeString from "~~/app/utils/string/normalizeString.js";

describe("normalizeString", () => {
  it("trims surrounding whitespace", () => {
    expect(normalizeString("  Better  ")).toBe("Better");
  });

  it("collapses consecutive whitespace characters into one space", () => {
    expect(normalizeString("Better\tkeeps\n text   tidy")).toBe(
      "Better keeps text tidy",
    );
  });

  it("returns an empty string for whitespace-only input", () => {
    expect(normalizeString(" \n\t ")).toBe("");
  });

  it("leaves an already normalized string unchanged", () => {
    expect(normalizeString("already normalized")).toBe("already normalized");
  });
});

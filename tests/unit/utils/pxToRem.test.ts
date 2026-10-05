import { describe, expect, it, vi } from "vitest";

const { getDocumentFontSizeMock } = vi.hoisted(() => ({
  getDocumentFontSizeMock: vi.fn(() => 20),
}));

vi.mock("~~/app/utils/page/getDocumentFontSize", () => ({
  default: getDocumentFontSizeMock,
}));

import pxToRem from "~~/app/utils/page/pxToRem.js";

describe("pxToRem", () => {
  it("converts pixels using the current document font size", () => {
    expect(pxToRem(50)).toBe(2.5);
    expect(getDocumentFontSizeMock).toHaveBeenCalledTimes(1);
  });
});

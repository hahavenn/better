import { afterEach, describe, expect, it, vi } from "vitest";

import getDocumentFontSize from "~~/app/utils/page/getDocumentFontSize.js";

describe("getDocumentFontSize", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the root font size including decimal precision", () => {
    const documentMock = {
      documentElement: {},
    };
    vi.stubGlobal("document", documentMock);
    vi.stubGlobal("getComputedStyle", () => ({
      fontSize: "16.5px",
    }));

    expect(getDocumentFontSize()).toBe(16.5);
  });

  it("falls back to 16 pixels without a document", () => {
    vi.stubGlobal("document", undefined);

    expect(getDocumentFontSize()).toBe(16);
  });
});

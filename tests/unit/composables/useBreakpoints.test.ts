import { beforeEach, describe, expect, it, vi } from "vitest";

const { width } = vi.hoisted(() => ({
  width: {
    value: 0,
  },
}));

vi.mock("#imports", async () => ({
  ...(await vi.importActual<typeof import("vue")>("vue")),
  useWindowSize: () => ({
    width,
  }),
}));

vi.mock("~~/app/utils/page/pxToRem", () => ({
  default: (pixels: number) => pixels / 16,
}));

import useBreakpoints from "~~/app/composables/useBreakpoints.js";

describe("useBreakpoints", () => {
  beforeEach(() => {
    width.value = 0;
  });

  it.each([
    [
      767,
      "mobile",
    ],
    [
      768,
      "tablet",
    ],
    [
      1279,
      "tablet",
    ],
    [
      1280,
      "desktop",
    ],
  ] as const)("maps %i pixels to %s", (pixels, breakpoint) => {
    width.value = pixels;
    const result = useBreakpoints();

    expect(result.active.value).toBe(breakpoint);
    expect(result.isMobile.value).toBe(breakpoint === "mobile");
    expect(result.isTablet.value).toBe(breakpoint === "tablet");
    expect(result.isDesktop.value).toBe(breakpoint === "desktop");
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";

import { LOADING_GRADIENT_TYPES } from "~~/app/constants/loading/gradientTypes.js";

import pickGradientType from "~~/app/utils/loading/pickGradientType.js";

afterEach(() => vi.restoreAllMocks());

describe("pickGradientType", () => {
  it.each(LOADING_GRADIENT_TYPES)(
    "excludes current color %i at both random boundaries",
    (current) => {
      for (const random of [
        0,
        0.999_999,
      ]) {
        vi.spyOn(Math, "random").mockReturnValue(random);
        const next = pickGradientType(current);
        expect(LOADING_GRADIENT_TYPES).toContain(next);
        expect(next).not.toBe(current);
      }
    },
  );
});

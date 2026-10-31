import { afterEach, describe, expect, it, vi } from "vitest";

import randomBetween from "~~/shared/helpers/number/randomBetween.js";

describe("randomBetween", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the inclusive lower bound for the minimum random value", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);

    expect(randomBetween(-4, 8)).toBe(-4);
  });

  it("scales a random fraction to the requested range", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.25);

    expect(randomBetween(10, 30)).toBe(15);
  });

  it("stays below the exclusive upper bound", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);

    const value = randomBetween(3, 97);

    expect(value).toBeGreaterThanOrEqual(3);
    expect(value).toBeLessThan(97);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";

import createConfettiParticles from "~~/app/components/shared/ProgressBar/__createConfettiParticles.js";

describe("createConfettiParticles", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates every responsive density tier", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);

    const particles = createConfettiParticles();

    expect(particles).toHaveLength(72);
    expect(particles.map(({ id }) => id)).toEqual(
      Array.from(
        {
          length: 72,
        },
        (_, index) => index,
      ),
    );
    expect(
      particles.filter(({ density }) => density === "mobile"),
    ).toHaveLength(48);
    expect(
      particles.filter(({ density }) => density === "tablet"),
    ).toHaveLength(24);
  });

  it("maps the minimum random value to the bounded burst values", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);

    expect(createConfettiParticles()[0]?.style).toBe(
      "--confetti-origin-x: 3.00%; --confetti-x: -4.00rem; --confetti-y: 0.75rem; --confetti-rotate: -360.00deg; --confetti-delay: 0.080s; --confetti-size: var(--s-3);",
    );
  });

  it("maps the maximum random fraction below the bounded burst limits", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);

    expect(createConfettiParticles()[0]?.style).toBe(
      "--confetti-origin-x: 96.91%; --confetti-x: 3.99rem; --confetti-y: -1.50rem; --confetti-rotate: 359.28deg; --confetti-delay: 0.220s; --confetti-size: var(--s-5);",
    );
  });
});

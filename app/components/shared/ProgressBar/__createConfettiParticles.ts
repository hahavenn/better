import randomBetween from "~~/shared/helpers/number/randomBetween.js";

const CONFETTI_PARTICLE_COUNT = 72;
const CONFETTI_SIZES = [
  "--s-3",
  "--s-4",
  "--s-5",
] as const;

/**
 * Create one bounded random confetti burst
 *
 * @description Generates every supported responsive density tier. CSS hides
 * particles above the current tier, so viewport measurements are unnecessary
 * and the component remains SSR-safe. Call only for a client-side completion
 * transition.
 *
 * @return Confetti particles with responsive tiers and CSS custom properties
 */
export default function () {
  return Array.from(
    {
      length: CONFETTI_PARTICLE_COUNT,
    },
    (_, index) => {
      const origin = randomBetween(3, 97);
      const x = randomBetween(-4, 4);
      const y =
        Math.random() < 0.2
          ? randomBetween(0.75, 3.25)
          : randomBetween(-4.5, -1.5);
      const rotation = randomBetween(-360, 360);
      const delay = randomBetween(0.08, 0.22);
      const size =
        CONFETTI_SIZES.at(Math.floor(Math.random() * CONFETTI_SIZES.length)) ??
        "--s-4";
      const density = index < 48 ? "mobile" : "tablet";

      return {
        density,
        id: index,
        style: `--confetti-origin-x: ${origin.toFixed(2)}%; --confetti-x: ${x.toFixed(2)}rem; --confetti-y: ${y.toFixed(2)}rem; --confetti-rotate: ${rotation.toFixed(2)}deg; --confetti-delay: ${delay.toFixed(3)}s; --confetti-size: var(${size});`,
      };
    },
  );
}

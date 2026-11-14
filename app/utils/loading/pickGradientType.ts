import type { LoadingGradientType } from "~/types/loading/gradientTypes.ts";

import { LOADING_GRADIENT_TYPES } from "~/constants/loading/gradientTypes.ts";

/**
 * Pick a random gradient different from the previous variant.
 *
 * @param previous - Variant to exclude from this choice
 * @return Another variant from the shared loading color pairs
 */
export default function (previous: LoadingGradientType): LoadingGradientType {
  const offset = Math.floor(
    Math.random() * (LOADING_GRADIENT_TYPES.length - 1),
  );
  const index = offset >= previous ? offset + 1 : offset;

  return LOADING_GRADIENT_TYPES[index] ?? 0;
}

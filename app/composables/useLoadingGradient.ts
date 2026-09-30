import { onMounted, shallowRef } from "#imports";

import type { LoadingGradientType } from "~/types/loading/gradientTypes.ts";

import { LOADING_GRADIENT_TYPES } from "~/constants/loading/gradientTypes.ts";

/**
 * Random loading-outline gradient variant
 *
 * @description
 * The variant is picked on the client after mount: the server renders the
 * default `0`, so the random value cannot cause a hydration mismatch. Use it
 * when the outline variant is not configured explicitly — the returned ref
 * can be combined with an explicit value via `??`
 *
 * @return Ref with a random variant from `LOADING_GRADIENT_TYPES`
 */
export default function () {
  const gradientType = shallowRef<LoadingGradientType>(0);

  onMounted(() => {
    const index = Math.floor(Math.random() * LOADING_GRADIENT_TYPES.length);
    gradientType.value = LOADING_GRADIENT_TYPES[index] ?? 0;
  });

  return gradientType;
}

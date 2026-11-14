import type { ShallowRef } from "vue";
import {
  type MaybeRefOrGetter,
  onMounted,
  shallowRef,
  toValue,
  watch,
} from "#imports";

import type { LoadingGradientType } from "~/types/loading/gradientTypes.ts";

import pickGradientType from "~/utils/loading/pickGradientType.js";

/**
 * Random loading-outline gradient variant, re-picked on every load
 *
 * @description
 * The variant is picked on the client: the server renders the default `0`, so
 * the random value cannot cause a hydration mismatch. Every turn-on of
 * `isLoading` (including the one already in progress at mount) picks a new
 * variant, always different from the previous one — two consecutive outlines
 * never share the same color pair. Pass the state the outline actually
 * follows (`isVisualLoading` rather than the raw `isLoading`), so the new
 * variant is already in place when the outline appears. Use it when the
 * variant is not configured explicitly — the returned ref can be combined
 * with an explicit value via `??`
 *
 * @param isLoading - Loading state the outline follows; each `false -> true`
 * transition picks a new variant
 * @return Ref with the current variant from `LOADING_GRADIENT_TYPES`
 */
export default function (
  isLoading: MaybeRefOrGetter<boolean>,
): ShallowRef<LoadingGradientType> {
  const gradientType = shallowRef<LoadingGradientType>(0);

  /**
   * A load already in progress at mount never triggers the watcher below
   */
  onMounted(() => {
    if (toValue(isLoading)) {
      gradientType.value = pickGradientType(gradientType.value);
    }
  });

  watch(
    () => toValue(isLoading),
    (loading, wasLoading) => {
      if (loading && !wasLoading) {
        gradientType.value = pickGradientType(gradientType.value);
      }
    },
  );

  return gradientType;
}

import type { LoadingGradientType } from "~/types/loading/gradientTypes.ts";

/**
 * All gradient variants the loading outline can use
 *
 * @description
 * The order must match the `.loading_gradient-<n>` modifiers declared in
 * `app/assets/loading/index.css` — the random pick relies on the array index
 * being the variant number
 */
export const LOADING_GRADIENT_TYPES: LoadingGradientType[] = [
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
];

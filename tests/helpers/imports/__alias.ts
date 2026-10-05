/**
 * Resolution target for the `#imports` alias in `vitest.config.ts` (unit project).
 *
 * @description
 * Unit tests fully replace `#imports` at runtime via `vi.mock("#imports")`.
 * Expose framework primitives used by frontend modules so TypeScript can
 * still infer their public types while checking the importing tests.
 */
import {
  useLocalStorage as vueUseLocalStorage,
  useTimeoutFn as vueUseTimeoutFn,
} from "@vueuse/core";
import {
  type ComputedRef as VueComputedRef,
  type MaybeRefOrGetter as VueMaybeRefOrGetter,
  type Ref as VueRef,
  computed as vueComputed,
  nextTick as vueNextTick,
  onMounted as vueOnMounted,
  shallowRef as vueShallowRef,
  toValue as vueToValue,
  watch as vueWatch,
} from "vue";

export type ComputedRef<T> = VueComputedRef<T>;
export type MaybeRefOrGetter<T> = VueMaybeRefOrGetter<T>;
export type Ref<T> = VueRef<T>;

export const computed = vueComputed;
export const nextTick = vueNextTick;
export const onMounted = vueOnMounted;
export const shallowRef = vueShallowRef;
export const toValue = vueToValue;
export const useLocalStorage = vueUseLocalStorage;
export const useTimeoutFn = vueUseTimeoutFn;
export const watch = vueWatch;

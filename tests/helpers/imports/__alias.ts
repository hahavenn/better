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
import type { RouteLocationRaw, Router } from "vue-router";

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

export function navigateTo(..._args: unknown[]): never {
  throw new Error("navigateTo must be mocked in unit tests");
}

export function useLocalePath(): (route: RouteLocationRaw) => string {
  throw new Error("useLocalePath must be mocked in unit tests");
}

export function useRouter(): Router {
  throw new Error("useRouter must be mocked in unit tests");
}

/**
 * Nuxt app placeholder for unit-project type checking.
 *
 * @description
 * Tests importing this helper replace `#imports` with a runtime mock. Calling
 * this fallback means the required mock was not installed.
 *
 * @return Never returns because unit tests must provide the Nuxt app mock
 */
export function useNuxtApp(): never {
  throw new Error("useNuxtApp must be mocked in unit tests");
}

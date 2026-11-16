/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed, shallowRef } from "vue";

import useUserSettingsStore from "~~/app/stores/userSettings/index.js";

import useReducedMotion from "~~/app/composables/useReducedMotion.js";

const { systemPrefersReducedMotion } = vi.hoisted(() => ({
  systemPrefersReducedMotion: {
    __v_isRef: true,
    value: false,
  },
}));

vi.mock("#imports", () => ({
  computed,
  shallowRef,
  useMediaQuery: vi.fn(() => systemPrefersReducedMotion),
  useRequestHeaders: vi.fn(() => ({})),
}));

vi.mock("~~/app/composables/useSafeFetch.ts", () => ({
  default: () => vi.fn(),
}));

describe("useReducedMotion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    systemPrefersReducedMotion.value = false;
  });

  it("uses the user preference", () => {
    const store = useUserSettingsStore();
    const reducedMotion = useReducedMotion();

    expect(reducedMotion.value).toBe(false);

    store.settings = {
      ...store.settings,
      animationsDisabled: true,
    };

    expect(reducedMotion.value).toBe(true);
  });

  it("keeps reduced motion enabled when the system requests it", () => {
    systemPrefersReducedMotion.value = true;
    const store = useUserSettingsStore();
    const reducedMotion = useReducedMotion();

    store.settings = {
      ...store.settings,
      animationsDisabled: false,
    };

    expect(reducedMotion.value).toBe(true);
  });
});

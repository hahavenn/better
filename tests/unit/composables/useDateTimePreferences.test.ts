/**
 * Account display preferences and hydration boundaries.
 *
 * @module-tag settings
 */
import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, shallowRef } from "vue";

import useUserSettingsStore from "~~/app/stores/userSettings/index.js";

import useDateTimePreferences from "~~/app/composables/useDateTimePreferences.js";

const { mounted } = vi.hoisted(() => ({
  mounted: vi.fn(),
}));
const locale = shallowRef("en");
vi.mock("vue", async (original) => ({
  ...(await original<typeof import("vue")>()),
  onMounted: mounted,
}));
vi.mock("#imports", () => ({
  shallowRef,
  useI18n: () => ({
    locale,
  }),
  useRequestHeaders: () => ({}),
}));
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => vi.fn(),
}));

beforeEach(() => {
  setActivePinia(createPinia());
  mounted.mockClear();
  locale.value = "en";
});
afterEach(() => vi.restoreAllMocks());

describe("useDateTimePreferences", () => {
  it("starts with deterministic hydration state and resolves device zone only on mount", () => {
    const scope = effectScope();
    const context = scope.run(useDateTimePreferences);
    expect(context?.mounted.value).toBe(false);
    expect(context?.timeZone.value).toBe("UTC");
    const real = new Intl.DateTimeFormat().resolvedOptions();
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
      ...real,
      timeZone: "Asia/Tokyo",
    });
    mounted.mock.calls[0]?.[0]();
    expect(context?.mounted.value).toBe(true);
    expect(context?.timeZone.value).toBe("Asia/Tokyo");
    scope.stop();
  });

  it("reacts to account replacement and locale without retaining state between invocations", () => {
    const scope = effectScope();
    const context = scope.run(useDateTimePreferences);
    const store = useUserSettingsStore();
    store.settings = {
      ...store.settings,
      timeZone: "Europe/Moscow",
      dateFormat: "long",
    };
    locale.value = "ru";
    expect(context?.locale.value).toBe("ru");
    expect(context?.preferences.value.dateFormat).toBe("long");
    expect(context?.timeZone.value).toBe("Europe/Moscow");
    store.settings = {
      ...store.settings,
      timeZone: "Mars/Unknown",
    };
    expect(context?.supported.value).toBe(false);
    expect(context?.timeZone.value).toBe("UTC");
    expect(store.settings.timeZone).toBe("Mars/Unknown");
    store.reset();
    expect(context?.supported.value).toBe(true);
    expect(context?.preferences.value.dateFormat).toBe("locale");
    const second = scope.run(useDateTimePreferences);
    expect(second?.mounted.value).toBe(false);
    scope.stop();
  });
});

/**
 * Account-wide date and time presentation.
 *
 * @module-tag settings
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNuxtApp } from "#imports";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import DateTimeDisplay from "~/components/shared/DateTimeDisplay/DateTimeDisplay.vue";

enableAutoUnmount(afterEach);
beforeEach(() => {
  useUserSettingsStore(useNuxtApp().$pinia).reset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("DateTimeDisplay", () => {
  it("updates all modes reactively while calendar dates keep their original day", async () => {
    const store = useUserSettingsStore(useNuxtApp().$pinia);
    store.settings = {
      ...store.settings,
      dateFormat: "yyyy-MM-dd",
      timeFormat: "24h",
      timeZone: "Asia/Tokyo",
    };
    const wrapper = await mountSuspended(DateTimeDisplay, {
      props: {
        value: "2026-11-22T22:05:42.000Z",
      },
    });
    expect(wrapper.get("time").text()).toBe("2026-11-23 at 07:05");
    expect(wrapper.get("time").attributes("datetime")).toBe(
      "2026-11-22T22:05:42.000Z",
    );
    store.settings = {
      ...store.settings,
      timeSecondsEnabled: true,
    };
    await wrapper.setProps({
      mode: "time",
    });
    expect(wrapper.get("time").text()).toBe("07:05:42");
    await wrapper.setProps({
      mode: "date",
    });
    expect(wrapper.get("time").text()).toBe("2026-11-23");
    await wrapper.setProps({
      kind: "date",
      value: "2000-02-29",
      relative: true,
    });
    store.settings = {
      ...store.settings,
      timeZone: "America/Los_Angeles",
    };
    await wrapper.vm.$nextTick();
    expect(wrapper.get("time").text()).toBe("2000-02-29");
    store.settings = {
      ...store.settings,
      dateFormat: "long",
    };
    await wrapper.vm.$nextTick();
    expect(wrapper.get("time").text()).toBe("February 29, 2000");
  });

  it.each([
    null,
    "bad",
    "2026-11-22T00:00:00Z",
    "2026-02-30T00:00:00.000Z",
    "0000-01-01T00:00:00.000Z",
  ])("uses a non-time placeholder for invalid timestamp %s", async (value) => {
    const wrapper = await mountSuspended(DateTimeDisplay, {
      props: {
        value,
        emptyLabel: "Missing",
      },
    });
    expect(wrapper.text()).toBe("Missing");
    expect(wrapper.find("time").exists()).toBe(false);
  });

  it("retains an unsupported stored timezone and explains its UTC fallback", async () => {
    const store = useUserSettingsStore(useNuxtApp().$pinia);
    store.settings = {
      ...store.settings,
      timeZone: "Mars/Unknown",
      timeFormat: "24h",
    };
    const wrapper = await mountSuspended(DateTimeDisplay, {
      props: {
        value: "2026-11-22T22:05:42.000Z",
        mode: "time",
      },
    });
    expect(wrapper.get("time").text()).toBe("22:05");
    expect(wrapper.text()).toContain("UTC");
    expect(store.settings.timeZone).toBe("Mars/Unknown");
  });

  it("refreshes relative labels on focus and releases its clock and listeners on unmount", async () => {
    // Fake only clock APIs; mountSuspended needs real task scheduling.
    vi.useFakeTimers({
      toFake: [
        "Date",
        "setInterval",
        "clearInterval",
      ],
    });
    vi.setSystemTime(new Date("2026-11-22T22:00:00.000Z"));
    const store = useUserSettingsStore(useNuxtApp().$pinia);
    store.settings = {
      ...store.settings,
      timeZone: "UTC",
    };
    const add = vi.spyOn(globalThis, "addEventListener");
    const remove = vi.spyOn(globalThis, "removeEventListener");
    const baseline = vi.getTimerCount();
    const wrapper = await mountSuspended(DateTimeDisplay, {
      props: {
        value: "2026-11-22T12:00:00.000Z",
        relative: true,
      },
    });
    expect(wrapper.text()).toContain("(today)");
    expect(vi.getTimerCount()).toBeGreaterThan(baseline);
    vi.setSystemTime(new Date("2026-11-23T00:01:00.000Z"));
    vi.advanceTimersByTime(60_000);
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain("(yesterday)");
    const visibility = vi.spyOn(document, "visibilityState", "get");
    visibility.mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    await wrapper.vm.$nextTick();
    expect(vi.getTimerCount()).toBe(baseline);
    visibility.mockReturnValue("visible");
    document.dispatchEvent(new Event("visibilitychange"));
    globalThis.dispatchEvent(new Event("focus"));
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain("(yesterday)");
    store.settings = {
      ...store.settings,
      relativeDatesEnabled: false,
    };
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).not.toContain("yesterday");
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(baseline);
    for (const [eventName, listener] of add.mock.calls.filter(
      ([name]) => name === "focus",
    )) {
      expect(
        remove.mock.calls.some(
          ([removedName, removedListener]) =>
            removedName === eventName && removedListener === listener,
        ),
      ).toBe(true);
    }
  });
});

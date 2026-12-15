/**
 * Date/time preference controls and accepted changes.
 *
 * @module-tag settings
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNuxtApp } from "#imports";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import DateTimeSettings from "~/components/settings/application/DateTimeSettings.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const { request } = vi.hoisted(() => ({
  request: vi.fn(),
}));
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => request,
}));
enableAutoUnmount(afterEach);
const previousLogger = globalThis.betterActionLogger;
afterEach(() => {
  if (previousLogger) {
    globalThis.betterActionLogger = previousLogger;
  } else {
    Reflect.deleteProperty(globalThis, "betterActionLogger");
  }
});
beforeEach(() => {
  const store = useUserSettingsStore(useNuxtApp().$pinia);
  store.reset();
  store.isLoaded = true;
  request.mockReset().mockImplementation(async (_url, options) => ({
    ok: true,
    data: {
      ...store.settings,
      ...options.body,
    },
  }));
});

describe("DateTimeSettings", () => {
  it("presents six independent controls, a preview and relative help inside its checkbox", async () => {
    const wrapper = await mountSuspended(DateTimeSettings);
    expect(
      wrapper
        .findAllComponents(UiSelect)
        .map((select) => select.props("label")),
    ).toEqual([
      "Date format",
      "Time format",
      "First day of the week",
      "Time zone",
    ]);
    const checkboxes = wrapper.findAllComponents(UiCheckbox);
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]?.props("label")).toBe("Show seconds");
    expect(checkboxes[1]?.props("label")).toContain("(today, yesterday,");
    expect(wrapper.find('input[type="search"]').exists()).toBe(false);
    expect(wrapper.find("time").exists()).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });

  it("saves accepted changes once, preserves independent flags and logs semantic actions", async () => {
    const add = vi.fn();
    globalThis.betterActionLogger = {
      add,
      disable: vi.fn(),
      enable: vi.fn(),
      getActions: () => [],
      isEnabled: () => true,
    };
    const wrapper = await mountSuspended(DateTimeSettings);
    const selects = wrapper.findAllComponents(UiSelect);
    const store = useUserSettingsStore(useNuxtApp().$pinia);
    async function selectAndSave(index: number, key: string, id: string) {
      selects[index]?.vm.$emit("selected", {
        id,
        name: id,
      });
      await flushPromises();
      expect(request).toHaveBeenLastCalledWith("/api/users/me/settings", {
        method: "PATCH",
        body: {
          [key]: id,
        },
      });
      expect(add).toHaveBeenLastCalledWith(`userSettings.${key}.change`);
    }
    await selectAndSave(0, "dateFormat", "yyyy-MM-dd");
    await selectAndSave(1, "timeFormat", "12h");
    await selectAndSave(2, "weekStartsOn", "sunday");
    await selectAndSave(3, "timeZone", "UTC");
    expect(store.settings).toMatchObject({
      dateFormat: "yyyy-MM-dd",
      timeFormat: "12h",
      timeSecondsEnabled: false,
      relativeDatesEnabled: true,
    });
    const before = request.mock.calls.length;
    selects[0]?.vm.$emit("selected", {
      id: "yyyy-MM-dd",
      name: "Same",
    });
    selects[3]?.vm.$emit("selected", {
      id: "Mars/Unknown",
      name: "Invalid",
    });
    await flushPromises();
    expect(request).toHaveBeenCalledTimes(before);
    selects[3]?.vm.$emit("selected", {
      id: "device",
      name: "Device",
    });
    await flushPromises();
    expect(store.settings.timeZone).toBeNull();
  });

  it("rolls back a failed change and blocks unloaded and pending controls without load warnings", async () => {
    request.mockResolvedValue({
      ok: false,
      error: {
        code: 500,
        message: "Failed",
        cancelled: false,
      },
    });
    const wrapper = await mountSuspended(DateTimeSettings);
    const select = wrapper.getComponent(UiSelect);
    select.vm.$emit("selected", {
      id: "long",
      name: "Long",
    });
    await flushPromises();
    const store = useUserSettingsStore(useNuxtApp().$pinia);
    expect(store.settings.dateFormat).toBe("locale");
    store.isLoaded = false;
    await wrapper.vm.$nextTick();
    expect(
      wrapper
        .findAllComponents(UiSelect)
        .every((control) => control.props("disabled")),
    ).toBe(true);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    const before = request.mock.calls.length;
    select.vm.$emit("selected", {
      id: "long",
      name: "Long",
    });
    await flushPromises();
    expect(request).toHaveBeenCalledTimes(before);
    store.isLoaded = true;
    store.isSaving = true;
    await wrapper.vm.$nextTick();
    expect(
      wrapper
        .findAllComponents(UiCheckbox)
        .every((control) => control.props("disabled")),
    ).toBe(true);
    store.isSaving = false;
  });
});

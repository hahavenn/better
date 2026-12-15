/**
 * Calendar preferences supplied by the application.
 *
 * @module-tag settings
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, expect, it } from "vitest";
import { useNuxtApp } from "#imports";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import DatePicker from "~/components/shared/DatePicker/DatePicker.vue";
import UiDatePicker from "~/components/ui/DatePicker/UiDatePicker.vue";

enableAutoUnmount(afterEach);
it("supplies reactive preferences, forwards draft state and exposes focus", async () => {
  const store = useUserSettingsStore(useNuxtApp().$pinia);
  store.reset();
  store.settings = {
    ...store.settings,
    dateFormat: "yyyy-MM-dd",
  };
  store.settings = {
    ...store.settings,
    weekStartsOn: "monday",
  };
  const wrapper = await mountSuspended(DatePicker, {
    attachTo: document.body,
    props: {
      label: "Birthday",
      modelValue: "2000-02-29",
    },
  });
  const picker = wrapper.getComponent(UiDatePicker);
  expect(picker.props()).toMatchObject({
    locale: "en",
    dateFormat: "yyyy-MM-dd",
    weekStartsOn: "monday",
  });
  wrapper.vm.focus();
  expect(document.activeElement).toBe(wrapper.get("input").element);
  await wrapper.get("input").setValue("2000-02-");
  expect(wrapper.emitted("inputState")?.at(-1)).toEqual([
    {
      dirty: true,
      valid: false,
    },
  ]);
  expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  store.settings = {
    ...store.settings,
    weekStartsOn: "sunday",
  };
  await wrapper.vm.$nextTick();
  expect(picker.props("weekStartsOn")).toBe("sunday");
});

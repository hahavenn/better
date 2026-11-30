/**
 * Tests for upload panel preferences.
 *
 * @module-tag settings
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNuxtApp } from "#imports";

import { DEFAULT_USER_SETTINGS } from "~~/shared/constants/users.js";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import UploadsSettings from "~/components/settings/application/UploadsSettings.vue";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));
vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));
enableAutoUnmount(afterEach);

async function mountSettings() {
  const store = useUserSettingsStore(useNuxtApp().$pinia);
  store.reset();
  store.settings = {
    ...DEFAULT_USER_SETTINGS,
  };
  store.isLoaded = true;
  const wrapper = await mountSuspended(UploadsSettings, {
    attachTo: document.body,
  });
  return {
    store,
    wrapper,
    checkbox: wrapper.get('[role="checkbox"]'),
  };
}

describe("UploadsSettings", () => {
  beforeEach(() => requestMock.mockReset());

  it("renders the uploads subsection and saves both accepted values", async () => {
    const { store, wrapper, checkbox } = await mountSettings();
    requestMock.mockImplementation(async () => ({
      ok: true,
      data: {
        ...store.settings,
      },
    }));
    expect(wrapper.attributes("id")).toBe("uploads");
    expect(wrapper.text()).toContain("Uploads");
    expect(wrapper.text()).toContain(
      "Automatically expand the uploads panel when files are added or after a file finishes uploading",
    );
    expect(checkbox.attributes("data-action-log")).toBe(
      "userSettings.uploadsAutoExpandEnabled.toggle",
    );
    expect(checkbox.attributes("aria-checked")).toBe("true");
    await checkbox.trigger("click");
    await flushPromises();
    expect(checkbox.attributes("aria-checked")).toBe("false");
    expect(requestMock).toHaveBeenLastCalledWith("/api/users/me/settings", {
      method: "PATCH",
      body: {
        uploadsAutoExpandEnabled: false,
      },
    });
    await checkbox.trigger("click");
    await flushPromises();
    expect(checkbox.attributes("aria-checked")).toBe("true");
    expect(requestMock).toHaveBeenLastCalledWith("/api/users/me/settings", {
      method: "PATCH",
      body: {
        uploadsAutoExpandEnabled: true,
      },
    });
  });

  it("blocks repeated changes while saving and restores the value after failure", async () => {
    const pending = Promise.withResolvers<unknown>();
    requestMock.mockReturnValue(pending.promise);
    const { store, checkbox } = await mountSettings();
    await checkbox.trigger("click");
    expect(store.settings.uploadsAutoExpandEnabled).toBe(false);
    expect(checkbox.attributes("disabled")).toBeDefined();
    await checkbox.trigger("click");
    expect(requestMock).toHaveBeenCalledOnce();
    pending.resolve({
      ok: false,
      error: {
        code: 500,
        message: "Save failed",
      },
    });
    await flushPromises();
    expect(store.settings.uploadsAutoExpandEnabled).toBe(true);
    expect(checkbox.attributes("aria-checked")).toBe("true");
    expect(checkbox.attributes("disabled")).toBeUndefined();
  });

  it("reflects an already saved disabled preference without saving on mount", async () => {
    const { store, checkbox } = await mountSettings();
    store.settings = {
      ...store.settings,
      uploadsAutoExpandEnabled: false,
    };
    await flushPromises();
    expect(checkbox.attributes("aria-checked")).toBe("false");
    expect(requestMock).not.toHaveBeenCalled();
  });
});

/**
 * Storage statistics, draft validation and one-request confirmation.
 *
 * @module-tag admin
 * @module-tag files
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { StorageOverview } from "~~/shared/types/storage.js";

import {
  STORAGE_DEFAULTS,
  STORAGE_ENDPOINT,
} from "~~/shared/constants/storage.js";

import Settings from "~/components/admin/StorageSettings.vue";
import Confirm from "~/components/user/CurrentPasswordConfirmDialog.vue";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  show: vi.fn(),
}));
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => mocks.request,
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show: mocks.show,
  }),
}));
enableAutoUnmount(afterEach);

function overview(): StorageOverview {
  return {
    settings: {
      ...STORAGE_DEFAULTS,
      revision: 2,
    },
    databaseBytes: 8_732_000,
    capacity: {
      usedBytes: 146_000,
      reservedBytes: 0,
      diskFreeBytes: 267_818_865_000,
      diskTotalBytes: 392_575_582_000,
      maxStorageBytes: 265_819_011_000,
      availableBytes: 9_999_854_000,
    },
  };
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.request.mockResolvedValue({
    ok: true,
    data: overview(),
  });
});
afterEach(() => {
  document.body.innerHTML = "";
});
async function mountSettings() {
  const wrapper = await mountSuspended(Settings, {
    global: {
      stubs: {
        CurrentPasswordConfirmDialog: true,
      },
    },
  });
  await flushPromises();
  return wrapper;
}

describe("StorageSettings", () => {
  it("partitions disk capacity once and keeps the legend in the selected unit", async () => {
    const data = overview();
    if (!data.capacity) {
      throw new Error("Missing capacity");
    }
    Object.assign(data.capacity, {
      diskTotalBytes: 20_000_000_000,
      diskFreeBytes: 15_000_000_000,
      reservedBytes: 1_000_000_000,
      availableBytes: 9_000_000_000,
    });
    mocks.request.mockResolvedValue({
      ok: true,
      data,
    });
    const wrapper = await mountSettings();
    const chart = wrapper.get("figure");
    expect(chart.get("figcaption").text()).toContain("5 GB of 20 GB");
    expect(chart.findAll("li").map((row) => row.text())).toEqual([
      "Used or unavailable on this partition5 GB",
      "Set aside for unfinished uploads1 GB",
      "Free space reserved for server operations2 GB",
      "Available for new uploads9 GB",
      "Other free disk space3 GB",
    ]);
    expect(
      chart
        .findAll<HTMLElement>('div[aria-hidden="true"] > span')
        .map((segment) => segment.element.style.width),
    ).toEqual([
      "25%",
      "5%",
      "10%",
      "45%",
      "15%",
    ]);
    await wrapper.get('input[type="radio"][value="mb"]').setValue();
    expect(chart.text()).toContain("1,000 MB");
  });

  it("renders six metrics and switches their decimal units without changing the form or making requests", async () => {
    const wrapper = await mountSettings();
    expect(wrapper.findAll("tbody tr")).toHaveLength(6);
    expect(wrapper.get("table").text()).toContain("392.576 GB");
    expect(wrapper.get("table").text()).toContain("0.009 GB");
    await wrapper.get('input[type="radio"][value="mb"]').setValue();
    expect(wrapper.get("table").text()).toContain("8.732 MB");
    expect(
      wrapper
        .findAll<HTMLInputElement>('input[type="number"]')
        .map((x) => x.element.value),
    ).toEqual([
      "100",
      "2",
      "10",
    ]);
    expect(mocks.request).toHaveBeenCalledTimes(1);
    expect(mocks.request.mock.calls[0]?.[0]).toBe(STORAGE_ENDPOINT);
  });
  it("keeps unavailable database and filesystem metrics explicit and blocks saving", async () => {
    mocks.request.mockResolvedValue({
      ok: true,
      data: {
        ...overview(),
        capacity: null,
        databaseBytes: null,
      },
    });
    const wrapper = await mountSettings();
    expect(wrapper.find("figure").exists()).toBe(false);
    expect(wrapper.findAll("td").every((x) => x.text() === "Unavailable")).toBe(
      true,
    );
    expect(wrapper.get('button[type="submit"]').attributes()).toHaveProperty(
      "disabled",
    );
  });
  it("marks both fields when the requested reserve and file quota do not fit together, then clears both", async () => {
    const wrapper = await mountSettings();
    const inputs = wrapper.findAll('input[type="number"]');
    await inputs[1]?.setValue("255");
    await inputs[2]?.setValue("150");
    expect(inputs[1]?.attributes("aria-invalid")).toBe("true");
    expect(inputs[2]?.attributes("aria-invalid")).toBe("true");
    expect(wrapper.text()).toContain("Reduce either value");
    await inputs[1]?.setValue("2");
    expect(inputs[1]?.attributes("aria-invalid")).not.toBe("true");
    expect(inputs[2]?.attributes("aria-invalid")).not.toBe("true");
    expect(
      wrapper.get('button[type="submit"]').attributes(),
    ).not.toHaveProperty("disabled");
  });
  it.each([
    "",
    "0",
    "-1",
  ])(
    "marks an invalid file limit %s without opening confirmation",
    async (value) => {
      const wrapper = await mountSettings();
      await wrapper.get('input[type="number"]').setValue(value);
      expect(
        wrapper.get('input[type="number"]').attributes("aria-invalid"),
      ).toBe("true");
      await wrapper.get("form").trigger("submit");
      expect(wrapper.findComponent(Confirm).props("modelValue")).toBe(false);
    },
  );
  it("freezes the reviewed draft and sends the password and revision in exactly one mutation", async () => {
    const wrapper = await mountSettings();
    await wrapper.get('input[type="number"]').setValue("101");
    await wrapper.get("form").trigger("submit");
    const confirmation = wrapper.findComponent(Confirm);
    expect(confirmation.props("modelValue")).toBe(true);
    await wrapper.get('input[type="number"]').setValue("102");
    mocks.request.mockResolvedValueOnce({
      ok: true,
      data: {
        ...overview(),
        settings: {
          ...STORAGE_DEFAULTS,
          maxFileBytes: 101_000_000,
          revision: 3,
        },
      },
    });
    confirmation.vm.$emit("confirmed", "current-secret");
    await flushPromises();
    expect(mocks.request).toHaveBeenCalledTimes(2);
    expect(mocks.request.mock.calls[1]).toMatchObject([
      STORAGE_ENDPOINT,
      {
        method: "PATCH",
        body: {
          ...STORAGE_DEFAULTS,
          maxFileBytes: 101_000_000,
          revision: 2,
          password: "current-secret",
        },
      },
      {
        onError: "silent",
      },
    ]);
    expect(confirmation.props("modelValue")).toBe(false);
    expect(
      wrapper.get<HTMLInputElement>('input[type="number"]').element.value,
    ).toBe("101");
  });
  it.each([
    403,
    409,
    422,
    507,
    0,
  ])(
    "retains the draft after server failure %s and handles the confirmation state",
    async (code) => {
      const wrapper = await mountSettings();
      await wrapper.get('input[type="number"]').setValue("101");
      await wrapper.get("form").trigger("submit");
      mocks.request.mockResolvedValueOnce({
        ok: false,
        error: {
          code,
          cancelled: false,
          message: null,
        },
      });
      const confirmation = wrapper.findComponent(Confirm);
      confirmation.vm.$emit("confirmed", "secret");
      await flushPromises();
      expect(
        wrapper.get<HTMLInputElement>('input[type="number"]').element.value,
      ).toBe("101");
      expect(confirmation.props("modelValue")).toBe(code === 403);
      if (code === 403) {
        expect(confirmation.props("error")).toBeTruthy();
      }
      if (code === 409) {
        expect(
          wrapper.get('button[type="submit"]').attributes(),
        ).toHaveProperty("disabled");
      }
    },
  );
  it("aborts its outstanding request when unmounted", async () => {
    const result = Promise.withResolvers<unknown>();
    mocks.request.mockReturnValueOnce(result.promise);
    const wrapper = await mountSuspended(Settings, {
      global: {
        stubs: {
          CurrentPasswordConfirmDialog: true,
        },
      },
    });
    const signal = mocks.request.mock.calls[0]?.[1]?.signal as AbortSignal;
    wrapper.unmount();
    expect(signal.aborted).toBe(true);
    result.resolve({
      ok: false,
      error: {
        code: 0,
        cancelled: true,
        message: null,
      },
    });
    await flushPromises();
    expect(mocks.show).not.toHaveBeenCalled();
  });
});

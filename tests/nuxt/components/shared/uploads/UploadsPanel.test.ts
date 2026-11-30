/**
 * Tests for files.
 *
 * @module-tag files
 */

import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import type { UploadTask } from "~/types/uploads.js";

import createTask from "~~/tests/helpers/uploads/__createTask.js";
import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UploadsPanel from "~/components/shared/uploads/UploadsPanel.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const mocks = vi.hoisted(() => ({
  measure: vi.fn(),
  height: {
    __v_isRef: true,
    value: 62,
  },
  store: {
    tasks: [] as UploadTask[],
    isOpen: true,
    pendingCount: 1,
    restore: vi.fn(),
    resumeWaiting: vi.fn(),
    offline: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    cancel: vi.fn(),
    clearCompleted: vi.fn(),
    canOpenDestination: vi.fn(),
    openDestination: vi.fn(),
    hasFile: vi.fn(),
  },
}));
vi.mock("~/stores/uploads/index.js", () => ({
  default: () => mocks.store,
}));
mockNuxtImport("useElementSize", () => (...args: unknown[]) => {
  mocks.measure(...args);
  return {
    height: mocks.height,
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  mocks.store = reactive({
    ...mocks.store,
    tasks: [],
    isOpen: true,
    pendingCount: 1,
  });
  mocks.store.restore.mockResolvedValue(undefined);
  mocks.store.resume.mockResolvedValue(undefined);
  mocks.store.hasFile.mockReturnValue(true);
  mocks.store.canOpenDestination.mockReturnValue(true);
});
afterEach(() => {
  document.body.innerHTML = "";
  document.documentElement.style.removeProperty("--uploads-panel-height");
});

describe("UploadsPanel", () => {
  it("separates the header and files only while the upload list is expanded", async () => {
    const firstTask = createTask({
      name: "first.bin",
    });
    mocks.store.tasks = [
      firstTask,
      createTask({
        name: "second.bin",
      }),
      createTask({
        name: "third.bin",
      }),
    ];
    const wrapper = await mountSuspended(UploadsPanel);
    const dividers = wrapper.findAllComponents(UiDivider);

    expect(dividers).toHaveLength(3);
    for (const divider of dividers) {
      expect(divider.props()).toMatchObject({
        orientation: "horizontal",
        palette: "neutral",
        thickness: "--s-1",
      });
      expect(divider.attributes("aria-hidden")).toBe("true");
    }

    mocks.store.tasks = [
      firstTask,
    ];
    await flushPromises();
    expect(wrapper.findAllComponents(UiDivider)).toHaveLength(1);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="uploads.panel.collapse"]',
      )
      ?.click();
    await flushPromises();
    expect(wrapper.findAllComponents(UiDivider)).toHaveLength(0);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="uploads.panel.open"]',
      )
      ?.click();
    await flushPromises();
    expect(wrapper.findAllComponents(UiDivider)).toHaveLength(1);

    mocks.store.tasks = [];
    await flushPromises();
    expect(document.body.querySelector("aside")).toBeNull();
    expect(wrapper.findAllComponents(UiDivider)).toHaveLength(0);
    wrapper.unmount();
  });

  it("renders compact byte progress, restores on mount and publishes full-height spacing", async () => {
    mocks.store.tasks = [
      createTask({
        name: "original.bin",
        status: "uploading",
        size: 1000,
        bytes: 125,
      }),
    ];
    const wrapper = await mountSuspended(UploadsPanel);
    expect(document.body.textContent).toContain("125 byte of 1 kB (12.50%)");
    expect(
      document.body
        .querySelector('[role="progressbar"]')
        ?.getAttribute("aria-label"),
    ).toBe("original.bin");
    expect(mocks.store.restore).toHaveBeenCalledOnce();
    expect(mocks.measure.mock.calls[0]?.[2]).toEqual({
      box: "border-box",
    });
    expect(
      document.documentElement.style.getPropertyValue("--uploads-panel-height"),
    ).toBe("calc(62px + var(--s-6))");
    wrapper.unmount();
    expect(
      document.documentElement.style.getPropertyValue("--uploads-panel-height"),
    ).toBe("");
  });

  it("pauses and resumes through the shared store without closing the panel", async () => {
    const task = createTask({
      status: "uploading",
    });
    mocks.store.tasks = [
      task,
    ];
    const wrapper = await mountSuspended(UploadsPanel);
    const pause = document.body.querySelector<HTMLButtonElement>(
      'button[aria-label="Pause"]',
    );
    expect(pause).not.toBeNull();
    pause?.click();
    expect(mocks.store.pause).toHaveBeenCalledWith(task.id);
    mocks.store.tasks = [
      {
        ...task,
        status: "paused",
      },
    ];
    await flushPromises();
    const resume = document.body.querySelector<HTMLButtonElement>(
      'button[aria-label="Resume"]',
    );
    expect(resume).not.toBeNull();
    resume?.click();
    await flushPromises();
    expect(mocks.store.resume).toHaveBeenCalledWith(task.id, undefined);
    wrapper.unmount();
  });

  it("asks for confirmation before cancelling and prevents duplicate cancellation", async () => {
    const task = createTask({
      status: "paused",
    });
    mocks.store.tasks = [
      task,
    ];
    let release: (() => void) | undefined;
    mocks.store.cancel.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = () => resolve(undefined);
        }),
    );
    const wrapper = await mountSuspended(UploadsPanel);
    const cancel = document.body.querySelector<HTMLButtonElement>(
      'button[aria-label="Cancel upload"]',
    );
    expect(cancel).not.toBeNull();
    cancel?.click();
    await flushPromises();
    expect(mocks.store.cancel).not.toHaveBeenCalled();
    const confirm = wrapper.getComponent(UiConfirmDialog);
    expect(confirm.props("modelValue")).toBe(true);
    confirm.vm.$emit("confirm");
    confirm.vm.$emit("confirm");
    await flushPromises();
    expect(mocks.store.cancel).toHaveBeenCalledOnce();
    release?.();
    await flushPromises();
    wrapper.unmount();
  });

  it("passes a reselected original to its task and clears the native input", async () => {
    const task = createTask({
      status: "reselect",
    });
    mocks.store.tasks = [
      task,
    ];
    mocks.store.hasFile.mockReturnValue(false);
    const wrapper = await mountSuspended(UploadsPanel);
    const choose = [
      ...document.body.querySelectorAll("button"),
    ].find((button) => button.textContent?.includes("Select file to continue"));
    expect(choose).toBeDefined();
    choose?.click();
    await flushPromises();
    const input =
      document.body.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error("missing input");
    }
    const original = new File(
      [
        "data",
      ],
      "source.bin",
    );
    Object.defineProperty(input, "files", {
      value: [
        original,
      ],
      configurable: true,
    });
    input.dispatchEvent(
      new Event("change", {
        bubbles: true,
      }),
    );
    await flushPromises();
    expect(mocks.store.resume).toHaveBeenCalledWith(task.id, original);
    expect(input.value).toBe("");
    wrapper.unmount();
  });

  it("collapses without stopping transfers and hides only completed rows", async () => {
    mocks.store.tasks = [
      createTask({
        status: "complete",
      }),
    ];
    const wrapper = await mountSuspended(UploadsPanel);
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="uploads.completed.clear"]',
      )
      ?.click();
    expect(mocks.store.clearCompleted).toHaveBeenCalledOnce();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="uploads.panel.collapse"]',
      )
      ?.click();
    await flushPromises();
    expect(mocks.store.isOpen).toBe(false);
    expect(
      document.body.querySelector('[data-action-log="uploads.panel.open"]'),
    ).not.toBeNull();
    expect(mocks.store.cancel).not.toHaveBeenCalled();
    wrapper.unmount();
  });
  it("themes upload actions while keeping cancellation and hiding completed uploads fixed red", async () => {
    const activeTask = createTask({
      status: "uploading",
    });
    mocks.store.tasks = [
      activeTask,
      createTask({
        status: "complete",
      }),
    ];
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(UploadsPanel, {
      global: {
        provide: theme.provide,
      },
    });
    const cancel = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.attributes("aria-label") === "Cancel upload");
    const clear = wrapper
      .findAllComponents(UiButton)
      .find(
        (button) =>
          button.attributes("data-action-log") === "uploads.completed.clear",
      );
    for (const button of [
      cancel,
      clear,
    ]) {
      expect(button?.props()).toMatchObject({
        palette: "red",
        useThematicPalette: false,
        noBackground: true,
        noBorder: true,
        disabled: false,
      });
      expect(button?.getComponent(UiIcon).props("palette")).toBe("red");
    }
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    for (const button of [
      cancel,
      clear,
    ]) {
      expect(button?.getComponent(UiIcon).props("palette")).toBe("red");
    }
    mocks.store.tasks = [
      activeTask,
    ];
    await wrapper.vm.$nextTick();
    expect(clear?.attributes()).toHaveProperty("disabled");
    await clear?.trigger("click");
    expect(mocks.store.clearCompleted).not.toHaveBeenCalled();
    expect(wrapper.getComponent(UiDivider).props("useThematicPalette")).toBe(
      true,
    );
    await cancel?.trigger("click");
    expect(wrapper.getComponent(UiConfirmDialog).props("modelValue")).toBe(
      true,
    );
    expect(mocks.store.cancel).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

it("retains all upload rows inside the thematic custom scroll and uses active red deletion icons", async () => {
  mocks.store.tasks = Array.from(
    {
      length: 20,
    },
    (_, index) =>
      createTask({
        name: `upload-${index}.bin`,
      }),
  );
  const wrapper = await mountSuspended(UploadsPanel, {
    global: {
      provide: themePalette("violet").provide,
    },
  });
  expect(wrapper.findComponent(UiCustomScroll).exists()).toBe(true);
  expect(document.body.textContent).toContain("upload-0.bin");
  expect(document.body.textContent).toContain("upload-19.bin");
  const clear = wrapper
    .findAllComponents(UiButton)
    .find(
      (button) =>
        button.attributes("data-action-log") === "uploads.completed.clear",
    );
  expect(clear?.getComponent(UiIcon).props()).toMatchObject({
    palette: "red",
    fixedState: true,
    state: "active",
  });
  wrapper.unmount();
});

/**
 * Generic file-selection and capture intent.
 *
 * @module-tag files
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AttachmentMenu from "~/components/shared/AttachmentMenu/AttachmentMenu.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

beforeEach(() => {
  vi.stubGlobal("AudioContext", class {});
  vi.stubGlobal("AudioWorkletNode", class {});
  vi.stubGlobal(
    "MediaRecorder",
    class {
      static isTypeSupported() {
        return true;
      }
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "captureStream").mockReturnValue(
    new MediaStream(),
  );
  vi.stubGlobal(
    "navigator",
    new Proxy(navigator, {
      get: (target, key) =>
        key === "mediaDevices"
          ? {
              getDisplayMedia: vi.fn(),
              getUserMedia: vi.fn(),
            }
          : Reflect.get(target, key),
    }),
  );
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("shared attachment menu", () => {
  it("emits capture intent without acquiring a device and reflects busy state", async () => {
    const wrapper = await mountSuspended(AttachmentMenu, {
      attachTo: document.body,
    });
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("busy")?.at(-1)).toEqual([
      true,
    ]);
    const audio = wrapper
      .findAll("button")
      .find((button) => button.text() === "Record audio");
    await audio?.trigger("click");
    expect(wrapper.emitted("capture")).toEqual([
      [
        "audio",
      ],
    ]);
    expect(wrapper.emitted("busy")?.at(-1)).toEqual([
      false,
    ]);
    wrapper.unmount();
  });

  it("applies native picker filters, emits ordered files, resets and handles cancellation", async () => {
    const wrapper = await mountSuspended(AttachmentMenu);
    const input = wrapper.get<HTMLInputElement>('input[type="file"]');
    const click = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(() => undefined);
    await wrapper.get("button").trigger("click");
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Choose photos")
      ?.trigger("click");
    await flushPromises();
    expect(click).toHaveBeenCalledOnce();
    expect(input.attributes("accept")).toBe("image/*");
    const files = [
      new File(
        [
          "one",
        ],
        "a.png",
      ),
      new File(
        [
          "two",
        ],
        "b.png",
      ),
    ];
    Object.defineProperty(input.element, "files", {
      configurable: true,
      value: files,
    });
    await input.trigger("change");
    expect(wrapper.emitted("files")).toEqual([
      [
        files,
      ],
    ]);
    expect(input.element.value).toBe("");
    await input.trigger("cancel");
    expect(wrapper.emitted("pickerClosed")).toHaveLength(2);
    expect(wrapper.emitted("busy")?.at(-1)).toEqual([
      false,
    ]);
    wrapper.unmount();
  });

  it("emits screen selection synchronously with the chosen microphone preference", async () => {
    const wrapper = await mountSuspended(AttachmentMenu, {
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });
    await wrapper.get("button").trigger("click");
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Record screen")
      ?.trigger("click");
    wrapper.getComponent(UiCheckbox).vm.$emit("update:modelValue", true);
    await flushPromises();
    const start = wrapper
      .findAll("button")
      .find((button) => button.text() === "Choose screen and start");
    expect(start).toBeDefined();
    await start?.trigger("click");
    expect(wrapper.emitted("microphoneChange")).toEqual([
      [
        true,
      ],
    ]);
    expect(wrapper.emitted("capture")).toEqual([
      [
        "screen",
        true,
      ],
    ]);
    wrapper.unmount();
  });

  it("blocks all capture/picker entry when disabled", async () => {
    const wrapper = await mountSuspended(AttachmentMenu, {
      props: {
        disabled: true,
      },
    });
    expect(wrapper.get("button").attributes()).toHaveProperty("disabled");
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("capture")).toBeUndefined();
    wrapper.unmount();
  });
});

it("hides capture actions when their browser prerequisites disappear", async () => {
  const wrapper = await mountSuspended(AttachmentMenu, {
    attachTo: document.body,
  });
  vi.stubGlobal("AudioContext", undefined);
  await wrapper.get("button").trigger("click");
  const labels = wrapper.findAll("button").map((button) => button.text());
  expect(labels).toContain("Take photo");
  expect(labels).not.toContain("Record audio");
  expect(labels).not.toContain("Record video");
  expect(labels).not.toContain("Record screen");
  expect(labels).toContain("Choose photos");
  wrapper.unmount();
});

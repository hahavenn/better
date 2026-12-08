import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import UiColorPicker from "~/components/ui/ColorPicker/UiColorPicker.vue";
import Panel from "~/components/ui/ColorPicker/UiColorPickerPanel.vue";

const mocks = vi.hoisted(() => ({
  show: vi.fn(),
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show: mocks.show,
  }),
}));
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
const value = {
  hex: "#ff0000",
  opacity: 50,
};
describe("UiColorPicker", () => {
  it("confirms the live color, closes and restores trigger focus", async () => {
    const wrapper = await mountSuspended(UiColorPicker, {
      attachTo: document.body,
      props: {
        modelValue: value,
      },
    });
    await wrapper.get('button[aria-label="Color"]').trigger("click");
    await wrapper.get('button[aria-label="Confirm color"]').trigger("click");
    expect(wrapper.emitted("confirm")).toEqual([
      [
        value,
      ],
    ]);
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([
      false,
    ]);
    expect(document.activeElement).toBe(
      wrapper.get('button[aria-label="Color"]').element,
    );
    wrapper.unmount();
  });
  it("closes on Escape without forwarding it to an enclosing dialog", async () => {
    const wrapper = await mountSuspended(UiColorPicker, {
      attachTo: document.body,
      props: {
        modelValue: value,
      },
    });
    await wrapper.get('button[aria-label="Color"]').trigger("click");
    const outer = vi.fn();
    document.addEventListener("keydown", outer);
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    wrapper
      .get('button[aria-label="Confirm color"]')
      .element.dispatchEvent(event);
    await flushPromises();
    expect(event.defaultPrevented).toBe(true);
    expect(outer).not.toHaveBeenCalled();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([
      false,
    ]);
    document.removeEventListener("keydown", outer);
    wrapper.unmount();
  });
  it.each([
    [
      "hex",
      50,
      "#ff000080",
    ],
    [
      "hex",
      100,
      "#ff0000",
    ],
    [
      "rgb",
      50,
      "rgba(255, 0, 0, 0.5)",
    ],
    [
      "rgb",
      100,
      "rgb(255, 0, 0)",
    ],
    [
      "hsl",
      0,
      "hsla(0, 100%, 50%, 0)",
    ],
    [
      "hsl",
      100,
      "hsl(0, 100%, 50%)",
    ],
  ] as const)(
    "copies %s with opacity %s",
    async (format, opacity, expected) => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      vi.spyOn(navigator, "clipboard", "get").mockReturnValue({
        writeText,
      } as unknown as Clipboard);
      const wrapper = await mountSuspended(Panel, {
        props: {
          modelValue: {
            ...value,
            opacity,
          },
          format,
        },
      });
      await wrapper.get('button[aria-label="Copy color"]').trigger("click");
      await flushPromises();
      expect(writeText).toHaveBeenCalledWith(expected);
      expect(mocks.show).toHaveBeenCalledWith({
        type: "success",
        description: "Color copied",
      });
      wrapper.unmount();
    },
  );
  it("filters invalid HEX before publishing and accepts complete valid input", async () => {
    const wrapper = await mountSuspended(Panel, {
      props: {
        modelValue: value,
      },
    });
    const input = wrapper.get<HTMLInputElement>('input[type="text"]');
    await input.setValue("#xx0000");
    expect(input.element.value).toBe("#ff0000");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    await input.setValue("#00ff00");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      {
        hex: "#00ff00",
        opacity: 50,
      },
    ]);
    wrapper.unmount();
  });
  it.each([
    [
      "rgb",
      "Red",
      "300",
    ],
    [
      "hsl",
      "Hue (°)",
      "400",
    ],
  ] as const)(
    "rejects out-of-range %s input without publishing",
    async (format, label, invalid) => {
      const wrapper = await mountSuspended(Panel, {
        props: {
          modelValue: value,
          format,
        },
      });
      const input = wrapper.get<HTMLInputElement>(
        `input[type="number"][aria-label="${label}"]`,
      );
      const initial = input.element.value;
      await input.setValue(invalid);
      expect(input.element.value).toBe(initial);
      expect(wrapper.emitted("update:modelValue")).toBeUndefined();
      wrapper.unmount();
    },
  );
  it("switches HEX → RGB → HSL → HEX without changing color", async () => {
    const wrapper = await mountSuspended(Panel, {
      props: {
        modelValue: value,
      },
    });
    await wrapper.get('button[aria-label^="Color format:"]').trigger("click");
    expect(wrapper.emitted("update:format")?.at(-1)).toEqual([
      "rgb",
    ]);
    await wrapper.get('button[aria-label^="Color format:"]').trigger("click");
    expect(wrapper.emitted("update:format")?.at(-1)).toEqual([
      "hsl",
    ]);
    await wrapper.get('button[aria-label^="Color format:"]').trigger("click");
    expect(wrapper.emitted("update:format")?.at(-1)).toEqual([
      "hex",
    ]);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();
  });
  it("does not announce a late clipboard result after unmount", async () => {
    let finish: (() => void) | undefined;
    vi.spyOn(navigator, "clipboard", "get").mockReturnValue({
      writeText: () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    } as unknown as Clipboard);
    const wrapper = await mountSuspended(Panel, {
      props: {
        modelValue: value,
      },
    });
    await wrapper.get('button[aria-label="Copy color"]').trigger("click");
    wrapper.unmount();
    finish?.();
    await flushPromises();
    expect(mocks.show).not.toHaveBeenCalled();
  });
  it("disables every channel and action", async () => {
    const wrapper = await mountSuspended(Panel, {
      props: {
        modelValue: value,
        disabled: true,
      },
    });
    expect(wrapper.get("fieldset").attributes()).toHaveProperty("disabled");
    await wrapper.get('button[aria-label="Confirm color"]').trigger("click");
    expect(wrapper.emitted("confirm")).toBeUndefined();
    wrapper.unmount();
  });
});

/**
 * Editor controls, keyboard drawing and pending text integration.
 *
 * @module-tag files
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Editor from "~/components/ui/ImageEditor/UiImageEditor.vue";

mockNuxtImport("useMediaQuery", () => (query: string) => ({
  __v_isRef: true,
  value: query === "(width >= 80rem)",
}));

const mocks = vi.hoisted(() => ({
  close: vi.fn(),
}));
vi.mock("~/utils/media/imageEditor/__decode.js", () => ({
  default: vi.fn(async () => ({
    width: 400,
    height: 300,
    close: mocks.close,
  })),
}));
beforeEach(() => {
  vi.clearAllMocks();
  const context = new Proxy(
    {
      measureText: (value: string) => ({
        width: value.length * 10,
        fontBoundingBoxAscent: 10,
        fontBoundingBoxDescent: 2,
      }),
    },
    {
      get(target, key) {
        if (key in target) {
          return Reflect.get(target, key);
        }
        const method = vi.fn();
        Reflect.set(target, key, method);
        return method;
      },
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});
async function mount() {
  const wrapper = await mountSuspended(Editor, {
    attachTo: document.body,
    props: {
      source: new Blob(
        [
          "image",
        ],
        {
          type: "image/png",
        },
      ),
      name: "photo.png",
    },
    global: {
      stubs: {
        Teleport: true,
      },
    },
  });
  await flushPromises();
  return wrapper;
}
describe("image editor controls", () => {
  it("starts in Pan, switches arrow options through pressed buttons and crops with one active ratio", async () => {
    const wrapper = await mount();
    expect(
      wrapper.get('button[aria-label="Pan"]').attributes("aria-pressed"),
    ).toBe("true");
    await wrapper.get('button[aria-label="Arrow"]').trigger("click");
    const curved = wrapper
      .findAll("button")
      .find((button) => button.attributes("aria-label") === "Curved");
    expect(curved).toBeDefined();
    await curved?.trigger("click");
    expect(curved?.attributes("aria-pressed")).toBe("true");
    await wrapper.get('button[aria-label="Crop"]').trigger("click");
    const square = wrapper
      .findAll("button")
      .find((button) => button.text() === "1:1");
    await square?.trigger("click");
    expect(square?.attributes("aria-pressed")).toBe("true");
    await square?.trigger("click");
    expect(square?.attributes("aria-pressed")).toBe("false");
    expect(
      wrapper
        .findAll('input[type="number"]')
        .map((input) => input.attributes("aria-label")),
    ).toContain("Width");
    wrapper.unmount();
    expect(mocks.close).toHaveBeenCalledOnce();
  });
  it("accepts a keyboard stroke explicitly, enables Undo and resets without confirmation", async () => {
    const wrapper = await mount();
    await wrapper.get('button[aria-label="Brush"]').trigger("click");
    const canvas = wrapper.get('canvas[tabindex="0"]');
    await canvas.trigger("keydown", {
      key: " ",
    });
    await canvas.trigger("keydown", {
      key: "ArrowRight",
    });
    await canvas.trigger("keydown", {
      key: " ",
    });
    await wrapper
      .get('button[aria-label="Confirm tool changes"]')
      .trigger("click");
    expect(
      wrapper.get('button[aria-label="Undo"]').attributes("disabled"),
    ).toBeUndefined();
    await wrapper.get('button[aria-label="Restore original"]').trigger("click");
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
    expect(
      wrapper.get('button[aria-label="Redo"]').attributes("disabled"),
    ).toBeUndefined();
    wrapper.unmount();
  });
  it("keeps text input through close confirmation and discards it when changing tool", async () => {
    const wrapper = await mount();
    await wrapper.get('button[aria-label="Text"]').trigger("click");
    const canvas = wrapper.get('canvas[tabindex="0"]');
    await canvas.trigger("keydown", {
      key: " ",
    });
    await canvas.trigger("keydown", {
      key: " ",
    });
    await flushPromises();
    const input = wrapper.get('textarea[aria-label="Photo text"]');
    await input.setValue("Pending text");
    await wrapper.get('button[aria-label="Close dialog"]').trigger("click");
    const keep = wrapper
      .findAll("button")
      .find((button) => button.text() === "Keep editing");
    if (!keep) {
      throw new Error("Missing keep action");
    }
    await keep.trigger("click");
    await flushPromises();
    expect(
      wrapper.find('button[aria-label="Edit this text"]').exists() ||
        wrapper.find('textarea[aria-label="Photo text"]').exists(),
    ).toBe(true);
    await wrapper.get('button[aria-label="Brush"]').trigger("click");
    expect(wrapper.find('button[aria-label="Edit this text"]').exists()).toBe(
      false,
    );
    expect(wrapper.find('textarea[aria-label="Photo text"]').exists()).toBe(
      false,
    );
    wrapper.unmount();
  });
  it("accepts F after a tool button blurs to body and releases that shortcut on unmount", async () => {
    const added = vi.spyOn(document, "addEventListener");
    const removed = vi.spyOn(document, "removeEventListener");
    const wrapper = await mount();
    const action = vi.fn();
    await wrapper.setProps({
      onAction: action,
    });
    await wrapper.get('button[aria-label="Brush"]').trigger("click");
    document.body.focus();
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "f",
        code: "KeyF",
        bubbles: true,
        cancelable: true,
      }),
    );
    await flushPromises();
    expect(action).toHaveBeenCalledWith("fullscreen.enter");
    expect(
      wrapper
        .get('button[aria-label="Exit fullscreen"]')
        .attributes("aria-pressed"),
    ).toBe("true");
    const listeners = added.mock.calls.filter(
      ([type, , options]) =>
        type === "keydown" &&
        (typeof options === "boolean" ? options : options?.capture),
    );
    expect(listeners.length).toBeGreaterThan(0);
    wrapper.unmount();
    for (const [type, listener, options] of listeners) {
      expect(removed).toHaveBeenCalledWith(type, listener, options);
    }
    action.mockClear();
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "f",
        code: "KeyF",
        bubbles: true,
        cancelable: true,
      }),
    );
    await flushPromises();
    expect(action).not.toHaveBeenCalled();
  });
  it("does not take body shortcuts from another modal or dropdown and ignores typed or modified F", async () => {
    const wrapper = await mount();
    const action = vi.fn();
    await wrapper.setProps({
      onAction: action,
    });
    const press = (target: Element, init: KeyboardEventInit = {}) =>
      target.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "f",
          code: "KeyF",
          bubbles: true,
          cancelable: true,
          ...init,
        }),
      );
    const other = document.createElement("div");
    other.setAttribute("role", "alertdialog");
    other.setAttribute("aria-modal", "true");
    document.body.append(other);
    press(document.body);
    other.remove();
    const popup = document.createElement("div");
    popup.setAttribute("data-context-overlay", "");
    document.body.append(popup);
    press(document.body);
    popup.remove();
    const input = document.createElement("input");
    wrapper.get('[role="dialog"]').element.append(input);
    press(input);
    press(document.body, {
      ctrlKey: true,
    });
    press(document.body, {
      repeat: true,
    });
    press(document.body, {
      isComposing: true,
    });
    expect(action).not.toHaveBeenCalled();
    press(document.body);
    await flushPromises();
    expect(action).toHaveBeenCalledExactlyOnceWith("fullscreen.enter");
    wrapper.unmount();
  });
});

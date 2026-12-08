import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import UiDialog from "~/components/ui/Dialog/UiDialog.vue";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("UiDialog", () => {
  it("releases global keyboard listeners across repeated mount and unmount cycles", async () => {
    const added = vi.spyOn(document, "addEventListener");
    const removed = vi.spyOn(document, "removeEventListener");
    async function cycle(remaining: number): Promise<void> {
      if (remaining === 0) {
        return;
      }
      const start = added.mock.calls.length;
      const wrapper = await mountSuspended(UiDialog, {
        props: {
          modelValue: false,
        },
        slots: {
          default: "<button>Dialog action</button>",
        },
      });
      await wrapper.setProps({
        modelValue: true,
      });
      await wrapper.setProps({
        modelValue: false,
      });
      await wrapper.setProps({
        modelValue: true,
      });
      const keyboard = added.mock.calls
        .slice(start)
        .filter(([type]) => type === "keydown");
      expect(keyboard.length).toBeGreaterThan(0);
      wrapper.unmount();
      await nextTick();
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      for (const [type, listener, options] of keyboard) {
        expect(
          removed.mock.calls.some(
            ([removedType, removedListener, removedOptions]) =>
              removedType === type &&
              removedListener === listener &&
              (typeof options === "boolean"
                ? options
                : (options?.capture ?? false)) ===
                (typeof removedOptions === "boolean"
                  ? removedOptions
                  : (removedOptions?.capture ?? false)),
          ),
        ).toBe(true);
      }
      const cancelCount = wrapper.emitted("cancel")?.length ?? 0;
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
        }),
      );
      expect(wrapper.emitted("cancel")?.length ?? 0).toBe(cancelCount);
      return cycle(remaining - 1);
    }
    await cycle(3);
  });
  it("renders an accessible modal with its content", async () => {
    const wrapper = await mountSuspended(UiDialog, {
      props: {
        modelValue: true,
      },
      slots: {
        default: '<h2 id="dialog-title">Settings</h2>',
      },
    });
    const dialog = document.body.querySelector<HTMLElement>(".dialog");

    expect(dialog?.getAttribute("role")).toBe("dialog");
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    expect(dialog?.textContent).toContain("Settings");

    wrapper.unmount();
  });

  it("closes from the overlay and emits cancel", async () => {
    const wrapper = await mountSuspended(UiDialog, {
      props: {
        modelValue: true,
      },
    });

    document.body.querySelector<HTMLElement>(".ui_dialog")?.dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
      }),
    );
    await nextTick();

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        false,
      ],
    ]);
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    wrapper.unmount();
  });

  it("closes on Escape", async () => {
    const wrapper = await mountSuspended(UiDialog, {
      props: {
        modelValue: true,
      },
    });

    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Escape",
      }),
    );
    await nextTick();

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        false,
      ],
    ]);
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    wrapper.unmount();
  });

  it("blocks closing and exposes busy state while loading", async () => {
    const wrapper = await mountSuspended(UiDialog, {
      props: {
        isLoading: true,
        modelValue: true,
      },
    });
    const dialog = document.body.querySelector<HTMLElement>(".dialog");

    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Escape",
      }),
    );
    document.body.querySelector<HTMLElement>(".ui_dialog")?.dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
      }),
    );
    await nextTick();

    expect(dialog?.getAttribute("aria-busy")).toBe("true");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("cancel")).toBeUndefined();
    wrapper.unmount();
  });

  it("moves focus inside and restores it after closing", async () => {
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();

    const wrapper = await mountSuspended(UiDialog, {
      props: {
        modelValue: false,
      },
      slots: {
        default: '<button id="dialog-action">Action</button>',
      },
    });

    await wrapper.setProps({
      modelValue: true,
    });
    await nextTick();
    expect(document.activeElement?.id).toBe("dialog-action");

    await wrapper.setProps({
      modelValue: false,
    });
    await nextTick();
    expect(document.activeElement).toBe(opener);
    wrapper.unmount();
  });

  it("traps focus between its first and last controls", async () => {
    const wrapper = await mountSuspended(UiDialog, {
      props: {
        modelValue: true,
      },
      slots: {
        default:
          '<button id="first-action">First</button><button id="last-action">Last</button>',
      },
    });
    const first = document.querySelector<HTMLButtonElement>(
      'button[aria-label="Close dialog"]',
    );
    const last = document.getElementById("last-action");

    last?.focus();
    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Tab",
      }),
    );
    expect(document.activeElement).toBe(first);

    first?.focus();
    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Tab",
        shiftKey: true,
      }),
    );
    expect(document.activeElement).toBe(last);
    wrapper.unmount();
  });
});

it("owns visual-viewport listeners only while open and provides its close button", async () => {
  const viewport = Object.assign(new EventTarget(), {
    width: 600,
    height: 400,
    offsetLeft: 4,
    offsetTop: 8,
  });
  vi.stubGlobal("visualViewport", viewport);
  const added = vi.spyOn(viewport, "addEventListener");
  const removed = vi.spyOn(viewport, "removeEventListener");
  const wrapper = await mountSuspended(UiDialog, {
    props: {
      modelValue: false,
      fullscreen: true,
    },
  });
  await wrapper.setProps({
    modelValue: true,
  });
  await nextTick();
  expect(
    document.querySelector('button[aria-label="Close dialog"]'),
  ).not.toBeNull();
  expect(document.querySelector<HTMLElement>(".ui_dialog")?.style.height).toBe(
    "400px",
  );
  viewport.height = 280;
  viewport.dispatchEvent(new Event("resize"));
  await nextTick();
  expect(document.querySelector<HTMLElement>(".ui_dialog")?.style.height).toBe(
    "280px",
  );
  await wrapper.setProps({
    modelValue: false,
  });
  for (const [type, listener] of added.mock.calls) {
    expect(
      removed.mock.calls.some(
        ([removedType, removedListener]) =>
          type === removedType && listener === removedListener,
      ),
    ).toBe(true);
  }
  wrapper.unmount();
  vi.unstubAllGlobals();
});

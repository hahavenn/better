import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

import useContextModeStore from "~/stores/contextMode.js";

import useContextModeEscape from "~/composables/useContextModeEscape.js";

const Harness = defineComponent(() => {
  useContextModeEscape();
  return () => h("div");
});

function pressEscape(
  target: EventTarget = globalThis,
  options: KeyboardEventInit = {},
) {
  const event = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
    ...options,
  });
  target.dispatchEvent(event);
  return event;
}

describe("context Escape priority", () => {
  afterEach(() => {
    useContextModeStore().reset();
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("closes only the current mode, suppresses held repeats and releases its listener", async () => {
    const wrapper = await mountSuspended(Harness);
    const store = useContextModeStore();
    const first = vi.fn();
    const second = vi.fn();
    store.activate({
      owner: Symbol("test context"),
      onClose: first,
    });
    const lowerHandler = vi.fn();
    globalThis.addEventListener("keydown", lowerHandler);
    pressEscape();
    expect(first).toHaveBeenCalledOnce();
    expect(lowerHandler).not.toHaveBeenCalled();
    store.activate({
      owner: Symbol("test context"),
      onClose: second,
    });
    pressEscape(globalThis, {
      repeat: true,
    });
    expect(second).not.toHaveBeenCalled();
    globalThis.dispatchEvent(
      new KeyboardEvent("keyup", {
        key: "Escape",
      }),
    );
    pressEscape();
    expect(second).toHaveBeenCalledOnce();
    wrapper.unmount();
    pressEscape();
    expect(lowerHandler).toHaveBeenCalledOnce();
    globalThis.removeEventListener("keydown", lowerHandler);
  });

  it.each([
    'role="dialog"',
    'role="alertdialog"',
    "data-context-overlay",
    'role="combobox" aria-expanded="true"',
  ])("reserves Escape for an overlay (%s)", async (attributes) => {
    const wrapper = await mountSuspended(Harness);
    const cleanup = vi.fn();
    useContextModeStore().activate({
      owner: Symbol("test context"),
      onClose: cleanup,
    });
    document.body.insertAdjacentHTML("beforeend", `<div ${attributes}></div>`);
    expect(pressEscape().defaultPrevented).toBe(true);
    expect(cleanup).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("leaves editors, modified keys and composition to their owners", async () => {
    const wrapper = await mountSuspended(Harness);
    const cleanup = vi.fn();
    useContextModeStore().activate({
      owner: Symbol("test context"),
      onClose: cleanup,
    });
    const input = document.createElement("input");
    document.body.append(input);
    pressEscape(input);
    pressEscape(globalThis, {
      ctrlKey: true,
    });
    pressEscape(globalThis, {
      isComposing: true,
    });
    expect(cleanup).not.toHaveBeenCalled();
    pressEscape();
    expect(cleanup).toHaveBeenCalledOnce();
    wrapper.unmount();
  });
});

it("lets a focused dialog handle Escape without cancelling the underlying context", async () => {
  const wrapper = await mountSuspended(Harness);
  const store = useContextModeStore();
  const close = vi.fn();
  store.activate({
    owner: Symbol("editor"),
    onClose: close,
  });
  const dialog = document.createElement("div");
  dialog.setAttribute("role", "dialog");
  const input = document.createElement("textarea");
  dialog.append(input);
  document.body.append(dialog);
  try {
    expect(pressEscape(input).defaultPrevented).toBe(false);
    expect(close).not.toHaveBeenCalled();
  } finally {
    store.reset();
    dialog.remove();
    wrapper.unmount();
  }
});

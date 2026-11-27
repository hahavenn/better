import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import { SelectionActionsDeleteActionRegistrationKey } from "~/components/shared/SelectionActions/provideInject.js";

import SelectionActions from "~/components/shared/SelectionActions/SelectionActions.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";

const previousActionLogger = globalThis.betterActionLogger;

afterEach(() => {
  document.body.innerHTML = "";
  if (previousActionLogger) {
    globalThis.betterActionLogger = previousActionLogger;
  } else {
    Reflect.deleteProperty(globalThis, "betterActionLogger");
  }
});

const LOADING_GRADIENT_CLASS_REGEX = /^loading_gradient-\d+$/;

function mountSelectionActions(
  props: {
    deleteAction?: () => void;
    deleteActionLog?: string;
    isLoading?: boolean;
    open?: boolean;
    resetActionLog?: string;
    selectedCount?: number;
    useThematicPalette?: boolean;
  } = {},
) {
  return mountSuspended(SelectionActions, {
    attachTo: document.body,
    props: {
      resetActionLog: "selection.reset",
      selectedCount: 2,
      ...props,
    },
    slots: {
      default: '<button id="selection-action">Action</button>',
    },
  });
}

function getIndicator() {
  const indicator = document.body.querySelector<HTMLElement>(
    "[data-context-bar] > .loading_outline",
  );
  if (!indicator) {
    throw new Error("Selection indicator must be teleported to body");
  }

  return indicator;
}

function getTriggerButtons() {
  return Array.from(
    getIndicator().querySelectorAll<HTMLButtonElement>(
      '[aria-haspopup="true"], button[data-action-log]',
    ),
  );
}

describe("SelectionActions", () => {
  it("registers Delete ownership and delegates to the optional feature action", async () => {
    const deleteAction = vi.fn();
    const loggerAdd = vi.fn();
    globalThis.betterActionLogger = {
      add: loggerAdd,
      disable: vi.fn(),
      enable: vi.fn(),
      getActions: () => [],
      isEnabled: () => true,
    };
    const unregister = vi.fn();
    let registeredDeleteAction: (() => void) | undefined;
    const registerDeleteAction = vi.fn((action: () => void) => {
      registeredDeleteAction = action;
      return unregister;
    });
    const wrapper = await mountSuspended(SelectionActions, {
      global: {
        provide: {
          [SelectionActionsDeleteActionRegistrationKey as symbol]:
            registerDeleteAction,
        },
      },
      props: {
        deleteAction,
        deleteActionLog: "entity.selection.delete.request",
        resetActionLog: "entity.selection.reset",
        selectedCount: 1,
      },
    });

    expect(registerDeleteAction).toHaveBeenCalledOnce();
    registeredDeleteAction?.();
    expect(deleteAction).toHaveBeenCalledOnce();
    expect(loggerAdd).toHaveBeenCalledWith("entity.selection.delete.request");

    await wrapper.setProps({
      isLoading: true,
    });
    registeredDeleteAction?.();
    await wrapper.setProps({
      isLoading: false,
      selectedCount: 0,
    });
    registeredDeleteAction?.();
    expect(deleteAction).toHaveBeenCalledOnce();
    expect(loggerAdd).toHaveBeenCalledOnce();

    wrapper.unmount();
    expect(unregister).toHaveBeenCalledOnce();
  });

  it("registers Delete ownership as a no-op without a delete action", async () => {
    let registeredDeleteAction: (() => void) | undefined;
    const registerDeleteAction = vi.fn((action: () => void) => {
      registeredDeleteAction = action;
      return vi.fn();
    });
    const wrapper = await mountSuspended(SelectionActions, {
      global: {
        provide: {
          [SelectionActionsDeleteActionRegistrationKey as symbol]:
            registerDeleteAction,
        },
      },
      props: {
        resetActionLog: "entity.selection.reset",
        selectedCount: 1,
      },
    });

    expect(registerDeleteAction).toHaveBeenCalledOnce();
    expect(() => registeredDeleteAction?.()).not.toThrow();
    wrapper.unmount();
  });

  it("renders a static summary without opening an empty dropdown", async () => {
    const wrapper = await mountSuspended(SelectionActions, {
      attachTo: document.body,
      props: {
        resetActionLog: "entity.selection.reset",
        selectedCount: 0,
      },
    });
    const [reset] = getTriggerButtons();

    expect(document.body.textContent).toContain("Selected — 0");
    expect(reset?.getAttribute("aria-label")).toBe("Clear selection");
    expect(getIndicator().querySelector('[aria-haspopup="true"]')).toBeNull();
    expect(document.querySelector(".dropdown_panel")).toBeNull();
    wrapper.unmount();
  });

  it("teleports a zero count with a persistent non-busy gradient outline", async () => {
    const wrapper = await mountSelectionActions({
      selectedCount: 0,
    });
    const indicator = getIndicator();

    expect(document.body.textContent).toContain("Selected — 0");
    expect(indicator.classList).toContain("loading_outline");
    expect(
      Array.from(indicator.classList).filter((className) =>
        LOADING_GRADIENT_CLASS_REGEX.test(className),
      ),
    ).toHaveLength(1);
    expect(indicator.getAttribute("aria-busy")).toBe("false");
    expect(indicator.classList).not.toContain("pending");
    wrapper.unmount();
  });

  it("opens its slot and switches the trigger icon", async () => {
    const wrapper = await mountSelectionActions();
    const buttons = wrapper.findAllComponents(UiButton);
    const [toggle] = getTriggerButtons();

    expect(buttons[0]?.props("icon")).toEqual({
      icon: "expand_circle_down",
    });
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById("selection-action")).toBeNull();

    toggle?.click();
    await nextTick();

    expect(buttons[0]?.props("icon")).toEqual({
      icon: "expand_circle_up",
    });
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(toggle?.getAttribute("aria-controls")).toBe(
      document.querySelector(".dropdown_panel")?.id,
    );
    expect(document.getElementById("selection-action")).not.toBeNull();
    wrapper.unmount();
  });

  it("follows programmatic open model changes", async () => {
    const wrapper = await mountSelectionActions({
      open: false,
      selectedCount: 1,
    });

    await wrapper.setProps({
      open: true,
    });
    expect(document.querySelector(".dropdown_panel")).not.toBeNull();

    await wrapper.setProps({
      open: false,
    });
    expect(document.querySelector(".dropdown_panel")).toBeNull();
    wrapper.unmount();
  });

  it("closes and asks the owning feature to reset", async () => {
    const wrapper = await mountSelectionActions({
      resetActionLog: "entity.selection.reset",
      selectedCount: 3,
    });
    const [toggle, reset] = getTriggerButtons();

    toggle?.click();
    await nextTick();
    reset?.click();
    await nextTick();

    expect(document.querySelector(".dropdown_panel")).toBeNull();
    expect(reset?.getAttribute("aria-label")).toBe("Clear selection");
    expect(reset?.dataset["actionLog"]).toBe("entity.selection.reset");
    expect(wrapper.emitted("reset")).toHaveLength(1);
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([
      false,
    ]);
    wrapper.unmount();
  });

  it("blocks its controls and user closing while loading", async () => {
    const wrapper = await mountSelectionActions({
      isLoading: true,
      open: true,
    });
    const indicator = getIndicator();
    const [toggle, reset] = getTriggerButtons();
    const panel = document.querySelector<HTMLElement>(".dropdown_panel");

    expect(indicator.classList).toContain("pending");
    expect(toggle?.disabled).toBe(true);
    expect(reset?.disabled).toBe(true);
    expect(panel?.getAttribute("aria-busy")).toBe("true");
    expect(panel?.querySelector(".content")?.hasAttribute("inert")).toBe(true);

    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Escape",
      }),
    );
    document.body.dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
      }),
    );
    document.dispatchEvent(
      new Event("scroll", {
        bubbles: false,
      }),
    );
    await nextTick();

    expect(document.querySelector(".dropdown_panel")).not.toBeNull();
    expect(wrapper.emitted("reset")).toBeUndefined();
    wrapper.unmount();
  });
  it("forwards the thematic flag to both transparent controls and their divider", async () => {
    const wrapper = await mountSelectionActions();
    const buttons = wrapper.findAllComponents(UiButton);
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button.props()).toMatchObject({
        useThematicPalette: true,
        noBackground: true,
        noBorder: true,
      });
    }
    expect(wrapper.getComponent(UiDivider).props("useThematicPalette")).toBe(
      true,
    );
    await wrapper.setProps({
      useThematicPalette: false,
    });
    for (const button of buttons) {
      expect(button.props("useThematicPalette")).toBe(false);
    }
    expect(wrapper.getComponent(UiDivider).props("useThematicPalette")).toBe(
      false,
    );
    expect(getIndicator().classList.contains("loading_outline")).toBe(true);
    await getTriggerButtons()[1]?.click();
    expect(wrapper.emitted("reset")).toHaveLength(1);
    wrapper.unmount();
  });
});

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import useSelectionStore from "~/stores/selection/index.js";

import SelectionActions from "~/components/shared/SelectionActions/SelectionActions.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";

afterEach(() => {
  useSelectionStore().reset();
  document.body.innerHTML = "";
});

const LOADING_GRADIENT_CLASS_REGEX = /^loading_gradient-\d+$/;

function mountSelectionActions(
  props: {
    isLoading?: boolean;
    open?: boolean;
  } = {},
  selectedIds: string[] = [
    "first-entity-id",
    "second-entity-id",
  ],
) {
  const selectionStore = useSelectionStore();
  selectionStore.activate();
  for (const id of selectedIds) {
    selectionStore.select(id);
  }

  return mountSuspended(SelectionActions, {
    attachTo: document.body,
    props,
    slots: {
      default: '<button id="selection-action">Action</button>',
    },
  });
}

function getIndicator() {
  const indicator = document.body.querySelector<HTMLElement>(
    ".selection_indicator",
  );
  if (!indicator) {
    throw new Error("Selection indicator must be teleported to body");
  }

  return indicator;
}

function getTriggerButtons() {
  return Array.from(
    getIndicator().querySelectorAll<HTMLButtonElement>("button"),
  );
}

describe("SelectionActions", () => {
  it("renders a static summary without opening an empty dropdown", async () => {
    useSelectionStore().activate();
    const wrapper = await mountSuspended(SelectionActions, {
      attachTo: document.body,
    });
    const [reset] = getTriggerButtons();

    expect(document.body.textContent).toContain("Selected — 0");
    expect(reset?.getAttribute("aria-label")).toBe("Clear selection");
    expect(getIndicator().querySelector('[aria-haspopup="true"]')).toBeNull();
    expect(document.querySelector(".dropdown_panel")).toBeNull();
    wrapper.unmount();
  });

  it("teleports a zero count with a persistent non-busy gradient outline", async () => {
    const wrapper = await mountSelectionActions({}, []);
    const indicator = getIndicator();

    expect(document.body.textContent).toContain("Selected — 0");
    expect(indicator.classList).toContain("loading_outline");
    expect(
      Array.from(indicator.classList).filter((className) =>
        LOADING_GRADIENT_CLASS_REGEX.test(className),
      ),
    ).toHaveLength(1);
    expect(indicator.hasAttribute("aria-busy")).toBe(false);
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
    const wrapper = await mountSelectionActions(
      {
        open: false,
      },
      [
        "entity-id",
      ],
    );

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

  it("closes and resets the shared selection store", async () => {
    const selectionStore = useSelectionStore();
    const wrapper = await mountSelectionActions({}, [
      "first-entity-id",
      "second-entity-id",
      "third-entity-id",
    ]);
    const [toggle, reset] = getTriggerButtons();

    toggle?.click();
    await nextTick();
    reset?.click();
    await nextTick();

    expect(document.querySelector(".dropdown_panel")).toBeNull();
    expect(document.body.textContent).toContain("Selected — 0");
    expect(reset?.getAttribute("aria-label")).toBe("Clear selection");
    expect(reset?.dataset["actionLog"]).toBe("selection.reset");
    expect(selectionStore.isActive).toBe(false);
    expect(selectionStore.selectedIds).toEqual([]);
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([
      false,
    ]);
    wrapper.unmount();
  });

  it("blocks its controls and user closing while loading", async () => {
    const selectionStore = useSelectionStore();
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
    expect(selectionStore.isActive).toBe(true);
    expect(selectionStore.selectedIds).toEqual([
      "first-entity-id",
      "second-entity-id",
    ]);
    wrapper.unmount();
  });
});

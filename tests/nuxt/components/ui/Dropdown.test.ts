import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";

import type { UiDropdownProps } from "~/components/ui/Dropdown/types.js";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mountDropdown(props: UiDropdownProps = {}) {
  return mountSuspended(UiDropdown, {
    attachTo: document.body,
    props: {
      outsideClose: true,
      ...props,
    },
    slots: {
      default: () =>
        h(
          "button",
          {
            id: "panel-action",
          },
          "Panel action",
        ),
      trigger: ({ open, panelId, toggle }) =>
        h(
          "button",
          {
            "aria-controls": panelId,
            "aria-expanded": String(open),
            id: "dropdown-trigger",
            onClick: toggle,
          },
          "Toggle",
        ),
    },
  });
}

describe("UiDropdown", () => {
  it("owns a content-size observer only while an intrinsic-width panel is open", async () => {
    const observers: {
      disconnect: ReturnType<typeof vi.fn>;
      observe: ReturnType<typeof vi.fn>;
    }[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect = vi.fn();
        observe = vi.fn();
        unobserve = vi.fn();
        constructor() {
          observers.push(this);
        }
      },
    );
    const wrapper = await mountDropdown({
      fitContent: true,
    });
    await nextTick();
    expect(observers).toHaveLength(0);
    await wrapper.get("#dropdown-trigger").trigger("click");
    await nextTick();
    const opened = observers.filter(
      (observer) => observer.observe.mock.calls.length > 0,
    );
    expect(opened.length).toBeGreaterThan(0);
    await wrapper.get("#dropdown-trigger").trigger("click");
    for (const observer of opened) {
      expect(observer.disconnect).toHaveBeenCalled();
    }
    await wrapper.get("#dropdown-trigger").trigger("click");
    await nextTick();
    const latest = observers.at(-1);
    expect(latest?.observe).toHaveBeenCalled();
    wrapper.unmount();
    expect(latest?.disconnect).toHaveBeenCalled();
  });

  it("gives trigger width priority and releases content observers when the sizing mode changes", async () => {
    const observers: {
      disconnect: ReturnType<typeof vi.fn>;
      observe: ReturnType<typeof vi.fn>;
    }[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect = vi.fn();
        observe = vi.fn();
        unobserve = vi.fn();
        constructor() {
          observers.push(this);
        }
      },
    );
    const wrapper = await mountDropdown({
      fitContent: true,
      matchTriggerWidth: true,
    });
    await wrapper.get("#dropdown-trigger").trigger("click");
    await nextTick();
    expect(observers).toHaveLength(0);
    await wrapper.setProps({
      matchTriggerWidth: false,
    });
    await nextTick();
    const intrinsic = observers.at(-1);
    expect(intrinsic?.observe).toHaveBeenCalled();
    await wrapper.setProps({
      fitContent: false,
    });
    expect(intrinsic?.disconnect).toHaveBeenCalled();
    expect(wrapper.get("#dropdown-trigger").attributes("aria-expanded")).toBe(
      "true",
    );
    wrapper.unmount();
  });

  it("releases document listeners when an open dropdown is repeatedly unmounted", async () => {
    const added = vi.spyOn(document, "addEventListener");
    const removed = vi.spyOn(document, "removeEventListener");
    async function cycle(remaining: number): Promise<void> {
      if (remaining === 0) {
        return;
      }
      const start = added.mock.calls.length;
      const wrapper = await mountDropdown();
      await wrapper.get("#dropdown-trigger").trigger("click");
      await wrapper.get("#dropdown-trigger").trigger("click");
      await wrapper.get("#dropdown-trigger").trigger("click");
      const listeners = added.mock.calls.slice(start).filter(([type]) =>
        [
          "keydown",
          "scroll",
          "pointercancel",
          "pointerup",
        ].includes(type),
      );
      expect(listeners.length).toBeGreaterThan(0);
      wrapper.unmount();
      await nextTick();
      expect(document.getElementById("panel-action")).toBeNull();
      for (const [type, listener, options] of listeners) {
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
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
        }),
      );
      document.dispatchEvent(new Event("scroll"));
      return cycle(remaining - 1);
    }
    await cycle(3);
  });
  it("accepts a centered upward opening preference and preserves trigger state", async () => {
    const wrapper = await mountDropdown({
      align: "center",
      side: "top",
    });
    const trigger = wrapper.get("#dropdown-trigger");

    await trigger.trigger("click");

    expect(wrapper.props("side")).toBe("top");
    expect(wrapper.props("align")).toBe("center");
    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(wrapper.get("#panel-action").text()).toBe("Panel action");

    await trigger.trigger("click");

    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(wrapper.props("palette")).toBeUndefined();
    expect(wrapper.find("#panel-action").exists()).toBe(false);
    wrapper.unmount();
  });

  it("opens from its scoped trigger and connects it to the panel", async () => {
    const wrapper = await mountDropdown();
    const trigger = wrapper.get("#dropdown-trigger");

    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);

    await trigger.trigger("click");
    const panel = wrapper.get(".dropdown_panel");

    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(trigger.attributes("aria-controls")).toBe(panel.attributes("id"));
    expect(panel.text()).toContain("Panel action");
    wrapper.unmount();
  });

  it("applies the neutral custom scrollbar to the panel content", async () => {
    const wrapper = await mountDropdown();

    await wrapper.get("#dropdown-trigger").trigger("click");

    expect(wrapper.getComponent(UiCustomScroll).props("palette")).toBe(
      "neutral",
    );
    wrapper.unmount();
  });

  it("keeps its optional palette independent of the trigger while the panel is open", async () => {
    const wrapper = await mountSuspended(UiDropdown, {
      attachTo: document.body,
      slots: {
        default: "Panel content",
        trigger: ({ open, toggle }) =>
          h(
            UiButton,
            {
              "aria-expanded": open,
              palette: "blue",
              onClick: toggle,
            },
            {
              default: () => "Toggle",
            },
          ),
      },
    });
    const trigger = wrapper.getComponent(UiButton);

    await trigger.trigger("click");
    expect(wrapper.props("palette")).toBeUndefined();
    expect(trigger.props("palette")).toBe("blue");

    await wrapper.setProps({
      palette: "green",
    });
    expect(wrapper.props("palette")).toBe("green");
    expect(trigger.props("palette")).toBe("blue");
    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(wrapper.getComponent(UiCustomScroll).props("palette")).toBe("green");
    expect(wrapper.get(".dropdown_panel").text()).toBe("Panel content");

    await wrapper.setProps({
      palette: "neutral",
    });
    expect(wrapper.props("palette")).toBe("neutral");
    expect(trigger.attributes("aria-expanded")).toBe("true");

    await trigger.trigger("click");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    wrapper.unmount();
  });

  it("closes on Escape and returns panel focus to the trigger", async () => {
    const wrapper = await mountDropdown();

    await wrapper.get("#dropdown-trigger").trigger("click");
    const panelAction = wrapper.get("#panel-action").element;
    if (!(panelAction instanceof HTMLElement)) {
      throw new TypeError("Panel action must be an HTML element");
    }
    panelAction.focus();
    panelAction.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Escape",
      }),
    );
    await nextTick();

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    expect(document.activeElement).toBe(
      wrapper.get("#dropdown-trigger").element,
    );
    wrapper.unmount();
  });

  it("closes only when the viewport width changes", async () => {
    const clientWidthSpy = vi.spyOn(
      document.documentElement,
      "clientWidth",
      "get",
    );
    clientWidthSpy.mockReturnValue(1000);
    const wrapper = await mountDropdown();

    await wrapper.get("#dropdown-trigger").trigger("click");
    globalThis.dispatchEvent(new Event("resize"));
    await nextTick();

    expect(wrapper.find(".dropdown_panel").exists()).toBe(true);

    clientWidthSpy.mockReturnValue(1001);
    globalThis.dispatchEvent(new Event("resize"));
    await nextTick();

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    wrapper.unmount();
  });

  it("aligns a right panel without including the desktop scrollbar width", async () => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      1000,
    );
    vi.stubGlobal("innerWidth", 1017);
    document.documentElement.style.setProperty("--s-2", "0.125rem");
    document.documentElement.style.fontSize = "16px";
    const wrapper = await mountDropdown();
    await wrapper.setProps({
      align: "right",
    });
    vi.spyOn(
      wrapper.get(".ui_dropdown").element,
      "getBoundingClientRect",
    ).mockReturnValue({
      bottom: 100,
      height: 36,
      left: 224,
      right: 260,
      top: 64,
      width: 36,
      x: 224,
      y: 64,
      toJSON: () => ({}),
    });

    await wrapper.get("#dropdown-trigger").trigger("click");

    expect(wrapper.get(".dropdown_panel").attributes("style")).toContain(
      "right: 740px",
    );
    wrapper.unmount();
  });

  it("accepts matching the panel to the trigger width as an opt-in mode", async () => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      1000,
    );
    const wrapper = await mountDropdown({
      matchTriggerWidth: true,
    });
    vi.spyOn(
      wrapper.get(".ui_dropdown").element,
      "getBoundingClientRect",
    ).mockReturnValue({
      bottom: 100,
      height: 36,
      left: 32,
      right: 352,
      top: 64,
      width: 320,
      x: 32,
      y: 64,
      toJSON: () => ({}),
    });

    await wrapper.get("#dropdown-trigger").trigger("click");

    expect(wrapper.props("matchTriggerWidth")).toBe(true);
    expect(wrapper.find(".dropdown_panel").exists()).toBe(true);
    wrapper.unmount();
  });

  it("closes on an ancestor scroll but stays open while its panel scrolls", async () => {
    const wrapper = await mountDropdown();

    await wrapper.get("#dropdown-trigger").trigger("click");
    wrapper.get(".dropdown_panel").element.dispatchEvent(
      new Event("scroll", {
        bubbles: false,
      }),
    );
    await nextTick();
    expect(wrapper.find(".dropdown_panel").exists()).toBe(true);

    document.dispatchEvent(
      new Event("scroll", {
        bubbles: false,
      }),
    );
    await nextTick();
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    wrapper.unmount();
  });

  it("stays open when focus causes a document scroll during panel interaction", async () => {
    const wrapper = await mountDropdown();

    await wrapper.get("#dropdown-trigger").trigger("click");
    await wrapper.get("#panel-action").trigger("pointerdown");
    document.dispatchEvent(
      new Event("scroll", {
        bubbles: false,
      }),
    );
    await nextTick();

    expect(wrapper.find(".dropdown_panel").exists()).toBe(true);

    document.dispatchEvent(new PointerEvent("pointerup"));
    document.dispatchEvent(
      new Event("scroll", {
        bubbles: false,
      }),
    );
    await nextTick();

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    wrapper.unmount();
  });

  it("emits every open state change", async () => {
    const wrapper = await mountDropdown();

    await wrapper.get("#dropdown-trigger").trigger("click");
    await wrapper.get("#dropdown-trigger").trigger("click");

    expect(wrapper.emitted("openChange")).toEqual([
      [
        true,
      ],
      [
        false,
      ],
    ]);
    wrapper.unmount();
  });

  it("supports programmatic open model changes", async () => {
    const wrapper = await mountSuspended(UiDropdown, {
      attachTo: document.body,
      props: {
        open: false,
      },
      slots: {
        default: "<button>Action</button>",
        trigger: ({ open, toggle }) =>
          h(
            "button",
            {
              "aria-expanded": String(open),
              onClick: toggle,
            },
            "Toggle",
          ),
      },
    });

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);

    await wrapper.setProps({
      open: true,
    });
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("true");
    expect(wrapper.find(".dropdown_panel").exists()).toBe(true);

    await wrapper.setProps({
      open: false,
    });
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    expect(wrapper.emitted("openChange")).toEqual([
      [
        true,
      ],
      [
        false,
      ],
    ]);
    wrapper.unmount();
  });

  it("emits model updates in local state mode", async () => {
    const wrapper = await mountDropdown();

    await wrapper.get("#dropdown-trigger").trigger("click");
    await wrapper.get("#dropdown-trigger").trigger("click");

    expect(wrapper.emitted("update:open")).toEqual([
      [
        true,
      ],
      [
        false,
      ],
    ]);
    wrapper.unmount();
  });

  it("honors the outside-close option", async () => {
    const wrapper = await mountDropdown({
      outsideClose: false,
    });

    await wrapper.get("#dropdown-trigger").trigger("click");
    document.body.dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
      }),
    );
    await nextTick();

    expect(wrapper.find(".dropdown_panel").exists()).toBe(true);
    wrapper.unmount();
  });

  it("can be toggled through its exposed API", async () => {
    const wrapper = await mountDropdown();

    wrapper.vm.toggle();
    await nextTick();
    expect(wrapper.find(".dropdown_panel").exists()).toBe(true);

    wrapper.vm.toggle();
    await nextTick();
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    wrapper.unmount();
  });

  it("marks and blocks its panel while loading", async () => {
    const wrapper = await mountSuspended(UiDropdown, {
      attachTo: document.body,
      props: {
        isLoading: false,
      },
      slots: {
        default: "<button>Action</button>",
        trigger: ({ toggle }) =>
          h(
            "button",
            {
              onClick: toggle,
            },
            "Toggle",
          ),
      },
    });

    await wrapper.get("button").trigger("click");
    await wrapper.setProps({
      isLoading: true,
    });
    const panel = wrapper.get(".dropdown_panel");

    expect(panel.attributes("aria-busy")).toBe("true");
    expect(panel.classes()).toContain("loading_outline");
    expect(wrapper.get(".content").attributes()).toHaveProperty("inert");
    expect(wrapper.get('[role="status"]').text()).not.toBe("");

    await wrapper.get("button").trigger("click");
    panel.element.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Escape",
      }),
    );
    await nextTick();
    expect(wrapper.find(".dropdown_panel").exists()).toBe(true);

    await wrapper.setProps({
      isLoading: false,
    });
    expect(wrapper.get(".content").attributes()).not.toHaveProperty("inert");
    await wrapper.get("button").trigger("click");
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    wrapper.unmount();
  });
  it("coordinates its themed scrollbar and explicit fallback without changing trigger ownership", async () => {
    const theme = themePalette();
    const wrapper = await mountSuspended(UiDropdown, {
      global: {
        provide: theme.provide,
      },
      props: {
        open: true,
        palette: "red",
      },
      slots: {
        default: "Panel",
        trigger: "Trigger",
      },
    });
    const scroll = wrapper.getComponent(UiCustomScroll);
    expect(scroll.props()).toMatchObject({
      palette: "forest",
      useThematicPalette: true,
    });
    theme.palette.value = "blue";
    await wrapper.vm.$nextTick();
    expect(scroll.props("palette")).toBe("blue");
    await wrapper.setProps({
      useThematicPalette: false,
    });
    expect(scroll.props()).toMatchObject({
      palette: "red",
      useThematicPalette: false,
    });
    expect(wrapper.props("open")).toBe(true);
    expect(wrapper.text()).toContain("Trigger");
    wrapper.unmount();
  });
});

it("ignores trigger/input scrolling but closes when its ancestor scrolls", async () => {
  const wrapper = await mountDropdown();
  const input = document.createElement("input");
  wrapper.element.append(input);
  await wrapper.get("#dropdown-trigger").trigger("click");
  input.dispatchEvent(
    new Event("scroll", {
      bubbles: false,
    }),
  );
  wrapper.get("#dropdown-trigger").element.dispatchEvent(
    new Event("scroll", {
      bubbles: false,
    }),
  );
  await nextTick();
  expect(wrapper.get("#dropdown-trigger").attributes("aria-expanded")).toBe(
    "true",
  );
  document.dispatchEvent(new Event("scroll"));
  await nextTick();
  expect(wrapper.get("#dropdown-trigger").attributes("aria-expanded")).toBe(
    "false",
  );
  wrapper.unmount();
});

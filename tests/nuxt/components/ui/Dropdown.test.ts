import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";
import { h, nextTick } from "vue";

import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

function mountDropdown(outsideClose = true) {
  return mountSuspended(UiDropdown, {
    attachTo: document.body,
    props: {
      outsideClose,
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

  it("closes on Escape and returns panel focus to the trigger", async () => {
    const wrapper = await mountDropdown();

    await wrapper.get("#dropdown-trigger").trigger("click");
    wrapper.get("#panel-action").element.focus();
    document.dispatchEvent(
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

  it("closes when the viewport changes", async () => {
    const wrapper = await mountDropdown();

    await wrapper.get("#dropdown-trigger").trigger("click");
    globalThis.dispatchEvent(new Event("resize"));
    await nextTick();

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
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

  it("honors the outside-close option", async () => {
    const wrapper = await mountDropdown(false);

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
});

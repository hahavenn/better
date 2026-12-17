import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, nextTick } from "vue";

import UiContainer from "~/components/ui/Container/UiContainer.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiSidebarLayout from "~/components/ui/SidebarLayout/UiSidebarLayout.vue";
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

function mountLayout(onNavigationSlot?: (close: () => void) => void) {
  return mountSuspended(UiSidebarLayout, {
    attachTo: document.body,
    slots: {
      default: () => h("article", "Section content"),
      title: () => h("h1", "Preferences"),
      navigation: ({ close }) => {
        onNavigationSlot?.(close);
        return h(
          "nav",
          {
            "aria-label": "Sections",
          },
          [
            h(
              "button",
              {
                onClick: close,
              },
              "Accept section",
            ),
          ],
        );
      },
      "navigation-trigger": ({ open, panelId, toggle }) =>
        h(
          "button",
          {
            "aria-controls": panelId,
            "aria-expanded": String(open),
            onClick: toggle,
          },
          "Choose section",
        ),
    },
  });
}

describe("UiSidebarLayout", () => {
  it("renders subsection slot content in order and forwards native attributes", async () => {
    const wrapper = await mountSuspended(UiSubsections, {
      attrs: {
        "aria-label": "Subsections",
      },
      slots: {
        default: () => [
          h("section", "First"),
          h("hr"),
          h("section", "Second"),
        ],
      },
    });
    expect(wrapper.attributes("aria-label")).toBe("Subsections");
    expect(wrapper.findAll("section").map((section) => section.text())).toEqual(
      [
        "First",
        "Second",
      ],
    );
    expect(wrapper.find("hr").exists()).toBe(true);
  });
  it("exposes static sidebar/dropdown placement to slot consumers", {
    tags: [
      "profile",
    ],
  }, async () => {
    const wrapper = await mountSuspended(UiSidebarLayout, {
      attachTo: document.body,
      slots: {
        navigation: ({ placement }) =>
          h(
            "nav",
            {
              "aria-label": placement,
            },
            placement,
          ),
        "navigation-trigger": ({ toggle }) =>
          h(
            "button",
            {
              onClick: toggle,
            },
            "Choose",
          ),
        default: "Content",
      },
    });
    expect(wrapper.find('nav[aria-label="sidebar"]').exists()).toBe(true);
    expect(wrapper.find('nav[aria-label="dropdown"]').exists()).toBe(false);
    await wrapper.get("button").trigger("click");
    expect(wrapper.find('nav[aria-label="dropdown"]').exists()).toBe(true);
  });
  it("renders consumer content and one navigation description in both locations", async () => {
    const wrapper = await mountLayout();
    const trigger = wrapper.get("button[aria-expanded]");

    expect(wrapper.get("article").text()).toBe("Section content");
    expect(wrapper.findAll("h1").map((heading) => heading.text())).toEqual([
      "Preferences",
      "Preferences",
    ]);
    expect(wrapper.findAll('nav[aria-label="Sections"]')).toHaveLength(1);
    expect(trigger.attributes("aria-expanded")).toBe("false");

    await trigger.trigger("click");

    expect(trigger.attributes("aria-expanded")).toBe("true");
    const panel = document.getElementById(
      trigger.attributes("aria-controls") ?? "",
    );
    expect(panel?.textContent).toContain("Accept section");
    expect(wrapper.findAll('nav[aria-label="Sections"]')).toHaveLength(2);

    await wrapper.findAll("nav button")[0]?.trigger("click");

    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(wrapper.findAll('nav[aria-label="Sections"]')).toHaveLength(1);
    expect(wrapper.get("article").text()).toBe("Section content");
  });

  it("keeps content loading separate from mobile navigation loading", async () => {
    let closeNavigation: (() => void) | undefined;
    const wrapper = await mountLayout((close) => {
      closeNavigation = close;
    });
    const container = wrapper.getComponent(UiContainer);
    const dropdown = wrapper.getComponent(UiDropdown);
    const trigger = wrapper.get("button[aria-expanded]");

    expect(Boolean(container.props("isLoading"))).toBe(false);
    expect(Boolean(dropdown.props("isLoading"))).toBe(false);

    await wrapper.setProps({
      isLoading: true,
    });
    expect(container.props("isLoading")).toBe(true);
    expect(Boolean(dropdown.props("isLoading"))).toBe(false);
    await trigger.trigger("click");
    expect(trigger.attributes("aria-expanded")).toBe("true");

    await wrapper.setProps({
      isNavigationLoading: true,
    });
    expect(dropdown.props("isLoading")).toBe(true);
    await trigger.trigger("click");
    expect(trigger.attributes("aria-expanded")).toBe("true");

    closeNavigation?.();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
  });

  it("supports navigation without a title slot", async () => {
    const wrapper = await mountSuspended(UiSidebarLayout, {
      slots: {
        default: "Main content",
        navigation: () => h("nav", "Sections"),
        "navigation-trigger": ({ toggle }) =>
          h(
            "button",
            {
              onClick: toggle,
            },
            "Sections",
          ),
      },
    });

    expect(wrapper.find("h1").exists()).toBe(false);
    expect(wrapper.get("nav").text()).toBe("Sections");
    expect(wrapper.text()).toContain("Main content");
  });
});

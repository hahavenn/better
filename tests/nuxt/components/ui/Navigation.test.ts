import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { h, nextTick, reactive } from "vue";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiNavigation from "~/components/ui/Navigation/UiNavigation.vue";
import UiNavigationItem from "~/components/ui/Navigation/UiNavigationItem.vue";

const { route } = vi.hoisted(() => ({
  route: {
    hash: "",
    matched: [],
    path: "/en/profile",
  },
}));
const routeState = reactive(route);
mockNuxtImport("useRoute", () => () => routeState);
enableAutoUnmount(afterEach);

function mountNavigation(provide: Record<symbol, unknown> = {}) {
  return mountSuspended(UiNavigation, {
    global: {
      provide,
    },
    props: {
      label: "Page contents",
    },
    slots: {
      default: () => [
        h(
          UiNavigationItem,
          {
            to: "/en/profile",
            icon: {
              icon: "account_circle",
            },
          },
          {
            default: () => "Overview",
            children: () => [
              h(
                UiNavigationItem,
                {
                  to: {
                    path: "/en/profile",
                    hash: "#details",
                  },
                },
                () => "Details",
              ),
              h(
                UiNavigationItem,
                {
                  to: {
                    path: "/en/profile",
                    hash: "#history",
                  },
                },
                () => "History",
              ),
            ],
          },
        ),
        h(
          UiNavigationItem,
          {
            to: "/en/settings/application",
          },
          () => "Preferences",
        ),
      ],
    },
  });
}

describe("UiNavigation and UiNavigationItem", () => {
  beforeEach(() => {
    routeState.path = "/en/profile";
    routeState.hash = "";
  });

  it("renders labelled navigation, section links and nested slot content", async () => {
    const wrapper = await mountNavigation();
    expect(wrapper.get("nav").attributes("aria-label")).toBe("Page contents");
    expect(wrapper.findAll("a").map((link) => link.text())).toEqual([
      "Overview",
      "Details",
      "History",
      "Preferences",
    ]);
    expect(wrapper.findAll("a").map((link) => link.attributes("href"))).toEqual(
      [
        "/en/profile",
        "/en/profile#details",
        "/en/profile#history",
        "/en/settings/application",
      ],
    );
    expect(wrapper.findAllComponents(UiLinkButton)).toHaveLength(2);
    expect(wrapper.findAllComponents(UiLinkButton)[0]?.props("icon")).toEqual({
      icon: "account_circle",
    });
  });

  it("matches page and location independently and updates when the route changes", async () => {
    routeState.hash = "#details";
    const wrapper = await mountNavigation();
    expect(wrapper.get('[aria-current="page"]').text()).toBe("Overview");
    expect(wrapper.get('[aria-current="location"]').text()).toBe("Details");

    routeState.hash = "#history";
    await nextTick();
    expect(wrapper.get('[aria-current="location"]').text()).toBe("History");

    routeState.path = "/en/settings/application";
    await nextTick();
    expect(wrapper.get('[aria-current="page"]').text()).toBe("Preferences");
    expect(wrapper.find('[aria-current="location"]').exists()).toBe(false);
  });

  it("forwards the original section and anchor destinations to its consumer", async () => {
    const wrapper = await mountNavigation();
    await wrapper.findAll("a")[3]?.trigger("click");
    await wrapper.findAll("a")[1]?.trigger("click");
    expect(wrapper.emitted("navigate")).toEqual([
      [
        "/en/settings/application",
      ],
      [
        {
          path: "/en/profile",
          hash: "#details",
        },
      ],
    ]);
  });

  it("blocks selection and exposes busy state while its consumer navigates", async () => {
    const wrapper = await mountNavigation();
    await wrapper.setProps({
      isNavigating: true,
    });
    expect(wrapper.get("nav").attributes("aria-busy")).toBe("true");
    expect(wrapper.get("nav").attributes()).toHaveProperty("inert");
    await wrapper.findAll("a")[3]?.trigger("click");
    expect(wrapper.emitted("navigate")).toBeUndefined();
    await wrapper.setProps({
      isNavigating: false,
    });
    await wrapper.findAll("a")[3]?.trigger("click");
    expect(wrapper.get("nav").attributes()).not.toHaveProperty("inert");
    expect(wrapper.emitted("navigate")).toEqual([
      [
        "/en/settings/application",
      ],
    ]);
  });

  it.each([
    "ctrlKey",
    "metaKey",
    "shiftKey",
    "altKey",
  ] as const)("leaves %s clicks to native link handling", async (modifier) => {
    const wrapper = await mountNavigation();
    await wrapper.findAll("a")[3]?.trigger("click", {
      [modifier]: true,
    });
    expect(wrapper.emitted("navigate")).toBeUndefined();
  });

  it("ignores middle-button and previously cancelled activations", async () => {
    const wrapper = await mountNavigation();
    await wrapper.findAll("a")[3]?.trigger("click", {
      button: 1,
    });
    const event = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    });
    event.preventDefault();
    wrapper.findAll("a")[3]?.element.dispatchEvent(event);
    expect(wrapper.emitted("navigate")).toBeUndefined();
  });
  it("resolves same-page hash links against the router's current page", async () => {
    routeState.path = "/en";
    routeState.hash = "#details";
    const wrapper = await mountSuspended(UiNavigation, {
      route: "/en",
      props: {
        label: "Page contents",
      },
      slots: {
        default: () =>
          h(
            UiNavigationItem,
            {
              to: "/en",
            },
            {
              default: () => "Overview",
              children: () =>
                h(
                  UiNavigationItem,
                  {
                    to: "#details",
                  },
                  () => "Details",
                ),
            },
          ),
      },
    });
    const details = wrapper.get('a[href="#details"]');
    expect(details.attributes("aria-current")).toBe("location");
    await details.trigger("click");
    expect(wrapper.emitted("navigate")).toEqual([
      [
        "#details",
      ],
    ]);
  });
  it("supports a flat list of heading links without marking every item current", async () => {
    routeState.path = "/en";
    routeState.hash = "#details";
    const wrapper = await mountSuspended(UiNavigation, {
      route: "/en",
      props: {
        label: "Headings",
      },
      slots: {
        default: () => [
          h(
            UiNavigationItem,
            {
              to: "#details",
            },
            () => "Details",
          ),
          h(
            UiNavigationItem,
            {
              to: "#history",
            },
            () => "History",
          ),
        ],
      },
    });
    expect(
      wrapper.findAll('[aria-current="location"]').map((link) => link.text()),
    ).toEqual([
      "Details",
    ]);
    expect(wrapper.find('[aria-current="page"]').exists()).toBe(false);
    routeState.hash = "#history";
    await nextTick();
    expect(wrapper.get('[aria-current="location"]').text()).toBe("History");
    await wrapper.get('a[href="#history"]').trigger("click");
    expect(wrapper.emitted("navigate")).toEqual([
      [
        "#history",
      ],
    ]);
  });
  it("keeps the active anchor and navigation behavior when the theme changes", async () => {
    routeState.hash = "#details";
    const theme = themePalette();
    const wrapper = await mountNavigation(theme.provide);
    expect(
      wrapper
        .findAllComponents(UiLinkButton)
        .every((button) => button.props("useThematicPalette")),
    ).toBe(true);
    theme.palette.value = "blue";
    await nextTick();
    expect(wrapper.get('[aria-current="location"]').text()).toBe("Details");
    await wrapper.get('[aria-current="location"]').trigger("click");
    expect(wrapper.emitted("navigate")).toEqual([
      [
        {
          path: "/en/profile",
          hash: "#details",
        },
      ],
    ]);
  });
});

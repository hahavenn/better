import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";

describe("UiCustomScroll", () => {
  it("renders the slotted scroll element without its own wrapper", async () => {
    const wrapper = await mountSuspended(UiCustomScroll, {
      props: {
        palette: "red",
      },
      slots: {
        default: '<ul class="scroll-area"><li>Item</li></ul>',
      },
    });

    const scrollArea = wrapper.get(".scroll-area");

    expect(scrollArea.element.tagName).toBe("UL");
    expect(scrollArea.text()).toBe("Item");
  });

  it("keeps multiple slotted elements as direct siblings", async () => {
    const wrapper = await mountSuspended(UiCustomScroll, {
      props: {
        palette: "blue",
      },
      slots: {
        default:
          '<div class="first">First</div><div class="second">Second</div>',
      },
    });

    const first = wrapper.get(".first").element;
    const second = wrapper.get(".second").element;

    expect(first.parentElement).toBe(second.parentElement);
    expect(first.nextElementSibling).toBe(second);
  });
  it("accepts thematic defaults and opt-out without replacing the scroll element", async () => {
    const theme = themePalette();
    const wrapper = await mountSuspended(UiCustomScroll, {
      global: {
        provide: theme.provide,
      },
      slots: {
        default: '<ul aria-label="Options"><li>One</li></ul>',
      },
    });
    expect(wrapper.props()).toMatchObject({
      palette: "neutral",
      useThematicPalette: true,
    });
    const list = wrapper.get("ul").element;
    theme.palette.value = "blue";
    await wrapper.vm.$nextTick();
    await wrapper.setProps({
      palette: "red",
      useThematicPalette: false,
    });
    expect(wrapper.get("ul").element).toBe(list);
    expect(wrapper.get("ul").attributes("aria-label")).toBe("Options");
    expect(wrapper.text()).toBe("One");
    wrapper.unmount();
  });
});

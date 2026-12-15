import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import { createSSRApp, defineComponent, Fragment, h, shallowRef } from "vue";
import { renderToString } from "vue/server-renderer";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";

describe("UiCustomScroll", () => {
  it("serializes scrollbar styling alongside consumer visibility without a wrapper", async () => {
    const app = createSSRApp(() =>
      h(
        UiCustomScroll,
        {
          palette: "red",
          useThematicPalette: false,
        },
        {
          default: () =>
            h(
              "ul",
              {
                style: {
                  display: "none",
                  height: "20px",
                  scrollbarWidth: "none",
                },
              },
              [
                h("li", "One"),
              ],
            ),
        },
      ),
    );
    const html = await renderToString(app);
    expect(html).toContain(
      "--ui-custom-scroll-color:var(--plt-red-border-active)",
    );
    expect(html).toContain("data-ui-custom-scroll");
    expect(html).toContain("scrollbar-width:none");
    expect(html).not.toContain("scrollbar-width:thin");
    expect(html).toContain("display:none");
    expect(html).toContain("height:20px");
    expect(html).not.toContain("<div");
  });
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
    expect(
      wrapper
        .get<HTMLElement>("ul")
        .element.style.getPropertyValue("--ui-custom-scroll-color"),
    ).toBe("var(--plt-red-border-active)");
    expect(wrapper.get("ul").attributes("aria-label")).toBe("Options");
    expect(wrapper.text()).toBe("One");
    wrapper.unmount();
  });

  it("styles fragment roots reactively while preserving keys, listeners and unrelated inline styles", async () => {
    const theme = themePalette();
    const items = shallowRef([
      "First",
      "Second",
    ]);
    const selected = shallowRef("");
    const Host = defineComponent(
      () => () =>
        h(
          UiCustomScroll,
          {},
          {
            default: () =>
              items.value.map((item) =>
                h(
                  Fragment,
                  {
                    key: item,
                  },
                  [
                    h(
                      "button",
                      {
                        style: {
                          height: "20px",
                        },
                        onClick: () => {
                          selected.value = item;
                        },
                      },
                      item,
                    ),
                  ],
                ),
              ),
          },
        ),
    );
    const wrapper = await mountSuspended(Host, {
      global: {
        provide: theme.provide,
      },
    });
    const first = wrapper.get<HTMLButtonElement>("button");
    expect(first.element.style.height).toBe("20px");
    expect(
      first.element.style.getPropertyValue("--ui-custom-scroll-color"),
    ).toBe("var(--plt-forest-border-active)");
    theme.palette.value = "blue";
    items.value = [
      "First",
      "Third",
    ];
    await wrapper.vm.$nextTick();
    expect(wrapper.get("button").element).toBe(first.element);
    expect(
      first.element.style.getPropertyValue("--ui-custom-scroll-color"),
    ).toBe("var(--plt-blue-border-active)");
    expect(wrapper.findAll("button").map((button) => button.text())).toEqual([
      "First",
      "Third",
    ]);
    await wrapper.findAll("button")[1]?.trigger("click");
    expect(selected.value).toBe("Third");
    const second = wrapper.findAll("button")[1]?.element;
    expect(first.element.nextElementSibling).toBe(second);
    wrapper.unmount();
  });
});

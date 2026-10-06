import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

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
});

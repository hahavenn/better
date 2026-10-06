import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import UiTransitionFade from "~/components/ui/TransitionFade/UiTransitionFade.vue";

describe("UiTransitionFade", () => {
  it("uses the enter-only transition by default", async () => {
    const wrapper = await mountSuspended(UiTransitionFade, {
      global: {
        stubs: {
          Transition: true,
        },
      },
      slots: {
        default: '<span class="content">Content</span>',
      },
    });

    expect(wrapper.get("transition-stub").attributes("name")).toBe(
      "ui_transition_fade_in",
    );
    expect(wrapper.get(".content").text()).toBe("Content");
  });

  it("uses the full fade transition when leave is enabled", async () => {
    const wrapper = await mountSuspended(UiTransitionFade, {
      global: {
        stubs: {
          Transition: true,
        },
      },
      props: {
        leave: true,
      },
      slots: {
        default: "Content",
      },
    });

    expect(wrapper.get("transition-stub").attributes("name")).toBe(
      "ui_transition_fade",
    );
  });
});

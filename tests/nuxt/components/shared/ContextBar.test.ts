import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";

import ContextBar from "~/components/shared/ContextBar/ContextBar.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";

describe("ContextBar", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("teleports feature content and delegates closing with an accessible action target", async () => {
    const wrapper = await mountSuspended(ContextBar, {
      props: {
        closeLabel: "End mode",
        closeActionLog: "entity.mode.close",
      },
      slots: {
        default: '<span role="status">Active mode</span>',
      },
    });
    const bar = document.body.querySelector("[data-context-bar]");
    expect(bar?.textContent).toContain("Active mode");
    expect(bar?.hasAttribute("aria-busy")).toBe(false);
    const button = wrapper.getComponent(UiButton);
    expect(button.attributes("aria-label")).toBe("End mode");
    expect(button.attributes("data-action-log")).toBe("entity.mode.close");
    await button.trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
    wrapper.unmount();
    expect(document.querySelector("[data-context-bar]")).toBeNull();
  });

  it("blocks close while busy and forwards the thematic flag", async () => {
    const wrapper = await mountSuspended(ContextBar, {
      props: {
        closeLabel: "End mode",
        closeActionLog: "entity.mode.close",
        isLoading: true,
        useThematicPalette: false,
      },
    });
    const button = wrapper.getComponent(UiButton);
    expect(button.props("disabled")).toBe(true);
    expect(button.props("useThematicPalette")).toBe(false);
    expect(wrapper.getComponent(UiDivider).props("useThematicPalette")).toBe(
      false,
    );
    await button.trigger("click");
    expect(wrapper.emitted("close")).toBeUndefined();
    await wrapper.setProps({
      isLoading: false,
    });
    await button.trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
    wrapper.unmount();
  });
});

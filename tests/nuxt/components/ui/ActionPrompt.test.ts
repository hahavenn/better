import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import UiActionPrompt from "~/components/ui/ActionPrompt/UiActionPrompt.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("UiActionPrompt", () => {
  it("renders arbitrary content and named actions in a non-modal region", async () => {
    const wrapper = await mountSuspended(UiActionPrompt, {
      props: {
        label: "Cookie preferences",
        modelValue: true,
      },
      slots: {
        default: "<p>Choose how cookies are used.</p>",
        primary: "Accept selected",
        secondary: "Reject optional",
      },
    });
    const prompt =
      document.body.querySelector<HTMLElement>(".ui_action_prompt");

    expect(prompt?.getAttribute("aria-label")).toBe("Cookie preferences");
    expect(prompt?.getAttribute("aria-modal")).toBeNull();
    expect(prompt?.textContent).toContain("Choose how cookies are used.");
    expect(prompt?.textContent).toContain("Accept selected");
    expect(prompt?.textContent).toContain("Reject optional");
    wrapper.unmount();
  });

  it("emits the selected neutral action only once per render turn", async () => {
    const wrapper = await mountSuspended(UiActionPrompt, {
      props: {
        label: "Action prompt",
        modelValue: true,
      },
      slots: {
        primary: "Continue",
        secondary: "Cancel",
      },
    });
    const [secondary, primary] = document.body.querySelectorAll("button");

    primary?.click();
    primary?.click();
    expect(wrapper.emitted("primary")).toHaveLength(1);

    await flushPromises();
    secondary?.click();
    expect(wrapper.emitted("secondary")).toHaveLength(1);
    wrapper.unmount();
  });

  it("marks the pending action busy and blocks both buttons", async () => {
    const wrapper = await mountSuspended(UiActionPrompt, {
      props: {
        label: "Action prompt",
        modelValue: true,
        pendingAction: "primary",
      },
      slots: {
        primary: "Continue",
        secondary: "Cancel",
      },
    });
    const prompt =
      document.body.querySelector<HTMLElement>(".ui_action_prompt");
    const buttons = document.body.querySelectorAll("button");

    expect(prompt?.getAttribute("aria-busy")).toBe("true");
    expect(buttons[0]?.hasAttribute("disabled")).toBe(true);
    expect(buttons[1]?.hasAttribute("disabled")).toBe(true);
    buttons[1]?.click();
    await nextTick();
    expect(wrapper.emitted("primary")).toBeUndefined();
    wrapper.unmount();
  });
});

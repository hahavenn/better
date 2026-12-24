import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiActionPrompt from "~/components/ui/ActionPrompt/UiActionPrompt.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("UiActionPrompt", () => {
  it("keeps inline actions in the owning dialog subtree", async () => {
    const wrapper = await mountSuspended(UiActionPrompt, {
      props: {
        inline: true,
        label: "Tutorial",
        modelValue: true,
      },
      slots: {
        primary: "Start",
      },
    });
    expect(wrapper.get("section").attributes("aria-label")).toBe("Tutorial");
    expect(wrapper.text()).toContain("Start");
    expect(
      document.body.querySelector('section[aria-label="Tutorial"]'),
    ).toBeNull();
    wrapper.unmount();
  });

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

  it("emits the selected prompt action only once per render turn", async () => {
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

  it("keeps secondary neutral and primary green independently of the theme", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(UiActionPrompt, {
      global: {
        provide: theme.provide,
      },
      props: {
        label: "Tutorial offer",
        modelValue: true,
      },
      slots: {
        primary: "Start tutorial",
        secondary: "Not now",
      },
    });
    const [secondary, primary] = wrapper.findAllComponents(UiButton);
    expect(secondary?.props()).toMatchObject({
      palette: "neutral",
      noBackground: true,
      useThematicPalette: false,
    });
    expect(primary?.props()).toMatchObject({
      palette: "green",
      noBackground: false,
      useThematicPalette: false,
    });
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(secondary?.props()).toMatchObject({
      palette: "neutral",
      useThematicPalette: false,
    });
    expect(primary?.props()).toMatchObject({
      palette: "green",
      useThematicPalette: false,
    });
    await primary?.trigger("click");
    expect(wrapper.emitted("primary")).toHaveLength(1);
    wrapper.unmount();
  });
});

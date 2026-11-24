import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

describe("UiCheckbox", () => {
  it("renders the model as checkbox state", async () => {
    const wrapper = await mountSuspended(UiCheckbox, {
      props: {
        modelValue: true,
      },
    });
    const checkbox = wrapper.get('[role="checkbox"]');

    expect(checkbox.attributes("aria-checked")).toBe("true");
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe("check");
  });

  it("updates the model and emits toggle after a click", async () => {
    const wrapper = await mountSuspended(UiCheckbox, {
      props: {
        modelValue: false,
        "onUpdate:modelValue": (value: boolean) =>
          wrapper.setProps({
            modelValue: value,
          }),
      },
    });

    await wrapper.get("button").trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        true,
      ],
    ]);
    expect(wrapper.emitted("toggle")).toEqual([
      [
        true,
      ],
    ]);
    expect(wrapper.get("button").attributes("aria-checked")).toBe("true");
  });

  it("blocks model updates while disabled", async () => {
    const wrapper = await mountSuspended(UiCheckbox, {
      props: {
        disabled: true,
        modelValue: false,
      },
    });
    const checkbox = wrapper.get("button");

    expect(checkbox.attributes()).toHaveProperty("disabled");
    await checkbox.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("renders a visible label on the configured side", async () => {
    const wrapper = await mountSuspended(UiCheckbox, {
      props: {
        label: "Complete task",
        labelAlign: "left",
        modelValue: false,
      },
    });
    const label = wrapper.get("button > span:last-child");

    expect(label.text()).toBe("Complete task");
    expect(label.attributes("style")).toContain("order: -1");
  });

  it("uses an accessible label when the visible label is hidden", async () => {
    const wrapper = await mountSuspended(UiCheckbox, {
      props: {
        aria: {
          label: "Complete task",
        },
        label: "Hidden label",
        labelVisible: false,
        modelValue: false,
      },
    });

    expect(wrapper.get("button").attributes("aria-label")).toBe(
      "Complete task",
    );
    expect(wrapper.text()).not.toContain("Hidden label");
  });

  it("crosses out a checked label and exposes layout modifiers", async () => {
    const wrapper = await mountSuspended(UiCheckbox, {
      props: {
        crossOut: true,
        fitContent: true,
        fullHover: true,
        label: "Completed task",
        modelValue: true,
      },
    });

    expect(wrapper.get("button").classes()).toEqual(
      expect.arrayContaining([
        "checked",
        "fitContent",
        "fullHover",
      ]),
    );
    expect(
      wrapper.get("button > span:last-child").attributes("style"),
    ).toContain("text-decoration-line: line-through");
  });

  it("keeps a checked model while disabled and can toggle after re-enabling", async () => {
    const wrapper = await mountSuspended(UiCheckbox, {
      props: {
        disabled: true,
        modelValue: true,
        palette: "red" as const,
        "onUpdate:modelValue": (value: boolean) =>
          wrapper.setProps({
            modelValue: value,
          }),
      },
    });
    const checkbox = wrapper.get('[role="checkbox"]');
    await checkbox.trigger("click");
    expect(checkbox.attributes("aria-checked")).toBe("true");
    expect(wrapper.emitted("toggle")).toBeUndefined();

    await wrapper.setProps({
      disabled: false,
      palette: "green",
    });
    expect(checkbox.attributes("aria-checked")).toBe("true");
    await checkbox.trigger("click");
    expect(checkbox.attributes("aria-checked")).toBe("false");
    expect(wrapper.emitted("toggle")).toEqual([
      [
        false,
      ],
    ]);
  });
  it("themes the checkmark reactively without changing its checked model", async () => {
    const theme = themePalette();
    const wrapper = await mountSuspended(UiCheckbox, {
      global: {
        provide: theme.provide,
      },
      props: {
        modelValue: true,
        label: "Select",
        palette: "red",
      },
    });
    expect(wrapper.props("useThematicPalette")).toBe(true);
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("forest");
    expect(wrapper.props("noBackground")).toBe(false);
    theme.palette.value = "blue";
    await wrapper.vm.$nextTick();
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("blue");
    await wrapper.setProps({
      useThematicPalette: false,
      noBackground: true,
    });
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("red");
    expect(wrapper.get('[role="checkbox"]').attributes("aria-checked")).toBe(
      "true",
    );
    expect(wrapper.text()).toBe("Select");
    expect(wrapper.emitted("toggle")).toBeUndefined();
    await wrapper.setProps({
      modelValue: false,
    });
    expect(wrapper.findComponent(UiIcon).exists()).toBe(false);
    wrapper.unmount();
  });
});

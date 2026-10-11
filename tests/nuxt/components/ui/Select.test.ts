import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import UiSelect from "~/components/ui/Select/UiSelect.vue";

const OPTIONS = [
  {
    id: "first",
    name: "First",
  },
  {
    id: "second",
    name: "Second",
  },
  {
    id: "third",
    name: "Third",
  },
];

describe("UiSelect", () => {
  it("renders its selected value and accessible label", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        label: "Priority",
        labelVisible: true,
        modelValue: OPTIONS[1],
        options: OPTIONS,
        required: true,
      },
    });
    const combobox = wrapper.get('[role="combobox"]');

    expect(wrapper.get(".value").text()).toBe("Second");
    expect(combobox.attributes("aria-expanded")).toBe("false");
    expect(combobox.attributes("aria-required")).toBe("true");
    expect(combobox.attributes("aria-labelledby")).toBe(
      wrapper.get(".ui_select > span").attributes("id"),
    );
  });

  it("shows its placeholder without a selected value", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        label: "Priority",
        modelValue: null,
        options: OPTIONS,
        placeholder: "Choose one",
        selectedName: "Selected priority",
      },
    });

    expect(wrapper.get(".value").text()).toBe("Choose one");
    expect(wrapper.get('[role="combobox"]').attributes("aria-label")).toBe(
      "Priority",
    );
  });

  it("shows a custom selected name without changing the option name", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        modelValue: OPTIONS[1],
        options: OPTIONS,
        selectedName: "Priority: Second",
      },
    });

    expect(wrapper.get(".value").text()).toBe("Priority: Second");

    await wrapper.get('[role="combobox"]').trigger("click");

    expect(
      wrapper.findAll('[role="option"]').map((option) => option.text()),
    ).toEqual([
      "First",
      "Second",
      "Third",
    ]);
  });

  it("opens and selects an option with a click", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      attachTo: document.body,
      props: {
        modelValue: OPTIONS[0],
        options: OPTIONS,
      },
    });
    const combobox = wrapper.get('[role="combobox"]');

    await combobox.trigger("click");
    expect(combobox.attributes("aria-expanded")).toBe("true");

    await wrapper.findAll('[role="option"]')[1]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        OPTIONS[1],
      ],
    ]);
    expect(wrapper.emitted("selected")).toEqual([
      [
        OPTIONS[1],
      ],
    ]);
    expect(combobox.attributes("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(combobox.element);
    wrapper.unmount();
  });

  it("supports keyboard navigation and selection", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        modelValue: OPTIONS[0],
        options: OPTIONS,
      },
    });
    const combobox = wrapper.get('[role="combobox"]');

    await combobox.trigger("keydown", {
      key: "ArrowDown",
    });
    await combobox.trigger("keydown", {
      key: "End",
    });
    expect(combobox.attributes("aria-activedescendant")).toContain("option-2");

    await combobox.trigger("keydown", {
      key: "Enter",
    });
    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        OPTIONS[2],
      ],
    ]);
    expect(wrapper.emitted("selected")).toEqual([
      [
        OPTIONS[2],
      ],
    ]);
  });

  it("closes an open listbox on Escape", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        modelValue: null,
        options: OPTIONS,
      },
    });
    const combobox = wrapper.get('[role="combobox"]');

    await combobox.trigger("keydown", {
      key: " ",
    });
    expect(combobox.attributes("aria-expanded")).toBe("true");
    await combobox.trigger("keydown", {
      key: "Escape",
    });
    expect(combobox.attributes("aria-expanded")).toBe("false");
  });

  it("emits action selection without updating a model", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        options: OPTIONS,
        withoutVModel: true,
      },
    });

    await wrapper.get('[role="combobox"]').trigger("click");
    await wrapper.findAll('[role="option"]')[1]?.trigger("click");

    expect(wrapper.emitted("selected")).toEqual([
      [
        OPTIONS[1],
      ],
    ]);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("blocks interaction while disabled", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        disabled: true,
        modelValue: OPTIONS[0],
        options: OPTIONS,
      },
    });
    const combobox = wrapper.get('[role="combobox"]');

    expect(combobox.attributes("aria-disabled")).toBe("true");
    await combobox.trigger("click");
    await combobox.trigger("keydown", {
      key: "ArrowDown",
    });
    expect(combobox.attributes("aria-expanded")).toBe("false");
  });

  it("exposes focus and blur methods", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      attachTo: document.body,
      props: {
        modelValue: null,
        options: OPTIONS,
      },
    });
    const combobox = wrapper.get('[role="combobox"]').element;

    wrapper.vm.focus();
    expect(document.activeElement).toBe(combobox);
    wrapper.vm.blur();
    expect(document.activeElement).not.toBe(combobox);
    wrapper.unmount();
  });
});

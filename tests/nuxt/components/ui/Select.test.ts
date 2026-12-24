import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";

import type { UiSelectOption } from "~/components/ui/Select/types";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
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
] satisfies [
  UiSelectOption,
  UiSelectOption,
  UiSelectOption,
];

describe("UiSelect", () => {
  it("hides only the selected check while preserving the selected option semantics", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        options: OPTIONS,
        modelValue: OPTIONS[1],
      },
    });
    await wrapper.get('[role="combobox"]').trigger("click");
    const selected = wrapper.get('[role="option"][aria-selected="true"]');
    expect(selected.text()).toBe("Second");
    expect(
      wrapper
        .findAllComponents(UiIcon)
        .filter((icon) => selected.element.contains(icon.element))
        .some((icon) => icon.props("icon") === "check"),
    ).toBe(true);
    await wrapper.setProps({
      hideSelectedCheck: true,
    });
    expect(wrapper.get('[role="option"][aria-selected="true"]').text()).toBe(
      "Second",
    );
    expect(
      wrapper
        .findAllComponents(UiIcon)
        .filter((icon) => selected.element.contains(icon.element))
        .some((icon) => icon.props("icon") === "check"),
    ).toBe(false);
    wrapper.unmount();
  });

  it("releases fixed-list positioning listeners on close and unmount", async () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const wrapper = await mountSuspended(UiSelect, {
      attachTo: document.body,
      props: {
        listboxFixed: true,
        options: OPTIONS,
        modelValue: OPTIONS[0],
      },
    });
    const trigger = wrapper.get('[role="combobox"]');
    await trigger.trigger("click");
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true);
    await trigger.trigger("keydown", {
      key: "Tab",
    });
    expect(trigger.attributes("aria-expanded")).toBe("false");
    await trigger.trigger("click");
    wrapper.unmount();
    expect(add.mock.calls.some(([name]) => name === "scroll")).toBe(true);
    for (const [eventName, listener] of add.mock.calls.filter(
      ([name]) => name === "scroll",
    )) {
      expect(
        remove.mock.calls.some(
          ([removedName, removedListener]) =>
            removedName === eventName && removedListener === listener,
        ),
      ).toBe(true);
    }
    vi.restoreAllMocks();
  });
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

    expect(wrapper.props("interactiveBackground")).toBe(false);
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

  it("renders a configured icon only in the trigger", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        icon: {
          icon: "language",
          scale: 0.75,
          state: "focus",
          fixedState: true,
        },
        modelValue: OPTIONS[0],
        options: OPTIONS,
        palette: "blue",
      },
    });
    const trigger = wrapper.get('[role="combobox"]');
    const triggerIcon = wrapper
      .findAllComponents(UiIcon)
      .find(
        (icon) =>
          trigger.element.contains(icon.element) &&
          icon.props("icon") === "language",
      );

    expect(triggerIcon?.props()).toMatchObject({
      icon: "language",
      palette: "blue",
      scale: 0.75,
      state: "focus",
      fixedState: true,
    });

    await trigger.trigger("click");

    const listbox = wrapper.get('[role="listbox"]');
    expect(
      wrapper
        .findAllComponents(UiIcon)
        .some(
          (icon) =>
            listbox.element.contains(icon.element) &&
            icon.props("icon") === "language",
        ),
    ).toBe(false);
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

  it("shows the option marker and icon in the selected value and list", async () => {
    const choice = {
      ...OPTIONS[0],
      icon: "notes",
      prefixIcon: "keep",
    } satisfies UiSelectOption;
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        modelValue: choice,
        options: [
          choice,
        ],
      },
    });
    await wrapper.get('[role="combobox"]').trigger("click");
    const icons = (selector: string) =>
      wrapper
        .findAllComponents(UiIcon)
        .filter((icon) => wrapper.get(selector).element.contains(icon.element))
        .map((icon) => icon.props("icon"));
    expect(icons(".selected")).toEqual([
      "keep",
      "notes",
    ]);
    expect(icons('[role="option"]')).toEqual([
      "keep",
      "notes",
      "check",
    ]);
    await wrapper.setProps({
      icon: {
        icon: "language",
      },
    });
    expect(icons(".selected")).toEqual([
      "language",
    ]);
    expect(icons('[role="option"]')).toEqual([
      "keep",
      "notes",
      "check",
    ]);
    wrapper.unmount();
  });

  it("updates inherited icons when the selected option and palette change", async () => {
    const first = {
      ...OPTIONS[0],
      icon: "language",
    } satisfies UiSelectOption;
    const second = {
      ...OPTIONS[1],
      icon: "settings",
    } satisfies UiSelectOption;
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        label: "Priority",
        modelValue: first,
        options: [
          first,
          second,
        ],
        palette: "green",
      },
    });
    const selectedIcon = () => wrapper.get(".selected").getComponent(UiIcon);

    expect(selectedIcon().props()).toMatchObject({
      icon: "language",
      palette: "green",
    });

    await wrapper.setProps({
      modelValue: second,
      palette: "red",
    });

    expect(wrapper.get(".value").text()).toBe("Second");
    expect(selectedIcon().props()).toMatchObject({
      icon: "settings",
      palette: "red",
    });
    await wrapper.get('[role="combobox"]').trigger("click");
    expect(
      wrapper
        .findAll('[role="option"]')
        .map((option) => option.attributes("aria-selected")),
    ).toEqual([
      "false",
      "true",
    ]);
    expect(
      wrapper
        .findAllComponents(UiIcon)
        .every((icon) => icon.props("palette") === "red"),
    ).toBe(true);
    wrapper.unmount();
  });

  it("preserves an explicit icon palette and selection across disabled transitions", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        icon: {
          icon: "language",
          palette: "blue",
          rotateTurn: 0.25,
          scale: 0.75,
        },
        label: "Priority",
        modelValue: OPTIONS[1],
        options: OPTIONS,
        palette: "green",
      },
    });
    const trigger = wrapper.get('[role="combobox"]');
    const selectedIcon = () => wrapper.get(".selected").getComponent(UiIcon);

    await wrapper.setProps({
      disabled: true,
      palette: "red",
    });
    await trigger.trigger("click");
    await trigger.trigger("keydown", {
      key: "Enter",
    });

    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.attributes("aria-disabled")).toBe("true");
    expect(wrapper.get(".value").text()).toBe("Second");
    expect(wrapper.emitted("selected")).toBeUndefined();
    expect(selectedIcon().props()).toMatchObject({
      icon: "language",
      palette: "blue",
      rotateTurn: 0.25,
      scale: 0.75,
    });

    await wrapper.setProps({
      disabled: false,
    });
    await trigger.trigger("keydown", {
      key: "ArrowDown",
    });

    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(trigger.attributes("aria-activedescendant")).toContain("option-1");
    expect(
      wrapper
        .findAllComponents(UiIcon)
        .find((icon) => icon.props("icon") === "collapse")
        ?.props("palette"),
    ).toBe("red");
    expect(selectedIcon().props("palette")).toBe("blue");

    await trigger.trigger("keydown", {
      key: "Escape",
    });
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(
      wrapper
        .findAllComponents(UiIcon)
        .some((icon) => icon.props("icon") === "expand"),
    ).toBe(true);
    wrapper.unmount();
  });

  it("supports keyboard navigation and selection with interactive background", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        interactiveBackground: true,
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

  it("blocks interaction while disabled with interactive background", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        disabled: true,
        interactiveBackground: true,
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
    expect(wrapper.emitted("selected")).toBeUndefined();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("shrinks to its content only when requested", async () => {
    const defaultWrapper = await mountSuspended(UiSelect, {
      props: {
        modelValue: OPTIONS[0],
        options: OPTIONS,
      },
    });
    const fitContentWrapper = await mountSuspended(UiSelect, {
      props: {
        fitContent: true,
        modelValue: OPTIONS[0],
        options: OPTIONS,
      },
    });

    expect(defaultWrapper.get(".ui_select").classes()).not.toContain(
      "fitContent",
    );
    expect(fitContentWrapper.get(".ui_select").classes()).toContain(
      "fitContent",
    );

    await fitContentWrapper.setProps({
      modelValue: OPTIONS[1],
    });
    expect(fitContentWrapper.get(".value").text()).toBe("Second");
    await fitContentWrapper.get('[role="combobox"]').trigger("click");
    expect(
      fitContentWrapper
        .findAll('[role="option"]')
        .map((option) => option.text()),
    ).toEqual(OPTIONS.map((option) => option.name));
    await fitContentWrapper.findAll('[role="option"]')[2]?.trigger("click");
    expect(fitContentWrapper.emitted("selected")).toEqual([
      [
        OPTIONS[2],
      ],
    ]);
  });

  it("removes background and border only from the trigger", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        modelValue: OPTIONS[0],
        noBackground: true,
        noBorder: true,
        options: OPTIONS,
      },
    });
    const trigger = wrapper.get('[role="combobox"]');

    expect(trigger.classes()).toEqual(
      expect.arrayContaining([
        "noBackground",
        "noBorder",
      ]),
    );

    await trigger.trigger("click");

    const listbox = wrapper.get('[role="listbox"]');
    expect(listbox.classes()).not.toEqual(
      expect.arrayContaining([
        "noBackground",
        "noBorder",
      ]),
    );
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
  it("forwards its resolved theme and opt-out to icons and the native scroll wrapper", async () => {
    const theme = themePalette();
    const wrapper = await mountSuspended(UiSelect, {
      global: {
        provide: theme.provide,
      },
      props: {
        options: OPTIONS,
        modelValue: OPTIONS[0],
        label: "Choose",
        palette: "red",
        icon: {
          icon: "check",
          state: "active",
          fixedState: true,
        },
      },
    });
    const scroll = wrapper.getComponent(UiCustomScroll);
    expect(scroll.props()).toMatchObject({
      palette: "forest",
      useThematicPalette: true,
    });
    theme.palette.value = "blue";
    await wrapper.vm.$nextTick();
    expect(scroll.props("palette")).toBe("blue");
    await wrapper.setProps({
      useThematicPalette: false,
    });
    expect(scroll.props()).toMatchObject({
      palette: "red",
      useThematicPalette: false,
    });
    expect(
      wrapper
        .findAllComponents(UiIcon)
        .every((icon) => icon.props("palette") === "red"),
    ).toBe(true);
    expect(
      wrapper
        .findAllComponents(UiIcon)
        .some(
          (icon) =>
            icon.props("fixedState") && icon.props("state") === "active",
        ),
    ).toBe(true);
    expect(wrapper.get('[role="combobox"]').text()).toContain("First");
    expect(wrapper.emitted("selected")).toBeUndefined();
    wrapper.unmount();
  });
});

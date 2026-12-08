import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

describe("UiInput", () => {
  it("supports the calendar input contract without reformatting its model", {
    tags: [
      "profile",
    ],
  }, async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        type: "date",
        modelValue: "2000-02-29",
        label: "Date of birth",
      },
    });
    expect(wrapper.get("input").attributes("type")).toBe("date");
    expect(wrapper.get("input").element.value).toBe("2000-02-29");
    await wrapper.get("input").setValue("2001-03-01");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      "2001-03-01",
    ]);
  });
  it("renders its label and native input attributes", async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        autocomplete: "username",
        label: "Username",
        labelVisible: true,
        modelValue: "Ada",
        placeholder: "Enter a username",
        required: true,
      },
    });
    const input = wrapper.get("input");

    expect(wrapper.get("label").attributes("for")).toBe(input.attributes("id"));
    expect(wrapper.get("label").classes()).not.toContain("a11y_visible");
    expect(input.attributes("autocomplete")).toBe("username");
    expect(input.attributes("placeholder")).toBe("Enter a username");
    expect(input.attributes("aria-required")).toBe("true");
    expect(input.attributes()).toHaveProperty("required");
  });

  it("forwards readonly to the native input", async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        modelValue: "account-name",
        readonly: true,
      },
    });

    expect(wrapper.get("input").attributes()).toHaveProperty("readonly");
  });

  it("updates the model from native input", async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        modelValue: "Before",
      },
    });

    await wrapper.get("input").setValue("After");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        "After",
      ],
    ]);
  });

  it("emits keyboard actions", async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        modelValue: "",
      },
    });
    const input = wrapper.get("input");

    await input.trigger("keydown", {
      key: "Enter",
    });
    await input.trigger("keydown", {
      key: "Escape",
    });
    await input.trigger("keydown", {
      key: "Backspace",
    });

    expect(wrapper.emitted("enter")).toHaveLength(1);
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    expect(wrapper.emitted("emptyBackspace")).toHaveLength(1);
  });

  it("allows native Enter submission when configured", async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        modelValue: "value",
        submitOnEnter: true,
      },
    });

    await wrapper.get("input").trigger("keydown", {
      key: "Enter",
    });

    expect(wrapper.emitted("enter")).toBeUndefined();
  });

  it("renders and configures the icon button", async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        button: {
          actionLog: "search.submit",
          ariaLabel: "Search",
          ariaPressed: true,
          type: "submit",
        },
        icon: {
          icon: "search",
          scale: 0.6,
          state: "focus",
          fixedState: true,
        },
        modelValue: "query",
        palette: "green",
      },
    });
    const button = wrapper.get("button");

    expect(button.attributes("aria-label")).toBe("Search");
    expect(button.attributes("aria-pressed")).toBe("true");
    expect(button.attributes("data-action-log")).toBe("search.submit");
    expect(button.attributes("type")).toBe("submit");
    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      icon: "search",
      palette: "green",
      scale: 0.6,
      state: "focus",
      fixedState: true,
    });

    await button.trigger("click");
    expect(wrapper.emitted("btnClick")).toHaveLength(1);
  });

  it("blocks the icon button and shows a loader while loading", async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        icon: {
          icon: "search",
        },
        isLoading: true,
        modelValue: "query",
      },
    });

    expect(wrapper.get(".input_wrp").attributes("aria-busy")).toBe("true");
    expect(wrapper.get(".input_wrp").attributes()).toHaveProperty("inert");
    expect(wrapper.get("button").attributes()).toHaveProperty("disabled");
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe(
      "progress_activity",
    );
    expect(wrapper.getComponent(UiIcon).props("scale")).toBe(0.8);
    expect(wrapper.getComponent(UiIcon).classes()).toContain("loading_spinner");
  });

  it("reports an external error and validation state", async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        error: "Already used",
        isValid: true,
        modelValue: "name",
      },
    });
    const input = wrapper.get("input");
    const error = wrapper.get('[role="alert"]');

    expect(error.text()).toBe("Already used");
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("aria-describedby")).toBe(error.attributes("id"));
    expect(wrapper.emitted("update:isValid")).toEqual([
      [
        false,
      ],
    ]);
  });

  it("focuses and blurs the native input through its exposed API", async () => {
    const wrapper = await mountSuspended(UiInput, {
      attachTo: document.body,
      props: {
        modelValue: "value",
      },
    });
    const input = wrapper.get("input").element;

    wrapper.vm.focus();
    expect(document.activeElement).toBe(input);

    wrapper.vm.blur();
    expect(document.activeElement).not.toBe(input);
    wrapper.unmount();
  });

  it("preserves the model, error and icon configuration across palette and loading changes", async () => {
    const wrapper = await mountSuspended(UiInput, {
      props: {
        button: {
          ariaLabel: "Confirm",
          type: "button",
        },
        error: "Check this value",
        icon: {
          icon: "check",
          palette: "blue",
          scale: 0.6,
          state: "active",
          fixedState: true,
        },
        label: "Value",
        modelValue: "Keep me",
        palette: "green",
      },
    });
    const field = wrapper.get("input");
    const fieldId = field.attributes("id");
    const errorId = wrapper.get('[role="alert"]').attributes("id");

    await wrapper.setProps({
      palette: "red",
      isLoading: true,
    });
    expect(field.element.value).toBe("Keep me");
    expect(field.attributes("id")).toBe(fieldId);
    expect(field.attributes("aria-describedby")).toBe(errorId);
    expect(field.attributes("aria-invalid")).toBe("true");
    expect(wrapper.get("button").attributes()).toHaveProperty("disabled");
    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      icon: "progress_activity",
      scale: 0.6,
      state: "active",
      fixedState: true,
    });
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("btnClick")).toBeUndefined();

    await wrapper.setProps({
      isLoading: false,
      error: null,
    });
    expect(wrapper.get("button").attributes("disabled")).toBeUndefined();
    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      icon: "check",
      palette: "blue",
      scale: 0.6,
      state: "active",
      fixedState: true,
    });
    expect(field.attributes("aria-describedby")).toBeUndefined();
    expect(field.element.value).toBe("Keep me");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
  it("updates its inherited embedded icon with the theme and preserves the field on opt-out", async () => {
    const theme = themePalette();
    const wrapper = await mountSuspended(UiInput, {
      global: {
        provide: theme.provide,
      },
      props: {
        modelValue: "Draft",
        label: "Name",
        palette: "red",
        button: {
          type: "button",
        },
        icon: {
          icon: "check",
          state: "active",
          fixedState: true,
        },
      },
    });
    expect(wrapper.props("useThematicPalette")).toBe(true);
    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      palette: "forest",
      state: "active",
      fixedState: true,
    });
    theme.palette.value = "blue";
    await wrapper.vm.$nextTick();
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("blue");
    await wrapper.setProps({
      useThematicPalette: false,
    });
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("red");
    expect(wrapper.get("input").element.value).toBe("Draft");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();
  });
});

it("forwards numeric constraints while keeping its public model textual", async () => {
  const wrapper = await mountSuspended(UiInput, {
    props: {
      modelValue: "12",
      label: "Angle",
      type: "number",
      min: -180,
      max: 180,
      step: 1,
    },
  });
  const input = wrapper.get("input");
  expect(input.attributes()).toMatchObject({
    min: "-180",
    max: "180",
    step: "1",
  });
  await input.setValue("24");
  expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
    "24",
  ]);
  wrapper.unmount();
});

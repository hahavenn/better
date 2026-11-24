import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

describe("UiTextArea", () => {
  it("keeps Enter as multiline input and exposes associated external errors", {
    tags: [
      "profile",
    ],
  }, async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        modelValue: "Text",
        saveOnEnter: false,
        error: "Too long",
      },
    });
    const textarea = wrapper.get("textarea");
    await textarea.trigger("keydown", {
      key: "Enter",
    });
    expect(wrapper.emitted("save")).toBeUndefined();
    expect(textarea.attributes("aria-invalid")).toBe("true");
    expect(textarea.attributes("aria-describedby")).toBe(
      wrapper.get('[role="alert"]').attributes("id"),
    );
  });
  it("renders its label and native textarea attributes", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        disabled: true,
        label: "Description",
        labelVisible: true,
        maxLength: 4000,
        modelValue: "Text",
        placeholder: "Enter a description",
        rows: 5,
        spellcheck: true,
      },
    });
    const textarea = wrapper.get("textarea");

    expect(wrapper.get("label").attributes("for")).toBe(
      textarea.attributes("id"),
    );
    expect(wrapper.get("label").classes()).not.toContain("a11y_visible");
    expect(textarea.attributes("placeholder")).toBe("Enter a description");
    expect(textarea.attributes("maxlength")).toBe("4000");
    expect(textarea.attributes("rows")).toBe("5");
    expect(textarea.attributes("spellcheck")).toBe("true");
    expect(textarea.attributes()).toHaveProperty("disabled");
  });

  it("renders two rows by default", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        modelValue: "Text",
      },
    });

    expect(wrapper.get("textarea").attributes("rows")).toBe("2");
  });

  it("updates the model from native input", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        modelValue: "Before",
      },
    });

    await wrapper.get("textarea").setValue("After");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        "After",
      ],
    ]);
  });

  it("saves on Enter but preserves Shift+Enter for line breaks", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        modelValue: "Text",
      },
    });
    const textarea = wrapper.get("textarea");

    await textarea.trigger("keydown", {
      key: "Enter",
      shiftKey: true,
    });
    expect(wrapper.emitted("save")).toBeUndefined();

    await textarea.trigger("keydown", {
      key: "Enter",
    });
    expect(wrapper.emitted("save")).toHaveLength(1);
  });

  it("emits cancel and requests deletion for an empty value", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        modelValue: "",
      },
    });
    const textarea = wrapper.get("textarea");

    await textarea.trigger("keydown", {
      key: "Escape",
    });
    await textarea.trigger("keydown", {
      key: "Backspace",
    });

    expect(wrapper.emitted("cancel")).toHaveLength(1);
    expect(wrapper.emitted("deleteRequest")).toHaveLength(1);
  });

  it("does not request deletion for a non-empty value", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        modelValue: "Text",
      },
    });

    await wrapper.get("textarea").trigger("keydown", {
      key: "Backspace",
    });

    expect(wrapper.emitted("deleteRequest")).toBeUndefined();
  });

  it("exposes highlighted and typography states", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        highlight: true,
        modelValue: "Text",
        typography: {
          fontSize: "18px",
          fontWeight: "600",
        },
      },
    });
    const textarea = wrapper.get("textarea");

    expect(wrapper.get(".textarea_wrp").classes()).toContain("highlight");
    expect(textarea.attributes("aria-invalid")).toBe("true");
    expect(textarea.attributes("style")).toContain("font-size: 18px");
    expect(textarea.attributes("style")).toContain("font-weight: 600");
  });

  it("does not adjust its height when the model changes", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        modelValue: "Before",
      },
    });
    const textarea = wrapper.get("textarea");

    await textarea.setValue("First line\nSecond line\nThird line");

    expect(textarea.element.style.height).toBe("");
  });

  it("emits native focus lifecycle events", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        modelValue: "Text",
      },
    });
    const textarea = wrapper.get("textarea");

    await textarea.trigger("focusin");
    await textarea.trigger("focusout");
    await textarea.trigger("blur");

    expect(wrapper.emitted("focusin")).toHaveLength(1);
    expect(wrapper.emitted("focusout")).toHaveLength(1);
    expect(wrapper.emitted("blur")).toHaveLength(1);
  });

  it("focuses and blurs the textarea through its exposed API", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      attachTo: document.body,
      props: {
        modelValue: "Text",
      },
    });
    const textarea = wrapper.get("textarea").element;

    wrapper.vm.focus();
    expect(document.activeElement).toBe(textarea);

    wrapper.vm.blur();
    expect(document.activeElement).not.toBe(textarea);
    wrapper.unmount();
  });

  it("preserves multiline content and validation while its palette and disabled state change", async () => {
    const wrapper = await mountSuspended(UiTextArea, {
      props: {
        error: "Check this description",
        label: "Description",
        modelValue: "First line\nSecond line",
        palette: "green",
        saveOnEnter: false,
      },
    });
    const field = wrapper.get("textarea");
    const fieldId = field.attributes("id");
    const errorId = wrapper.get('[role="alert"]').attributes("id");

    await wrapper.setProps({
      palette: "red",
      disabled: true,
    });
    expect(field.attributes()).toHaveProperty("disabled");
    expect(field.element.value).toBe("First line\nSecond line");
    expect(field.attributes("id")).toBe(fieldId);
    expect(field.attributes("aria-describedby")).toBe(errorId);
    expect(field.attributes("aria-invalid")).toBe("true");

    await wrapper.setProps({
      disabled: false,
      error: null,
    });
    expect(field.attributes("disabled")).toBeUndefined();
    expect(field.attributes("aria-describedby")).toBeUndefined();
    await field.trigger("keydown", {
      key: "Enter",
    });
    expect(wrapper.emitted("save")).toBeUndefined();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(field.element.value).toBe("First line\nSecond line");
  });
  it("preserves editing and validation while thematic preference changes", async () => {
    const theme = themePalette();
    const wrapper = await mountSuspended(UiTextArea, {
      global: {
        provide: theme.provide,
      },
      props: {
        modelValue: "First\nSecond",
        palette: "red",
        error: "Invalid",
      },
    });
    expect(wrapper.props("useThematicPalette")).toBe(true);
    theme.palette.value = "blue";
    await wrapper.vm.$nextTick();
    await wrapper.setProps({
      useThematicPalette: false,
    });
    expect(wrapper.get("textarea").element.value).toBe("First\nSecond");
    expect(wrapper.get("textarea").attributes("aria-invalid")).toBe("true");
    await wrapper.get("textarea").setValue("Changed");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      "Changed",
    ]);
    wrapper.unmount();
  });
});

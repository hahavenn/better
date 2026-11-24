import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

const REQUIRED_PROPS = {
  entityLabel: "note",
  value: "Original",
};

describe("UiEditableField", () => {
  it("switches from its view slot to a focused editor", async () => {
    const wrapper = await mountSuspended(UiEditableField, {
      attachTo: document.body,
      props: REQUIRED_PROPS,
      slots: {
        default: "<h2>Original</h2>",
      },
    });

    await wrapper.get(".ui_editable_field").trigger("click");
    const textarea = wrapper.get("textarea");

    expect(textarea.element.value).toBe("Original");
    expect(document.activeElement).toBe(textarea.element);
    expect(wrapper.emitted("editStart")).toHaveLength(1);
    expect(wrapper.find("h2").exists()).toBe(false);
    wrapper.unmount();
  });

  it("saves a trimmed changed value on Enter", async () => {
    const wrapper = await mountSuspended(UiEditableField, {
      props: REQUIRED_PROPS,
      slots: {
        default: "<span>Original</span>",
      },
    });

    await wrapper.get(".ui_editable_field").trigger("click");
    await wrapper.get("textarea").setValue("  Changed  ");
    await wrapper.get("textarea").trigger("keydown", {
      key: "Enter",
    });

    expect(wrapper.emitted("save")).toEqual([
      [
        "Changed",
      ],
    ]);
    expect(wrapper.find("textarea").exists()).toBe(false);
  });

  it("cancels editing without saving on Escape", async () => {
    const wrapper = await mountSuspended(UiEditableField, {
      props: REQUIRED_PROPS,
      slots: {
        default: "<span>Original</span>",
      },
    });

    await wrapper.get(".ui_editable_field").trigger("click");
    await wrapper.get("textarea").setValue("Changed");
    await wrapper.get("textarea").trigger("keydown", {
      key: "Escape",
    });

    expect(wrapper.emitted("save")).toBeUndefined();
    expect(wrapper.find("textarea").exists()).toBe(false);
  });

  it("saves immediately on focusout when confirmation is disabled", async () => {
    const wrapper = await mountSuspended(UiEditableField, {
      props: {
        ...REQUIRED_PROPS,
        confirmSave: false,
      },
      slots: {
        default: "<span>Original</span>",
      },
    });

    await wrapper.get(".ui_editable_field").trigger("click");
    await wrapper.get("textarea").setValue("Changed");
    await wrapper.get("textarea").trigger("focusout");

    expect(wrapper.emitted("save")).toEqual([
      [
        "Changed",
      ],
    ]);
  });

  it("opens save confirmation after focus leaves a changed editor", async () => {
    const wrapper = await mountSuspended(UiEditableField, {
      props: REQUIRED_PROPS,
      slots: {
        default: "<span>Original</span>",
      },
    });

    await wrapper.get(".ui_editable_field").trigger("click");
    await wrapper.get("textarea").setValue("Changed");
    await wrapper.get("textarea").trigger("focusout");
    await nextTick();

    expect(wrapper.emitted("update:saveDialogOpen")).toEqual([
      [
        true,
      ],
    ]);
    expect(document.body.querySelector('[role="alertdialog"]')).not.toBeNull();
    wrapper.unmount();
  });

  it("delegates an empty-field deletion without double confirmation", async () => {
    const wrapper = await mountSuspended(UiEditableField, {
      props: {
        ...REQUIRED_PROPS,
        confirmDelete: false,
        offerDeleteOnEmpty: true,
        value: "",
      },
      slots: {
        default: "<span></span>",
      },
    });

    await wrapper.get(".ui_editable_field").trigger("click");
    await wrapper.get("textarea").trigger("keydown", {
      key: "Backspace",
    });

    expect(wrapper.emitted("delete")).toHaveLength(1);
    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
    expect(wrapper.find("textarea").exists()).toBe(true);
    wrapper.unmount();
  });

  it("offers and confirms deletion with its own dialog", async () => {
    const wrapper = await mountSuspended(UiEditableField, {
      props: {
        ...REQUIRED_PROPS,
        offerDeleteOnEmpty: true,
        value: "",
      },
      slots: {
        default: "<span></span>",
      },
    });

    await wrapper.get(".ui_editable_field").trigger("click");
    await wrapper.get("textarea").trigger("keydown", {
      key: "Backspace",
    });
    await nextTick();
    const buttons = document.body.querySelectorAll("button");

    buttons[1]?.click();
    await nextTick();
    expect(wrapper.emitted("delete")).toHaveLength(1);
    wrapper.unmount();
  });

  it("can start editing through its exposed API", async () => {
    const wrapper = await mountSuspended(UiEditableField, {
      props: REQUIRED_PROPS,
      slots: {
        default: "<span>Original</span>",
      },
    });

    await wrapper.vm.startEditing("Restored draft");

    expect(wrapper.get("textarea").element.value).toBe("Restored draft");
  });
  it("forwards its thematic default and opt-out only to the editing textarea", async () => {
    const wrapper = await mountSuspended(UiEditableField, {
      props: REQUIRED_PROPS,
      slots: {
        default: "Original",
      },
    });
    await wrapper.get(".ui_editable_field").trigger("click");
    expect(wrapper.getComponent(UiTextArea).props("useThematicPalette")).toBe(
      true,
    );
    await wrapper.setProps({
      useThematicPalette: false,
    });
    expect(wrapper.getComponent(UiTextArea).props("useThematicPalette")).toBe(
      false,
    );
    expect(wrapper.get("textarea").element.value).toBe("Original");
    wrapper.unmount();
  });
});

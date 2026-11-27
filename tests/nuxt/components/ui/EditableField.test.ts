import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";

const wrappers: {
  unmount: () => void;
}[] = [];

async function mountField(props = {}) {
  const wrapper = await mountSuspended(UiEditableField, {
    attachTo: document.body,
    props: {
      entityLabel: "note",
      value: "Original",
      ...props,
    },
    attrs: {
      "data-action-log": "note.edit",
    },
    slots: {
      default: '<h2 class="title">Original</h2>',
    },
  });
  wrappers.push(wrapper);
  return wrapper;
}

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = "";
});

describe("UiEditableField", () => {
  it("edits the same native element on one click and preserves its attributes", async () => {
    const wrapper = await mountField();
    const heading = wrapper.get("h2");
    const original = heading.element;
    await heading.trigger("click");
    expect(wrapper.get('[role="textbox"]').element).toBe(original);
    expect(heading.attributes()).toMatchObject({
      contenteditable: "plaintext-only",
      "aria-label": "note",
      "aria-multiline": "true",
      "data-action-log": "note.edit",
    });
    expect(heading.classes()).toContain("title");
    expect(document.activeElement).toBe(original);
    expect(wrapper.find("textarea").exists()).toBe(false);
    expect(wrapper.emitted("editStart")).toHaveLength(1);
  });

  it.each([
    "Enter",
    "blur",
  ])("saves trimmed text once on %s without a confirmation", async (action) => {
    const wrapper = await mountField();
    await wrapper.vm.startEditing();
    const editor = wrapper.get("h2");
    editor.element.textContent = "  Changed  ";
    await editor.trigger("input");
    if (action === "Enter") {
      await editor.trigger("keydown", {
        key: "Enter",
      });
    }
    await editor.trigger("focusout");
    expect(wrapper.emitted("save")).toEqual([
      [
        "Changed",
      ],
    ]);
    expect(editor.attributes("contenteditable")).toBeUndefined();
    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
  });

  it("restores slot content on Escape and silently closes unchanged edits", async () => {
    const wrapper = await mountField();
    await wrapper.vm.startEditing("Changed");
    await wrapper.get("h2").trigger("keydown", {
      key: "Escape",
    });
    expect(wrapper.get("h2").text()).toBe("Original");
    await wrapper.vm.startEditing(" Original ");
    await wrapper.get("h2").trigger("focusout");
    expect(wrapper.emitted("save")).toBeUndefined();
    expect(wrapper.get("h2").text()).toBe("Original");
  });

  it("leaves Shift+Enter and composition keys to the browser and reads native line breaks", async () => {
    const wrapper = await mountField();
    await wrapper.vm.startEditing();
    const editor = wrapper.get("h2");
    await editor.trigger("keydown", {
      key: "Enter",
      shiftKey: true,
    });
    await editor.trigger("compositionstart");
    await editor.trigger("keydown", {
      key: "Enter",
    });
    await editor.trigger("keydown", {
      key: "Escape",
    });
    expect(editor.attributes("contenteditable")).toBe("plaintext-only");
    editor.element.innerHTML =
      "First<div>Second<br>Third</div><div>Fourth</div>";
    const child = editor.element.firstChild;
    await editor.trigger("input");
    expect(editor.element.firstChild).toBe(child);
    await editor.trigger("compositionend");
    await editor.trigger("keydown", {
      key: "Enter",
    });
    expect(wrapper.emitted("save")).toEqual([
      [
        "First\nSecond\nThird\nFourth",
      ],
    ]);
  });

  it("starts with a restored literal draft and blocks editing while loading", async () => {
    const wrapper = await mountField({
      isLoading: true,
    });
    await wrapper.get("h2").trigger("click");
    expect(wrapper.find("[contenteditable]").exists()).toBe(false);
    await wrapper.setProps({
      isLoading: false,
    });
    await wrapper.vm.startEditing("<img src=x> Restored draft");
    expect(wrapper.get("h2").text()).toBe("<img src=x> Restored draft");
    expect(wrapper.find("img").exists()).toBe(false);
    await wrapper.setProps({
      isLoading: true,
    });
    await wrapper.get("h2").trigger("keydown", {
      key: "Enter",
    });
    await wrapper.get("h2").trigger("focusout");
    expect(wrapper.emitted("save")).toBeUndefined();
    await wrapper.setProps({
      isLoading: false,
    });
    await wrapper.get("h2").trigger("focusout");
    expect(wrapper.emitted("save")).toEqual([
      [
        "<img src=x> Restored draft",
      ],
    ]);
  });

  it("delegates empty deletion once per press and suppresses blur saving while deletion is pending", async () => {
    const wrapper = await mountField({
      confirmDelete: false,
      offerDeleteOnEmpty: true,
    });
    await wrapper.vm.startEditing("");
    const editor = wrapper.get("h2");
    editor.element.innerHTML = "<div><br></div>";
    await editor.trigger("keydown", {
      key: "Backspace",
    });
    await editor.trigger("keydown", {
      key: "Backspace",
      repeat: true,
    });
    await editor.trigger("focusout");
    expect(wrapper.emitted("delete")).toHaveLength(1);
    expect(wrapper.emitted("save")).toBeUndefined();
    // A cancelled delegated confirmation permits another deliberate request.
    await editor.trigger("keydown", {
      key: "Backspace",
    });
    expect(wrapper.emitted("delete")).toHaveLength(2);
    editor.element.textContent = "Retry";
    await editor.trigger("input");
    await editor.trigger("focusout");
    expect(wrapper.emitted("save")).toEqual([
      [
        "Retry",
      ],
    ]);
  });

  it("confirms deletion locally without saving the emptied field", async () => {
    const wrapper = await mountField({
      offerDeleteOnEmpty: true,
    });
    await wrapper.vm.startEditing("");
    await wrapper.get("h2").trigger("keydown", {
      key: "Backspace",
    });
    await nextTick();
    await wrapper.get("h2").trigger("focusout");
    const dialog = document.body.querySelector('[role="alertdialog"]');
    expect(dialog).not.toBeNull();
    const buttons = dialog?.querySelectorAll("button");
    buttons?.[buttons.length - 1]?.click();
    await nextTick();
    expect(wrapper.emitted("delete")).toHaveLength(1);
    expect(wrapper.emitted("save")).toBeUndefined();
  });

  it("does not focus or emit after unmounting a pending edit", async () => {
    const wrapper = await mountField();
    const pending = wrapper.vm.startEditing();
    wrapper.unmount();
    await pending;
    expect(wrapper.emitted("editStart")).toBeUndefined();
  });
});

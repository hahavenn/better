import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

const REQUIRED_PROPS = {
  cancelLabel: "Cancel",
  confirmActionLog: "entity.delete.confirm",
  confirmLabel: "Delete",
  modelValue: true,
  title: "Delete note?",
};

describe("UiConfirmDialog", () => {
  it("labels and describes an alert dialog", async () => {
    const wrapper = await mountSuspended(UiConfirmDialog, {
      props: {
        ...REQUIRED_PROPS,
        description: "This action cannot be undone.",
      },
    });
    await nextTick();
    const dialog = document.body.querySelector<HTMLElement>(".dialog");
    const title = document.body.querySelector("h2");
    const description = document.body.querySelector("p");

    expect(dialog?.getAttribute("role")).toBe("alertdialog");
    expect(dialog?.getAttribute("aria-labelledby")).toBe(title?.id);
    expect(dialog?.getAttribute("aria-describedby")).toBe(description?.id);
    expect(title?.textContent).toBe("Delete note?");
    expect(description?.textContent).toBe("This action cannot be undone.");
    wrapper.unmount();
  });

  it("closes and emits cancel from the cancel button", async () => {
    const wrapper = await mountSuspended(UiConfirmDialog, {
      props: REQUIRED_PROPS,
    });
    const cancelButton = [
      ...document.body.querySelectorAll("button"),
    ].find((button) => button.textContent?.trim() === "Cancel");

    cancelButton?.click();
    await nextTick();

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        false,
      ],
    ]);
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    wrapper.unmount();
  });

  it("emits confirm without closing the controlled dialog", async () => {
    const wrapper = await mountSuspended(UiConfirmDialog, {
      props: REQUIRED_PROPS,
    });
    const confirmButton = document.body.querySelector<HTMLButtonElement>(
      '[data-action-log="entity.delete.confirm"]',
    );

    confirmButton?.click();
    await nextTick();

    expect(
      wrapper
        .findAllComponents(UiButton)
        .find((button) => button.text() === "Delete")
        ?.props("palette"),
    ).toBe("green");
    expect(wrapper.emitted("confirm")).toHaveLength(1);
    expect(confirmButton?.dataset["actionLog"]).toBe("entity.delete.confirm");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();
  });

  it("uses the danger palette for destructive confirmation", async () => {
    const wrapper = await mountSuspended(UiConfirmDialog, {
      props: {
        ...REQUIRED_PROPS,
        type: "danger",
      },
    });
    const buttons = wrapper.findAllComponents(UiButton).filter((button) =>
      [
        "Cancel",
        "Delete",
      ].includes(button.text()),
    );

    expect(buttons[1]?.props("palette")).toBe("red");
    wrapper.unmount();
  });

  it("disables its actions and marks the dialog busy while loading", async () => {
    const wrapper = await mountSuspended(UiConfirmDialog, {
      props: {
        ...REQUIRED_PROPS,
        isLoading: true,
      },
    });
    const buttons = document.body.querySelectorAll("button");

    expect(
      document.body.querySelector(".dialog")?.getAttribute("aria-busy"),
    ).toBe("true");
    expect(buttons[0]?.hasAttribute("disabled")).toBe(true);
    expect(buttons[1]?.hasAttribute("disabled")).toBe(true);
    wrapper.unmount();
  });

  it("moves focus between action buttons with arrow keys", async () => {
    const wrapper = await mountSuspended(UiConfirmDialog, {
      props: REQUIRED_PROPS,
    });
    const cancelButton = [
      ...document.body.querySelectorAll("button"),
    ].find((button) => button.textContent?.trim() === "Cancel");
    const confirmButton = document.body.querySelector<HTMLButtonElement>(
      '[data-action-log="entity.delete.confirm"]',
    );

    cancelButton?.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "ArrowRight",
      }),
    );
    expect(document.activeElement).toBe(confirmButton);

    confirmButton?.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "ArrowLeft",
      }),
    );
    expect(document.activeElement).toBe(cancelButton);
    wrapper.unmount();
  });
  it("keeps semantic action palettes independent of the theme", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(UiConfirmDialog, {
      global: {
        provide: theme.provide,
      },
      props: REQUIRED_PROPS,
    });
    const buttons = wrapper.findAllComponents(UiButton).filter((button) =>
      [
        "Cancel",
        "Delete",
      ].includes(button.text()),
    );
    expect(buttons[0]?.props()).toMatchObject({
      palette: "neutral",
      noBackground: true,
      useThematicPalette: false,
    });
    expect(buttons[1]?.props()).toMatchObject({
      palette: "green",
      useThematicPalette: false,
    });
    await wrapper.setProps({
      type: "danger",
    });
    expect(buttons[1]?.props()).toMatchObject({
      palette: "red",
      useThematicPalette: false,
    });
    wrapper.unmount();
  });
});

/**
 * Tests for auth.
 *
 * @module-tag auth
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";

import { MAX_PASSWORD_LENGTH } from "~~/shared/constants/users.js";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import CurrentPasswordConfirmDialog from "~/components/user/CurrentPasswordConfirmDialog.vue";

const REQUIRED_PROPS = {
  confirmLabel: "Confirm",
  description: "Enter your current password",
  modelValue: true,
  title: "Confirm action",
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("CurrentPasswordConfirmDialog", () => {
  it("renders the reviewed summary and clears a submitted password while staying open", async () => {
    const wrapper = await mountSuspended(CurrentPasswordConfirmDialog, {
      attachTo: document.body,
      props: {
        ...REQUIRED_PROPS,
        clearOnConfirm: true,
      },
      slots: {
        summary: "Before → after",
      },
    });
    expect(document.body.textContent).toContain("Before → after");
    await wrapper.getComponent(UiInput).get("input").setValue("current-secret");
    document.body.querySelector("form")?.dispatchEvent(
      new Event("submit", {
        bubbles: true,
        cancelable: true,
      }),
    );
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("confirmed")).toEqual([
      [
        "current-secret",
      ],
    ]);
    expect(document.body.querySelector<HTMLInputElement>("input")?.value).toBe(
      "",
    );
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();
  });
  it("passes the entered password through without client validation", async () => {
    const wrapper = await mountSuspended(CurrentPasswordConfirmDialog, {
      attachTo: document.body,
      props: REQUIRED_PROPS,
    });
    const input = document.body.querySelector<HTMLInputElement>("input");
    if (!input) {
      throw new Error("Password input not found");
    }
    const password = "p".repeat(MAX_PASSWORD_LENGTH + 1);
    input.value = password;
    input.dispatchEvent(
      new Event("input", {
        bubbles: true,
      }),
    );
    document.body.querySelector("form")?.dispatchEvent(
      new Event("submit", {
        bubbles: true,
        cancelable: true,
      }),
    );
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("confirmed")).toEqual([
      [
        password,
      ],
    ]);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();
  });

  it("shows an external error, emits change and resets after closing", async () => {
    const wrapper = await mountSuspended(CurrentPasswordConfirmDialog, {
      attachTo: document.body,
      props: REQUIRED_PROPS,
    });
    const input = document.body.querySelector<HTMLInputElement>("input");
    if (!input) {
      throw new Error("Password input not found");
    }
    input.value = "rejected-password";
    input.dispatchEvent(
      new Event("input", {
        bubbles: true,
      }),
    );
    await wrapper.setProps({
      error: "Incorrect password",
    });
    await wrapper.vm.$nextTick();

    expect(
      document.body.querySelector('[role="alert"]')?.textContent,
    ).toContain("Incorrect password");
    expect(document.activeElement).toBe(input);
    expect(wrapper.emitted("change")).toHaveLength(1);

    await wrapper.setProps({
      modelValue: false,
    });
    await wrapper.setProps({
      modelValue: true,
    });

    expect(document.body.querySelector<HTMLInputElement>("input")?.value).toBe(
      "",
    );
    wrapper.unmount();
  });

  it("uses danger semantics and blocks actions while loading", async () => {
    const wrapper = await mountSuspended(CurrentPasswordConfirmDialog, {
      attachTo: document.body,
      props: {
        ...REQUIRED_PROPS,
        confirmActionLog: "space.delete.confirm",
        danger: true,
        isLoading: true,
      },
    });
    const buttons = wrapper
      .findAllComponents(UiButton)
      .filter((button) => button.attributes("aria-label") !== "Close dialog");

    expect(document.body.querySelector('[role="alertdialog"]')).not.toBeNull();
    expect(buttons[1]?.props("palette")).toBe("red");
    expect(buttons[1]?.attributes("data-action-log")).toBe(
      "space.delete.confirm",
    );
    expect(
      buttons.every((button) => button.attributes("disabled") !== undefined),
    ).toBe(true);
    wrapper.unmount();
  });
  it.each([
    false,
    true,
  ])("opts only danger confirmations out of the theme: %s", async (danger) => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(CurrentPasswordConfirmDialog, {
      attachTo: document.body,
      global: {
        provide: theme.provide,
      },
      props: {
        ...REQUIRED_PROPS,
        danger,
      },
    });
    const confirm = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.text() === REQUIRED_PROPS.confirmLabel);
    expect(confirm?.props("useThematicPalette")).toBe(!danger);
    expect(wrapper.getComponent(UiInput).props("useThematicPalette")).toBe(
      true,
    );
    if (danger) {
      expect(confirm?.props("palette")).toBe("red");
    }
    await wrapper.getComponent(UiInput).get("input").setValue("Draft password");
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(wrapper.getComponent(UiInput).get("input").element.value).toBe(
      "Draft password",
    );
    expect(confirm?.props("useThematicPalette")).toBe(!danger);
    wrapper.unmount();
  });
});

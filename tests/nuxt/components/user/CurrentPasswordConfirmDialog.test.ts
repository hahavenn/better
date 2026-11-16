/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";

import { MAX_PASSWORD_LENGTH } from "~~/shared/constants/users.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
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
    const buttons = wrapper.findAllComponents(UiButton);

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
});

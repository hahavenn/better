/**
 * Tests for auth.
 *
 * @module-tag auth
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import LoginPasswordConfirmDialog from "~/components/user/LoginPasswordConfirmDialog.vue";

describe("LoginPasswordConfirmDialog", () => {
  it("requires both credentials and disables browser autocomplete", async () => {
    const wrapper = await mountSuspended(LoginPasswordConfirmDialog, {
      attachTo: document.body,
      props: {
        modelValue: true,
      },
    });
    const inputs = document.body.querySelectorAll<HTMLInputElement>("input");

    expect(inputs).toHaveLength(2);
    expect(inputs[0]?.autocomplete).toBe("off");
    expect(inputs[1]?.autocomplete).toBe("off");
    document.body.querySelector("form")?.dispatchEvent(
      new Event("submit", {
        bubbles: true,
        cancelable: true,
      }),
    );
    await wrapper.vm.$nextTick();

    expect(document.body.querySelector('[role="alert"]')).not.toBeNull();
    expect(wrapper.emitted("confirmed")).toBeUndefined();
    wrapper.unmount();
  });

  it("emits valid credentials without closing before the request finishes", async () => {
    const wrapper = await mountSuspended(LoginPasswordConfirmDialog, {
      attachTo: document.body,
      props: {
        modelValue: true,
      },
    });
    const inputs = document.body.querySelectorAll<HTMLInputElement>("input");
    inputs[0]?.focus();
    inputs[0]?.setAttribute("value", "current-user");
    inputs[0]?.dispatchEvent(
      new Event("input", {
        bubbles: true,
      }),
    );
    if (inputs[0]) {
      inputs[0].value = "current-user";
      inputs[0].dispatchEvent(
        new Event("input", {
          bubbles: true,
        }),
      );
    }
    if (inputs[1]) {
      inputs[1].value = "current-password";
      inputs[1].dispatchEvent(
        new Event("input", {
          bubbles: true,
        }),
      );
    }
    document.body.querySelector("form")?.dispatchEvent(
      new Event("submit", {
        bubbles: true,
        cancelable: true,
      }),
    );
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("confirmed")).toEqual([
      [
        {
          password: "current-password",
          username: "current-user",
        },
      ],
    ]);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();
  });

  it("shows a server error, preserves the rejected password, and resets after closing", async () => {
    const wrapper = await mountSuspended(LoginPasswordConfirmDialog, {
      attachTo: document.body,
      props: {
        modelValue: true,
      },
    });
    const passwordInput =
      document.body.querySelectorAll<HTMLInputElement>("input")[1];
    if (passwordInput) {
      passwordInput.value = "rejected-password";
      passwordInput.dispatchEvent(
        new Event("input", {
          bubbles: true,
        }),
      );
    }
    await wrapper.setProps({
      error: "Invalid credentials",
    });
    await wrapper.vm.$nextTick();

    expect(
      document.body.querySelector('[role="alert"]')?.textContent,
    ).toContain("Invalid credentials");
    expect(passwordInput?.value).toBe("rejected-password");
    await wrapper.setProps({
      modelValue: false,
    });
    await wrapper.setProps({
      modelValue: true,
    });

    const values = Array.from(
      document.body.querySelectorAll<HTMLInputElement>("input"),
    ).map((input) => input.value);
    expect(values).toEqual([
      "",
      "",
    ]);
    wrapper.unmount();
  });
  it("keeps account deletion red and its credential fields thematic", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(LoginPasswordConfirmDialog, {
      attachTo: document.body,
      global: {
        provide: theme.provide,
      },
      props: {
        modelValue: true,
      },
    });
    expect(
      wrapper
        .findAllComponents(UiInput)
        .every((input) => input.props("useThematicPalette")),
    ).toBe(true);
    const remove = wrapper
      .findAllComponents(UiButton)
      .find(
        (button) =>
          button.attributes("data-action-log") === "user.account.delete",
      );
    expect(remove?.props()).toMatchObject({
      palette: "red",
      useThematicPalette: false,
    });
    wrapper.unmount();
  });
});

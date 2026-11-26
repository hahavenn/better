/**
 * Tests for auth.
 *
 * @module-tag auth
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import PasswordConfirmDialog from "~/components/user/PasswordConfirmDialog.vue";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));

vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));

describe("PasswordConfirmDialog", () => {
  beforeEach(() => requestMock.mockReset());

  it("verifies the password before emitting it", async () => {
    requestMock.mockResolvedValue({
      data: undefined,
      ok: true,
    });
    const wrapper = await mountSuspended(PasswordConfirmDialog, {
      attachTo: document.body,
      props: {
        modelValue: true,
      },
    });

    const input = document.body.querySelector<HTMLInputElement>(
      'input[autocomplete="current-password"]',
    );
    expect(input?.type).toBe("password");
    if (!input) {
      throw new Error("Password input not found");
    }
    input.value = "password";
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
    await vi.waitFor(() => expect(requestMock).toHaveBeenCalledTimes(1));
    await nextTick();

    expect(requestMock).toHaveBeenCalledWith(
      USERS_ENDPOINTS.ME.VERIFY_PASSWORD,
      {
        body: {
          password: "password",
        },
        method: "POST",
      },
      {
        onError: "silent",
      },
    );
    expect(wrapper.emitted("confirmed")).toEqual([
      [
        "password",
      ],
    ]);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      false,
    ]);
    wrapper.unmount();
  });

  it("shows a field error for an incorrect password", async () => {
    requestMock.mockResolvedValue({
      error: {
        code: 403,
        message: null,
      },
      ok: false,
    });
    const wrapper = await mountSuspended(PasswordConfirmDialog, {
      attachTo: document.body,
      props: {
        modelValue: true,
      },
    });
    const input = document.body.querySelector<HTMLInputElement>("input");
    if (!input) {
      throw new Error("Password input not found");
    }
    input.value = "wrong-password";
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
    await vi.waitFor(() => expect(requestMock).toHaveBeenCalledTimes(1));
    await nextTick();

    expect(document.body.querySelector('[role="alert"]')).not.toBeNull();
    expect(wrapper.emitted("confirmed")).toBeUndefined();
    wrapper.unmount();
  });

  it("validates an empty password without a request", async () => {
    const wrapper = await mountSuspended(PasswordConfirmDialog, {
      attachTo: document.body,
      props: {
        modelValue: true,
      },
    });
    document.body.querySelector("form")?.dispatchEvent(
      new Event("submit", {
        bubbles: true,
        cancelable: true,
      }),
    );
    await nextTick();
    expect(requestMock).not.toHaveBeenCalled();
    expect(document.body.querySelector('[role="alert"]')).not.toBeNull();
    wrapper.unmount();
  });
  it("keeps verification fields and Continue thematic", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(PasswordConfirmDialog, {
      attachTo: document.body,
      global: {
        provide: theme.provide,
      },
      props: {
        modelValue: true,
      },
    });
    expect(wrapper.getComponent(UiInput).props("useThematicPalette")).toBe(
      true,
    );
    const continueButton = wrapper
      .findAllComponents(UiButton)
      .find(
        (button) =>
          button.attributes("data-action-log") === "user.password.verify",
      );
    expect(continueButton?.props()).toMatchObject({
      palette: "forest",
      useThematicPalette: true,
    });
    expect(requestMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
  it("does not show an error for cancelled verification", async () => {
    requestMock.mockResolvedValue({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
    const wrapper = await mountSuspended(PasswordConfirmDialog, {
      attachTo: document.body,
      props: {
        modelValue: true,
      },
    });
    const input = document.body.querySelector<HTMLInputElement>(
      'input[autocomplete="current-password"]',
    );
    if (!input) {
      throw new Error("Password input missing");
    }
    input.value = "password";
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
    await vi.waitFor(() => expect(requestMock).toHaveBeenCalledOnce());
    await nextTick();
    expect(document.body.querySelector('[role="alert"]')).toBeNull();
    expect(wrapper.emitted("confirmed")).toBeUndefined();
    wrapper.unmount();
  });
});

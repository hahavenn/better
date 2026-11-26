/**
 * Tests for settings.
 *
 * @module-tag settings
 */

import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import PasswordForm from "~/components/settings/account/PasswordForm.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

const { fetchSessionMock, requestMock, showMock } = vi.hoisted(() => ({
  fetchSessionMock: vi.fn(),
  requestMock: vi.fn(),
  showMock: vi.fn(),
}));

mockNuxtImport("useUserSession", () => () => ({
  clear: vi.fn(),
  fetch: fetchSessionMock,
  loggedIn: {
    __v_isRef: true,
    value: true,
  },
  ready: {
    __v_isRef: true,
    value: true,
  },
  session: {
    __v_isRef: true,
    value: {},
  },
  user: {
    __v_isRef: true,
    value: {
      id: "user-id",
      username: "current_user",
    },
  },
}));
vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));
vi.mock("~/composables/useToast.ts", () => ({
  default: () => ({
    show: showMock,
  }),
}));

describe("PasswordForm", () => {
  beforeEach(() => {
    fetchSessionMock.mockReset().mockResolvedValue(undefined);
    requestMock.mockReset();
    showMock.mockReset();
  });

  it("shows one permanent warning about changing the password", async () => {
    const wrapper = await mountSuspended(PasswordForm);
    const alerts = wrapper.findAllComponents(UiAlert);

    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.props("type")).toBe("warning");
    expect(alerts[0]?.text()).toContain("other active sessions");
  });

  it("renders password-manager-compatible fields", async () => {
    const wrapper = await mountSuspended(PasswordForm);
    const inputs = wrapper.findAll("input");
    expect(inputs.map((input) => input.attributes("autocomplete"))).toEqual([
      "username",
      "current-password",
      "new-password",
      "new-password",
    ]);
    expect(inputs[0]?.attributes()).toHaveProperty("readonly");
    expect(
      inputs.slice(1).every((input) => input.attributes("type") === "password"),
    ).toBe(true);
  });

  it("validates confirmation and password reuse locally", async () => {
    const wrapper = await mountSuspended(PasswordForm);
    const inputs = wrapper.findAll("input");
    await inputs[1]?.setValue("same-password");
    await inputs[2]?.setValue("same-password");
    await inputs[3]?.setValue("different-password");
    await wrapper.get("form").trigger("submit");
    expect(requestMock).not.toHaveBeenCalled();
    const form = wrapper.get("form");
    const error = form.get('[role="alert"]');
    expect(error.classes()).toContain("form_error");
    expect(form.element.lastElementChild).toBe(error.element);
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(1);
    expect(wrapper.find(".ui_input .error").exists()).toBe(false);
    expect(inputs[2]?.attributes("aria-invalid")).toBe("true");
    expect(inputs[3]?.attributes("aria-invalid")).toBe("true");
  });

  it("updates the password, refreshes session and clears secrets", {
    tags: [
      "auth",
    ],
  }, async () => {
    requestMock.mockResolvedValue({
      data: {
        id: "user-id",
        username: "current_user",
      },
      ok: true,
    });
    const wrapper = await mountSuspended(PasswordForm);
    const inputs = wrapper.findAll("input");
    await inputs[1]?.setValue("current-password");
    await inputs[2]?.setValue("new-password");
    await inputs[3]?.setValue("new-password");
    await wrapper.get("form").trigger("submit");
    await vi.waitFor(() => expect(fetchSessionMock).toHaveBeenCalledTimes(1));
    await nextTick();

    expect(requestMock).toHaveBeenCalledWith(
      USERS_ENDPOINTS.ME.PASSWORD,
      {
        body: {
          currentPassword: "current-password",
          password: "new-password",
        },
        method: "PATCH",
      },
      {
        onError: "silent",
      },
    );
    expect(inputs.slice(1).map((input) => input.element.value)).toEqual([
      "",
      "",
      "",
    ]);
    expect(showMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "success",
      }),
    );
  });
  it("keeps Save green while the form fields remain thematic", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(PasswordForm, {
      global: {
        provide: theme.provide,
      },
    });
    const save = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.attributes("type") === "submit");
    expect(save?.props()).toMatchObject({
      palette: "green",
      useThematicPalette: false,
    });
    expect(
      wrapper
        .findAllComponents(UiInput)
        .every((input) => input.props("useThematicPalette")),
    ).toBe(true);
    theme.palette.value = "red";
    await wrapper.vm.$nextTick();
    expect(save?.props()).toMatchObject({
      palette: "green",
      useThematicPalette: false,
    });
    expect(requestMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
  it("does not show an error for an aborted request", {
    tags: [
      "auth",
    ],
  }, async () => {
    requestMock.mockResolvedValue({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
    const wrapper = await mountSuspended(PasswordForm);
    const inputs = wrapper.findAll("input");
    await inputs[1]?.setValue("old-password");
    await inputs[2]?.setValue("new-password");
    await inputs[3]?.setValue("new-password");
    await wrapper.get("form").trigger("submit");
    await vi.waitFor(() => expect(requestMock).toHaveBeenCalledOnce());
    await Promise.resolve();
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(showMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

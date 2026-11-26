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

import UsernameForm from "~/components/settings/account/UsernameForm.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import PasswordConfirmDialog from "~/components/user/PasswordConfirmDialog.vue";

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

describe("UsernameForm", () => {
  beforeEach(() => {
    fetchSessionMock.mockReset().mockResolvedValue(undefined);
    requestMock.mockReset();
    showMock.mockReset();
  });

  it("shows one permanent warning about changing the username", async () => {
    const wrapper = await mountSuspended(UsernameForm);
    const alerts = wrapper.findAllComponents(UiAlert);

    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.props("type")).toBe("warning");
    expect(alerts[0]?.text()).toContain("previous username");
  });

  it("opens password confirmation only for matching valid values", async () => {
    const wrapper = await mountSuspended(UsernameForm);
    const inputs = wrapper.findAll("input");
    await inputs[0]?.setValue("new_user");
    await inputs[1]?.setValue("different");
    await wrapper.get("form").trigger("submit");
    expect(
      wrapper.getComponent(PasswordConfirmDialog).props("modelValue"),
    ).toBe(false);
    expect(wrapper.find('[role="alert"]').exists()).toBe(true);

    await inputs[1]?.setValue("new_user");
    await wrapper.get("form").trigger("submit");
    expect(
      wrapper.getComponent(PasswordConfirmDialog).props("modelValue"),
    ).toBe(true);
  });

  it("updates the username after password confirmation", {
    tags: [
      "auth",
    ],
  }, async () => {
    requestMock.mockResolvedValue({
      data: {
        id: "user-id",
        username: "new_user",
      },
      ok: true,
    });
    const wrapper = await mountSuspended(UsernameForm);
    const inputs = wrapper.findAll("input");
    await inputs[0]?.setValue("new_user");
    await inputs[1]?.setValue("new_user");
    await wrapper
      .getComponent(PasswordConfirmDialog)
      .vm.$emit("confirmed", "password");
    await vi.waitFor(() => expect(fetchSessionMock).toHaveBeenCalledTimes(1));
    await nextTick();

    expect(requestMock).toHaveBeenCalledWith(
      USERS_ENDPOINTS.ME.USERNAME,
      {
        body: {
          password: "password",
          username: "new_user",
        },
        method: "PATCH",
      },
      {
        onError: "silent",
      },
    );
    expect(inputs[0]?.element.value).toBe("");
    expect(showMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "success",
      }),
    );
  });

  it("shows a username conflict below the whole form", async () => {
    requestMock.mockResolvedValue({
      error: {
        code: 409,
        message: null,
      },
      ok: false,
    });
    const wrapper = await mountSuspended(UsernameForm);
    await wrapper.findAll("input")[0]?.setValue("new_user");
    await wrapper
      .getComponent(PasswordConfirmDialog)
      .vm.$emit("confirmed", "password");
    await vi.waitFor(() => expect(requestMock).toHaveBeenCalledTimes(1));
    await nextTick();
    const form = wrapper.get("form");
    const error = form.get('[role="alert"]');
    expect(error.classes()).toContain("form_error");
    expect(form.element.lastElementChild).toBe(error.element);
    expect(wrapper.find(".ui_input .error").exists()).toBe(false);
    expect(wrapper.findAll("input")[0]?.attributes("aria-invalid")).toBe(
      "true",
    );
    expect(fetchSessionMock).not.toHaveBeenCalled();
  });
  it("keeps Save green while the form fields remain thematic", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(UsernameForm, {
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
    const wrapper = await mountSuspended(UsernameForm);
    const inputs = wrapper.findAll("input");
    await inputs[0]?.setValue("new_user");
    await inputs[1]?.setValue("new_user");
    wrapper
      .getComponent(PasswordConfirmDialog)
      .vm.$emit("confirmed", "password");
    await vi.waitFor(() => expect(requestMock).toHaveBeenCalledOnce());
    await Promise.resolve();
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(showMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

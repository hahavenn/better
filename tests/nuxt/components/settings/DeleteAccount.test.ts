/**
 * Tests for settings.
 *
 * @module-tag settings
 */

import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import DeleteAccount from "~/components/settings/account/DeleteAccount.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import LoginPasswordConfirmDialog from "~/components/user/LoginPasswordConfirmDialog.vue";

const {
  clearSessionMock,
  fetchSessionMock,
  navigateToMock,
  requestMock,
  resetSpacesMock,
  showMock,
} = vi.hoisted(() => ({
  clearSessionMock: vi.fn(),
  fetchSessionMock: vi.fn(),
  navigateToMock: vi.fn(),
  requestMock: vi.fn(),
  resetSpacesMock: vi.fn(),
  showMock: vi.fn(),
}));

mockNuxtImport("navigateTo", () => navigateToMock);
mockNuxtImport("useLocaleRoute", () => () => (route: unknown) => route);
mockNuxtImport("useUserSession", () => () => ({
  clear: clearSessionMock,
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
}));
vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));
vi.mock("~/composables/useToast.ts", () => ({
  default: () => ({
    show: showMock,
  }),
}));
vi.mock("~/stores/spaces/index.js", () => ({
  default: () => ({
    reset: resetSpacesMock,
  }),
}));

describe("DeleteAccount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearSessionMock.mockResolvedValue(undefined);
    navigateToMock.mockResolvedValue(undefined);
  });

  it("shows an irreversible-action warning and two confirmation steps", async () => {
    const wrapper = await mountSuspended(DeleteAccount);

    expect(wrapper.getComponent(UiAlert).props("type")).toBe("warning");
    expect(wrapper.getComponent(UiAlert).text()).toContain("cannot be undone");
    const requestButton = wrapper.get(
      '[data-action-log="user.account.delete.request"]',
    );
    await requestButton.trigger("click");
    expect(wrapper.getComponent(UiConfirmDialog).props("modelValue")).toBe(
      true,
    );

    wrapper.getComponent(UiConfirmDialog).vm.$emit("confirm");
    await wrapper.vm.$nextTick();
    expect(wrapper.getComponent(UiConfirmDialog).props("modelValue")).toBe(
      false,
    );
    expect(
      wrapper.getComponent(LoginPasswordConfirmDialog).props("modelValue"),
    ).toBe(true);
    expect(requestMock).not.toHaveBeenCalled();
  });

  it("deletes the account, clears local state, shows a toast and navigates", {
    tags: [
      "auth",
    ],
  }, async () => {
    requestMock.mockResolvedValue({
      data: undefined,
      ok: true,
    });
    const wrapper = await mountSuspended(DeleteAccount);
    const credentials = {
      password: "current-password",
      username: "current-user",
    };

    wrapper
      .getComponent(LoginPasswordConfirmDialog)
      .vm.$emit("confirmed", credentials);
    await vi.waitFor(() => expect(navigateToMock).toHaveBeenCalledTimes(1));

    expect(requestMock).toHaveBeenCalledWith(
      USERS_ENDPOINTS.ME.DELETE,
      {
        body: credentials,
        method: "DELETE",
      },
      {
        onError: "silent",
      },
    );
    expect(clearSessionMock).toHaveBeenCalledTimes(1);
    expect(resetSpacesMock).toHaveBeenCalledTimes(1);
    expect(showMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "success",
      }),
    );
  });

  it("keeps the credentials dialog open after rejected credentials", async () => {
    requestMock.mockResolvedValue({
      error: {
        code: 403,
        message: null,
      },
      ok: false,
    });
    const wrapper = await mountSuspended(DeleteAccount);
    await wrapper
      .get('[data-action-log="user.account.delete.request"]')
      .trigger("click");
    wrapper.getComponent(UiConfirmDialog).vm.$emit("confirm");
    await wrapper.vm.$nextTick();
    const dialog = wrapper.getComponent(LoginPasswordConfirmDialog);

    dialog.vm.$emit("confirmed", {
      password: "wrong-password",
      username: "current-user",
    });
    await vi.waitFor(() =>
      expect(
        wrapper.getComponent(LoginPasswordConfirmDialog).props("error"),
      ).not.toBeNull(),
    );

    const updatedDialog = wrapper.getComponent(LoginPasswordConfirmDialog);
    expect(updatedDialog.props("modelValue")).toBe(true);
    expect(updatedDialog.props("error")).toContain("incorrect");
    expect(
      document.body.querySelector<HTMLInputElement>('input[type="password"]')
        ?.value,
    ).toBe("");
    expect(clearSessionMock).not.toHaveBeenCalled();
    expect(navigateToMock).not.toHaveBeenCalled();
  });
  it("keeps the account deletion entry fixed red under another theme", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(DeleteAccount, {
      global: {
        provide: theme.provide,
      },
    });
    const button = wrapper.getComponent(UiButton);
    expect(button.props()).toMatchObject({
      palette: "red",
      useThematicPalette: false,
    });
    await button.trigger("click");
    expect(wrapper.getComponent(UiConfirmDialog).props()).toMatchObject({
      modelValue: true,
      type: "danger",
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
    const wrapper = await mountSuspended(DeleteAccount);
    wrapper.getComponent(LoginPasswordConfirmDialog).vm.$emit("confirmed", {
      username: "current_user",
      password: "password",
    });
    await vi.waitFor(() => expect(requestMock).toHaveBeenCalledOnce());
    await Promise.resolve();
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(showMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

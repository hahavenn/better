/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SETTINGS_SECTIONS from "~/constants/settings/sections";
import { DEFAULT_USER_SETTINGS } from "~~/shared/constants/users.js";

import DeleteAccount from "~/components/settings/account/DeleteAccount.vue";
import PasswordForm from "~/components/settings/account/PasswordForm.vue";
import UsernameForm from "~/components/settings/account/UsernameForm.vue";
import AnimationsSettings from "~/components/settings/application/AnimationsSettings.vue";
import ThemePaletteSettings from "~/components/settings/application/ThemePaletteSettings.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";
import AccountSettingsPage from "~/pages/settings/account.vue";
import ApplicationSettingsPage from "~/pages/settings/application.vue";
import NotificationsSettingsPage from "~/pages/settings/notifications.vue";

const { clearSessionMock, fetchSessionMock, requestMock, showMock } =
  vi.hoisted(() => ({
    clearSessionMock: vi.fn(),
    fetchSessionMock: vi.fn(),
    requestMock: vi.fn(),
    showMock: vi.fn(),
  }));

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

enableAutoUnmount(afterEach);

describe("settings section pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requestMock.mockResolvedValue({
      data: {
        ...DEFAULT_USER_SETTINGS,
        acknowledgedSpaceTutorials: [],
        animationsDisabled: true,
        infoToastsEnabled: true,
        successToastsEnabled: true,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
      },
      ok: true,
    });
  });

  it("renders account forms and deletion section separated by dividers", async () => {
    const wrapper = await mountSuspended(AccountSettingsPage);
    expect(wrapper.findComponent(UiSubsections).exists()).toBe(true);

    expect(wrapper.findComponent(UsernameForm).exists()).toBe(true);
    expect(wrapper.findComponent(PasswordForm).exists()).toBe(true);
    expect(wrapper.findComponent(DeleteAccount).exists()).toBe(true);
    expect(wrapper.findAllComponents(UiDivider)).toHaveLength(2);
    expect(
      wrapper
        .findAll(".settings_subsection")
        .map((subsection) => subsection.attributes("id")),
    ).toEqual(
      Object.values(SETTINGS_SECTIONS.account.subsections).map(
        (subsection) => subsection.id,
      ),
    );
  });

  it("renders and saves the application motion setting", async () => {
    const wrapper = await mountSuspended(ApplicationSettingsPage);
    const checkbox = wrapper
      .getComponent(AnimationsSettings)
      .getComponent(UiCheckbox);

    expect(wrapper.findComponent(AnimationsSettings).exists()).toBe(true);
    expect(wrapper.findComponent(ThemePaletteSettings).exists()).toBe(true);
    expect(
      wrapper
        .findAll(".settings_subsection")
        .map((section) => section.attributes("id")),
    ).toEqual([
      "animations",
      "date-time",
      "theme-color",
      "uploads",
    ]);
    expect(wrapper.get(".settings_subsection").attributes("id")).toBe(
      SETTINGS_SECTIONS.application.subsections.animations.id,
    );
    expect(checkbox.props("label")).toBe(
      "Disable animations on the site (transitions and smooth scrolling will be disabled; loading indicators will remain visible but static)",
    );
    expect(checkbox.props("modelValue")).toBe(false);

    await checkbox.get("button").trigger("click");
    await flushPromises();

    expect(requestMock).toHaveBeenCalledWith("/api/users/me/settings", {
      body: {
        animationsDisabled: true,
      },
      method: "PATCH",
    });
    expect(checkbox.props("modelValue")).toBe(true);
  });

  it("renders and saves the notification settings", async () => {
    requestMock
      .mockResolvedValueOnce({
        data: {
          ...DEFAULT_USER_SETTINGS,
          acknowledgedSpaceTutorials: [],
          animationsDisabled: false,
          infoToastsEnabled: true,
          successToastsEnabled: false,
          themePalette: "neutral",
          uploadsAutoExpandEnabled: true,
        },
        ok: true,
      })
      .mockResolvedValueOnce({
        data: {
          ...DEFAULT_USER_SETTINGS,
          acknowledgedSpaceTutorials: [],
          animationsDisabled: false,
          infoToastsEnabled: false,
          successToastsEnabled: false,
          themePalette: "neutral",
          uploadsAutoExpandEnabled: true,
        },
        ok: true,
      });
    const wrapper = await mountSuspended(NotificationsSettingsPage);
    const checkboxes = wrapper.findAllComponents(UiCheckbox);

    expect(wrapper.getComponent(UiAlert).text()).toBe(
      "Warnings and error messages are always shown.",
    );
    expect(wrapper.get(".settings_subsection").attributes("id")).toBe(
      SETTINGS_SECTIONS.notifications.subsections.toasts.id,
    );
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]?.props("label")).toBe(
      "Show notifications about successful operations (for example, after creating or deleting a space or changing settings)",
    );
    expect(checkboxes[1]?.props("label")).toBe(
      "Show informational notifications (for example, about the application state and background events)",
    );

    await checkboxes[0]?.get("button").trigger("click");
    await flushPromises();
    await checkboxes[1]?.get("button").trigger("click");
    await flushPromises();

    expect(requestMock).toHaveBeenNthCalledWith(1, "/api/users/me/settings", {
      body: {
        successToastsEnabled: false,
      },
      method: "PATCH",
    });
    expect(requestMock).toHaveBeenNthCalledWith(2, "/api/users/me/settings", {
      body: {
        infoToastsEnabled: false,
      },
      method: "PATCH",
    });
  });
});

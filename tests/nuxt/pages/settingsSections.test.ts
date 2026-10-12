import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";

import DeleteAccount from "~/components/settings/account/DeleteAccount.vue";
import PasswordForm from "~/components/settings/account/PasswordForm.vue";
import UsernameForm from "~/components/settings/account/UsernameForm.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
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

describe("settings section pages", () => {
  it("renders account forms and deletion section separated by dividers", async () => {
    const wrapper = await mountSuspended(AccountSettingsPage);

    expect(wrapper.findComponent(UsernameForm).exists()).toBe(true);
    expect(wrapper.findComponent(PasswordForm).exists()).toBe(true);
    expect(wrapper.findComponent(DeleteAccount).exists()).toBe(true);
    expect(wrapper.findAllComponents(UiDivider)).toHaveLength(2);
  });

  it("renders the application placeholder", async () => {
    const wrapper = await mountSuspended(ApplicationSettingsPage);

    expect(wrapper.text()).toBe("Application");
  });

  it("renders the notifications placeholder", async () => {
    const wrapper = await mountSuspended(NotificationsSettingsPage);

    expect(wrapper.text()).toBe("Notifications");
  });
});

/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import UiSwitcherSlash from "~/components/ui/Switcher/Slash/UiSwitcherSlash.vue";
import Authorization from "~/components/user/auth/Authorization.vue";
import Registration from "~/components/user/auth/Registration.vue";
import AuthPage from "~/pages/auth/index.vue";

const { logoutMock, user } = vi.hoisted(() => ({
  logoutMock: vi.fn(),
  user: {
    __v_isRef: true,
    value: null as {
      id: string;
    } | null,
  },
}));

mockNuxtImport("useUserSession", () => () => ({
  user,
}));
vi.mock("~/utils/user/logout", () => ({
  default: logoutMock,
}));

describe("auth page", () => {
  beforeEach(() => {
    logoutMock.mockReset().mockResolvedValue(undefined);
    user.value = null;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows authorization first and switches to registration", async () => {
    const warnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    const wrapper = await mountSuspended(AuthPage);
    const switcher = wrapper.findComponent(UiSwitcherSlash);
    const registration = switcher
      .props("options")
      .find((option: { value: string }) => option.value === "registration");

    expect(wrapper.findComponent(Authorization).exists()).toBe(true);

    switcher.vm.$emit("update:modelValue", registration);
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent(Registration).exists()).toBe(true);
    expect(wrapper.findComponent(Authorization).exists()).toBe(false);
    expect(warnSpy.mock.calls.flat().join(" ")).not.toContain("auth.log_in");
  });

  it("offers logout only to an authenticated user", async () => {
    user.value = {
      id: "user-id",
    };
    const wrapper = await mountSuspended(AuthPage);
    const options = wrapper.findComponent(UiSwitcherSlash).props("options");

    expect(options.map((option: { value: string }) => option.value)).toContain(
      "logout",
    );
  });

  it("logs out once and disables the switcher during redirect", async () => {
    user.value = {
      id: "user-id",
    };
    logoutMock.mockReturnValue(new Promise(() => undefined));
    const wrapper = await mountSuspended(AuthPage);
    const switcher = wrapper.findComponent(UiSwitcherSlash);
    const logoutOption = switcher
      .props("options")
      .find((option: { value: string }) => option.value === "logout");

    switcher.vm.$emit("update:modelValue", logoutOption);
    await flushPromises();
    switcher.vm.$emit("update:modelValue", logoutOption);
    await flushPromises();

    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(switcher.props("disabled")).toBe(true);
  });
});

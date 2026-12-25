/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import Registration from "~/components/user/auth/Registration.vue";

const { fetchUserSessionMock, redirectAfterAuthMock, safeFetchMock } =
  vi.hoisted(() => ({
    fetchUserSessionMock: vi.fn(),
    redirectAfterAuthMock: vi.fn(),
    safeFetchMock: vi.fn(),
  }));

mockNuxtImport("useUserSession", () => () => ({
  fetch: fetchUserSessionMock,
}));

vi.mock("~/utils/fetch/safeFetch.js", async () => {
  const { ERROR_REPORT_SETTINGS_ENDPOINT } = await import(
    "~~/shared/constants/errorReports.js"
  );
  return {
    // Keep the application's mount-time preference read separate from auth.
    default: (url: string, ...args: unknown[]) =>
      url === ERROR_REPORT_SETTINGS_ENDPOINT
        ? Promise.resolve({
            ok: true,
            data: {
              enabled: false,
            },
          })
        : safeFetchMock(url, ...args),
  };
});

vi.mock("~/composables/useAuthRedirect.js", () => ({
  default: () => ({
    redirectAfterAuth: redirectAfterAuthMock,
  }),
}));

describe("Registration", () => {
  beforeEach(() => {
    fetchUserSessionMock.mockReset().mockResolvedValue(undefined);
    redirectAfterAuthMock.mockReset().mockResolvedValue(undefined);
    safeFetchMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders registration credentials with browser autofill metadata", async () => {
    const wrapper = await mountSuspended(Registration);
    const inputs = wrapper.findAll("input");

    expect(inputs).toHaveLength(3);
    expect(inputs.map((input) => input.attributes("autocomplete"))).toEqual([
      "username",
      "new-password",
      "new-password",
    ]);
    expect(inputs.slice(1).map((input) => input.attributes("type"))).toEqual([
      "password",
      "password",
    ]);
  });

  it("toggles password fields independently", async () => {
    const wrapper = await mountSuspended(Registration);
    const iconButtons = wrapper.findAll(".input_wrp button");
    const inputs = wrapper.findAll("input");

    await iconButtons[0]?.trigger("click");
    expect(inputs[1]?.attributes("type")).toBe("text");
    expect(inputs[2]?.attributes("type")).toBe("password");

    await iconButtons[1]?.trigger("click");
    expect(inputs[2]?.attributes("type")).toBe("text");
  });

  it("requires password confirmation before requesting registration", async () => {
    const warnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    const wrapper = await mountSuspended(Registration, {
      attachTo: document.body,
    });
    const [usernameInput, passwordInput] = wrapper.findAll("input");
    await usernameInput?.setValue("user_name");
    await passwordInput?.setValue("password");

    await wrapper.vm.submit();

    expect(safeFetchMock).not.toHaveBeenCalled();
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(1);
    expect(document.activeElement).toBe(wrapper.findAll("input")[2]?.element);
    expect(warnSpy.mock.calls.flat().join(" ")).not.toContain(
      "auth.validation.password_confirmation.required",
    );
    wrapper.unmount();
  });

  it("rejects a mismatched password confirmation", async () => {
    const wrapper = await mountSuspended(Registration);
    const [usernameInput, passwordInput, confirmInput] =
      wrapper.findAll("input");
    await usernameInput?.setValue("user_name");
    await passwordInput?.setValue("password");
    await confirmInput?.setValue("different");

    await wrapper.vm.submit();

    expect(safeFetchMock).not.toHaveBeenCalled();
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(1);
  });

  it("registers, refreshes the session and returns through auth navigation", async () => {
    safeFetchMock.mockResolvedValue({
      data: {},
      ok: true,
    });
    const wrapper = await mountSuspended(Registration);
    const [usernameInput, passwordInput, confirmInput] =
      wrapper.findAll("input");
    await usernameInput?.setValue("user_name");
    await passwordInput?.setValue("password");
    await confirmInput?.setValue("password");

    await wrapper.vm.submit();

    expect(safeFetchMock).toHaveBeenCalledWith(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: {
        password: "password",
        username: "user_name",
      },
      method: "POST",
    });
    expect(fetchUserSessionMock).toHaveBeenCalledTimes(1);
    expect(redirectAfterAuthMock).toHaveBeenCalledOnce();
    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(true);
  });

  it("reports a failed registration and resets loading", async () => {
    safeFetchMock.mockResolvedValue({
      error: {
        code: 409,
        message: null,
      },
      ok: false,
    });
    const wrapper = await mountSuspended(Registration, {
      props: {
        modelValue: null,
      },
    });
    const [usernameInput, passwordInput, confirmInput] =
      wrapper.findAll("input");
    await usernameInput?.setValue("user_name");
    await passwordInput?.setValue("password");
    await confirmInput?.setValue("password");

    await wrapper.vm.submit();

    expect(wrapper.emitted("update:modelValue")?.at(-1)?.[0]).toEqual(
      expect.any(String),
    );
    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(false);
  });
  it("silently releases a cancelled registration", async () => {
    safeFetchMock.mockResolvedValue({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
    const wrapper = await mountSuspended(Registration, {
      props: {
        modelValue: null,
      },
    });
    const [username, password, confirmation] = wrapper.findAll("input");
    await username?.setValue("user_name");
    await password?.setValue("password");
    await confirmation?.setValue("password");
    await wrapper.vm.submit();
    expect(
      wrapper.emitted("update:modelValue")?.some((event) => event[0]),
    ).toBeFalsy();
    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(false);
    expect(fetchUserSessionMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import Authorization from "~/components/user/auth/Authorization.vue";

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

describe("Authorization", () => {
  beforeEach(() => {
    fetchUserSessionMock.mockReset().mockResolvedValue(undefined);
    redirectAfterAuthMock.mockReset().mockResolvedValue(undefined);
    safeFetchMock.mockReset();
  });

  it("renders username and password controls for a login form", async () => {
    const wrapper = await mountSuspended(Authorization);
    const inputs = wrapper.findAll("input");

    expect(inputs).toHaveLength(2);
    expect(inputs[0]?.attributes("autocomplete")).toBe("username");
    expect(inputs[1]?.attributes("autocomplete")).toBe("current-password");
    expect(inputs[1]?.attributes("type")).toBe("password");
    expect(wrapper.getComponent(UiButton).props("type")).toBe("submit");
  });

  it("toggles password visibility", async () => {
    const wrapper = await mountSuspended(Authorization);
    const passwordInput = wrapper.findAll("input")[1];

    await wrapper.get(".input_wrp button").trigger("click");
    expect(passwordInput?.attributes("type")).toBe("text");
    expect(wrapper.get(".input_wrp button").attributes("aria-pressed")).toBe(
      "true",
    );
  });

  it("validates credentials before requesting login", async () => {
    const wrapper = await mountSuspended(Authorization, {
      attachTo: document.body,
    });

    await wrapper.vm.submit();

    expect(safeFetchMock).not.toHaveBeenCalled();
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(2);
    expect(document.activeElement).toBe(wrapper.findAll("input")[0]?.element);
    wrapper.unmount();
  });

  it("logs in, refreshes the session and returns through auth navigation", async () => {
    safeFetchMock.mockResolvedValue({
      data: {},
      ok: true,
    });
    const wrapper = await mountSuspended(Authorization);
    const [usernameInput, passwordInput] = wrapper.findAll("input");

    await usernameInput?.setValue("user_name");
    await passwordInput?.setValue("password");
    await wrapper.vm.submit();

    expect(safeFetchMock).toHaveBeenCalledWith(USERS_ENDPOINTS.AUTH.LOG_IN, {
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

  it("reports a failed login and allows another submit", async () => {
    safeFetchMock.mockResolvedValue({
      error: {
        code: 401,
        message: null,
      },
      ok: false,
    });
    const wrapper = await mountSuspended(Authorization, {
      props: {
        modelValue: null,
      },
    });
    const [usernameInput, passwordInput] = wrapper.findAll("input");

    await usernameInput?.setValue("user_name");
    await passwordInput?.setValue("password");
    await wrapper.vm.submit();

    expect(wrapper.emitted("update:modelValue")?.at(-1)?.[0]).toEqual(
      expect.any(String),
    );
    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(false);

    await wrapper.vm.submit();
    expect(safeFetchMock).toHaveBeenCalledTimes(2);
  });

  it("blocks repeated submits while a request is pending", async () => {
    let resolveRequest: ((value: unknown) => void) | undefined;
    safeFetchMock.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );
    const wrapper = await mountSuspended(Authorization);
    const [usernameInput, passwordInput] = wrapper.findAll("input");
    await usernameInput?.setValue("user_name");
    await passwordInput?.setValue("password");

    const firstSubmit = wrapper.vm.submit();
    await wrapper.vm.submit();
    expect(safeFetchMock).toHaveBeenCalledTimes(1);

    resolveRequest?.({
      error: {
        code: 500,
        message: null,
      },
      ok: false,
    });
    await firstSubmit;
  });
  it("silently releases a cancelled login", async () => {
    safeFetchMock.mockResolvedValue({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
    const wrapper = await mountSuspended(Authorization, {
      props: {
        modelValue: null,
      },
    });
    const [username, password] = wrapper.findAll("input");
    await username?.setValue("user_name");
    await password?.setValue("password");
    await wrapper.vm.submit();
    expect(
      wrapper.emitted("update:modelValue")?.some((event) => event[0]),
    ).toBeFalsy();
    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(false);
    expect(fetchUserSessionMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

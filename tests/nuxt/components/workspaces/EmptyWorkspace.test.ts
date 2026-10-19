import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import UiButton from "~/components/ui/Button/UiButton.vue";
import EmptyWorkspace from "~/components/workspaces/EmptyWorkspace.vue";

const { getAuthLocationMock, navigateToMock, user } = vi.hoisted(() => ({
  getAuthLocationMock: vi.fn(),
  navigateToMock: vi.fn(),
  user: {
    value: null as {
      id: string;
    } | null,
  },
}));

mockNuxtImport("navigateTo", () => navigateToMock);
mockNuxtImport("useUserSession", () => () => ({
  user,
}));

vi.mock("~/composables/useAuthRedirect.js", () => ({
  default: () => ({
    getAuthLocation: getAuthLocationMock,
  }),
}));

describe("EmptyWorkspace", () => {
  beforeEach(() => {
    user.value = null;
    getAuthLocationMock.mockReset().mockReturnValue({
      path: "/en/auth",
      query: {
        backUrl: "/en/",
      },
    });
    navigateToMock.mockReset().mockResolvedValue(undefined);
  });

  it("emits create for an authenticated user", async () => {
    user.value = {
      id: "user-id",
    };
    const wrapper = await mountSuspended(EmptyWorkspace);

    await wrapper.get("button").trigger("click");

    expect(wrapper.emitted("create")).toHaveLength(1);
    expect(navigateToMock).not.toHaveBeenCalled();
  });

  it("redirects an anonymous user to auth and shows loading", async () => {
    let finishNavigation: (() => void) | undefined;
    navigateToMock.mockReturnValue(
      new Promise<void>((resolve) => {
        finishNavigation = resolve;
      }),
    );
    const wrapper = await mountSuspended(EmptyWorkspace);

    await wrapper.get("button").trigger("click");

    expect(getAuthLocationMock).toHaveBeenCalledOnce();
    expect(navigateToMock).toHaveBeenCalledWith({
      path: "/en/auth",
      query: {
        backUrl: "/en/",
      },
    });
    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(true);

    finishNavigation?.();
  });

  it("blocks repeated clicks during redirect", async () => {
    navigateToMock.mockReturnValue(new Promise(() => undefined));
    const wrapper = await mountSuspended(EmptyWorkspace);
    const button = wrapper.get("button");

    await button.trigger("click");
    await button.trigger("click");

    expect(navigateToMock).toHaveBeenCalledTimes(1);
  });
});

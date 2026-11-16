/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import UiButton from "~/components/ui/Button/UiButton.vue";
import ProfilePage from "~/pages/profile/index.vue";

const { logoutMock } = vi.hoisted(() => ({
  logoutMock: vi.fn(),
}));

vi.mock("~/utils/user/logout.js", () => ({
  default: logoutMock,
}));

describe("profile page", () => {
  beforeEach(() => {
    logoutMock.mockReset();
  });

  it("starts logout and exposes the pending state", async () => {
    logoutMock.mockReturnValue(new Promise(() => undefined));
    const wrapper = await mountSuspended(ProfilePage);

    await wrapper.find("button").trigger("click");

    expect(logoutMock).toHaveBeenCalledOnce();
    expect(wrapper.findComponent(UiButton).props("isLoading")).toBe(true);
  });

  it("blocks repeated logout requests", async () => {
    logoutMock.mockReturnValue(new Promise(() => undefined));
    const wrapper = await mountSuspended(ProfilePage);
    const button = wrapper.find("button");

    await button.trigger("click");
    await button.trigger("click");

    expect(logoutMock).toHaveBeenCalledOnce();
  });
});

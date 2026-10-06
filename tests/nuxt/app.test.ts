import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";

import useActionLoggerStore from "~/stores/actionLogger/index.js";

import App from "~/app.vue";
import ErrorReportDropdown from "~/components/errorReports/ErrorReportDropdown.vue";
import UiToastHost from "~/components/ui/Toast/UiToastHost.vue";

const { user } = vi.hoisted(() => ({
  user: {
    __v_isRef: true,
    value: null as {
      id: string;
      username: string;
    } | null,
  },
}));

mockNuxtImport("useUserSession", () => () => ({
  user,
}));
vi.mock("~/composables/usePageLoading.ts", () => ({
  default: () => ({
    __v_isRef: true,
    value: false,
  }),
}));

describe("app", () => {
  it("links an anonymous visitor to authorization", async () => {
    user.value = null;
    const wrapper = await mountSuspended(App);
    const links = wrapper.findAll("a");

    expect(links[1]?.attributes("href")).toContain("/auth");
    expect(wrapper.findComponent(UiToastHost).exists()).toBe(true);
  });

  it("links an authenticated user to their profile", async () => {
    user.value = {
      id: "user-id",
      username: "tester",
    };
    const wrapper = await mountSuspended(App);
    const userLink = wrapper.findAll("a")[1];

    expect(userLink?.attributes("href")).toContain("/profile");
    expect(userLink?.text()).toContain("tester");
    expect(userLink?.find(".user_name").text()).toBe("tester");
  });

  it("shows the error report control only while logging is enabled", async () => {
    sessionStorage.clear();
    const wrapper = await mountSuspended(App);
    const actionLoggerStore = useActionLoggerStore();
    actionLoggerStore.disable();
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent(ErrorReportDropdown).exists()).toBe(false);

    actionLoggerStore.enable();
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent(ErrorReportDropdown).exists()).toBe(true);
    actionLoggerStore.disable();
  });
});

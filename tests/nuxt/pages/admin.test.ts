/**
 * Administrative navigation and access lifecycle.
 *
 * @module-tag admin
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import UiSidebarLayout from "~/components/ui/SidebarLayout/UiSidebarLayout.vue";
import Overview from "~/pages/admin/index.vue";
import AdminPage from "~/pages/admin.vue";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
}));
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);
vi.mock("~/composables/useNavigation.js", () => ({
  default: () => ({
    isNavigating: {
      __v_isRef: true,
      value: false,
    },
    navigate: mocks.navigate,
  }),
}));
enableAutoUnmount(afterEach);
describe("administrative page", () => {
  it("uses the shared sidebar with an overview link and a child outlet", async () => {
    const wrapper = await mountSuspended(AdminPage, {
      global: {
        stubs: {
          NuxtPage: {
            template: "<div>Child section</div>",
          },
        },
      },
    });
    expect(wrapper.findComponent(UiSidebarLayout).exists()).toBe(true);
    expect(wrapper.findAll("h1").map((item) => item.text())).toContain(
      "Administration",
    );
    expect(
      wrapper
        .get('nav[aria-label="Administration navigation"] a')
        .attributes("href"),
    ).toBe("/en/admin");
    expect(wrapper.text()).toContain("Child section");
  });
  it("renders the minimal overview with an associated section heading", async () => {
    const wrapper = await mountSuspended(Overview);
    const heading = wrapper.get("h2");
    expect(heading.text()).toBe("Overview");
    expect(wrapper.get("section").attributes("aria-labelledby")).toBe(
      heading.attributes("id"),
    );
  });
});

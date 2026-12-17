/**
 * Administrative navigation and access lifecycle.
 *
 * @module-tag admin
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import StorageSettings from "~/components/admin/StorageSettings.vue";
import UiSidebarLayout from "~/components/ui/SidebarLayout/UiSidebarLayout.vue";
import Overview from "~/pages/admin/index.vue";
import StoragePage from "~/pages/admin/storage.vue";
import AdminPage from "~/pages/admin.vue";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  redirect: vi.fn(),
}));
mockNuxtImport("navigateTo", () => mocks.redirect);
mockNuxtImport("useRoute", () => () => ({
  path: "/en/admin/storage",
  fullPath: "/en/admin/storage",
  matched: [],
  params: {},
  meta: {},
  query: {
    source: "test",
  },
  hash: "#storage-disk-space",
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
  it("uses the shared sidebar with storage subsections and a child outlet", async () => {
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
    ).toBe("/en/admin/storage");
    expect(wrapper.findAll('a[href$="#storage-uploads"]')).not.toHaveLength(0);
    expect(wrapper.findAll('a[href$="#storage-disk-space"]')).not.toHaveLength(
      0,
    );
    expect(wrapper.text()).toContain("Child section");
  });
  it("redirects the administrative root while preserving query and subsection", async () => {
    await mountSuspended(Overview);
    expect(mocks.redirect).toHaveBeenCalledWith(
      {
        path: "/en/admin/storage",
        query: {
          source: "test",
        },
        hash: "#storage-disk-space",
      },
      {
        replace: true,
      },
    );
  });
  it("renders the storage settings without an additional container", async () => {
    const wrapper = await mountSuspended(StoragePage, {
      global: {
        stubs: {
          StorageSettings: true,
        },
      },
    });
    expect(wrapper.findComponent(StorageSettings).exists()).toBe(true);
  });
});

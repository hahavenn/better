/**
 * Administrative navigation and access lifecycle.
 *
 * @module-tag admin
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Ref, shallowRef } from "vue";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

const state = vi.hoisted(() => ({
  user: null as Ref<{
    id: string;
    username: string;
    groups: string[];
  } | null> | null,
}));
const desktop = shallowRef(true);
mockNuxtImport("useUserSession", () => () => ({
  user: state.user,
}));
vi.mock("~/stores/actionLogger/index.ts", () => ({
  default: () => ({
    enabled: false,
    actions: [],
  }),
}));
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isDesktop: desktop,
  }),
}));

import Header from "~/components/AppHeaderControls.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});
beforeEach(() => {
  state.user = shallowRef({
    id: "owner",
    username: "Owner",
    groups: [],
  });
});
describe("administrative header access", () => {
  it.each([
    true,
    false,
  ])(
    "updates permitted actions and clears them on logout (desktop=%s)",
    async (isDesktop) => {
      const user = state.user;
      if (!user) {
        throw new Error("Session fixture missing");
      }
      desktop.value = isDesktop;
      const wrapper = await mountSuspended(Header, {
        attachTo: document.body,
        global: {
          stubs: {
            UiSelect: true,
            UiLinkButton: true,
          },
        },
      });
      if (!isDesktop) {
        await wrapper
          .get('[data-action-log="app.menu.toggle"]')
          .trigger("click");
      }
      expect(wrapper.find('[data-action-log="admin.open"]').exists()).toBe(
        false,
      );
      user.value = {
        id: "owner",
        username: "Owner",
        groups: [
          "unknown",
          USER_GROUP_IDS.ADMIN,
        ],
      };
      await wrapper.vm.$nextTick();
      const actions = wrapper.findAll('[data-action-log="admin.open"]');
      expect(actions).toHaveLength(isDesktop ? 1 : 2);
      expect(actions[0]?.attributes("aria-label")).toBe("Go to administration");
      user.value = null;
      await wrapper.vm.$nextTick();
      expect(wrapper.find('[data-action-log="admin.open"]').exists()).toBe(
        false,
      );
    },
  );
});

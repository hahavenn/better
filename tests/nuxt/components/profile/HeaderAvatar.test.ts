/**
 * Saved avatar propagation into both header presentations.
 *
 * @module-tag profile
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ref } from "vue";
import { shallowRef } from "vue";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import useAvatarStore from "~/stores/profile/avatar.js";

import AppHeaderControls from "~/components/AppHeaderControls.vue";
import UserAvatar from "~/components/shared/UserAvatar/UserAvatar.vue";

const desktop = shallowRef(true);
const session = vi.hoisted(() => ({
  user: null as Ref<{
    id: string;
    username: string;
  } | null> | null,
}));
mockNuxtImport("useUserSession", () => () => ({
  user: session.user,
}));
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isDesktop: desktop,
  }),
}));
vi.mock("~/stores/actionLogger/index.ts", () => ({
  default: () => ({
    enabled: false,
    actions: [],
  }),
}));

enableAutoUnmount(afterEach);
beforeEach(() => {
  session.user = shallowRef({
    id: "owner",
    username: "Owner",
  });
  useAvatarStore().reset();
});
afterEach(() => {
  useAvatarStore().reset();
  document.body.innerHTML = "";
});

describe("header avatar", () => {
  it.each([
    true,
    false,
  ])(
    "renders saved replacements and removal with thematic coloring (desktop=%s)",
    async (isDesktop) => {
      desktop.value = isDesktop;
      const store = useAvatarStore();
      store.accept({
        id: "first",
        width: 8,
        height: 8,
        size: 123,
      });
      const wrapper = await mountSuspended(AppHeaderControls, {
        attachTo: document.body,
        global: {
          stubs: {
            UiSelect: true,
          },
        },
      });
      if (!isDesktop) {
        await wrapper
          .get('[data-action-log="app.menu.toggle"]')
          .trigger("click");
      }
      const avatars = wrapper.findAllComponents(UserAvatar);
      expect(avatars).toHaveLength(isDesktop ? 1 : 2);
      for (const avatar of avatars) {
        expect(avatar.props()).toMatchObject({
          src: USERS_ENDPOINTS.ME.AVATAR_CONTENT("first"),
          decorative: true,
          inheritColor: true,
          size: "--s-10",
        });
      }
      store.accept({
        id: "replacement",
        width: 16,
        height: 16,
        size: 234,
      });
      await wrapper.vm.$nextTick();
      for (const avatar of avatars) {
        expect(avatar.get("img").attributes("src")).toBe(
          USERS_ENDPOINTS.ME.AVATAR_CONTENT("replacement"),
        );
      }
      store.accept(null);
      await wrapper.vm.$nextTick();
      for (const avatar of avatars) {
        expect(avatar.find("img").exists()).toBe(false);
      }
    },
  );
});

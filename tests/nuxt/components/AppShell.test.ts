/**
 * Tests for auth.
 *
 * @module-tag auth
 * @module-tag files
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ref } from "vue";
import { shallowRef } from "vue";

import useAvatarStore from "~/stores/profile/avatar.js";

import AppShell from "~/components/AppShell.vue";

const session = vi.hoisted(() => ({
  loggedIn: null as Ref<boolean> | null,
}));
mockNuxtImport("useUserSession", () => () => ({
  loggedIn: session.loggedIn,
}));
vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () =>
    vi.fn().mockResolvedValue({
      ok: false,
      error: {
        cancelled: false,
        code: 500,
        message: null,
      },
    }),
}));

beforeEach(() => {
  session.loggedIn = shallowRef(false);
});
afterEach(() => {
  document.body.innerHTML = "";
});

describe("AppShell upload lifecycle", () => {
  it("mounts one panel only for an authenticated session and removes it on logout", {
    tags: [
      "profile",
    ],
  }, async () => {
    const wrapper = await mountSuspended(AppShell, {
      global: {
        stubs: {
          AppHeader: true,
          UiToastHost: true,
          UploadsPanel: {
            name: "UploadsPanel",
            template: '<aside aria-label="Uploads">Uploads</aside>',
          },
        },
      },
      slots: {
        default: "Content",
      },
    });
    if (!session.loggedIn) {
      throw new Error("Session ref was not initialized");
    }
    expect(wrapper.findAll('aside[aria-label="Uploads"]')).toHaveLength(0);
    session.loggedIn.value = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.findAll('aside[aria-label="Uploads"]')).toHaveLength(1);
    useAvatarStore().accept({
      id: "version",
      width: 8,
      height: 8,
      size: 123,
    });
    session.loggedIn.value = false;
    await wrapper.vm.$nextTick();
    expect(useAvatarStore().avatar).toBeNull();
    expect(wrapper.findAll('aside[aria-label="Uploads"]')).toHaveLength(0);
    wrapper.unmount();
  });
});

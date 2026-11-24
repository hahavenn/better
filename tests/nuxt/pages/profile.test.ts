/**
 * Profile layout and sign-out orchestration.
 *
 * @module-tag profile
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, shallowRef } from "vue";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import useProfileDraftStore from "~/stores/profile/draft.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import ProfileIndex from "~/pages/profile/index.vue";
import ProfilePage from "~/pages/profile.vue";

const { logout, navigate } = vi.hoisted(() => ({
  logout: vi.fn(),
  navigate: vi.fn(),
}));
const placement = shallowRef("sidebar");
vi.mock("~/utils/user/logout.js", () => ({
  default: logout,
}));
vi.mock("~/composables/useNavigation.js", () => ({
  default: () => ({
    isNavigating: shallowRef(false),
    navigate,
  }),
}));
enableAutoUnmount(afterEach);
const layout = defineComponent(
  (_, context) => () =>
    h("main", {}, [
      context.slots["title"]?.(),
      context.slots["navigation"]?.({
        close: () => undefined,
        placement: placement.value,
      }),
      context.slots["default"]?.(),
    ]),
);

function mountPage(provide: Record<symbol, unknown> = {}) {
  return mountSuspended(ProfilePage, {
    global: {
      provide,
      stubs: {
        UiSidebarLayout: layout,
        NuxtPage: true,
        ProfileUnsavedDialog: true,
      },
    },
  });
}

describe("profile page", () => {
  beforeEach(() => {
    placement.value = "sidebar";
    logout.mockReset();
    navigate.mockReset();
    useProfileDraftStore().reset();
  });

  it("renders the profile feature directly from the index child", async () => {
    const wrapper = await mountSuspended(ProfileIndex, {
      global: {
        stubs: {
          ProfileDetails: {
            template: "<article>Profile feature</article>",
          },
        },
      },
    });
    expect(wrapper.html()).toBe("<article>Profile feature</article>");
  });

  it("renders fixed red sign-out in each navigation placement", {
    tags: [
      "auth",
    ],
  }, async () => {
    const wrapper = await mountPage(themePalette("blue").provide);
    expect(wrapper.findAll('[data-action-log="auth.logout"]')).toHaveLength(1);
    placement.value = "dropdown";
    await flushPromises();
    expect(wrapper.findAll('[data-action-log="auth.logout"]')).toHaveLength(2);
    expect(
      wrapper
        .findAllComponents(UiButton)
        .every((button) => button.props("palette") === "red"),
    ).toBe(true);
    const buttons = wrapper.findAllComponents(UiButton);
    expect(buttons.map((button) => button.props("useThematicPalette"))).toEqual(
      [
        false,
        false,
      ],
    );
    expect(buttons[0]?.props()).toMatchObject({
      noBackground: false,
      noBorder: false,
    });
    expect(buttons[1]?.props()).toMatchObject({
      noBackground: true,
      noBorder: true,
    });
  });

  it("deduplicates logout and exposes progress", {
    tags: [
      "auth",
    ],
  }, async () => {
    logout.mockReturnValue(new Promise(() => undefined));
    const wrapper = await mountPage();
    const button = wrapper.get('[data-action-log="auth.logout"]');
    await button.trigger("click");
    await button.trigger("click");
    expect(logout).toHaveBeenCalledOnce();
    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(true);
  });

  it("waits for dirty confirmation and respects Stay before logout", {
    tags: [
      "auth",
    ],
  }, async () => {
    const store = useProfileDraftStore();
    const owner = store.claim();
    store.update(owner, true, false);
    const wrapper = await mountPage();
    await wrapper.get('[data-action-log="auth.logout"]').trigger("click");
    expect(store.isConfirmationOpen).toBe(true);
    expect(logout).not.toHaveBeenCalled();
    store.resolveDiscard(false);
    await flushPromises();
    expect(logout).not.toHaveBeenCalled();
    await wrapper.get('[data-action-log="auth.logout"]').trigger("click");
    store.resolveDiscard(true);
    await flushPromises();
    expect(logout).toHaveBeenCalledOnce();
  });

  it("disables sign-out while the profile is saving", async () => {
    const store = useProfileDraftStore();
    const owner = store.claim();
    store.update(owner, true, true);
    const wrapper = await mountPage();
    expect(
      wrapper.get('[data-action-log="auth.logout"]').attributes(),
    ).toHaveProperty("disabled");
  });
});

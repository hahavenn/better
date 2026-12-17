/**
 * Saved avatar presentation and fallback behavior.
 *
 * @module-tag profile
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";

import UserAvatar from "~/components/shared/UserAvatar/UserAvatar.vue";

enableAutoUnmount(afterEach);
describe("UserAvatar", () => {
  it("renders an accessible fallback and uses the consumer's square size and relative radius", async () => {
    const wrapper = await mountSuspended(UserAvatar, {
      props: {
        src: null,
        label: "Profile photo",
        size: "--s-22",
      },
    });
    expect(wrapper.attributes("role")).toBe("img");
    expect(wrapper.attributes("aria-label")).toBe("Profile photo");
    expect(wrapper.attributes("style")).toContain("border-radius: 20%");
    expect(wrapper.attributes("style")).toContain("width: var(--s-22)");
    expect(wrapper.find("img").exists()).toBe(false);
  });
  it("falls back after an image error and retries a replacement URL", async () => {
    const wrapper = await mountSuspended(UserAvatar, {
      props: {
        src: "/first.png",
        label: "Photo",
      },
    });
    await wrapper.get("img").trigger("error");
    expect(wrapper.find("img").exists()).toBe(false);
    await wrapper.setProps({
      src: "/second.png",
    });
    expect(wrapper.get("img").attributes("src")).toBe("/second.png");
  });
  it("hides decorative avatars from assistive technology and keeps thematic coloring opt-in", async () => {
    const wrapper = await mountSuspended(UserAvatar, {
      props: {
        src: null,
        label: "Photo",
        decorative: true,
      },
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("role")).toBeUndefined();
    expect(wrapper.attributes("aria-label")).toBeUndefined();
    expect(wrapper.classes()).not.toContain("inherit_color");
    await wrapper.setProps({
      inheritColor: true,
    });
    expect(wrapper.classes()).toContain("inherit_color");
  });
});

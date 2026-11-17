/**
 * Profile section actions.
 *
 * @module-tag profile
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import ProfileSectionHeader from "~/components/profile/ProfileSectionHeader.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";

describe("ProfileSectionHeader", () => {
  it("switches Edit to explicit Cancel/Save controls and exposes write progress", async () => {
    const wrapper = await mountSuspended(ProfileSectionHeader, {
      props: {
        title: "Profile demo",
        editing: false,
        isSaving: false,
      },
    });
    expect(wrapper.get("h2").text()).toBe("Profile demo");
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    expect(wrapper.emitted("edit")).toHaveLength(1);
    await wrapper.setProps({
      editing: true,
    });
    const buttons = wrapper.findAllComponents(UiButton);
    expect(buttons.map((x) => x.props("icon")?.icon)).toEqual([
      "close",
      "check",
    ]);
    expect(buttons.map((x) => x.props("palette"))).toEqual([
      "red",
      "green",
    ]);
    expect(
      wrapper.get('[data-action-log="profile.save"]').attributes("type"),
    ).toBe("submit");
    await wrapper.get('[data-action-log="profile.cancel"]').trigger("click");
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    await wrapper.setProps({
      isSaving: true,
    });
    expect(
      wrapper.get('[data-action-log="profile.save"]').attributes("aria-busy"),
    ).toBe("true");
    expect(
      wrapper.get('[data-action-log="profile.cancel"]').attributes(),
    ).toHaveProperty("disabled");
  });
});

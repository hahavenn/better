/**
 * Profile section actions.
 *
 * @module-tag profile
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import { nextTick } from "vue";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import ProfileSectionHeader from "~/components/profile/ProfileSectionHeader.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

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
      "neutral",
      "forest",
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
  it("keeps Cancel transparent and neutral while Edit and Save follow theme changes", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(ProfileSectionHeader, {
      global: {
        provide: theme.provide,
      },
      props: {
        title: "Profile",
        editing: false,
        isSaving: false,
      },
    });
    expect(wrapper.getComponent(UiButton).props()).toMatchObject({
      noBackground: true,
      noBorder: false,
      useThematicPalette: true,
    });
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("blue");
    await wrapper.setProps({
      editing: true,
    });
    expect(
      wrapper
        .findAllComponents(UiButton)
        .map((button) => button.props("useThematicPalette")),
    ).toEqual([
      false,
      true,
    ]);
    expect(wrapper.findAllComponents(UiButton)[0]?.props()).toMatchObject({
      noBackground: true,
      palette: "neutral",
    });
    expect(
      wrapper.findAllComponents(UiIcon).map((icon) => icon.props("palette")),
    ).toEqual([
      "neutral",
      "blue",
    ]);
    theme.palette.value = "forest";
    await nextTick();
    expect(
      wrapper.findAllComponents(UiIcon).map((icon) => icon.props("palette")),
    ).toEqual([
      "neutral",
      "forest",
    ]);
    wrapper.unmount();
  });
});

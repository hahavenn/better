/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";

describe("SettingsSubsection", () => {
  it("renders an h2 and arbitrary content", async () => {
    const wrapper = await mountSuspended(SettingsSubsection, {
      props: {
        id: "change-username",
        title: "Change username",
      },
      slots: {
        default: "Form content",
      },
    });
    expect(wrapper.get("section").attributes("id")).toBe("change-username");
    expect(wrapper.get("h2").text()).toBe("Change username");
    expect(wrapper.get(".content").text()).toBe("Form content");
  });
});

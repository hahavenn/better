/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import PATHS from "~/constants/app/paths.js";
import { SPACE_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/_.js";

import SpacesActions from "~/components/spaces/SpacesActions.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";

describe("SpacesActions", () => {
  it("renders an accessible link to space creation", async () => {
    const wrapper = await mountSuspended(SpacesActions);
    const link = wrapper.getComponent(UiLinkButton);

    expect(link.props("icon")).toEqual({
      icon: "add",
    });
    expect(link.props("to")).toBe(`/en${PATHS.CREATE}`);
    expect(link.attributes("aria-label")).not.toBe("");
    expect(link.attributes("data-action-log")).toBe("space.create.open");
    expect(link.attributes("data-tutorial-target")).toBe(
      SPACE_TUTORIAL_TARGETS.CREATE,
    );
    wrapper.unmount();
  });
});

/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import { SPACE_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/_.js";

import useSpaceCreationStore from "~/stores/spaces/creation.js";

import SpacesActions from "~/components/spaces/SpacesActions.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";

describe("SpacesActions", () => {
  it("opens creation from the accessible tab bar button", async () => {
    const wrapper = await mountSuspended(SpacesActions);
    const link = wrapper.getComponent(UiButton);

    expect(link.props("icon")).toEqual({
      icon: "add",
    });
    const store = useSpaceCreationStore();
    store.reset();
    await link.trigger("click");
    expect(store.isOpen).toBe(true);
    store.reset();
    expect(link.attributes("aria-label")).not.toBe("");
    expect(link.attributes("data-action-log")).toBe("space.create.open");
    expect(link.attributes("data-tutorial-target")).toBe(
      SPACE_TUTORIAL_TARGETS.CREATE,
    );
    wrapper.unmount();
  });
});

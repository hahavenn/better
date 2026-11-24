/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import PATHS from "~/constants/app/paths.js";

import EmptyStateAction from "~/components/shared/EmptyStateAction/EmptyStateAction.vue";
import EmptySpace from "~/components/spaces/EmptySpace.vue";

describe("EmptySpace", () => {
  it("links the empty state to space creation", async () => {
    const wrapper = await mountSuspended(EmptySpace);
    const action = wrapper.getComponent(EmptyStateAction);

    expect(action.props()).toMatchObject({
      actionLabel: "Create your first space",
      title: "You currently have no active spaces",
      to: `/en${PATHS.CREATE}`,
    });
    expect(wrapper.get("a").attributes("data-action-log")).toBe(
      "space.create.open",
    );
  });
});
